import type { OrderStatus } from "@/db/schema";
import type { MyOwnerListing } from "@/features/owner-listings/types";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  whatsappE164: string | null;
  emailConfirmed: boolean;
}

export interface AuthActionState {
  error: string | null;
  fieldErrors?: Record<string, string>;
}

export interface RegisterActionState extends AuthActionState {
  requiresEmailVerification?: boolean;
  submittedEmail?: string;
}

export interface ForgotPasswordActionState extends AuthActionState {
  submitted?: boolean;
  submittedEmail?: string;
  submittedAt?: number;
}

export interface ResendVerificationState {
  ok: boolean;
  message: string | null;
}

export interface AccountOrderItem {
  id: string;
  orderCode: string;
  trackingToken: string;
  planNameSnapshot: string;
  tierLabelSnapshot: string;
  amountEgp: number;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string | null;
}

export interface AccountDashboardData {
  user: AuthUser;
  orders: AccountOrderItem[];
  ownerListings: MyOwnerListing[];
}
