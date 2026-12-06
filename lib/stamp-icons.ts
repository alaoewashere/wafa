export const STAMP_ICON_KEYS = [
  "scissors",
  "coffee",
  "flower",
  "star",
  "heart",
  "paw",
] as const;

export type StampIconKey = (typeof STAMP_ICON_KEYS)[number];

export function resolveStampIconKey(value: unknown): StampIconKey {
  return STAMP_ICON_KEYS.includes(value as StampIconKey)
    ? (value as StampIconKey)
    : "scissors";
}

export const STAMP_ICON_LABELS: Record<
  "ar" | "en" | "tr",
  Record<StampIconKey, string>
> = {
  ar: {
    scissors: "مقص",
    coffee: "قهوة",
    flower: "زهرة",
    star: "نجمة",
    heart: "قلب",
    paw: "بصمة قدم",
  },
  en: {
    scissors: "Scissors",
    coffee: "Coffee",
    flower: "Flower",
    star: "Star",
    heart: "Heart",
    paw: "Paw",
  },
  tr: {
    scissors: "Makas",
    coffee: "Kahve",
    flower: "Çiçek",
    star: "Yıldız",
    heart: "Kalp",
    paw: "Pati",
  },
};
