import { resolveStampIconKey, type StampIconKey } from "./stamp-icons";

export type CardLanguage = "ar" | "en" | "tr";

const displayCount = (value: number, language: CardLanguage) =>
  new Intl.NumberFormat(language === "en" ? "en" : language).format(value);

const rewardNames: Record<
  CardLanguage,
  Record<StampIconKey, { reward: string; ready: string; unit: string }>
> = {
  ar: {
    scissors: {
      reward: "الحلاقة المجانية",
      ready: "حلاقتك المجانية جاهزة",
      unit: "الحلاقة",
    },
    coffee: {
      reward: "القهوة المجانية",
      ready: "قهوتك المجانية جاهزة",
      unit: "القهوة",
    },
    flower: {
      reward: "الزهرة المجانية",
      ready: "زهرتك المجانية جاهزة",
      unit: "الزهرة",
    },
    star: {
      reward: "المكافأة المجانية",
      ready: "مكافأتك المجانية جاهزة",
      unit: "المكافأة",
    },
    heart: {
      reward: "المكافأة المجانية",
      ready: "مكافأتك المجانية جاهزة",
      unit: "المكافأة",
    },
    paw: {
      reward: "خدمة الحيوانات الأليفة المجانية",
      ready: "خدمة الحيوانات الأليفة المجانية جاهزة",
      unit: "الخدمة",
    },
  },
  en: {
    scissors: {
      reward: "free haircut",
      ready: "Your free haircut is ready",
      unit: "haircut",
    },
    coffee: {
      reward: "free coffee",
      ready: "Your free coffee is ready",
      unit: "coffee",
    },
    flower: {
      reward: "free flower",
      ready: "Your free flower is ready",
      unit: "flower",
    },
    star: {
      reward: "free reward",
      ready: "Your free reward is ready",
      unit: "visit",
    },
    heart: {
      reward: "free reward",
      ready: "Your free reward is ready",
      unit: "visit",
    },
    paw: {
      reward: "free pet service",
      ready: "Your free pet service is ready",
      unit: "visit",
    },
  },
  tr: {
    scissors: {
      reward: "ücretsiz saç kesimi",
      ready: "Ücretsiz saç kesiminiz hazır",
      unit: "saç kesimi",
    },
    coffee: {
      reward: "ücretsiz kahve",
      ready: "Ücretsiz kahveniz hazır",
      unit: "kahve",
    },
    flower: {
      reward: "ücretsiz çiçek",
      ready: "Ücretsiz çiçeğiniz hazır",
      unit: "çiçek",
    },
    star: {
      reward: "ücretsiz ödül",
      ready: "Ücretsiz ödülünüz hazır",
      unit: "ziyaret",
    },
    heart: {
      reward: "ücretsiz ödül",
      ready: "Ücretsiz ödülünüz hazır",
      unit: "ziyaret",
    },
    paw: {
      reward: "ücretsiz evcil hayvan hizmeti",
      ready: "Ücretsiz evcil hayvan hizmetiniz hazır",
      unit: "ziyaret",
    },
  },
};

function arabicVisitCount(count: number) {
  const displayed = displayCount(count, "ar");
  return count === 1
    ? "زيارة وحدة"
    : count === 2
      ? "زيارتين"
      : count <= 10
        ? `${displayed} زيارات`
        : `${displayed} زيارة`;
}

function arabicItemCount(count: number, item: "coffee" | "flower") {
  const displayed = displayCount(count, "ar");
  if (item === "coffee") {
    return count === 1
      ? "كوب واحد"
      : count === 2
        ? "كوبين"
        : count <= 10
          ? `${displayed} أكواب`
          : `${displayed} كوب`;
  }
  return count === 1
    ? "زهرة واحدة"
    : count === 2
      ? "زهرتين"
      : count <= 10
        ? `${displayed} زهور`
        : `${displayed} زهرة`;
}

