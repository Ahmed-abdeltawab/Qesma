import { Briefcase, Cloud, Music, Tv } from "lucide-react";
import type { PlanCategory } from "@/db/schema";

interface CategoryIconProps {
  category: PlanCategory;
  className?: string;
}

export function CategoryIcon({
  category,
  className = "size-4",
}: CategoryIconProps) {
  switch (category) {
    case "streaming":
      return <Tv className={className} aria-hidden="true" />;
    case "music":
      return <Music className={className} aria-hidden="true" />;
    case "cloud":
      return <Cloud className={className} aria-hidden="true" />;
    case "productivity":
      return <Briefcase className={className} aria-hidden="true" />;
  }
}
