export type CardLanguage = "ar" | "en" | "tr";

const displayCount = (value: number, language: CardLanguage) =>
  new Intl.NumberFormat(language === "en" ? "en" : language).format(value);

export function visitsRemainingMessage(
  stamps: number,
  rewardStamps: number,
  language: CardLanguage,
) {
  const remaining = Math.max(0, Math.floor(rewardStamps) - Math.floor(stamps));
  if (remaining === 0) {
    return language === "ar"
      ? "حلاقتك المجانية جاهزة"
      : language === "tr"
        ? "Ücretsiz saç kesiminiz hazır"
        : "Your free haircut is ready";
  }

  if (language === "ar") {
    const count = displayCount(remaining, language);
    const visits =
      remaining === 1
        ? "زيارة وحدة"
        : remaining === 2
          ? "زيارتين"
          : remaining <= 10
            ? `${count} زيارات`
            : `${count} زيارة`;
    return `باقيلك ${visits} على الحلاقة المجانية`;
  }

  if (language === "tr")
    return `Ücretsiz saç kesimine ${displayCount(remaining, language)} ziyaret kaldı`;

  return remaining === 1
    ? "1 visit left until your free haircut"
    : `${displayCount(remaining, language)} visits left until your free haircut`;
}

export function rewardRuleText(rewardStamps: number, language: CardLanguage) {
  const count = Math.max(1, Math.floor(rewardStamps));
  if (language === "ar") {
    const displayed = displayCount(count, language);
    const haircuts =
      count === 1
        ? "حلاقة"
        : count === 2
          ? "حلاقتين"
          : count <= 10
            ? `${displayed} حلاقات`
            : `${displayed} حلاقة`;
    return `بعد ${haircuts}، الحلاقة التالية هدية`;
  }
  if (language === "tr")
    return `Her ${displayCount(count, language)} saç kesiminden sonra bir sonraki ücretsiz`;
  return `After ${count} haircuts, your next is free`;
}
