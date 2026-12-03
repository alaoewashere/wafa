import { getI18n } from "@/lib/i18n-server";
import { Star } from "lucide-react";
export type ReviewMetrics = {
  rating: number | null;
  reviews: number;
  maps: number;
  wallet: number;
  recent: {
    rating: number;
    tags: string[];
    comment: string;
    created_at: string;
  }[];
};
const tags: Record<string, string> = {
  easy: "سهل الاستخدام",
  helpful: "مفيد",
  fast: "سريع",
  confusing: "يحتاج توضيح",
  problem: "واجهت مشكلة",
};
export async function ReviewAnalytics({ data }: { data: ReviewMetrics }) {
  const { t, lang } = await getI18n();
  return (
    <section className="panel review-analytics">
      <h2>{t("التقييمات والتفاعل")}</h2>
      <div className="review-metrics">
        <div>
          <span>{t("متوسط تقييم وفا")}</span>
          <strong>{data.rating === null ? "—" : `${data.rating} / 5`}</strong>
          <small>
            {data.reviews} {t("تقييم")}
          </small>
        </div>
        <div>
          <span>{t("زبائن فتحوا Google Maps")}</span>
          <strong>{data.maps}</strong>
        </div>
        <div>
          <span>{t("زبائن لديهم Apple Wallet")}</span>
          <strong>{data.wallet}</strong>
        </div>
      </div>
      <p className="review-note">
        {t(
          "إجمالي التقييمات وفتحات الرابط الفريدة. Wallet: بطاقات مسجّلة حالياً. فتح Google لا يؤكد كتابة تقييم.",
        )}
      </p>
      <h3>{t("آخر آراء الزبائن عن وفا")}</h3>
      {data.recent.length ? (
        <div className="review-list">
          {data.recent.map((r, i) => (
            <article className="review-entry" key={r.created_at + i}>
              <div className="review-entry-header">
                <strong className="review-rating" dir="ltr">
                  <Star size={15} fill="currentColor" aria-hidden="true" />
                  {r.rating} / 5
                </strong>
                <time dateTime={r.created_at}>
                  {new Date(r.created_at).toLocaleDateString(
                    lang === "tr"
                      ? "tr-TR"
                      : lang === "en"
                        ? "en-GB"
                        : "ar",
                  )}
                </time>
              </div>
              {r.tags.length > 0 && (
                <div className="review-tags">
                  {r.tags.map((tag) => (
                    <span key={tag}>{t(tags[tag] ?? tag)}</span>
                  ))}
                </div>
              )}
              {r.comment && (
                <p className="review-quote" title={r.comment}>
                  {r.comment}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p>{t("لا توجد تقييمات بعد")}</p>
      )}
    </section>
  );
}
