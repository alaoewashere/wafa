"use client";

import { useState } from "react";
import { Check, Gift } from "lucide-react";
import { useLanguage } from "./language";
import { rewardRuleText, visitsRemainingMessage } from "@/lib/loyalty-progress";
import {
  STAMP_ICON_KEYS,
  STAMP_ICON_LABELS,
  type StampIconKey,
} from "@/lib/stamp-icons";
import { StampSymbol } from "./stamp-symbol";

const copy = {
  ar: {
    title: "اختر رمز الختم",
    help: "سيظهر هذا الرمز على بطاقات زبائنك.",
    preview: "معاينة بطاقة الزبون",
    customer: "أليكس",
    shop: "مقهى الزاوية",
    loyaltyCard: "بطاقة الولاء",
    rewardCount: "كم زيارة قبل أن تحصل على الهدية؟",
    rewardCountHelp: "اختر من زيارتين إلى ٩ زيارات؛ والزيارة التالية مجانية.",
    rewardOption: (count: number) =>
      count === 2
        ? "بعد زيارتين، الزيارة التالية مجانية"
        : `بعد ${new Intl.NumberFormat("ar").format(count)} زيارات، الزيارة التالية مجانية`,
  },
  en: {
    title: "Choose your stamp icon",
    help: "This appears on your customers’ stamp cards.",
    preview: "Customer card preview",
    customer: "Alex",
    shop: "Corner Café",
    loyaltyCard: "Loyalty card",
    rewardCount: "How many visits before the next one is free?",
    rewardCountHelp: "Choose 2 to 9 visits; the following visit is free.",
    rewardOption: (count: number) =>
      `${count} visits → ${["", "", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"][count]} is free`,
  },
  tr: {
    title: "Damga simgenizi seçin",
    help: "Bu simge müşterilerinizin damga kartlarında görünür.",
    preview: "Müşteri kartı önizlemesi",
    customer: "Alex",
    shop: "Köşe Kafe",
    loyaltyCard: "Sadakat kartı",
    rewardCount: "Ücretsiz ödülden önce kaç ziyaret?",
    rewardCountHelp: "2 ile 9 ziyaret seçin; sonraki ziyaret ücretsiz.",
    rewardOption: (count: number) =>
      `${count} ziyaret → ${count + 1}. ziyaret ücretsiz`,
  },
} as const;

export function StampIconPicker() {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<StampIconKey>("scissors");
  const [rewardStamps, setRewardStamps] = useState(5);
  const previewStamps = Math.min(2, rewardStamps - 1);
  const text = copy[lang];

  return (
    <section className="stamp-icon-setup" aria-labelledby="stamp-icon-title">
      <div className="stamp-icon-layout">
        <fieldset className="stamp-icon-picker">
          <legend id="stamp-icon-title">{text.title}</legend>
          <p className="field-hint">{text.help}</p>
          <div className="stamp-icon-options">
            {STAMP_ICON_KEYS.map((key) => (
              <label
                className={
                  selected === key
                    ? "stamp-icon-option is-selected"
                    : "stamp-icon-option"
                }
                key={key}
              >
                <input
                  type="radio"
                  name="stamp_icon"
                  value={key}
                  checked={selected === key}
                  onChange={() => setSelected(key)}
                  required
                />
                <span className="stamp-icon-option-content">
                  <StampSymbol iconKey={key} size={34} strokeWidth={2.3} />
                  <span>{STAMP_ICON_LABELS[lang][key]}</span>
                </span>
                {selected === key && (
                  <span className="stamp-icon-selected" aria-hidden="true">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </label>
            ))}
          </div>
          <label className="reward-count-field">
            <span>{text.rewardCount}</span>
            <select
              name="reward_stamps"
              value={rewardStamps}
              onChange={(event) => setRewardStamps(Number(event.target.value))}
              required
            >
              {Array.from({ length: 8 }, (_, index) => index + 2).map(
                (count) => (
                  <option key={count} value={count}>
                    {text.rewardOption(count)}
                  </option>
                ),
              )}
            </select>
            <small>{text.rewardCountHelp}</small>
          </label>
        </fieldset>

        <aside className="stamp-icon-preview" aria-label={text.preview}>
          <h2>{text.preview}</h2>
          <div
            className="loyalty-card stamp-icon-preview-card"
            data-testid="stamp-icon-preview"
          >
            <div className="card-top">
              <img src="/brand/wafa-cat-logo-light.svg" alt="Wafa" />
              <small data-no-translate>{text.shop}</small>
            </div>
            <div className="card-person">
              <div>
                <strong data-no-translate>{text.customer}</strong>
                <small>{text.loyaltyCard}</small>
              </div>
              <img src="/brand/wafa-cat.webp" alt="" />
            </div>
            <div
              className="stamps"
              aria-label={`${previewStamps}/${rewardStamps}`}
              data-testid="stamp-preview-slots"
            >
              {Array.from({ length: rewardStamps }, (_, index) => {
                const gift = index === rewardStamps - 1;
                return (
                  <span
                    key={index}
                    className={index < previewStamps ? "filled" : ""}
                    data-stamp-icon={gift ? undefined : selected}
                    data-stamp-gift-slot={gift ? "true" : undefined}
                  >
                    {gift ? (
                      <Gift aria-hidden="true" />
                    ) : (
                      <StampSymbol iconKey={selected} />
                    )}
                  </span>
                );
              })}
            </div>
            <div className="card-rule">
              <small>{rewardRuleText(rewardStamps, lang, selected)}</small>
              <b dir="ltr">
                {previewStamps} / {rewardStamps}
              </b>
            </div>
            <p className="card-progress-message">
              {visitsRemainingMessage(
                previewStamps,
                rewardStamps,
                lang,
                selected,
              )}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
