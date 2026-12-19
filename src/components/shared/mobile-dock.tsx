"use client";

import Link from "next/link";
import { Clock3, LayoutGrid, Plus, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FloatingNavRoute } from "./floating-nav";

interface MobileDockProps {
  activeRoute?: FloatingNavRoute;
}

export function MobileDock({ activeRoute = "home" }: MobileDockProps) {
  const itemBase =
    "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[0.7rem] transition-[background-color,color,border-color] duration-180 ease-(--ease-out)";
  const activeClasses =
    "border border-(--mint-border) bg-(--mint-soft) font-bold text-(--mint-ink)";
  const inactiveClasses =
    "font-medium text-(--ink-muted) hover:text-(--ink-primary)";

  const items: Array<{
    route: FloatingNavRoute;
    href: string;
    label: string;
    Icon: typeof LayoutGrid;
  }> = [
    { route: "plans", href: "/plans", label: "الباقات", Icon: LayoutGrid },
    { route: "share", href: "/share", label: "شارك", Icon: Plus },
    { route: "track", href: "/track", label: "تتبع", Icon: Clock3 },
    { route: "account", href: "/account", label: "حسابي", Icon: User },
  ];

  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-40 grid grid-cols-4 gap-1 rounded-full border border-(--glass-card-border) bg-(--glass-nav-scrolled-bg) p-[5px] shadow-[var(--glass-card-specular),var(--glass-nav-shadow-scrolled)] backdrop-blur-xl backdrop-saturate-180 md:hidden"
    >
      {items.map(({ route, href, label, Icon }) => {
        const isActive =
          activeRoute === route ||
          (activeRoute === "home" && route === "plans");
        return (
          <Link
            key={route}
            href={href}
            aria-current={activeRoute === route ? "page" : undefined}
            className={cn(
              itemBase,
              isActive ? activeClasses : inactiveClasses
            )}
          >
            <Icon className="size-[19px]" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
