import Link from "next/link";
import { connection } from "next/server";
import { LogIn, User } from "lucide-react";
import { getVerifiedSupabaseUser } from "../session";

export async function AuthNavSlot() {
  await connection();
  const user = await getVerifiedSupabaseUser();

  if (user) {
    return (
      <Link
        href="/account"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-(--mint-ink) transition-opacity hover:opacity-85 md:px-3.5 md:text-sm"
      >
        <User className="size-3.5 shrink-0" aria-hidden="true" />
        <span>حسابي</span>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-(--ink-primary) transition-[background-color,border-color] duration-200 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:px-3.5 md:text-sm"
    >
      <LogIn className="size-3.5 shrink-0" aria-hidden="true" />
      <span>دخول</span>
    </Link>
  );
}

export function AuthNavFallback() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-11 w-[72px] animate-pulse rounded-full border border-(--border-subtle) bg-(--surface-subtle)"
    />
  );
}
