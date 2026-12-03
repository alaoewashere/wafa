"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
} from "react";
import {
  translate,
  translateVisibleText,
  type Locale,
} from "@/lib/translations";
import { useRouter } from "next/navigation";
const Context = createContext<{
  lang: Locale;
  setLanguage: (lang: Locale) => void;
  isRefreshing: boolean;
}>({ lang: "ar", setLanguage: () => {}, isRefreshing: false });
export function LanguageProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState(initial);
  const [isRefreshing, startTransition] = useTransition();
  const router = useRouter();
  useEffect(() => setLang(initial), [initial]);
  function setLanguage(value: Locale) {
    const previous = lang;
    translateVisibleText(document.body, previous, value);
    setLang(value);
    document.cookie = `wafa-language=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = value;
    document.documentElement.dir = value === "ar" ? "rtl" : "ltr";
    startTransition(() => router.refresh());
  }
  return (
    <Context.Provider value={{ lang, setLanguage, isRefreshing }}>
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
  const { lang, setLanguage, isRefreshing } = useLanguage();
  const compact = className === "language";
  if (compact) {
    const nextLanguage: Record<Locale, Locale> = {
      en: "tr",
      tr: "ar",
      ar: "en",
    };
    const changeLanguageLabel =
      lang === "ar"
        ? "تغيير اللغة"
        : lang === "tr"
          ? "Dili değiştir"
          : "Change language";

    return (
      <button
        type="button"
        className={className}
        aria-label={changeLanguageLabel}
        title={changeLanguageLabel}
        data-language={lang}
        aria-busy={isRefreshing}
        onClick={() => setLanguage(nextLanguage[lang])}
      >
        <span>{lang === "ar" ? "العربية" : lang.toUpperCase()}</span>
      </button>
    );
  }

  return (
    <select
      className={className}
      aria-label="Language / Dil / اللغة"
      value={lang}
      aria-busy={isRefreshing}
      onChange={(e) => setLanguage(e.target.value as Locale)}
    >
      <option value="ar">AR — العربية</option>
      <option value="en">EN — English</option>
      <option value="tr">TR — Türkçe</option>
    </select>
  );
}
