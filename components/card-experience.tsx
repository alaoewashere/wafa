"use client";
import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { submitReview, openMaps } from "@/app/actions";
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
function saveCardLanguage(language: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `wafa-card-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  window.location.reload();
}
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
  const [acknowledged, setAcknowledged] = useState(false);
  const showAcknowledgement = acknowledged && (pending || !state.error);
  return (
    <>
      <img className="review-cat celebrate" src="/brand/wafa-cat.webp" alt="" />
      <h2>{t("شكراً على رأيك!")}</h2>
      {available && (
        <>
          <p role={showAcknowledgement ? "status" : undefined}>
            {showAcknowledgement ? (
              t("وصل تقييمك، وشكراً على زيارتك ومشاركتك ويانا!")
            ) : (
              <>
                {t("تحب تقيّم تجربتك في")} <strong>{shop}</strong>؟
              </>
            )}
          </p>
          <form action={action} onSubmit={() => setAcknowledged(true)}>
            <input type="hidden" name="token" value={token} />
            <button disabled={pending} className="primary full">
              {t(
                showAcknowledgement
                  ? "شكراً على تقييمك!"
                  : "افتح المحل على Google",
              )}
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
  googleWallet = false,
  children,
}: {
  token: string;
  chosen: boolean;
  reviewed: boolean;
  maps: boolean;
  shop: string;
  wallet: boolean;
  googleWallet?: boolean;
  children: React.ReactNode;
}) {
  const { t, lang } = useLanguage();
  const [back, setBack] = useState(false);
  const [frontStackHeight, setFrontStackHeight] = useState<number>();
  const frontFace = useRef<HTMLDivElement>(null);
  const flipStage = useRef<HTMLDivElement>(null);
  const hintAnimation = useRef<Animation | null>(null);
  const turnLabel = t(back ? "أعدها" : "اقلبني");

  const flipCard = () => {
    const stage = flipStage.current;
    const animation = hintAnimation.current;
    if (!back && stage && animation?.playState === "running") {
      const currentTransform = getComputedStyle(stage).transform;
      stage.style.transform = currentTransform;
      animation.cancel();
      hintAnimation.current = null;
      setBack(true);
      requestAnimationFrame(() => stage.style.removeProperty("transform"));
      return;
    }
    setBack((current) => !current);
  };

  useEffect(() => {
    if (!chosen || back) return;
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    if (motionPreference.matches) return;

    const stage = flipStage.current;
    if (!stage?.animate) return;

    const playHint = () => {
      if (
        motionPreference.matches ||
        !flipStage.current ||
        hintAnimation.current?.playState === "running"
      )
        return;
      const animation = stage.animate(
        [
          {
            transform: "rotateY(0deg)",
            easing: "cubic-bezier(0.22, 0.68, 0.2, 1)",
          },
          {
            transform: "rotateY(45deg)",
            easing: "cubic-bezier(0.22, 0.68, 0.2, 1)",
          },
          { transform: "rotateY(0deg)" },
        ],
        { duration: 760, fill: "none" },
      );
      hintAnimation.current = animation;
      animation.onfinish = () => {
        if (hintAnimation.current === animation) hintAnimation.current = null;
      };
    };
    let repeatTimer: number | undefined;
    const initialTimer = window.setTimeout(() => {
      playHint();
      repeatTimer = window.setInterval(playHint, 10000);
    }, 3000);

    const stopHintForReducedMotion = () => {
      if (!motionPreference.matches) return;
      window.clearTimeout(initialTimer);
      if (repeatTimer !== undefined) window.clearInterval(repeatTimer);
      hintAnimation.current?.cancel();
      hintAnimation.current = null;
    };
    motionPreference.addEventListener("change", stopHintForReducedMotion);
    return () => {
      window.clearTimeout(initialTimer);
      if (repeatTimer !== undefined) window.clearInterval(repeatTimer);
      hintAnimation.current?.cancel();
      hintAnimation.current = null;
      motionPreference.removeEventListener("change", stopHintForReducedMotion);
    };
  }, [back, chosen]);

  useLayoutEffect(() => {
    if (back || !frontFace.current) return;
    const face = frontFace.current;
    const stack = face.closest<HTMLElement>(".public-card");
    const measure = () => {
      const nextStackHeight = stack?.offsetHeight;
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
        <div>
          {[
            ["en", "English"],
            ["tr", "Türkçe"],
            ["ar", "العربية"],
          ].map(([code, label]) => (
            <button
              type="button"
              className="secondary full"
              key={code}
              onClick={() => saveCardLanguage(code as Locale)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    );
  return (
    <>
      <div className="card-flip-shell">
        <div
          className={`card-flip-stage${back ? " is-back" : ""}`}
          id="customer-card-flip-stage"
          ref={flipStage}
        >
          <div
            className="card-flip-face card-flip-front"
            id="customer-card-front"
            ref={frontFace}
            role="button"
            tabIndex={back ? -1 : 0}
            aria-label={t("اعرض ظهر البطاقة")}
            aria-expanded={back}
            aria-controls="customer-card-back"
            aria-hidden={back}
            inert={back}
            onClick={back ? undefined : flipCard}
            onKeyDown={
              back
                ? undefined
                : (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      flipCard();
                    }
                  }
            }
          >
            {children}
          </div>
          <div
            className="card-flip-face card-flip-back"
            id="customer-card-back"
            aria-hidden={!back}
            inert={!back}
          >
            <section className="review-panel">
              <Review
                token={token}
                reviewed={reviewed}
                maps={maps}
                shop={shop}
              />
            </section>
          </div>
        </div>
        <button
          type="button"
          className="card-flip-hint"
          aria-label={
            back ? t("اعرض الوجه الأمامي للبطاقة") : t("اعرض ظهر البطاقة")
          }
          aria-controls="customer-card-flip-stage"
          aria-pressed={back}
          onClick={flipCard}
        >
          <span className="card-flip-hint-label" data-label={turnLabel}>
            {turnLabel}
          </span>
        </button>
      </div>
      {!back && (
        <>
          <p>{t("احفظ رابط البطاقة في المفضلة. لا تشاركه مع الآخرين.")}</p>
          {(wallet || googleWallet) && (
            <WalletDownload
              token={token}
              language={lang}
              googleWallet={googleWallet}
              appleWallet={wallet}
            />
          )}
          <a className="button secondary full" href={`/card/${token}`}>
            {t("تحديث البطاقة")}
          </a>
        </>
      )}
    </>
  );
}
