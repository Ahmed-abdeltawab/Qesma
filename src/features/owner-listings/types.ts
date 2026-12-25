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

export interface ActiveOwnerListingForCheckout extends PublicOwnerListing {
  ownerUserId: string;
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
  payoutMethod: PaymentMethod | null;
  payoutAccount: string | null;
  whatsappE164: string;
  notes: string | null;
  status: OwnerListingStatus;
  pausedByAdmin: boolean;
  hasProof: boolean;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface PlanAvailabilitySummary {
  activeGroupsCount: number;
  openSeatsCount: number;
}

export interface ExistingOwnerPlanSummary {
  listingId: string;
  planSlug: string;
  status: Exclude<OwnerListingStatus, "rejected">;
  totalSeats: number;
  occupiedSeats: number;
  pausedByAdmin: boolean;
}

export interface OwnerListingFieldErrors {
  planSlug?: string;
  totalSeats?: string;
  whatsapp?: string;
  notes?: string;
  proof?: string;
}

export type CreateOwnerListingResult =
  | {
      ok: true;
      listing: MyOwnerListing;
    }
  | {
      ok: false;
      error: string;
      code?: string;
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

export type OwnerVisibleOrderStatus =
  | "payment_verified"
  | "invite_sent"
  | "active";

export interface OwnerIncomingOrder {
  id: string;
  orderCode: string;
  ownerListingId: string;
  planName: string;
  planSlug: string;
  planIconKey: string;
  status: OwnerVisibleOrderStatus;
  subscriberEmail: string;
  ownerPayoutEgp: number;
  hasInviteProof: boolean;
  verifiedAt: string | null;
  inviteSentAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export type MarkInviteSentResponse =
  | {
      ok: true;
      order: OwnerIncomingOrder;
    }
  | {
      ok: false;
      error: string;
      code?: string;
    };
