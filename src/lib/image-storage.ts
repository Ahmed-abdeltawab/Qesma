import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  MAX_UPLOAD_IMAGE_SIZE_BYTES,
  type AllowedImageMimeType,
} from "./image-file-validation";

export interface DetectedImageType {
  mime: AllowedImageMimeType;
  ext: "png" | "jpg" | "webp";
}

export interface PreparedImageUpload {
  storagePath: string;
  buffer: Buffer;
  contentType: AllowedImageMimeType;
}

export interface ImageUploadValidationMessages {
  keyPrefix?: string;
  emptyMessage?: string;
  tooLargeMessage?: string;
  invalidTypeMessage?: string;
  corruptMessage?: string;
}

export class ImageValidationError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ImageValidationError";
    this.status = status;
  }
}

const MAX_IMAGE_DIMENSION = 12000;
const MAX_IMAGE_PIXELS = 40_000_000;

function isValidImageDimensions(width: number, height: number): boolean {
  return (
    width >= 1 &&
    width <= MAX_IMAGE_DIMENSION &&
    height >= 1 &&
    height <= MAX_IMAGE_DIMENSION &&
    width * height <= MAX_IMAGE_PIXELS
  );
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

function validatePngStructure(bytes: Uint8Array): boolean {
  if (bytes.length < 33) return false;

  let offset = 8;
  let sawIhdr = false;

  while (offset + 12 <= bytes.length) {
    const chunkLen = readUint32BE(bytes, offset);
    const chunkType = readAscii(bytes, offset + 4, 4);
    const chunkEnd = offset + 12 + chunkLen;

    if (chunkLen > bytes.length || chunkEnd > bytes.length) {
      return false;
    }

    if (offset === 8) {
      if (chunkType !== "IHDR" || chunkLen !== 13) {
        return false;
      }
      const width = readUint32BE(bytes, offset + 8);
      const height = readUint32BE(bytes, offset + 12);
      if (!isValidImageDimensions(width, height)) {
        return false;
      }
      sawIhdr = true;
    }

    if (chunkType === "IEND") {
      return sawIhdr && chunkLen === 0 && chunkEnd === bytes.length;
    }

    offset = chunkEnd;
  }

  return false;
}

function isJpegSofMarker(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  );
}

function validateJpegStructure(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return false;
  }

  let offset = 2;
  let hasSof = false;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      return false;
    }

    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }

    if (offset >= bytes.length) {
      return false;
    }

    const marker = bytes[offset];
    offset += 1;

    if (
      marker === 0x00 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      continue;
    }

    if (marker === 0xd9) {
      return hasSof;
    }

    if (offset + 2 > bytes.length) {
      return false;
    }

    const segmentLength = readUint16BE(bytes, offset);
    if (segmentLength < 2 || offset + segmentLength > bytes.length) {
      return false;
    }

    if (isJpegSofMarker(marker)) {
      if (segmentLength < 7) {
        return false;
      }
      const height = readUint16BE(bytes, offset + 3);
      const width = readUint16BE(bytes, offset + 5);
      if (!isValidImageDimensions(width, height)) {
        return false;
      }
      hasSof = true;
    }

    if (marker === 0xda) {
      if (!hasSof) {
        return false;
      }
      const scanStart = offset + segmentLength;
      for (let i = bytes.length - 2; i >= scanStart; i -= 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
          return bytes.length - (i + 2) <= 2;
        }
      }
      return false;
    }

    offset += segmentLength;
  }

  return false;
}

function validateWebpStructure(bytes: Uint8Array): boolean {
  if (bytes.length < 20) return false;

  const riffSize = readUint32LE(bytes, 4);
  const riffEnd = riffSize + 8;

  if (riffSize < 12 || riffEnd > bytes.length || bytes.length - riffEnd > 2) {
    return false;
  }

  const chunkFourCc = readAscii(bytes, 12, 4);
  if (
    chunkFourCc !== "VP8 " &&
    chunkFourCc !== "VP8L" &&
    chunkFourCc !== "VP8X"
  ) {
    return false;
  }

  const chunkSize = readUint32LE(bytes, 16);
  if (chunkSize < 4 || 20 + chunkSize > riffEnd) {
    return false;
  }

  let width = 0;
  let height = 0;
  if (chunkFourCc === "VP8X") {
    if (bytes.length < 30) return false;
    width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
  } else if (chunkFourCc === "VP8L") {
    if (bytes.length < 25 || bytes[20] !== 0x2f) return false;
    const bits = readUint32LE(bytes, 21);
    width = (bits & 0x3fff) + 1;
    height = ((bits >>> 14) & 0x3fff) + 1;
  } else {
    if (
      bytes.length < 30 ||
      bytes[23] !== 0x9d ||
      bytes[24] !== 0x01 ||
      bytes[25] !== 0x2a
    ) {
      return false;
    }
    width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
    height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
  }

  return isValidImageDimensions(width, height);
}

