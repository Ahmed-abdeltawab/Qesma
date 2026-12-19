import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Readex_Pro } from "next/font/google";
import { AppSplashLoader } from "@/components/shared/app-splash-loader";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { TopProgressBar } from "@/components/shared/top-progress-bar";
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
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:4827";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#061816" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "قِسمة — اشتراك كامل. سعر مقسوم.",
    template: "%s | قِسمة",
  },
  description:
    "شارك أشهر الباقات العائلية بتوفير يصل إلى 73% شهرياً عبر إنستاباي وفودافون كاش. دعوة رسمية على إيميلك الشخصي بدون كلمة مرور.",
  icons: {
    icon: "/brand-kit/Qisma-brand-kit/favicon.svg",
  },
  openGraph: {
    title: "قِسمة — اشتراك كامل. سعر مقسوم.",
    description:
      "شارك أشهر الباقات العائلية بتوفير يصل إلى 73% شهرياً عبر إنستاباي وفودافون كاش.",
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
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var done=sessionStorage.getItem("qisma_splash_v2")==="1"||window.matchMedia("(prefers-reduced-motion: reduce)").matches;document.documentElement.setAttribute("data-qisma-splash",done?"done":"active");}catch(e){document.documentElement.setAttribute("data-qisma-splash","done");}})();`,
          }}
        />
        <ThemeProvider>
          <a href="#main-content" className="qisma-skip-link">
            تخطي إلى المحتوى الرئيسي
          </a>
          <div className="ambient-bg" aria-hidden="true" />
          <AppSplashLoader />
          <div className="qisma-app-shell flex min-h-full flex-1 flex-col">
            <Suspense fallback={null}>
              <TopProgressBar />
            </Suspense>
            {children}
            <Toaster dir="rtl" position="bottom-center" />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
