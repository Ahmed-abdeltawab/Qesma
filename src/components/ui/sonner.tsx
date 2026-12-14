"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-(--qisma-accent)" />,
        info: <InfoIcon className="size-4 text-(--status-info-ink)" />,
        warning: (
          <TriangleAlertIcon className="size-4 text-(--status-pending-ink)" />
        ),
        error: <OctagonXIcon className="size-4 text-(--danger-ink)" />,
        loading: (
          <Loader2Icon className="size-4 animate-spin text-(--qisma-accent)" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--qisma-radius-md)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast qisma-glass-toast",
          title: "font-semibold text-(--ink-primary)",
          description: "text-(--ink-secondary)",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
