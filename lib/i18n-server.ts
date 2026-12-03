import { cookies } from "next/headers";
import { translate, type Locale } from "./translations";
export async function getI18n() {
  const value = (await cookies()).get("wafa-language")?.value;
  const lang: Locale = value === "en" || value === "tr" ? value : "ar";
  return { lang, t: (text: string) => translate(lang, text) };
}
