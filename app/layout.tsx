import type { Metadata } from "next";
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";
export const metadata: Metadata = {
  title: "وفا — Wafa",
  description: "كل زيارة تقرّبهم من الهدية",
  applicationName: "وفا — Wafa",
  appleWebApp: {
    capable: true,
    title: "وفا — Wafa",
    statusBarStyle: "default",
  },
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
