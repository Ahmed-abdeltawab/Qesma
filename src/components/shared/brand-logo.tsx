import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoSize = "sm" | "md" | "lg";

interface BrandLogoProps {
  size?: BrandLogoSize;
  className?: string;
  priority?: boolean;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "w-[104px] md:w-[114px]",
  md: "w-[104px] sm:w-[120px] md:w-[132px]",
  lg: "w-[124px] md:w-[136px]",
};

export function BrandLogo({
  size = "md",
  className,
  priority = false,
}: BrandLogoProps) {
  const sharedClass = cn("h-auto", SIZE_CLASSES[size], className);

  return (
    <>
      <Image
        src="/brand-kit/Qisma-brand-kit/logo-ar-light.svg"
        alt="قِسمة"
        width={136}
        height={42}
        priority={priority}
        unoptimized
        className={cn("block dark:hidden", sharedClass)}
      />
      <Image
        src="/brand-kit/Qisma-brand-kit/logo-ar-dark.svg"
        alt="قِسمة"
        width={136}
        height={42}
        priority={priority}
        unoptimized
        className={cn("hidden dark:block", sharedClass)}
      />
    </>
  );
}
