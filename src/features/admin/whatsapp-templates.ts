import type {
  AdminOrderListItem,
  AdminOwnerListingItem,
  AdminWaitlistItem,
} from "./types";

export type OrderWhatsAppTemplateKind =
  | "invite_sent"
  | "active"
  | "renewal_reminder"
  | "rejected"
  | "general";

function toWhatsAppDigits(e164: string): string {
  return e164.replace(/\D/g, "");
}

function formatArabicDate(isoString: string | null): string {
  if (!isoString) return "حسب مدة الباقة";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "حسب مدة الباقة";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function buildOrderWhatsAppUrl(
  kind: OrderWhatsAppTemplateKind,
  order: Pick<
    AdminOrderListItem,
    | "orderCode"
    | "trackingToken"
    | "planName"
    | "tierLabel"
    | "customerEmail"
    | "customerWhatsappE164"
    | "expiresAt"
    | "rejectionReason"
  >,
  siteUrl: string
): string {
  const digits = toWhatsAppDigits(order.customerWhatsappE164);
  const trackingUrl = `${siteUrl.replace(/\/$/, "")}/track/${order.trackingToken}`;

  let text = "";

  switch (kind) {
    case "invite_sent":
      text = [
        `أهلاً بك في قِسمة ✨`,
        `تم تأكيد التحويل وإرسال الدعوة الرسمية لطلبك رقم ${order.orderCode}`,
        `الباقة: ${order.planName} (${order.tierLabel})`,
        `الإيميل: ${order.customerEmail}`,
        ``,
        `يرجى فتح بريدك الإلكتروني (ومراجعة الرسائل غير المرغوبة إن لزم) لقبول الدعوة، ثم أخبرنا هنا لتفعيل عدّاد الاشتراك.`,
        `رابط متابعة الطلب: ${trackingUrl}`,
      ].join("\n");
      break;

    case "active":
      text = [
        `تم تفعيل اشتراكك بنجاح في قِسمة ✅`,
        `رقم الطلب: ${order.orderCode}`,
        `الباقة: ${order.planName} (${order.tierLabel})`,
        `تاريخ انتهاء الاشتراك: ${formatArabicDate(order.expiresAt)}`,
        ``,
        `يمكنك متابعة حالة اشتراكك في أي وقت من هنا:`,
        trackingUrl,
      ].join("\n");
      break;

    case "renewal_reminder":
      text = [
        `مرحباً من قِسمة 👋`,
        `تذكير لطيف بأن اشتراكك في ${order.planName} (${order.tierLabel}) - طلب ${order.orderCode} ينتهي بتاريخ ${formatArabicDate(order.expiresAt)}.`,
        `لو حابب تجدد الاشتراك بدون انقطاع، ابعتلنا هنا وسنساعدك فوراً.`,
      ].join("\n");
      break;

    case "rejected":
      text = [
        `مرحباً من قِسمة،`,
        `بخصوص طلبك رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}):`,
        order.rejectionReason
          ? `السبب: ${order.rejectionReason}.`
          : `لم نتمكن من تأكيد التحويل حتى الآن.`,
        `يرجى مراجعتنا هنا وإرسال صورة أوضح أو تفاصيل التحويل وسنراجع الطلب فوراً.`,
      ].join("\n");
      break;

    default:
      text = [
        `أهلاً بك من فريق قِسمة بخصوص طلبك رقم ${order.orderCode} (${order.planName} - ${order.tierLabel}).`,
        `رابط الطلب: ${trackingUrl}`,
      ].join("\n");
      break;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildWaitlistWhatsAppUrl(
  item: Pick<AdminWaitlistItem, "serviceName" | "availableSeats" | "whatsappE164">
): string {
  const digits = toWhatsAppDigits(item.whatsappE164);
  const text = [
    `أهلاً بك من فريق قِسمة 👋`,
    `شكراً لتسجيلك معنا بخصوص مشاركة باقة ${item.serviceName} (${item.availableSeats} مقاعد متاحة).`,
    `نتواصل معك بخصوص الانضمام لدفعة الملاك الأوائل في قِسمة، هل الوقت مناسب للتفاصيل؟`,
  ].join("\n");

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildOwnerListingWhatsAppUrl(
  item: Pick<
    AdminOwnerListingItem,
    "ownerDisplayName" | "planName" | "totalSeats" | "occupiedSeats" | "whatsappE164"
  >
): string {
  const digits = toWhatsAppDigits(item.whatsappE164);
  const text = [
    `أهلاً ${item.ownerDisplayName}، معاك فريق قِسمة 👋`,
    `بخصوص مجموعتك المعروضة لباقة ${item.planName} (${item.occupiedSeats}/${item.totalSeats} مقاعد مشغولة).`,
  ].join("\n");

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
