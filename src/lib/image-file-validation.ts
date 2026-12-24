export const MAX_UPLOAD_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const ALLOWED_IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

function getFileExtension(fileName: string): string {
  const trimmed = fileName.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf(".");
  return lastDot >= 0 ? trimmed.slice(lastDot) : "";
}

export function validateImageFileClient(
  file: File | null,
  labelAr: string = "صورة الإيصال"
): string | null {
  if (!file) {
    return `يرجى رفع ${labelAr}.`;
  }

  const ext = getFileExtension(file.name);
  const rawType = file.type.trim().toLowerCase();
  const normalizedType = rawType === "image/jpg" ? "image/jpeg" : rawType;

  if (
    normalizedType === "image/heic" ||
    normalizedType === "image/heif" ||
    ext === ".heic" ||
    ext === ".heif"
  ) {
    return "صور HEIC غير مدعومة حالياً. يرجى أخذ لقطة شاشة (Screenshot) أو تحويلها إلى JPG أو PNG.";
  }

  if (normalizedType !== "") {
    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        normalizedType as AllowedImageMimeType
      )
    ) {
      return "يرجى اختيار ملف صورة صالح (PNG أو JPG أو WEBP).";
    }
  } else if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return "يرجى اختيار ملف صورة صالح (PNG أو JPG أو WEBP).";
  }

  if (file.size <= 0) {
    return "ملف الصورة فارغ. يرجى اختيار صورة صالحة.";
  }

  if (file.size > MAX_UPLOAD_IMAGE_SIZE_BYTES) {
    return "حجم الصورة يتجاوز الحد الأقصى المسموح (4 ميجابايت).";
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
