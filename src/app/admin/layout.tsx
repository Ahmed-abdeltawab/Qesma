import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "لوحة تحكم الأدمن",
    template: "%s | أدمن قِسمة",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
