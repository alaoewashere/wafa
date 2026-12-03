import { getI18n } from "@/lib/i18n-server";
import { LanguageProvider } from "@/components/language";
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
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { lang } = await getI18n();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <LanguageProvider initial={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
