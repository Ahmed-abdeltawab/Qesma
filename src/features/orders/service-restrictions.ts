export interface ServiceRestrictionConfig {
  title: string;
  bullets: string[];
  requireAcknowledgement: boolean;
  acknowledgementLabel?: string;
}

const GOOGLE_FAMILY_RESTRICTION: ServiceRestrictionConfig = {
  title: "شروط هامة قبل الانضمام لعائلة Google",
  bullets: [
    "لا تسمح Google بتبديل المجموعة العائلية إلا مرة واحدة كل 12 شهراً.",
    "يجب أن يكون بلد حساب Google الخاص بك (مصر) مطابقاً لبلد المالك.",
    "تأكد أن إيميلك غير منضم حالياً لأي مجموعة Google Family أخرى.",
  ],
  requireAcknowledgement: true,
  acknowledgementLabel:
    "أقرّ بأن حسابي يستوفي شروط Google Family وجاهز لاستقبال الدعوة",
};

const APPLE_FAMILY_RESTRICTION: ServiceRestrictionConfig = {
  title: "شروط هامة قبل الانضمام لعائلة Apple",
  bullets: [
    "يجب أن يكون حساب Apple ID مضبوطاً على متجر مصر (Egypt).",
    "لا تسمح Apple بتغيير مجموعة Family Sharing إلا مرة واحدة كل 12 شهراً.",
    "تأكد من مغادرة أي مجموعة Family Sharing أخرى قبل قبول الدعوة.",
  ],
  requireAcknowledgement: true,
  acknowledgementLabel:
    "أقرّ بأن حساب Apple ID الخاص بي يستوفي هذه الشروط وجاهز للدعوة",
};

const SPOTIFY_FAMILY_RESTRICTION: ServiceRestrictionConfig = {
  title: "شروط هامة قبل الانضمام لعائلة Spotify",
  bullets: [
    "يجب أن يكون بلد حساب Spotify الخاص بك (مصر) مطابقاً لبلد المالك.",
    "لا تسمح Spotify بتبديل خطة Family إلا مرة واحدة كل 12 شهراً.",
    "تأكد أن حسابك ليس ضمن باقة عائلية أخرى حالياً.",
  ],
  requireAcknowledgement: true,
  acknowledgementLabel:
    "أقرّ بأن حساب Spotify الخاص بي يستوفي هذه الشروط وجاهز للدعوة",
};

const RESTRICTIONS_BY_SLUG: Record<string, ServiceRestrictionConfig> = {
  "youtube-premium": GOOGLE_FAMILY_RESTRICTION,
  "google-one": GOOGLE_FAMILY_RESTRICTION,
  "apple-music": APPLE_FAMILY_RESTRICTION,
  "icloud-plus": APPLE_FAMILY_RESTRICTION,
  "apple-one": APPLE_FAMILY_RESTRICTION,
  "spotify-premium": SPOTIFY_FAMILY_RESTRICTION,
  "microsoft-365": {
    title: "تنبيه قبل استلام دعوة Microsoft 365",
    bullets: [
      "استخدم إيميل Microsoft شخصي (مثل @outlook.com أو حساب Microsoft مرتبط بإيميلك).",
      "تأكد أنه لا يوجد اشتراك Microsoft 365 عائلي نشط حالياً على نفس الحساب.",
    ],
    requireAcknowledgement: false,
  },
  "duolingo-super": {
    title: "تنبيه قبل استلام دعوة Duolingo",
    bullets: [
      "تأكد أن حسابك غير مشترك حالياً في باقة Duolingo Family أخرى.",
    ],
    requireAcknowledgement: false,
  },
  "anghami-plus": {
    title: "تنبيه قبل استلام دعوة Anghami Plus",
    bullets: [
      "تأكد أن حسابك غير منضم حالياً لباقة عائلية أخرى على Anghami.",
    ],
    requireAcknowledgement: false,
  },
};

export function getServiceRestrictionsForPlan(
  planSlug: string
): ServiceRestrictionConfig | null {
  return RESTRICTIONS_BY_SLUG[planSlug] ?? null;
}
