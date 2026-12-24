import "server-only";
import { RECEIPTS_BUCKET } from "@/lib/supabase-admin";
import {
  ImageValidationError,
  type PreparedImageUpload,
  deletePrivateImage,
  detectImageMimeFromBytes,
  uploadPrivateImage,
  validateAndPrepareImageUpload,
  validateImageStructure,
} from "@/lib/image-storage";
import type { AllowedReceiptMimeType } from "./schemas";

export type PreparedReceipt = PreparedImageUpload;
export {
  ImageValidationError as ReceiptValidationError,
  detectImageMimeFromBytes,
  validateImageStructure,
};

export async function validateAndPrepareReceipt(
  file: File
): Promise<PreparedReceipt> {
  return validateAndPrepareImageUpload(file, {
    emptyMessage: "ملف الإيصال فارغ. يرجى اختيار صورة صالحة.",
    tooLargeMessage: "حجم صورة الإيصال يتجاوز الحد الأقصى (4 ميجابايت).",
  });
}

export async function uploadReceiptToStorage(
  storagePath: string,
  buffer: Buffer,
  contentType: AllowedReceiptMimeType
): Promise<void> {
  return uploadPrivateImage(RECEIPTS_BUCKET, {
    storagePath,
    buffer,
    contentType,
  });
}

export async function deleteReceiptFromStorage(
  storagePath: string
): Promise<void> {
  return deletePrivateImage(RECEIPTS_BUCKET, storagePath);
}
