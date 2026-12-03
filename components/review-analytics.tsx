import { getI18n } from "@/lib/i18n-server";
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
        data.recent.map((r, i) => (
          <article className="review-entry" key={r.created_at + i}>
            <div>
              <strong dir="ltr">{r.rating} / 5 ★</strong>
              <time>
                {new Date(r.created_at).toLocaleDateString(
                  lang === "tr" ? "tr-TR" : lang === "en" ? "en-GB" : "ar",
                )}
              </time>
            </div>
            <p>{r.tags.map((tag) => t(tags[tag] ?? tag)).join(" · ")}</p>
            {r.comment && <p>{r.comment}</p>}
          </article>
        ))
      ) : (
        <p>{t("لا توجد تقييمات بعد")}</p>
      )}
    </section>
  );
}
