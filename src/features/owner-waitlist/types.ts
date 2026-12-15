export const OWNER_SERVICE_PRESETS = [
  "YouTube Premium Family",
  "Spotify Family",
  "Google One (2TB)",
  "Microsoft 365 Family",
  "Shahid VIP",
  "Apple One Family",
] as const;

export type OwnerServicePreset = (typeof OWNER_SERVICE_PRESETS)[number];

export interface OwnerWaitlistFieldErrors {
  serviceName?: string;
  availableSeats?: string;
  whatsapp?: string;
  notes?: string;
}

export interface OwnerWaitlistEntryDto {
  id: string;
  serviceName: string;
  availableSeats: number;
  whatsappE164: string;
  maskedWhatsapp: string;
  notes: string | null;
  createdAt: string;
}

export type OwnerWaitlistErrorCode =
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "FORBIDDEN_ORIGIN"
  | "INTERNAL_ERROR";

export type OwnerWaitlistSubmitResult =
  | {
      ok: true;
      alreadyRegistered: boolean;
      entry: OwnerWaitlistEntryDto;
      message: string;
    }
  | {
      ok: false;
      code: OwnerWaitlistErrorCode;
      error: string;
      fieldErrors?: OwnerWaitlistFieldErrors;
    };
