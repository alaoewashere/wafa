import { cookies } from "next/headers";
import { translate, type Locale } from "./translations";
export async function getI18n(cookieName = "wafa-language") {
  const value = (await cookies()).get(cookieName)?.value;
  const lang: Locale = value === "en" || value === "tr" ? value : "ar";
  return { lang, t: (text: string) => translate(lang, text) };
}