export function visitsRemainingMessage(
  stamps: number,
  rewardStamps: number,
  language: CardLanguage,
  iconKey: StampIconKey | string | null = "scissors",
) {
  const icon = resolveStampIconKey(iconKey);
  const remaining = Math.max(0, Math.floor(rewardStamps) - Math.floor(stamps));
  const copy = rewardNames[language][icon];
  if (remaining === 0) return copy.ready;

  if (language === "ar")
    return `باقيلك ${arabicVisitCount(remaining)} على ${copy.reward}`;
  if (language === "tr") {
    const target = {
      scissors: "Ücretsiz saç kesimine",
      coffee: "Ücretsiz kahveye",
      flower: "Ücretsiz çiçeğe",
      star: "Ücretsiz ödüle",
      heart: "Ücretsiz ödüle",
      paw: "Ücretsiz evcil hayvan hizmetine",
    }[icon];
    return `${target} ${displayCount(remaining, language)} ziyaret kaldı`;
  }
  const visits =
    remaining === 1 ? "1 visit" : `${displayCount(remaining, language)} visits`;
  return `${visits} left until your ${copy.reward}`;
}

export function rewardRuleText(
  rewardStamps: number,
  language: CardLanguage,
  iconKey: StampIconKey | string | null = "scissors",
) {
  const icon = resolveStampIconKey(iconKey);
  const count = Math.max(1, Math.floor(rewardStamps));
  const displayed = displayCount(count, language);

  if (language === "ar") {
    if (icon === "scissors") {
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
    if (icon === "coffee")
      return `بعد ${arabicItemCount(count, "coffee")}، القهوة التالية هدية`;
    if (icon === "flower")
      return `بعد ${arabicItemCount(count, "flower")}، الزهرة التالية هدية`;
    return `بعد ${arabicVisitCount(count)}، ${icon === "paw" ? "خدمة حيوانك الأليف" : "مكافأتك"} التالية هدية`;
  }

  if (language === "tr") {
    if (icon === "scissors")
      return `Her ${displayed} saç kesiminden sonra bir sonraki ücretsiz`;
    if (icon === "coffee")
      return `Her ${displayed} kahve alımından sonra bir sonraki kahveniz ücretsiz`;
    if (icon === "flower")
      return `Her ${displayed} çiçek alımından sonra bir sonraki çiçek ücretsiz`;
    if (icon === "paw")
      return `Her ${displayed} ziyarette bir sonraki evcil hayvan hizmeti ücretsiz`;
    return `Her ${displayed} ziyarette bir sonraki ödül ücretsiz`;
  }

  if (icon === "scissors")
    return `After ${count} ${count === 1 ? "haircut" : "haircuts"}, your next is free`;
  if (icon === "coffee" || icon === "flower") {
    const unit = icon === "coffee" ? "coffee" : "flower";
    return `After ${count} ${count === 1 ? unit : `${unit}s`}, your next is free`;
  }
  return `After ${count} ${count === 1 ? "visit" : "visits"}, your next ${icon === "paw" ? "pet service" : "reward"} is free`;
}

/** Short copy for Apple Wallet's compact face field. */
export function walletProgressMessage(
  stamps: number,
  rewardStamps: number,
  language: CardLanguage,
  iconKey: StampIconKey | string | null = "scissors",
) {
  const icon = resolveStampIconKey(iconKey);
  const remaining = Math.max(0, Math.floor(rewardStamps) - Math.floor(stamps));
  const copy = rewardNames[language][icon];
  if (remaining === 0) return copy.ready;

  if (language === "ar") {
    const target = {
      scissors: "على الحلاقة المجانية",
      coffee: "للقهوة المجانية",
      flower: "للزهرة المجانية",
      star: "للمكافأة المجانية",
      heart: "للمكافأة المجانية",
      paw: "لخدمة الحيوانات الأليفة المجانية",
    }[icon];
    return `باقيلك ${arabicVisitCount(remaining)} ${target}`;
  }
  if (language === "tr")
    return `Ücretsiz ${copy.unit} için ${displayCount(remaining, language)} ziyaret`;
  const visits =
    remaining === 1 ? "1 visit" : `${displayCount(remaining, language)} visits`;
  return `${visits} to ${copy.reward}`;
}
