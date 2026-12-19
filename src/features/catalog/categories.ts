import type { PlanCategory } from "@/db/schema";

export interface PlanCategoryMeta {
  key: PlanCategory;
  label: string;
  shortLabel: string;
}

export const PLAN_CATEGORY_META: Record<PlanCategory, PlanCategoryMeta> = {
  streaming: {
    key: "streaming",
    label: "فيديو وترفيه",
    shortLabel: "فيديو",
  },
  music: {
    key: "music",
    label: "موسيقى",
    shortLabel: "موسيقى",
  },
  cloud: {
    key: "cloud",
    label: "تخزين وسحابة",
    shortLabel: "سحابة",
  },
  productivity: {
    key: "productivity",
    label: "إنتاجية وتطبيقات",
    shortLabel: "إنتاجية",
  },
};

export const PLAN_CATEGORY_LIST: PlanCategoryMeta[] = [
  PLAN_CATEGORY_META.streaming,
  PLAN_CATEGORY_META.music,
  PLAN_CATEGORY_META.cloud,
  PLAN_CATEGORY_META.productivity,
];

export function isPlanCategory(value: string | undefined): value is PlanCategory {
  return (
    value === "streaming" ||
    value === "music" ||
    value === "cloud" ||
    value === "productivity"
  );
}
