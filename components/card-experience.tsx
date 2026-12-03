"use client";
import { useActionState, useState } from "react";
import { chooseCardLanguage, submitReview, openMaps } from "@/app/actions";
import { useLanguage } from "./language";
import { WalletDownload } from "./wallet-download";
const chips = [
  ["easy", "سهل الاستخدام"],
  ["helpful", "مفيد"],
  ["fast", "سريع"],
  ["confusing", "يحتاج توضيح"],
  ["problem", "واجهت مشكلة"],
] as const;
function MapsStep({
  token,
  available,
  shop,
  onBack,
}: {
  token: string;
  available: boolean;
  shop: string;
  onBack: () => void;
}) {
  const { t } = useLanguage();
  const [state, action, pending] = useActionState(openMaps, {});
  return (
    <>
      <img className="review-cat celebrate" src="/brand/wafa-cat.webp" alt="" />
      <h2>{t("شكراً على رأيك!")}</h2>
      {available && (
        <>
          <p>
            {t("تحب تقيّم تجربتك في")} <strong>{shop}</strong>؟
          </p>
          <form action={action}>
            <input type="hidden" name="token" value={token} />
            <button disabled={pending} className="primary full">
              {t("افتح المحل على Google")}
            </button>
            <p role="alert">{t(state.error ?? "")}</p>
          </form>
        </>
      )}
      <button className="secondary full" onClick={onBack}>
        {t("العودة إلى بطاقتي")}
      </button>
    </>
  );
}
function Review({
  token,
  reviewed,
  maps,
  shop,
  onBack,
}: {
  token: string;
  reviewed: boolean;
  maps: boolean;
  shop: string;
  onBack: () => void;
}) {
  const { t, lang } = useLanguage();
  const [state, action, pending] = useActionState(submitReview, {});
  const [skip, setSkip] = useState(false);
  const [rating, setRating] = useState(0);
  if (reviewed || state.message || skip)
    return (
      <MapsStep token={token} available={maps} shop={shop} onBack={onBack} />
    );
  return (
    <>
      <img className="review-cat" src="/brand/wafa-cat.webp" alt="" />
      <h2>{t("شلون كانت تجربتك مع وفا؟")}</h2>
      <p>{t("رأيك يساعدنا نخلي وفا أحلى.")}</p>
      <form action={action}>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="locale" value={lang} />
        <fieldset className="review-stars">
          <legend className="sr-only">{t("تقييمك من خمس نجوم")}</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? "chosen" : ""}>
              <input
                type="radio"
                name="rating"
                value={n}
                required
                onChange={() => setRating(n)}
              />
              <span aria-hidden="true">★</span>
              <span className="sr-only">{n} / 5</span>
            </label>
          ))}
        </fieldset>
        <div className="review-chips">
          {chips.map(([value, label]) => (
            <label key={value}>
              <input type="checkbox" name="tags" value={value} />
              <span>{t(label)}</span>
            </label>
          ))}
        </div>
        <label className="review-comment">
          {t("ملاحظة اختيارية")}
          <textarea name="comment" maxLength={600} rows={3} />
        </label>
        <p className="review-privacy">
          {t(
            "يظهر تقييمك وملاحظتك لصاحب المحل وفريق وفا. لا تكتب معلومات خاصة.",
          )}
        </p>
        <p role="alert">{t(state.error ?? "")}</p>
        <button className="primary full" disabled={!rating || pending}>
          {t(pending ? "جارٍ الإرسال…" : "إرسال التقييم")}
        </button>
      </form>
      <button className="review-skip" onClick={() => setSkip(true)}>
        {t("تخطي")}
      </button>
      <button className="secondary full" onClick={onBack}>
        {t("العودة إلى بطاقتي")}
      </button>
    </>
  );
}
export function CardExperience({
  token,
  chosen,
  reviewed,
  maps,
  shop,
  wallet,
  children,
}: {
  token: string;
  chosen: boolean;
  reviewed: boolean;
  maps: boolean;
  shop: string;
  wallet: boolean;
  children: React.ReactNode;
}) {
  const { t, lang } = useLanguage();
  const [back, setBack] = useState(false);
  if (!chosen)
    return (
      <section className="language-welcome">
        <img src="/brand/wafa-cat-logo-dark.svg" alt="Wafa" />
        <h1>Choose your language</h1>
        <p>اختر لغتك · Dilinizi seçin</p>
        <form action={chooseCardLanguage}>
          <input type="hidden" name="token" value={token} />
          {[
            ["tr", "TR — Türkçe"],
            ["en", "EN — English"],
            ["ar", "AR — العربية"],
          ].map(([code, label]) => (
            <button
              className="secondary full"
              name="language"
              value={code}
              key={code}
            >
              {label}
            </button>
          ))}
        </form>
      </section>
    );
  return (
    <>
      <form action={chooseCardLanguage} className="card-language">
        <input type="hidden" name="token" value={token} />
        <select
          aria-label="Language / Dil / اللغة"
          name="language"
          defaultValue={lang}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="tr">TR</option>
          <option value="en">EN</option>
          <option value="ar">AR</option>
        </select>
        <noscript>
          <button>{t("حفظ")}</button>
        </noscript>
      </form>
      <div className="card-flip-face" key={back ? "back" : "front"}>
        {back ? (
          <section className="review-panel">
            <Review
              token={token}
              reviewed={reviewed}
              maps={maps}
              shop={shop}
              onBack={() => setBack(false)}
            />
          </section>
        ) : (
          children
        )}
      </div>
      {!back && (
        <>
          <button
            className="secondary full review-toggle"
            onClick={() => setBack(true)}
          >
            ↻ {t("قيّم تجربتك")}
          </button>
          <p>{t("احفظ رابط البطاقة في المفضلة. لا تشاركه مع الآخرين.")}</p>
          {wallet && <WalletDownload token={token} language={lang} />}
          <a className="button secondary full" href={`/card/${token}`}>
            {t("تحديث البطاقة")}
          </a>
        </>
      )}
    </>
  );
}
