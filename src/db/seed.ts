import * as dotenv from "dotenv";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { createPgPool } from "./pool";
import * as schema from "./schema";
import { planTiers, plans, type PlanTrack, type TierKey } from "./schema";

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
  name: string;
  subtitle: string;
  badgeText: string | null;
  iconKey: string;
  officialMonthlyPriceEgp: number | null;
  guarantees: string[];
  sortOrder: number;
  tiers: SeedTier[];
}

const SEED_PLANS: SeedPlan[] = [
  {
    slug: "youtube-premium",
    track: "family",
    name: "YouTube Premium",
    subtitle: "مقعد عائلي خاص",
    badgeText: null,
    iconKey: "youtube",
    officialMonthlyPriceEgp: 180,
    guarantees: [
      "دعوة عائلية رسمية على إيميلك الشخصي",
      "مشاهدة بدون إعلانات + YouTube Music",
      "خصوصية كاملة بدون مشاركة كلمة المرور",
    ],
    sortOrder: 1,
    tiers: [
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر",
        durationDays: 30,
        priceEgp: 65,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 1,
      },
    ],
  },
  {
    slug: "spotify-premium",
    track: "family",
    name: "Spotify Premium",
    subtitle: "مقعد عائلي خاص",
    badgeText: null,
    iconKey: "spotify",
    officialMonthlyPriceEgp: 140,
    guarantees: [
      "دعوة رسمية لحسابك الشخصي على Spotify",
      "قوائمك وذوقك الموسيقي منفصل تماماً",
      "دفع محلي عبر إنستاباي أو فودافون كاش",
    ],
    sortOrder: 2,
    tiers: [
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر",
        durationDays: 30,
        priceEgp: 55,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 1,
      },
    ],
  },
  {
    slug: "google-one",
    track: "family",
    name: "Google One (2TB)",
    subtitle: "مساحة سحابية خاصة",
    badgeText: null,
    iconKey: "google",
    officialMonthlyPriceEgp: 350,
    guarantees: [
      "مساحتك وملفاتك وصورك معزولة بخصوصية كاملة",
      "تفعيل عبر دعوة Google Family الرسمية",
      "لا أحد يطّلع على ملفات Drive أو بريدك",
    ],
    sortOrder: 3,
    tiers: [
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر",
        durationDays: 30,
        priceEgp: 95,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 1,
      },
    ],
  },
  {
    slug: "shahid-vip",
    track: "family",
    name: "Shahid VIP",
    subtitle: "ملف مشاهدة مستقل",
    badgeText: null,
    iconKey: "shahid",
    officialMonthlyPriceEgp: 200,
    guarantees: [
      "مشاهدة بدقة عالية بدون إعلانات",
      "تفعيل سريع ودعم مباشر عبر واتساب",
      "تجديد شهري مرن بالجنيه المصري",
    ],
    sortOrder: 4,
    tiers: [
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر",
        durationDays: 30,
        priceEgp: 75,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 1,
      },
    ],
  },
  {
    slug: "claude-team",
    track: "ai",
    name: "Claude Team",
    subtitle: "مقعد رسمي خاص",
    badgeText: "بدون فيزا دولية",
    iconKey: "claude",
    officialMonthlyPriceEgp: null,
    guarantees: [
      "دعوة Workspace رسمية على إيميلك الشخصي",
      "حدود استخدام أعلى + خصوصية عدم التدريب على بياناتك",
      "دفع بالجنيه عبر إنستاباي أو فودافون كاش",
    ],
    sortOrder: 5,
    tiers: [
      {
        tierKey: "3d",
        label: "3 أيام",
        periodText: "/ إيجار 3 أيام",
        durationDays: 3,
        priceEgp: 240,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 1,
      },
      {
        tierKey: "7d",
        label: "7 أيام",
        periodText: "/ إيجار أسبوع",
        durationDays: 7,
        priceEgp: 450,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 2,
      },
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر كامل",
        durationDays: 30,
        priceEgp: 1450,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 3,
      },
    ],
  },
  {
    slug: "chatgpt-business",
    track: "ai",
    name: "ChatGPT Business",
    subtitle: "مساحة عمل معزولة",
    badgeText: "بدون فيزا دولية",
    iconKey: "chatgpt",
    officialMonthlyPriceEgp: null,
    guarantees: [
      "حساب Workspace رسمي بدون مشاركة محادثاتك",
      "استبعاد تلقائي لبياناتك من تدريب النماذج",
      "خيار إيجار مؤقت أو اشتراك شهري كامل",
    ],
    sortOrder: 6,
    tiers: [
      {
        tierKey: "3d",
        label: "3 أيام",
        periodText: "/ إيجار 3 أيام",
        durationDays: 3,
        priceEgp: 220,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 1,
      },
      {
        tierKey: "7d",
        label: "7 أيام",
        periodText: "/ إيجار أسبوع",
        durationDays: 7,
        priceEgp: 420,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 2,
      },
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر كامل",
        durationDays: 30,
        priceEgp: 1350,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 3,
      },
    ],
  },
  {
    slug: "cursor-teams",
    track: "ai",
    name: "Cursor Teams",
    subtitle: "محرر أكواد AI",
    badgeText: "بدون فيزا دولية",
    iconKey: "cursor",
    officialMonthlyPriceEgp: null,
    guarantees: [
      "تفعيل مقعد رسمي على إيميلك في Cursor Teams",
      "مثالي للمشاريع والـ Sprints بدون التزام شهري",
      "خصوصية الكود مفعّلة بالكامل",
    ],
    sortOrder: 7,
    tiers: [
      {
        tierKey: "3d",
        label: "3 أيام",
        periodText: "/ إيجار 3 أيام",
        durationDays: 3,
        priceEgp: 290,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 1,
      },
      {
        tierKey: "7d",
        label: "7 أيام",
        periodText: "/ إيجار أسبوع",
        durationDays: 7,
        priceEgp: 550,
        unitCostEgp: null,
        isDefault: true,
        sortOrder: 2,
      },
      {
        tierKey: "monthly",
        label: "شهري",
        periodText: "/ شهر كامل",
        durationDays: 30,
        priceEgp: 1850,
        unitCostEgp: null,
        isDefault: false,
        sortOrder: 3,
      },
    ],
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
