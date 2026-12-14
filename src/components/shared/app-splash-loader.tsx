"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

const SPLASH_STORAGE_KEY = "qisma_splash_v2";

const SPLASH_MESSAGES = [
  "بنقسّم عليك التكلفة… ونسيبلك الاشتراك كامل",
  "بنجهّزلك باقاتك الرسمية بالجنيه المصري…",
  "كل حاجة جاهزة — أهلاً بيك في قِسمة",
] as const;

type SplashPhase = "enter" | "exiting" | "gone";

export function AppSplashLoader() {
  const [phase, setPhase] = React.useState<SplashPhase>("enter");
  const [step, setStep] = React.useState<0 | 1 | 2>(0);
  const timersRef = React.useRef<number[]>([]);
  const dismissedRef = React.useRef(false);

  const clearScheduledTimers = React.useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const markSeen = React.useCallback(() => {
    try {
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const startExit = React.useCallback(
    (exitDurationMs: number) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      clearScheduledTimers();
      markSeen();
      document.documentElement.setAttribute("data-qisma-splash", "exiting");
      setPhase("exiting");

      const hideTimer = window.setTimeout(() => {
        document.documentElement.setAttribute("data-qisma-splash", "done");
        setPhase("gone");
      }, exitDurationMs);
      timersRef.current.push(hideTimer);
    },
    [clearScheduledTimers, markSeen]
  );

  const dismissNow = React.useCallback(() => {
    startExit(300);
  }, [startExit]);

  React.useEffect(() => {
    const splashState =
      document.documentElement.getAttribute("data-qisma-splash");

    if (splashState !== "active") {
      const skipTimer = window.setTimeout(() => {
        setPhase("gone");
      }, 0);
      timersRef.current.push(skipTimer);
      return () => clearScheduledTimers();
    }

    let minTimeElapsed = false;
    let pageLoaded = document.readyState === "complete";

    const tryStartExit = () => {
      if (minTimeElapsed && pageLoaded) {
        startExit(450);
      }
    };

    const handleLoad = () => {
      pageLoaded = true;
      tryStartExit();
    };

    if (!pageLoaded) {
      window.addEventListener("load", handleLoad, { once: true });
    }

    const beat1Timer = window.setTimeout(() => {
      setStep(1);
    }, 950);

    const beat2Timer = window.setTimeout(() => {
      setStep(2);
    }, 1950);

    const minTimer = window.setTimeout(() => {
      minTimeElapsed = true;
      tryStartExit();
    }, 2800);

    const maxWaitTimer = window.setTimeout(() => {
      pageLoaded = true;
      minTimeElapsed = true;
      tryStartExit();
    }, 6000);

    timersRef.current.push(beat1Timer, beat2Timer, minTimer, maxWaitTimer);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissNow();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("load", handleLoad);
      window.removeEventListener("keydown", handleKeyDown);
      clearScheduledTimers();
    };
  }, [clearScheduledTimers, dismissNow, startExit]);

  if (phase === "gone") {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جارٍ تجهيز قِسمة"
      data-state={phase}
      onClick={dismissNow}
      style={{ position: "fixed", inset: 0, zIndex: 9999 }}
      className="qisma-splash-overlay fixed inset-0 z-[9999] flex h-dvh w-screen items-center justify-center overflow-hidden select-none"
    >
      <div className="relative z-10 flex max-w-md flex-col items-center text-center">
        {/* Luminous Split-Q Glass Medallion */}
        <div className="relative mb-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="qisma-splash-halo pointer-events-none absolute -inset-8 rounded-full blur-xl"
          />
          <div className="qisma-glass-featured qisma-splash-medallion relative flex size-28 items-center justify-center rounded-[32px]">
            <svg
              viewBox="-70 -70 140 140"
              className="size-16"
              aria-hidden="true"
            >
              <g
                fill="none"
                strokeWidth="20"
                strokeLinecap="round"
                transform="scale(0.83)"
              >
                <path
                  className="qisma-splash-arc-1"
                  stroke="var(--ink-primary)"
                  d="M-45.3154 21.1309 A50 50 0 0 1 21.1309 -45.3154"
                />
                <path
                  className="qisma-splash-arc-2"
                  stroke="var(--accent-bright)"
                  d="M45.3154 -21.1309 A50 50 0 0 1 -21.1309 45.3154 M17 17 L49 49"
                />
              </g>
            </svg>
          </div>
        </div>

        {/* Brand Wordmark & Signature Tagline */}
        <div
          className="qisma-splash-rise flex flex-col items-center"
          style={{ animationDelay: "100ms" }}
        >
          <BrandLogo size="lg" priority className="mb-3" />
          <p className="text-[1.2rem] font-bold tracking-tight text-(--ink-primary) sm:text-[1.35rem]">
            اشتراك كامل. سعر مقسوم.
          </p>
        </div>

        {/* Creative 3-Beat Status Pill */}
        <div
          className="qisma-glass-recessed qisma-splash-rise mt-5 inline-flex min-h-11 items-center gap-2.5 rounded-full px-5 py-2.5"
          style={{ animationDelay: "180ms" }}
        >
          {step === 2 ? (
            <CheckCircle2
              aria-hidden="true"
              className="size-4 shrink-0 text-(--accent-bright)"
            />
          ) : (
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_10px_var(--accent-bright)]"
            />
          )}
          <span
            key={step}
            className="qisma-splash-rise text-[0.9rem] font-medium text-(--ink-secondary)"
          >
            {SPLASH_MESSAGES[step]}
          </span>
        </div>

        {/* RTL Progress Track */}
        <div
          aria-hidden="true"
          className="mt-6 h-1.5 w-56 overflow-hidden rounded-full bg-(--surface-rail)"
        >
          <div className="qisma-splash-progress-fill h-full w-full rounded-full bg-linear-to-l from-(--qisma-accent) to-(--accent-bright)" />
        </div>

        {/* Subtle Trust Line & Skip Hint */}
        <div
          className="qisma-splash-rise mt-5 flex flex-col items-center gap-1.5"
          style={{ animationDelay: "260ms" }}
        >
          <p className="text-[0.8rem] font-medium text-(--ink-muted)">
            إنستاباي • فودافون كاش • دعوة رسمية بدون باسورد
          </p>
          <p className="text-[0.74rem] text-(--ink-faint)">
            اضغط في أي مكان للتخطي
          </p>
        </div>
      </div>
    </div>
  );
}
