import { describe, expect, test } from "vitest";
import { rewardRuleText, visitsRemainingMessage } from "@/lib/loyalty-progress";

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
});
