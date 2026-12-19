import type {
  OwnerListingStatus,
  PaymentMethod,
  PlanCategory,
} from "@/db/schema";

export interface PublicOwnerListing {
  id: string;
  planId: string;
  ownerFirstName: string;
  totalSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  notes: string | null;
  createdAt: string;
}

export interface MyOwnerListing {
  id: string;
  planId: string;
  planSlug: string;
  planName: string;
  planIconKey: string;
  planCategory: PlanCategory;
  maxShareableSeats: number;
  ownerPayoutPerSeatEgp: number;
  totalSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  payoutMethod: PaymentMethod;
  payoutAccount: string;
  whatsappE164: string;
  notes: string | null;
  status: OwnerListingStatus;
  createdAt: string;
}

export interface PlanAvailabilitySummary {
  activeGroupsCount: number;
  openSeatsCount: number;
}

export interface OwnerListingFieldErrors {
  planSlug?: string;
  totalSeats?: string;
  payoutMethod?: string;
  payoutAccount?: string;
  whatsapp?: string;
  notes?: string;
}

export type CreateOwnerListingResult =
  | {
      ok: true;
      listing: MyOwnerListing;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: OwnerListingFieldErrors;
    };

export type UpdateOwnerListingResult =
  | {
      ok: true;
      listing: MyOwnerListing;
    }
  | {
      ok: false;
      error: string;
    };
