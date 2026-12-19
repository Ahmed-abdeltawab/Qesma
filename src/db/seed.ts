import * as dotenv from "dotenv";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { createPgPool } from "./pool";
import * as schema from "./schema";
import {
  planTiers,
  plans,
  type PlanCategory,
  type PlanTrack,
  type TierKey,
} from "./schema";

dotenv.config({ path: ".env.local" });

interface SeedTier {
  tierKey: TierKey;
  label: string;
  periodText: string;
  durationDays: number;
  priceEgp: number;
  unitCostEgp: number | null;
  isDefault: boolean;
  sortOrder: number;
}

interface SeedPlan {
  slug: string;
  track: PlanTrack;
  category: PlanCategory;
  maxShareableSeats: number;
  ownerPayoutPerSeatEgp: number;
  name: string;
  subtitle: string;
  badgeText: string | null;
  iconKey: string;
  officialMonthlyPriceEgp: number | null;
  guarantees: string[];
  sortOrder: number;
  tiers: SeedTier[];
}

function monthlyTier(priceEgp: number): SeedTier[] {
  return [
    {
      tierKey: "monthly",
      label: "شهري",
      periodText: "/ شهر",
      durationDays: 30,
      priceEgp,
      unitCostEgp: null,
      isDefault: true,
      sortOrder: 1,
    },
  ];
}

const SEED_PLANS: SeedPlan[] = [
  // Streaming — فيديو وترفيه
  {
    slug: "youtube-premium",
    track: "family",
    category: "streaming",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 50,
    name: "YouTube Premium",
    subtitle: "فيديو بدون إعلانات + Music",
    badgeText: null,
    iconKey: "youtube",
    officialMonthlyPriceEgp: 180,
    guarantees: [
      "دعوة رسمية على إيميلك الشخصي",
      "خصوصية كاملة بدون كلمة مرور",
    ],
    sortOrder: 1,
    tiers: monthlyTier(65),
  },
  {
    slug: "shahid-vip",
    track: "family",
    category: "streaming",
    maxShareableSeats: 3,
    ownerPayoutPerSeatEgp: 60,
    name: "Shahid VIP",
    subtitle: "ملف مشاهدة مستقل",
    badgeText: null,
    iconKey: "shahid",
    officialMonthlyPriceEgp: 200,
    guarantees: [
      "مشاهدة عالية الدقة بدون إعلانات",
      "تفعيل سريع ودعم عبر واتساب",
    ],
    sortOrder: 2,
    tiers: monthlyTier(75),
  },
  {
    slug: "netflix",
    track: "family",
    category: "streaming",
    maxShareableSeats: 3,
    ownerPayoutPerSeatEgp: 90,
    name: "Netflix Premium",
    subtitle: "ملف خاص بجودة 4K",
    badgeText: null,
    iconKey: "netflix",
    officialMonthlyPriceEgp: 340,
    guarantees: [
      "ملف مشاهدة خاص بك برمز PIN",
      "دفع محلي شهري بدون بطاقة دولية",
    ],
    sortOrder: 3,
    tiers: monthlyTier(110),
  },
  {
    slug: "disney-plus",
    track: "family",
    category: "streaming",
    maxShareableSeats: 3,
    ownerPayoutPerSeatEgp: 48,
    name: "Disney+",
    subtitle: "ملف مستقل بدقة 4K",
    badgeText: null,
    iconKey: "disney",
    officialMonthlyPriceEgp: 190,
    guarantees: [
      "ملف شخصي منفصل عن باقي المشتركين",
      "دفع شهري مرن بالجنيه المصري",
    ],
    sortOrder: 4,
    tiers: monthlyTier(60),
  },

  // Music — موسيقى
  {
    slug: "spotify-premium",
    track: "family",
    category: "music",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 42,
    name: "Spotify Family",
    subtitle: "حسابك الشخصي بدون إعلانات",
    badgeText: null,
    iconKey: "spotify",
    officialMonthlyPriceEgp: 140,
    guarantees: [
      "دعوة رسمية لحسابك الشخصي",
      "قوائمك الموسيقية منفصلة تماماً",
    ],
    sortOrder: 5,
    tiers: monthlyTier(55),
  },
  {
    slug: "apple-music",
    track: "family",
    category: "music",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 38,
    name: "Apple Music Family",
    subtitle: "مقعد مستقل عبر Family Sharing",
    badgeText: null,
    iconKey: "apple-music",
    officialMonthlyPriceEgp: 130,
    guarantees: [
      "انضمام عبر حساب Apple الشخصي",
      "خصوصية كاملة بدون كلمة مرور",
    ],
    sortOrder: 6,
    tiers: monthlyTier(50),
  },
  {
    slug: "anghami-plus",
    track: "family",
    category: "music",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 35,
    name: "Anghami Plus Family",
    subtitle: "استماع بلا حدود وبدون إعلانات",
    badgeText: null,
    iconKey: "anghami",
    officialMonthlyPriceEgp: 120,
    guarantees: [
      "حساب ومكتبة أغاني منفصلة تماماً",
      "تفعيل سريع بدعوة عائلية رسمية",
    ],
    sortOrder: 7,
    tiers: monthlyTier(45),
  },

  // Cloud — تخزين وسحابة
  {
    slug: "google-one",
    track: "family",
    category: "cloud",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 75,
    name: "Google One (2TB)",
    subtitle: "مساحة سحابية معزولة",
    badgeText: null,
    iconKey: "google",
    officialMonthlyPriceEgp: 350,
    guarantees: [
      "ملفاتك وصورك معزولة بخصوصية كاملة",
      "دعوة Google Family الرسمية",
    ],
    sortOrder: 8,
    tiers: monthlyTier(95),
  },
  {
    slug: "icloud-plus",
    track: "family",
    category: "cloud",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 80,
    name: "iCloud+ (2TB)",
    subtitle: "نسخ احتياطي خاص على Apple",
    badgeText: null,
    iconKey: "icloud",
    officialMonthlyPriceEgp: 360,
    guarantees: [
      "بياناتك وصورك خاصة بحسابك فقط",
      "دعوة رسمية عبر Apple Family",
    ],
    sortOrder: 9,
    tiers: monthlyTier(100),
  },

  // Productivity — إنتاجية وتطبيقات
  {
    slug: "microsoft-365",
    track: "family",
    category: "productivity",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 68,
    name: "Microsoft 365 Family",
    subtitle: "تطبيقات Office + 1TB OneDrive",
    badgeText: null,
    iconKey: "microsoft",
    officialMonthlyPriceEgp: 300,
    guarantees: [
      "دعوة رسمية على إيميلك الشخصي",
      "1TB مساحة خاصة منفصلة تماماً",
    ],
    sortOrder: 10,
    tiers: monthlyTier(85),
  },
  {
    slug: "apple-one",
    track: "family",
    category: "productivity",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 105,
    name: "Apple One Family",
    subtitle: "Music + TV+ + Arcade + iCloud",
    badgeText: null,
    iconKey: "apple",
    officialMonthlyPriceEgp: 420,
    guarantees: [
      "4 خدمات Apple في باقة واحدة",
      "انضمام رسمي بحسابك الشخصي",
    ],
    sortOrder: 11,
    tiers: monthlyTier(130),
  },
  {
    slug: "duolingo-super",
    track: "family",
    category: "productivity",
    maxShareableSeats: 5,
    ownerPayoutPerSeatEgp: 42,
    name: "Duolingo Super Family",
    subtitle: "تعلم لغات بدون إعلانات",
    badgeText: null,
    iconKey: "duolingo",
    officialMonthlyPriceEgp: 170,
    guarantees: [
      "تقدّمك ونقاطك على حسابك الشخصي",
      "قلوب غير محدودة بدون إعلانات",
    ],
    sortOrder: 12,
    tiers: monthlyTier(55),
  },
];

