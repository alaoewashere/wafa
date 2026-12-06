export const DEFAULT_WALLET_SUGGESTION_TEXT = {
  ar: "إنت قريب من الصالون. افتح بطاقة الأختام.",
  en: "You’re near the barbershop. Open your stamp card.",
  tr: "Salona yakınsınız. Damga kartınızı açın.",
} as const;

export type WalletSuggestionLocale = keyof typeof DEFAULT_WALLET_SUGGESTION_TEXT;

export type WalletSuggestionSettings = {
  wallet_suggestion_enabled?: boolean | null;
  wallet_suggestion_latitude?: number | string | null;
  wallet_suggestion_longitude?: number | string | null;
  wallet_suggestion_text_ar?: string | null;
  wallet_suggestion_text_en?: string | null;
  wallet_suggestion_text_tr?: string | null;
};

export function validWalletCoordinates(
  latitude: unknown,
  longitude: unknown,
): latitude is number | string {
  const parse = (value: unknown) => {
    if (typeof value === "number") return value;
    if (
      typeof value === "string" &&
      /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())
    ) {
      return Number(value);
    }
    return Number.NaN;
  };
  const lat = parse(latitude);
  const lon = parse(longitude);
  return (
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function walletLocationForPass(
  settings: WalletSuggestionSettings,
  locale: WalletSuggestionLocale,
): Array<{ latitude: number; longitude: number; relevantText: string }> | null {
  if (
    settings.wallet_suggestion_enabled !== true ||
    !validWalletCoordinates(
      settings.wallet_suggestion_latitude,
      settings.wallet_suggestion_longitude,
    )
  ) {
    return null;
  }

  const latitude = Number(settings.wallet_suggestion_latitude);
  const longitude = Number(settings.wallet_suggestion_longitude);
  const candidate = settings[`wallet_suggestion_text_${locale}`]?.trim();
  const relevantText =
    candidate && candidate.length <= 120
      ? candidate
      : DEFAULT_WALLET_SUGGESTION_TEXT[locale];

  return [{ latitude, longitude, relevantText }];
}
