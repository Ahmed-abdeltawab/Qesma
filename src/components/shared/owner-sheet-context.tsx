"use client";

import * as React from "react";

export interface OwnerSheetContextValue {
  open: boolean;
  openSheet: () => void;
  closeSheet: () => void;
  setOpen: (open: boolean) => void;
}

const OwnerSheetContext = React.createContext<OwnerSheetContextValue | null>(
  null
);

export function OwnerSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);

  const openSheet = React.useCallback(() => {
    setOpen(true);
  }, []);

  const closeSheet = React.useCallback(() => {
    setOpen(false);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("owner") !== "1") {
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        const currentUrl = new URL(window.location.href);
        if (currentUrl.searchParams.get("owner") === "1") {
          setOpen(true);
          currentUrl.searchParams.delete("owner");
          const nextUrl = `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`;
          window.history.replaceState(window.history.state, "", nextUrl);
        }
      } catch {
        // Ignore URL or History API errors in restricted browser contexts
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const value = React.useMemo<OwnerSheetContextValue>(
    () => ({
      open,
      openSheet,
      closeSheet,
      setOpen,
    }),
    [open, openSheet, closeSheet]
  );

  return (
    <OwnerSheetContext.Provider value={value}>
      {children}
    </OwnerSheetContext.Provider>
  );
}

export function useOwnerSheet(): OwnerSheetContextValue {
  const context = React.useContext(OwnerSheetContext);
  if (!context) {
    throw new Error("useOwnerSheet must be used within an OwnerSheetProvider");
  }
  return context;
}

export function useOptionalOwnerSheet(): OwnerSheetContextValue | null {
  return React.useContext(OwnerSheetContext);
}
