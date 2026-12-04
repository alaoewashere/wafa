import { describe, expect, it } from "vitest";
import { translate } from "@/lib/translations";

describe("customer card flip labels", () => {
  it.each([
    ["ar", "اقلبني", "أعدها"],
    ["en", "Turn me", "Turn back"],
    ["tr", "Beni çevir", "Ön yüze dön"],
  ] as const)("uses the %s wording on both sides", (lang, front, back) => {
    expect(translate(lang, "اقلبني")).toBe(front);
    expect(translate(lang, "أعدها")).toBe(back);
  });
});
