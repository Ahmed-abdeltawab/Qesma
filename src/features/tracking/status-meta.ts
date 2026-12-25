import type { OrderStatus } from "@/db/schema";
import type { TrackedOrderDetailDto, TrackingStatusTone } from "./types";

export interface TrackingStatusMetaItem {
  label: string;
  headline: string;
  guidance: string;
  timelineLabel: string;
  tone: TrackingStatusTone;
}

export const TRACKING_STATUS_META: Record<
  OrderStatus,
  TrackingStatusMetaItem
> = {
  pending_review: {
    label: "قيد المراجعة",
    headline: "طلبك قيد المراجعة الآن",
    guidance:
      "فريق قِسمة بيراجع إيصال التحويل حالياً (عادةً خلال 15 – 30 دقيقة)، وهنبعتلك الدعوة الرسمية فور التأكيد.",
    timelineLabel: "تم استلام الطلب وإيصال التحويل",
    tone: "pending",
  },
  payment_verified: {
    label: "تم تأكيد التحويل",
    headline: "تم تأكيد التحويل بنجاح",
    guidance:
      "تمت مطابقة التحويل البنكي/المحفظة، وجاري حالياً تجهيز وإرسال الدعوة الرسمية إلى إيميلك الشخصي.",
    timelineLabel: "تم التحقق من وصول التحويل",
    tone: "info",
  },
  invite_sent: {
    label: "تم إرسال الدعوة",
    headline: "الدعوة الرسمية في بريدك الإلكتروني",
    guidance:
      "افتح إيميلك الشخصي (ومجلد Spam أو Promotions إن لزم) واقبل الدعوة الرسمية، ثم اضغط زر «تأكيد استلام الدعوة» بالأسفل لبدء اشتراكك وضمان الـ 30 يوماً (سيتم التفعيل تلقائياً بعد 48 ساعة في حال عدم الرد).",
    timelineLabel: "تم إرسال الدعوة الرسمية إلى إيميلك",
    tone: "info",
  },
  active: {
    label: "نشط",
    headline: "اشتراكك نشط ومفعّل",
    guidance:
      "اشتراكك يعمل الآن بشكل طبيعي. يمكنك متابعة المدة المتبقية والتجديد في أي وقت قبل الانتهاء.",
    timelineLabel: "تم تفعيل الاشتراك بنجاح",
    tone: "active",
  },
  rejected: {
    label: "مرفوض",
    headline: "تعذر إتمام الطلب",
    guidance:
      "يرجى مراجعة سبب الرفض أدناه والتواصل معنا عبر واتساب لإرسال إيصال أوضح أو استكمال المراجعة فوراً.",
    timelineLabel: "تم رفض الطلب بعد المراجعة",
    tone: "danger",
  },
  cancelled: {
    label: "ملغي",
    headline: "تم إلغاء الطلب",
    guidance:
      "تم إلغاء هذا الطلب. إذا كان لديك أي استفسار أو ترغب في بدء اشتراك جديد، تواصل معنا عبر واتساب.",
    timelineLabel: "تم إلغاء الطلب",
    tone: "muted",
  },
};

export const EXPIRED_STATUS_META: TrackingStatusMetaItem = {
  label: "منتهي",
  headline: "انتهت مدة اشتراكك",
  guidance:
    "يمكنك تجديد نفس الباقة بسهولة الآن لاستعادة اشتراكك بدون فقدان بياناتك.",
  timelineLabel: "انتهت مدة الاشتراك",
  tone: "danger",
};

export function formatArabicDate(isoString: string | null): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatArabicDateTime(isoString: string | null): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function buildCustomerWhatsAppUrl(
  order: Pick<
    TrackedOrderDetailDto,
    "orderCode" | "planName" | "tierLabel" | "status" | "isExpired" | "isExpiringSoon"
  >,
  supportWhatsappNumber: string
): string {
  let text = "";

  if (order.status === "invite_sent") {
    text = `مرحباً قِسمة، قبلت الدعوة الرسمية لطلب رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}). برجاء تفعيل الاشتراك.`;
  } else if (order.status === "active" && (order.isExpired || order.isExpiringSoon)) {
    text = `مرحباً قِسمة، أرغب في تجديد اشتراك ${order.planName} (${order.tierLabel}) الخاص بطلب رقم ${order.orderCode}.`;
  } else if (order.status === "rejected") {
    text = `مرحباً قِسمة، أحتاج مساعدة بخصوص طلب رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}) المرفوض.`;
  } else if (order.status === "active") {
    text = `مرحباً قِسمة، عندي استفسار بخصوص اشتراكي النشط رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}).`;
  } else if (order.status === "cancelled") {
    text = `مرحباً قِسمة، عندي استفسار بخصوص الطلب الملغي رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}).`;
  } else {
    text = `مرحباً قِسمة، أتابع حالة طلبي رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}).`;
  }

  return `https://wa.me/${supportWhatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function buildForgotCodeWhatsAppUrl(
  supportWhatsappNumber: string
): string {
  const text =
    "مرحباً قِسمة، فقدت رقم طلبي وأحتاج رابط التتبع الخاص باشتراكي.";
  return `https://wa.me/${supportWhatsappNumber}?text=${encodeURIComponent(text)}`;
}
