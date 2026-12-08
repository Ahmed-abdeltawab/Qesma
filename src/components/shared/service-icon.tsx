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

    case "claude":
      glyph = (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <g fill="#D97757">
            <rect x="11.05" y="2" width="1.9" height="7.4" rx="0.95" />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(30 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(60 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(90 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(120 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(150 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(180 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(210 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(240 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(270 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(300 12 12)"
            />
            <rect
              x="11.05"
              y="2"
              width="1.9"
              height="7.4"
              rx="0.95"
              transform="rotate(330 12 12)"
            />
            <circle cx="12" cy="12" r="2.7" />
          </g>
        </svg>
      );
      break;

    case "chatgpt":
      glyph = (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .52 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.89Zm16.6 3.86-5.84-3.38 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.68a.79.79 0 0 0-.4-.67Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.8.8 0 0 0-.39.68v6.72Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z" />
        </svg>
      );
      break;

    case "cursor":
      glyph = (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2 20.66 7v10L12 22 3.34 17V7L12 2Z"
            fill="currentColor"
            opacity="0.16"
          />
          <path
            d="M12 2 20.66 7 12 12 3.34 7 12 2Z"
            fill="currentColor"
            opacity="0.45"
          />
          <path
            d="M12 12 20.66 7v10L12 22V12Z"
            fill="currentColor"
            opacity="0.72"
          />
          <path
            d="m12 12-8.66-5v10L12 22V12Z"
            fill="currentColor"
            opacity="0.28"
          />
          <path
            d="M19.8 7.5 12 12l-3.6-2.1 7.8-4.5 3.6 2.1Z"
            fill="currentColor"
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
