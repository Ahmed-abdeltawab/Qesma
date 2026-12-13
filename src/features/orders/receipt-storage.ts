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
  const detected = detectImageMimeFromBytes(buffer);

  if (!detected) {
    throw new ReceiptValidationError(
      "صيغة الملف غير مدعومة. يرجى رفع صورة PNG أو JPG أو WEBP حقيقية.",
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
