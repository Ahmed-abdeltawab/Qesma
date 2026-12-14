"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResponsiveGlassSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  headerContent?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ResponsiveGlassSheet({
  open,
  onOpenChange,
  title,
  description,
  headerContent,
  children,
  className,
}: ResponsiveGlassSheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop
          className={cn(
            "fixed inset-0 z-50 bg-(--glass-scrim) backdrop-blur-[6px] transition-opacity duration-240 ease-(--ease-out)",
            "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
          )}
        />

        <DialogPrimitive.Popup
          className={cn(
            "qisma-glass-sheet qisma-scroll fixed z-60 overflow-y-auto overscroll-contain outline-none",
            // Mobile: slide-up bottom sheet
            "inset-x-0 bottom-0 max-h-[min(88dvh,660px)] rounded-t-(--qisma-radius-lg) px-5 pt-3 pb-[calc(24px+env(safe-area-inset-bottom,0px))]",
            // Desktop: centered glass dialog
            "md:inset-auto md:top-1/2 md:left-1/2 md:w-[min(500px,calc(100vw-48px))] md:max-h-[85dvh] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-(--qisma-radius-lg) md:p-6",
            // Open/close animations
            "duration-280 ease-(--ease-out) data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-8 md:data-open:slide-in-from-bottom-0 md:data-open:zoom-in-95",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom-8 md:data-closed:slide-out-to-bottom-0 md:data-closed:zoom-out-95",
            className
          )}
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-4 h-1 w-10 rounded-full bg-(--border-strong) md:hidden"
          />

          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {headerContent ? (
                <>
                  <DialogPrimitive.Title className="sr-only">
                    {title}
                  </DialogPrimitive.Title>
                  {description && (
                    <DialogPrimitive.Description className="sr-only">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                  {headerContent}
                </>
              ) : (
                <>
                  <DialogPrimitive.Title className="m-0 text-[1.125rem] font-bold text-(--ink-primary)">
                    {title}
                  </DialogPrimitive.Title>
                  {description && (
                    <DialogPrimitive.Description className="mt-1 mb-0 text-[0.84rem] text-(--ink-muted)">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                </>
              )}
            </div>

            <DialogPrimitive.Close
              aria-label="إغلاق"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) transition-colors hover:text-(--ink-primary)"
            >
              <X className="size-[18px]" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
