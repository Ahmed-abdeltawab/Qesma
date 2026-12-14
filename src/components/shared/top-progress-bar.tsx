"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export function TopProgressBar() {
  const pathname = usePathname();
  const barRef = React.useRef<HTMLDivElement | null>(null);
  const navigatingRef = React.useRef(false);
  const timersRef = React.useRef<number[]>([]);
  const rafRef = React.useRef<number | null>(null);
  const prevPathnameRef = React.useRef(pathname);

  const clearTimers = React.useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const updateScrollRatio = React.useCallback(() => {
    if (navigatingRef.current) return;
    const bar = barRef.current;
    if (!bar) return;

    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    if (maxScroll <= 24) {
      bar.style.opacity = "0";
      bar.style.transform = "scaleX(0)";
      return;
    }

    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    bar.style.transition = "opacity 180ms var(--ease-out)";
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    bar.style.opacity = ratio > 0.01 ? "1" : "0";
  }, []);

  React.useEffect(() => {
    const scheduleScrollUpdate = () => {
      if (navigatingRef.current) return;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateScrollRatio();
      });
    };

    updateScrollRatio();
    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollUpdate, { passive: true });

    const startRouteTrickle = () => {
      const bar = barRef.current;
      if (!bar) return;

      navigatingRef.current = true;
      clearTimers();

      bar.style.transition =
        "transform 260ms var(--ease-out), opacity 160ms var(--ease-out)";
      bar.style.opacity = "1";
      bar.style.transform = "scaleX(0.18)";

      const t1 = window.setTimeout(() => {
        if (!navigatingRef.current || !barRef.current) return;
        barRef.current.style.transform = "scaleX(0.55)";
      }, 140);

      const t2 = window.setTimeout(() => {
        if (!navigatingRef.current || !barRef.current) return;
        barRef.current.style.transition =
          "transform 800ms var(--ease-out), opacity 160ms var(--ease-out)";
        barRef.current.style.transform = "scaleX(0.82)";
      }, 420);

      const safety = window.setTimeout(() => {
        navigatingRef.current = false;
        updateScrollRatio();
      }, 5000);

      timersRef.current.push(t1, t2, safety);
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a");
      if (!anchor) return;
      if (anchor.hasAttribute("download") || anchor.target === "_blank") return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (nextUrl.pathname === window.location.pathname) return;

      startRouteTrickle();
    };

    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("scroll", scheduleScrollUpdate);
      window.removeEventListener("resize", scheduleScrollUpdate);
      document.removeEventListener("click", handleDocumentClick, true);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      clearTimers();
    };
  }, [clearTimers, updateScrollRatio]);

  React.useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    clearTimers();
    navigatingRef.current = false;

    const bar = barRef.current;
    if (!bar) return;

    bar.style.transition =
      "transform 200ms var(--ease-out), opacity 220ms var(--ease-out)";
    bar.style.opacity = "1";
    bar.style.transform = "scaleX(1)";

    const fadeTimer = window.setTimeout(() => {
      if (barRef.current) {
        barRef.current.style.opacity = "0";
      }
    }, 240);

    const settleTimer = window.setTimeout(() => {
      updateScrollRatio();
    }, 480);

    timersRef.current.push(fadeTimer, settleTimer);
  }, [clearTimers, pathname, updateScrollRatio]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-70 h-[2.5px] overflow-hidden"
    >
      <div
        ref={barRef}
        style={{ transform: "scaleX(0)", opacity: 0 }}
        className="h-full w-full origin-right bg-linear-to-l from-(--qisma-accent) via-(--accent-bright) to-(--mint-ink) shadow-[0_0_10px_var(--accent-bright)]"
      />
    </div>
  );
}
