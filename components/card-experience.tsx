"use client";
import { useActionState, useLayoutEffect, useRef, useState } from "react";
import { chooseCardLanguage, submitReview, openMaps } from "@/app/actions";
import { useLanguage } from "./language";
import { WalletDownload } from "./wallet-download";
import type { Locale } from "@/lib/translations";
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
}: {
  token: string;
  available: boolean;
  shop: string;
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
            <button
              disabled={pending}
              aria-busy={pending}
              className="primary full"
            >
              {t("افتح المحل على Google")}
            </button>
            {state.error && <p role="alert">{t(state.error)}</p>}
          </form>
        </>
      )}
    </>
  );
}
function Review({
  token,
  reviewed,
  maps,
  shop,
}: {
  token: string;
  reviewed: boolean;
  maps: boolean;
  shop: string;
}) {
  const { t, lang } = useLanguage();
  const [state, action, pending] = useActionState(submitReview, {});
  const [rating, setRating] = useState(0);
  if (reviewed || state.message)
    return <MapsStep token={token} available={maps} shop={shop} />;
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
        {state.error && <p role="alert">{t(state.error)}</p>}
        <button
          className="primary full"
          disabled={!rating || pending}
          aria-busy={pending}
        >
          {t(pending ? "جارٍ الإرسال…" : "إرسال التقييم")}
        </button>
      </form>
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
  const [pendingLanguage, setPendingLanguage] = useState<Locale | null>(null);
  const [frontHeight, setFrontHeight] = useState<number>();
  const [frontStackHeight, setFrontStackHeight] = useState<number>();
  const frontFace = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (back || !frontFace.current) return;
    const face = frontFace.current;
    const stack = face.closest<HTMLElement>(".public-card");
    const measure = () => {
      const nextHeight = face.offsetHeight;
      const nextStackHeight = stack?.offsetHeight;
      setFrontHeight((current) =>
        current === nextHeight ? current : nextHeight,
      );
      if (nextStackHeight) {
        setFrontStackHeight((current) =>
          current === nextStackHeight ? current : nextStackHeight,
        );
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(face);
    if (stack) observer.observe(stack);
    return () => observer.disconnect();
  }, [back, children]);

  useLayoutEffect(() => {
    const stack = frontFace.current?.closest<HTMLElement>(".public-card");
    if (!stack) return;
    stack.style.minHeight =
      back && frontStackHeight ? `${frontStackHeight}px` : "";
  }, [back, frontStackHeight]);

  if (!chosen)
    return (
      <section className="language-welcome">
        <img src="/brand/wafa-cat-logo-dark.svg" alt="Wafa" />
        <h1>Choose your language</h1>
        <p>اختر لغتك · Dilinizi seçin</p>
        <form action={chooseCardLanguage}>
          <input type="hidden" name="token" value={token} />
          {[
            ["en", "English"],
            ["tr", "Türkçe"],
            ["ar", "العربية"],
          ].map(([code, label]) => (
            <button
              className="secondary full"
              name="language"
              value={code}
              key={code}
              disabled={pendingLanguage !== null}
              aria-busy={pendingLanguage === code}
              data-pending={pendingLanguage === code || undefined}
              onClick={() => setPendingLanguage(code as Locale)}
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
      <div
        className="card-flip-face"
        key={back ? "back" : "front"}
        ref={frontFace}
        style={back && frontHeight ? { height: frontHeight } : undefined}
      >
        {back ? (
          <section className="review-panel">
            <Review token={token} reviewed={reviewed} maps={maps} shop={shop} />
          </section>
        ) : (
          children
        )}
      </div>
      {back ? (
        <button
          className="secondary full review-return"
          onClick={() => setBack(false)}
        >
          {t("العودة إلى بطاقتي")}
        </button>
      ) : (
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
