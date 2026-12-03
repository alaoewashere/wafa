"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { translate, type Locale } from "@/lib/translations";
import { useRouter } from "next/navigation";
const Context = createContext<{
  lang: Locale;
  setLanguage: (lang: Locale) => void;
}>({ lang: "ar", setLanguage: () => {} });
export function LanguageProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState(initial);
  const router = useRouter();
  useEffect(() => setLang(initial), [initial]);
  function setLanguage(value: Locale) {
    setLang(value);
    document.cookie = `wafa-language=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = value;
    document.documentElement.dir = value === "ar" ? "rtl" : "ltr";
    router.refresh();
  }
  return (
    <Context.Provider value={{ lang, setLanguage }}>
      {children}
    </Context.Provider>
  );
}
export function useLanguage() {
  const ctx = useContext(Context);
  return { ...ctx, t: (text: string) => translate(ctx.lang, text) };
}
export function LanguageSelect({
  className = "owner-language",
}: {
  className?: string;
}) {
  const { lang, setLanguage } = useLanguage();
  const compact = className === "language";
  return (
    <select
      className={className}
      aria-label="Language / Dil / اللغة"
      data-language={compact ? lang : undefined}
      value={lang}
      onChange={(e) => setLanguage(e.target.value as Locale)}
    >
      <option value="ar">{compact ? "العربية" : "AR — العربية"}</option>
      <option value="en">{compact ? "EN" : "EN — English"}</option>
      <option value="tr">{compact ? "TR" : "TR — Türkçe"}</option>
    </select>
  );
}