async function main() {
  const connectionUrl =
    process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error("DATABASE_URL_DIRECT or DATABASE_URL must be set");
  }

  const pool = createPgPool(connectionUrl, process.env.SUPABASE_CA_CERT);
  const db = drizzle(pool, { schema });

  try {
    await db.transaction(async (tx) => {
      for (const seedPlan of SEED_PLANS) {
        const [upsertedPlan] = await tx
          .insert(plans)
          .values({
            slug: seedPlan.slug,
            track: seedPlan.track,
            category: seedPlan.category,
            maxShareableSeats: seedPlan.maxShareableSeats,
            ownerPayoutPerSeatEgp: seedPlan.ownerPayoutPerSeatEgp,
            name: seedPlan.name,
            subtitle: seedPlan.subtitle,
            badgeText: seedPlan.badgeText,
            iconKey: seedPlan.iconKey,
            officialMonthlyPriceEgp: seedPlan.officialMonthlyPriceEgp,
            guarantees: seedPlan.guarantees,
            isActive: true,
            sortOrder: seedPlan.sortOrder,
          })
          .onConflictDoUpdate({
            target: plans.slug,
            set: {
              track: seedPlan.track,
              category: seedPlan.category,
              maxShareableSeats: seedPlan.maxShareableSeats,
              ownerPayoutPerSeatEgp: seedPlan.ownerPayoutPerSeatEgp,
              name: seedPlan.name,
              subtitle: seedPlan.subtitle,
              badgeText: seedPlan.badgeText,
              iconKey: seedPlan.iconKey,
              officialMonthlyPriceEgp: seedPlan.officialMonthlyPriceEgp,
              guarantees: seedPlan.guarantees,
              isActive: true,
              sortOrder: seedPlan.sortOrder,
              updatedAt: sql`now()`,
            },
          })
          .returning({ id: plans.id });

        // Reset defaults on existing tiers before upserting to preserve the partial unique index.
        await tx
          .update(planTiers)
          .set({ isDefault: false })
          .where(eq(planTiers.planId, upsertedPlan.id));

        for (const tier of seedPlan.tiers) {
          await tx
            .insert(planTiers)
            .values({
              planId: upsertedPlan.id,
              tierKey: tier.tierKey,
              label: tier.label,
              periodText: tier.periodText,
              durationDays: tier.durationDays,
              priceEgp: tier.priceEgp,
              unitCostEgp: tier.unitCostEgp,
              isDefault: tier.isDefault,
              isActive: true,
              sortOrder: tier.sortOrder,
            })
            .onConflictDoUpdate({
              target: [planTiers.planId, planTiers.tierKey],
              set: {
                label: tier.label,
                periodText: tier.periodText,
                durationDays: tier.durationDays,
                priceEgp: tier.priceEgp,
                unitCostEgp: tier.unitCostEgp,
                isDefault: tier.isDefault,
                isActive: true,
                sortOrder: tier.sortOrder,
              },
            });
        }
      }
    });

    const [{ count: planCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(plans);
    const [{ count: tierCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(planTiers);

    console.log(
      `Seed complete: ${planCount} plans, ${tierCount} plan_tiers in database.`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
