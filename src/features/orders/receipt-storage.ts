import "server-only";
import { getSupabaseAdmin, RECEIPTS_BUCKET } from "@/lib/supabase-admin";
import {
  MAX_RECEIPT_FILE_SIZE_BYTES,
  type AllowedReceiptMimeType,
} from "./schemas";

interface DetectedImageType {
  mime: AllowedReceiptMimeType;
  ext: "png" | "jpg" | "webp";
}

export interface PreparedReceipt {
  storagePath: string;
  buffer: Buffer;
  contentType: AllowedReceiptMimeType;
}

export class ReceiptValidationError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ReceiptValidationError";
    this.status = status;
  }
}

const MAX_IMAGE_DIMENSION = 16384;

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
  // Minimum PNG: 8-byte signature + 25-byte IHDR chunk = 33 bytes (plus IEND)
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
      if (
        width < 1 ||
        width > MAX_IMAGE_DIMENSION ||
        height < 1 ||
        height > MAX_IMAGE_DIMENSION
      ) {
        return false;
      }
      sawIhdr = true;
    }

    if (chunkType === "IEND") {
      return sawIhdr && chunkLen === 0;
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

    // Standalone / restart markers with no length field
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }

    // EOI marker before SOS (invalid unless SOF already parsed)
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
      if (
        height < 1 ||
        height > MAX_IMAGE_DIMENSION ||
        width < 1 ||
        width > MAX_IMAGE_DIMENSION
      ) {
        return false;
      }
      hasSof = true;
    }

    if (marker === 0xda) {
      // Start Of Scan: must have valid SOF dimensions and an EOI marker after SOS
      if (!hasSof) {
        return false;
      }
      const scanStart = offset + segmentLength;
      for (let i = scanStart; i < bytes.length - 1; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
          return true;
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

  return true;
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
  // PNG: 89 50 4E 47 0D 0A 1A 0A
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

  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // WEBP: RIFF....WEBP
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

export async function validateAndPrepareReceipt(
  file: File
): Promise<PreparedReceipt> {
  if (file.size <= 0) {
    throw new ReceiptValidationError(
      "ملف الإيصال فارغ. يرجى اختيار صورة صالحة.",
      400
    );
  }

  if (file.size > MAX_RECEIPT_FILE_SIZE_BYTES) {
    throw new ReceiptValidationError(
      "حجم صورة الإيصال يتجاوز الحد الأقصى (4 ميجابايت).",
      413
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.byteLength <= 0) {
    throw new ReceiptValidationError(
      "ملف الإيصال فارغ. يرجى اختيار صورة صالحة.",
      400
    );
  }

  if (buffer.byteLength > MAX_RECEIPT_FILE_SIZE_BYTES) {
    throw new ReceiptValidationError(
      "حجم صورة الإيصال يتجاوز الحد الأقصى (4 ميجابايت).",
      413
    );
  }

  const detected = detectImageMimeFromBytes(buffer);

  if (!detected) {
    throw new ReceiptValidationError(
      "صيغة الملف غير مدعومة. يرجى رفع صورة PNG أو JPG أو WEBP حقيقية.",
      400
    );
  }

  if (!validateImageStructure(buffer, detected)) {
    throw new ReceiptValidationError(
      "ملف الصورة تالف أو غير صالح. يرجى رفع لقطة شاشة أصلية بصيغة PNG أو JPG أو WEBP.",
      400
    );
  }

  const now = new Date();
  const folder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const storagePath = `${folder}/${crypto.randomUUID()}.${detected.ext}`;

  return {
    storagePath,
    buffer,
    contentType: detected.mime,
  };
}

export async function uploadReceiptToStorage(
  storagePath: string,
  buffer: Buffer,
  contentType: AllowedReceiptMimeType
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload receipt to storage: ${error.message}`);
  }
}

export async function deleteReceiptFromStorage(
  storagePath: string
): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .remove([storagePath]);

    if (error) {
      console.error(
        `Failed to roll back receipt "${storagePath}":`,
        error.message
      );
    }
  } catch (err) {
    console.error(`Failed to roll back receipt "${storagePath}":`, err);
  }
}
