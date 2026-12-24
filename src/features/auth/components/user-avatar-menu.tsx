"use client";

import * as React from "react";
import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { LogOut, User, Wallet } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { logoutAction } from "../actions";

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;
const TOKEN_SPLIT_REGEX = /[\s._\-+]+/;
const ALNUM_CHAR_REGEX = /[\p{L}\p{N}]/u;

export function getUserAvatarInitials(
  fullName: string,
  email: string
): { text: string; isLatin: boolean } {
  const trimmedName = fullName.trim();
  const candidate = trimmedName || email.split("@")[0]?.trim() || "";
  const tokens = candidate
    .split(TOKEN_SPLIT_REGEX)
    .filter((token) => ALNUM_CHAR_REGEX.test(token));

  if (tokens.length === 0) {
    return { text: "Q", isLatin: true };
  }

  if (ARABIC_CHAR_REGEX.test(candidate)) {
    const first = tokens[0]?.match(ALNUM_CHAR_REGEX)?.[0] ?? "";
    const second = tokens[1]?.match(ALNUM_CHAR_REGEX)?.[0] ?? "";
    if (first && second) {
      return { text: `${first} ${second}`, isLatin: false };
    }
    return { text: first || "ق", isLatin: false };
  }

  if (tokens.length >= 2) {
    const first = tokens[0]?.match(ALNUM_CHAR_REGEX)?.[0] ?? "";
    const second = tokens[1]?.match(ALNUM_CHAR_REGEX)?.[0] ?? "";
    const combined = `${first}${second}`.toUpperCase();
    return { text: combined || "Q", isLatin: true };
  }

  const singleChars = Array.from(tokens[0]).filter((ch) =>
    ALNUM_CHAR_REGEX.test(ch)
  );
  const text = singleChars.slice(0, 2).join("").toUpperCase();
  return { text: text || "Q", isLatin: true };
}

interface UserAvatarMenuProps {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  isActive?: boolean;
}

export function UserAvatarMenu({
  fullName,
  email,
  avatarUrl,
  isActive = false,
}: UserAvatarMenuProps) {
  const [isSigningOut, startSignOut] = React.useTransition();
  const initials = React.useMemo(
    () => getUserAvatarInitials(fullName, email),
    [fullName, email]
  );

  const fallbackClassName = cn(
    "bg-transparent font-bold text-(--mint-ink)",
    initials.isLatin
      ? "font-[family-name:var(--font-num)] text-[0.8125rem] tracking-[0.03em]"
      : "text-[0.78rem]"
  );

  const handleSignOut = () => {
    startSignOut(async () => {
      await logoutAction();
    });
  };

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={`قائمة حساب ${fullName}`}
        title={fullName}
        className={cn(
          "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border p-0.5 transition-[transform,border-color,box-shadow] duration-180 ease-(--ease-out) active:scale-95 md:size-10",
          isActive
            ? "border-(--qisma-accent) bg-(--mint-soft) shadow-[0_0_0_3px_var(--mint-soft)]"
            : "border-(--mint-border) bg-(--mint-soft) hover:border-(--qisma-accent) hover:shadow-[0_0_0_3px_var(--mint-soft)] data-[popup-open]:border-(--qisma-accent) data-[popup-open]:shadow-[0_0_0_3px_var(--mint-soft)]"
        )}
      >
        <Avatar className="size-full after:border-transparent">
          {avatarUrl ? (
            <AvatarImage
              src={avatarUrl}
              alt={fullName}
              referrerPolicy="no-referrer"
            />
          ) : null}
          <AvatarFallback
            dir={initials.isLatin ? "ltr" : undefined}
            className={fallbackClassName}
          >
            {initials.text}
          </AvatarFallback>
        </Avatar>
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={10}
          className="z-50"
        >
          <Menu.Popup
            dir="rtl"
            className="min-w-[236px] max-w-[276px] origin-(--transform-origin) rounded-(--qisma-radius-md) border border-(--glass-card-border) bg-(--glass-sheet-bg) p-1.5 text-(--ink-primary) shadow-[var(--glass-card-specular),var(--glass-nav-shadow-scrolled)] backdrop-blur-2xl backdrop-saturate-180 outline-none transition-[transform,opacity] duration-160 ease-(--ease-out) data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 motion-reduce:transition-none"
          >
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <Avatar className="size-9 shrink-0 border border-(--mint-border) bg-(--mint-soft) after:border-transparent">
                {avatarUrl ? (
                  <AvatarImage
                    src={avatarUrl}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <AvatarFallback
                  dir={initials.isLatin ? "ltr" : undefined}
                  className={fallbackClassName}
                >
                  {initials.text}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-sm font-semibold text-(--ink-primary)">
                  {fullName}
                </p>
                <p className="m-0 truncate text-xs text-(--ink-muted)">
                  <span
                    dir="ltr"
                    className="font-[family-name:var(--font-num)]"
                  >
                    {email}
                  </span>
                </p>
              </div>
            </div>

            <Menu.Separator className="my-1.5 h-px bg-(--border-subtle)" />

            <Menu.LinkItem
              closeOnClick
              render={<Link href="/account" />}
              className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-(--qisma-radius-sm) px-2.5 text-sm font-medium text-(--ink-primary) outline-none transition-colors data-[highlighted]:bg-(--mint-soft) data-[highlighted]:text-(--mint-ink)"
            >
              <User className="size-4 shrink-0" aria-hidden="true" />
              <span>حسابي واشتراكاتي</span>
            </Menu.LinkItem>

            <Menu.LinkItem
              closeOnClick
              render={<Link href="/account?tab=owner" />}
              className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-(--qisma-radius-sm) px-2.5 text-sm font-medium text-(--ink-primary) outline-none transition-colors data-[highlighted]:bg-(--mint-soft) data-[highlighted]:text-(--mint-ink)"
            >
              <Wallet className="size-4 shrink-0" aria-hidden="true" />
              <span>باقاتي كمالك</span>
            </Menu.LinkItem>

            <Menu.Separator className="my-1.5 h-px bg-(--border-subtle)" />

            <Menu.Item
              disabled={isSigningOut}
              closeOnClick={false}
              onClick={handleSignOut}
              className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-(--qisma-radius-sm) px-2.5 text-sm font-medium text-(--ink-secondary) outline-none transition-colors data-[highlighted]:bg-(--danger-bg) data-[highlighted]:text-(--danger-ink) data-[disabled]:opacity-60"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              <span>{isSigningOut ? "جاري الخروج..." : "تسجيل الخروج"}</span>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
