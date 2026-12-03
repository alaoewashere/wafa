import { VisitCalendar, type Visit } from "@/components/visit-calendar";
import { dayKey } from "@/lib/time";
import { getI18n } from "@/lib/i18n-server";
import { workspace, verifiedUser } from "@/lib/workspace";
import type { ReviewMetrics } from "@/components/review-analytics";
import {
  Shell,
  Overview,
  CustomerList,
  Details,
  Rewards,
  ShopQR,
  Reports,
  Settings,
  ScanPage,
} from "@/components/dashboard";
import { notFound } from "next/navigation";
export default async function Dashboard({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{
    q?: string;
    ready?: string;
    month?: string;
    day?: string;
  }>;
}) {
  const [i18n, w, routeParams, search, result] = await Promise.all([
    getI18n(),
    workspace(),
    params,
    searchParams,
    (async () => {
      const { client } = await verifiedUser();
      const shops = await client.from("shops").select("id,name_ar,name_en");
      return { shops, client };
    })(),
  ]);
  const { lang } = i18n;
  const { path = [] } = routeParams;
  const key = path.join("/");
  const { data: shops } = result.shops;
  const client = result.client;
  let screen: React.ReactNode;
  if (!key) {
    screen = <Overview w={w} />;
  } else if (key === "customers") {
    const today = dayKey(new Date(), w.shop.timezone);
    const requested = search.month ?? today.slice(0, 7);
    const month =
      /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) &&
      requested <= today.slice(0, 7) &&
      requested >= "2000-01"
        ? requested
        : today.slice(0, 7);
    const candidate =
      search.day ?? (month === today.slice(0, 7) ? today : month + "-01");
    const day =
      /^\d{4}-\d{2}-\d{2}$/.test(candidate) &&
      candidate.startsWith(month) &&
      candidate <= today &&
      !isNaN(Date.parse(candidate)) &&
      new Date(candidate).toISOString().slice(0, 10) === candidate
        ? candidate
        : month + "-01";
    const next = new Date(month + "-01T12:00:00Z");
    next.setUTCMonth(next.getUTCMonth() + 1);
    const visits: Visit[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client
        .from("customer_visits")
        .select("id,customer_id,visit_day,stamped_event,source")
        .eq("shop_id", w.shop.id)
        .gte("visit_day", month + "-01")
        .lt("visit_day", next.toISOString().slice(0, 10))
        .order("id")
        .range(offset, offset + 999);
      if (error) throw Error("Visit calendar unavailable");
      visits.push(...(data ?? []));
      if ((data?.length ?? 0) < 1000) break;
    }
    screen = (
      <>
        <VisitCalendar
          visits={visits}
          customers={w.customers}
          month={month}
          day={day}
          today={today}
          owner={w.role === "owner"}
        />
        <details open={!!search.q || search.ready === "1"}>
          <summary>
            {lang === "ar"
              ? "كل الزبائن"
              : lang === "tr"
                ? "Tüm müşteriler"
                : "All customers"}
          </summary>
          <CustomerList w={w} query={search.q} ready={search.ready === "1"} />
        </details>
      </>
    );
  } else if (path[0] === "customers" && path.length === 2) {
    const c = w.customers.find((c) => c.id === path[1]);
    if (!c) notFound();
    const { data: token, error } = await client.rpc("customer_qr", { c: c.id });
    if (error) throw Error("QR unavailable");
    screen = <Details w={w} c={c} token={token} />;
  } else if (key === "rewards") screen = <Rewards w={w} />;
  else if (key === "scan") screen = <ScanPage />;
  else if (key === "qr") screen = <ShopQR w={w} />;
  else if (key === "reports") {
    const { data: metrics, error } = await client.rpc("review_analytics", {
      s: w.shop.id,
    });
    if (error) throw Error("Review analytics unavailable");
    screen = <Reports w={w} metrics={metrics as ReviewMetrics} />;
  } else if (key === "settings") screen = <Settings w={w} />;
  else notFound();
  return (
    <Shell
      w={w}
      path={key}
      memberships={(shops ?? []).map((s) => ({
        id: s.id,
        name: lang === "ar" ? s.name_ar : s.name_en,
      }))}
    >
      {screen}
    </Shell>
  );
}
