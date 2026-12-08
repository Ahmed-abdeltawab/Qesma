"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  const handleToggle = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="تبديل الوضع الليلي والنهاري"
      className="inline-flex size-11 md:size-10 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary) transition-[transform,border-color,background-color] duration-180 ease-(--ease-out) hover:border-(--border-strong) active:scale-95"
    >
      <Moon className="size-[18px] dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-[18px] dark:block" aria-hidden="true" />
    </button>
  );
}
