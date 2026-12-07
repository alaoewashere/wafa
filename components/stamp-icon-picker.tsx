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
  },
  en: {
    title: "Choose your stamp icon",
    help: "This appears on your customers’ stamp cards.",
    preview: "Customer card preview",
    customer: "Alex",
    shop: "Corner Café",
    loyaltyCard: "Loyalty card",
  },
  tr: {
    title: "Damga simgenizi seçin",
    help: "Bu simge müşterilerinizin damga kartlarında görünür.",
    preview: "Müşteri kartı önizlemesi",
    customer: "Alex",
    shop: "Köşe Kafe",
    loyaltyCard: "Sadakat kartı",
  },
} as const;

export function StampIconPicker() {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<StampIconKey>("scissors");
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
            <div className="stamps" aria-label="2/5">
              {Array.from({ length: 5 }, (_, index) => {
                const gift = index === 4;
                return (
                  <span
                    key={index}
                    className={index < 2 ? "filled" : ""}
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
              <small>{rewardRuleText(5, lang, selected)}</small>
              <b dir="ltr">2 / 5</b>
            </div>
            <p className="card-progress-message">
              {visitsRemainingMessage(2, 5, lang, selected)}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
