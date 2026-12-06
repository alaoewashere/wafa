"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { recordVisit, stampVisitDay } from "@/app/actions";
import { useLanguage } from "./language";
import type { Customer, ActionState } from "@/lib/types";
export type Visit = {
  id: string;
  customer_id: string;
  visit_day: string;
  stamped_event: string | null;
  source: string;
};
export function VisitForm({
  customers,
  day,
  token,
}: {
  customers: Pick<Customer, "id" | "name">[];
  day: string;
  token?: string;
}) {
  const { t } = useLanguage();
  const [state, action, pending] = useActionState(recordVisit, {});
  return (
    <form action={action} className="visit-form">
      <input type="hidden" name="day" value={day} />
      {token && <input type="hidden" name="token" value={token} />}
      {token ? (
        <input type="hidden" name="customer" value={customers[0].id} />
      ) : (
        <select
          name="customer"
          required
          aria-label={t("الزبون")}
          defaultValue=""
        >
          <option value="" disabled>
            {t("اختر الزبون")}
          </option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      )}
      <button className="secondary" disabled={pending} aria-busy={pending}>
        {t(token ? "تسجيل زيارة اليوم" : "إضافة زيارة فائتة")}
      </button>
      <p role="status">{t(state.error ?? state.message ?? "")}</p>
    </form>
  );
}
function Bulk({ day }: { day: string }) {
  const { t } = useLanguage();
  const [confirm, setConfirm] = useState(false);
  const [state, action, pending] = useActionState<
    ActionState & { stamped?: number; skipped?: number },
    FormData
  >(stampVisitDay, {});
  return (
    <div>
      {!confirm ? (
        <button className="primary" onClick={() => setConfirm(true)}>
          {t("ختم زبائن هذا اليوم")}
        </button>
      ) : (
        <form action={action}>
          <input type="hidden" name="day" value={day} />
          <p>{t("سيتم تخطي المختومين وفترة الانتظار والمكافآت الجاهزة.")}</p>
          <button className="primary" disabled={pending} aria-busy={pending}>
            {t(pending ? "جارٍ التنفيذ…" : "تأكيد الختم")}
          </button>{" "}
          <button
            type="button"
            className="secondary"
            disabled={pending}
            onClick={() => setConfirm(false)}
          >
            {t("إلغاء")}
          </button>
        </form>
      )}
      <p role="status">
        {t(state.error ?? state.message ?? "")}
        {state.stamped !== undefined &&
          ` · ${t("تم الختم")}: ${state.stamped} · ${t("تم التخطي")}: ${state.skipped}`}
      </p>
    </div>
  );
}
export function VisitCalendar({
  visits,
  customers,
  month,
  day,
  today,
  owner,
  rewardStamps,
}: {
  visits: Visit[];
  customers: Customer[];
  month: string;
  day: string;
  today: string;
  owner: boolean;
  rewardStamps: number;
}) {
  const { t, lang } = useLanguage();
  const locale = lang === "ar" ? "ar" : lang === "tr" ? "tr-TR" : "en-GB";
  const first = new Date(month + "-01T12:00:00Z");
  const year = first.getUTCFullYear(),
    m = first.getUTCMonth();
  const days = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 1) % 7;
  const adjacent = (delta: number) =>
    new Date(Date.UTC(year, m + delta, 1, 12)).toISOString().slice(0, 7);
  const selected = visits.filter((v) => v.visit_day === day);
  const counts = new Map<string, number>();
  visits.forEach((v) =>
    counts.set(v.visit_day, (counts.get(v.visit_day) ?? 0) + 1),
  );
  const names = new Map(customers.map((c) => [c.id, c]));
  return (
    <section className="panel visit-calendar">
      <header className="calendar-heading">
        <div>
          <h2>{t("زيارات الزبائن")}</h2>
          <p>
            {first.toLocaleDateString(locale, {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}
          </p>
        </div>
        <div className="calendar-nav" role="navigation" aria-label={t("الشهر")}>
          <Link
            className="secondary"
            href={`?month=${adjacent(-1)}`}
            aria-label={t("الشهر السابق")}
          >
            ‹
          </Link>{" "}
          <Link
            className="secondary"
            href={`?month=${today.slice(0, 7)}&day=${today}`}
          >
            {t("اليوم")}
          </Link>{" "}
          {month < today.slice(0, 7) && (
            <Link
              className="secondary"
              href={`?month=${adjacent(1)}`}
              aria-label={t("الشهر التالي")}
            >
              ›
            </Link>
          )}
        </div>
      </header>
      <div className="calendar-grid">
        {Array.from({ length: 7 }, (_, i) => (
          <strong key={i}>
            {new Date(Date.UTC(2026, 0, 3 + i, 12)).toLocaleDateString(locale, {
              weekday: "short",
              timeZone: "UTC",
            })}
          </strong>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          return date > today ? (
            <span className="calendar-future" key={date}>
              {i + 1}
            </span>
          ) : (
            <Link
              key={date}
              className={`calendar-day ${date === day ? "active" : ""}`}
              href={`?month=${month}&day=${date}`}
              aria-current={date === day ? "date" : undefined}
              aria-label={`${date}: ${counts.get(date) ?? 0} ${t("زيارة")}`}
            >
              <strong>{i + 1}</strong>
              <span>{counts.get(date) ?? 0}</span>
            </Link>
          );
        })}
      </div>
      <div className="calendar-detail">
        <h3>
          {new Date(day + "T12:00:00Z").toLocaleDateString(locale, {
            dateStyle: "full",
            timeZone: "UTC",
          })}
        </h3>
        <p>{t("حسب المنطقة الزمنية للمحل. الزيارة لا تضيف ختماً تلقائياً.")}</p>
        {selected.length ? (
          <>
            <ul className="visit-list">
              {selected.map((v) => {
                const c = names.get(v.customer_id);
                return (
                  <li key={v.id}>
                    <Link href={`/dashboard/customers/${v.customer_id}`}>
                      {c?.name ?? t("الزبون")}
                    </Link>
                    <span>
                      {t(v.stamped_event ? "تم الختم" : "بانتظار الختم")}
                    </span>
                    <span dir="ltr">
                      {c?.stamps ?? 0} / {rewardStamps}
                    </span>
                  </li>
                );
              })}
            </ul>
            {owner && <Bulk key={day} day={day} />}
          </>
        ) : (
          <p>{t("لا توجد زيارات لهذا اليوم")}</p>
        )}
        {owner && (
          <VisitForm
            key={`manual${day}`}
            customers={customers.filter(
              (c) => !selected.some((v) => v.customer_id === c.id),
            )}
            day={day}
          />
        )}
      </div>
    </section>
  );
}
