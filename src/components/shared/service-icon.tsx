import * as React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface ServiceIconProps {
  iconKey: string;
  className?: string;
}

export function ServiceIcon({ iconKey, className }: ServiceIconProps) {
  const uid = React.useId().replace(/:/g, "");
  const shahidGradId = `shahidGrad-${uid}`;

  let glyph: React.ReactNode;

  switch (iconKey) {
    case "youtube":
      glyph = (
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2C5.12 20 12 20 12 20s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58Z"
            fill="#FF0033"
          />
          <path d="M9.75 15.02V8.98L15.4 12l-5.65 3.02Z" fill="#FFFFFF" />
        </svg>
      );
      break;

    case "spotify":
      glyph = (
        <svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
          <path
            d="M16.9 10.6c-3-1.78-7.95-1.94-10.81-1.08a1 1 0 1 1-.58-1.91c3.28-1 8.74-.81 12.2 1.24a1 1 0 0 1-1.02 1.72l.21.03Z"
            fill="#FFFFFF"
          />
          <path
            d="M16.12 13.45a.84.84 0 0 1-1.15.28c-2.5-1.54-6.32-1.98-9.28-1.09a.84.84 0 0 1-.49-1.6c3.38-1.03 7.58-.53 10.45 1.24a.84.84 0 0 1 .47 1.17Z"
            fill="#FFFFFF"
          />
          <path
            d="M15.2 16.14a.7.7 0 0 1-.96.23c-2.18-1.33-4.93-1.63-8.17-.9a.7.7 0 1 1-.31-1.36c3.54-.8 6.58-.46 9.04 1.04a.7.7 0 0 1 .4.99Z"
            fill="#FFFFFF"
          />
        </svg>
      );
      break;

    case "google":
      glyph = (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M11.6 3.5a2.1 2.1 0 0 1 2.9-.12c.78.7.91 1.88.24 2.74L11.8 9.95v-3.5l-.2-2.95Z"
            fill="#EA4335"
          />
          <path
            d="M7.2 7.55 11.42 4a2.1 2.1 0 0 1 2.68 3.23l-4.22 3.54a2.1 2.1 0 0 1-2.68-3.22Z"
            fill="#EA4335"
          />
          <path
            d="M11.5 7.4a2.1 2.1 0 0 1 4.2 0v6.4a2.1 2.1 0 0 1-4.2 0V7.4Z"
            fill="#4285F4"
          />
          <path
            d="M11.5 13.4a2.1 2.1 0 0 1 4.2 0v5.1a2.1 2.1 0 0 1-4.2 0v-5.1Z"
            fill="#34A853"
          />
          <path
            d="M7.2 7.55a2.1 2.1 0 0 1 2.97.27l1.33 1.6v3.78l-4.03-2.69a2.1 2.1 0 0 1-.27-2.96Z"
            fill="#FBBC05"
          />
        </svg>
      );
      break;

    case "shahid":
      glyph = (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient
              id={shahidGradId}
              x1="2"
              y1="20"
              x2="22"
              y2="4"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#00D492" />
              <stop offset="55%" stopColor="#00B5D8" />
              <stop offset="100%" stopColor="#0088FF" />
            </linearGradient>
          </defs>
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5.5"
            fill={`url(#${shahidGradId})`}
          />
          <path
            d="M9.6 8.3c0-.72.78-1.16 1.4-.79l6.3 3.7a.91.91 0 0 1 0 1.58l-6.3 3.7a.91.91 0 0 1-1.4-.79V8.3Z"
            fill="#FFFFFF"
          />
        </svg>
      );
      break;

    default:
      glyph = <Sparkles className="size-5 text-(--qisma-accent)" aria-hidden="true" />;
      break;
  }

  return (
    <span
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-(--icon-tile-border) bg-(--surface-icon-tile) text-(--ink-primary) shadow-(--icon-tile-shadow)",
        className
      )}
    >
      {glyph}
    </span>
  );
}
