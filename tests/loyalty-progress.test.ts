import { describe, expect, test } from "vitest";
import {
  rewardRuleText,
  visitsRemainingMessage,
  walletRewardLabel,
} from "@/lib/loyalty-progress";

describe("localized reward progress", () => {
  test("Arabic copy matches the two remaining-visit states and ready state", () => {
    expect(visitsRemainingMessage(3, 5, "ar")).toBe(
      "باقيلك زيارتين على الحلاقة المجانية",
    );
    expect(visitsRemainingMessage(4, 5, "ar")).toBe(
      "باقيلك زيارة وحدة على الحلاقة المجانية",
    );
    expect(visitsRemainingMessage(5, 5, "ar")).toBe("حلاقتك المجانية جاهزة");
  });

  test("English uses singular and plural forms and supports another threshold", () => {
    expect(visitsRemainingMessage(4, 5, "en")).toBe(
      "1 visit left until your free haircut",
    );
    expect(visitsRemainingMessage(3, 5, "en")).toBe(
      "2 visits left until your free haircut",
    );
    expect(visitsRemainingMessage(3, 7, "en")).toBe(
      "4 visits left until your free haircut",
    );
  });

  test("Turkish uses the correct count construction and ready state", () => {
    expect(visitsRemainingMessage(4, 5, "tr")).toBe(
      "Ücretsiz saç kesimine 1 ziyaret kaldı",
    );
    expect(visitsRemainingMessage(3, 5, "tr")).toBe(
      "Ücretsiz saç kesimine 2 ziyaret kaldı",
    );
    expect(visitsRemainingMessage(5, 5, "tr")).toBe(
      "Ücretsiz saç kesiminiz hazır",
    );
  });

  test("the accompanying rule text is based on the shop threshold", () => {
    expect(rewardRuleText(3, "en")).toBe("After 3 haircuts, your next is free");
    expect(rewardRuleText(3, "tr")).toContain("3 saç kesiminden sonra");
    expect(rewardRuleText(3, "ar")).toContain("3 حلاقات");
  });

  test("coffee progress and rule copy names coffee in all supported languages", () => {
    expect(visitsRemainingMessage(3, 5, "ar", "coffee")).toBe(
      "باقيلك زيارتين على القهوة المجانية",
    );
    expect(visitsRemainingMessage(4, 5, "ar", "coffee")).toBe(
      "باقيلك زيارة وحدة على القهوة المجانية",
    );
    expect(visitsRemainingMessage(5, 5, "ar", "coffee")).toBe(
      "قهوتك المجانية جاهزة",
    );
    expect(rewardRuleText(5, "ar", "coffee")).toBe(
      "بعد 5 أكواب، القهوة التالية هدية",
    );

    expect(visitsRemainingMessage(4, 5, "en", "coffee")).toBe(
      "1 visit left until your free coffee",
    );
    expect(visitsRemainingMessage(3, 5, "tr", "coffee")).toBe(
      "Ücretsiz kahveye 2 ziyaret kaldı",
    );
  });

  test("Apple Wallet shows a compact localized reward label for every icon", () => {
    const expected = {
      scissors: ["حلاقة مجانية", "Free haircut", "Ücretsiz saç kesimi"],
      coffee: ["قهوة مجانية", "Free coffee", "Ücretsiz kahve"],
      flower: ["زهرة مجانية", "Free flower", "Ücretsiz çiçek"],
      star: ["مكافأة مجانية", "Free reward", "Ücretsiz ödül"],
      heart: ["مكافأة مجانية", "Free reward", "Ücretsiz ödül"],
      paw: [
        "رعاية مجانية للحيوانات",
        "Free pet care",
        "Ücretsiz evcil hayvan bakımı",
      ],
    } as const;
    for (const [icon, labels] of Object.entries(expected)) {
      expect(walletRewardLabel("ar", icon)).toBe(labels[0]);
      expect(walletRewardLabel("en", icon)).toBe(labels[1]);
      expect(walletRewardLabel("tr", icon)).toBe(labels[2]);
    }
  });
});
