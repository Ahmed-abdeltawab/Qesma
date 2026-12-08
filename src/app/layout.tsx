import type { Metadata } from "next";
import { Instrument_Sans, Readex_Pro } from "next/font/google";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const readexPro = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-readex-pro",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:4827";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "قِسمة — اشتراك كامل. سعر مقسوم.",
    template: "%s | قِسمة",
  },
  description:
    "باقات عائلية وأدوات ذكاء اصطناعي بالجنيه المصري عبر إنستاباي وفودافون كاش. دعوة رسمية على إيميلك الشخصي بدون كلمة مرور.",
  icons: {
    icon: "/brand-kit/Qisma-brand-kit/favicon.svg",
  },
  openGraph: {
    title: "قِسمة — اشتراك كامل. سعر مقسوم.",
    description:
      "باقات عائلية وأدوات ذكاء اصطناعي بالجنيه المصري عبر إنستاباي وفودافون كاش.",
    locale: "ar_EG",
    type: "website",
    images: ["/images/og-share.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${readexPro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <div className="ambient-bg" aria-hidden="true" />
          {children}
          <Toaster dir="rtl" position="bottom-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
