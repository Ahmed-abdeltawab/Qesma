import type {
  OrderStatus,
  PaymentMethod,
  PlanTrack,
  TierKey,
} from "@/db/schema";

export interface CheckoutTierOption {
  id: string;
  tierKey: TierKey;
  label: string;
  periodText: string;
  durationDays: number;
  priceEgp: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface CheckoutPlanOption {
  id: string;
  slug: string;
  track: PlanTrack;
  name: string;
  subtitle: string;
  displayBadge: string | null;
  iconKey: string;
  officialMonthlyPriceEgp: number | null;
  savingsPercent: number | null;
  guarantees: string[];
  defaultTierKey: TierKey;
  tiers: CheckoutTierOption[];
}

export interface PublicPaymentConfig {
  instapayAddress: string;
  instapayRecipient: string;
  vodafoneCashNumber: string;
  vodafoneCashDisplay: string;
  supportWhatsappNumber: string;
}

export interface CreatedOrderDto {
  orderCode: string;
  trackingToken: string;
  status: OrderStatus;
  planSlug: string;
  planName: string;
  tierKey: TierKey;
  tierLabel: string;
  durationDays: number;
  amountEgp: number;
  paymentMethod: PaymentMethod;
  customerEmail: string;
  customerWhatsappE164: string | null;
  createdAt: string;
}

export type OrderFieldErrors = Partial<
  Record<
    | "planSlug"
    | "tierKey"
    | "customerEmail"
    | "customerPhone"
    | "paymentMethod"
    | "receipt"
    | "restrictionsAccepted",
    string
  >
>;

export interface CreateOrderErrorResponse {
  error: string;
  code: string;
  fieldErrors?: OrderFieldErrors;
  currentAmountEgp?: number;
}