export function validateImageStructure(
  bytes: Uint8Array,
  detected: DetectedImageType
): boolean {
  switch (detected.ext) {
    case "png":
      return validatePngStructure(bytes);
    case "jpg":
      return validateJpegStructure(bytes);
    case "webp":
      return validateWebpStructure(bytes);
  }
}

export function detectImageMimeFromBytes(
  bytes: Uint8Array
): DetectedImageType | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  return null;
}

export async function validateAndPrepareImageUpload(
  file: File,
  options: ImageUploadValidationMessages = {}
): Promise<PreparedImageUpload> {
  const emptyMessage =
    options.emptyMessage ?? "ملف الصورة فارغ. يرجى اختيار صورة صالحة.";
  const tooLargeMessage =
    options.tooLargeMessage ?? "حجم الصورة يتجاوز الحد الأقصى (4 ميجابايت).";
  const invalidTypeMessage =
    options.invalidTypeMessage ??
    "صيغة الملف غير مدعومة. يرجى رفع صورة PNG أو JPG أو WEBP حقيقية.";
  const corruptMessage =
    options.corruptMessage ??
    "ملف الصورة تالف أو غير صالح. يرجى رفع لقطة شاشة أصلية بصيغة PNG أو JPG أو WEBP.";

  if (file.size <= 0) {
    throw new ImageValidationError(emptyMessage, 400);
  }

  if (file.size > MAX_UPLOAD_IMAGE_SIZE_BYTES) {
    throw new ImageValidationError(tooLargeMessage, 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.byteLength <= 0) {
    throw new ImageValidationError(emptyMessage, 400);
  }

  if (buffer.byteLength > MAX_UPLOAD_IMAGE_SIZE_BYTES) {
    throw new ImageValidationError(tooLargeMessage, 413);
  }

  const detected = detectImageMimeFromBytes(buffer);

  if (!detected) {
    throw new ImageValidationError(invalidTypeMessage, 400);
  }

  if (!validateImageStructure(buffer, detected)) {
    throw new ImageValidationError(corruptMessage, 400);
  }

  const now = new Date();
  const folder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const prefix = options.keyPrefix ? `${options.keyPrefix.replace(/\/+$/, "")}/` : "";
  const storagePath = `${prefix}${folder}/${crypto.randomUUID()}.${detected.ext}`;

  return {
    storagePath,
    buffer,
    contentType: detected.mime,
  };
}

export function resolveImageMimeType(
  storagePath: string,
  blobType?: string
): string {
  if (
    blobType === "image/png" ||
    blobType === "image/jpeg" ||
    blobType === "image/webp"
  ) {
    return blobType;
  }

  const lower = storagePath.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export async function uploadPrivateImage(
  bucket: string,
  prepared: PreparedImageUpload
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(prepared.storagePath, prepared.buffer, {
      contentType: prepared.contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(
      `Failed to upload image to bucket "${bucket}": ${error.message}`
    );
  }
}

export async function deletePrivateImage(
  bucket: string,
  storagePath: string
): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage.from(bucket).remove([storagePath]);

    if (error) {
      console.error(
        `Failed to roll back image "${storagePath}" in "${bucket}":`,
        error.message
      );
    }
  } catch (err) {
    console.error(
      `Failed to roll back image "${storagePath}" in "${bucket}":`,
      err
    );
  }
}

export async function downloadPrivateImage(
  bucket: string,
  storagePath: string
): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(bucket)
    .download(storagePath);

  if (error || !data) {
    console.error(
      `Failed to download image "${storagePath}" from "${bucket}":`,
      error?.message
    );
    return null;
  }

  const arrayBuffer = await data.arrayBuffer();
  const contentType = resolveImageMimeType(storagePath, data.type);

  return { data: arrayBuffer, contentType };
}
