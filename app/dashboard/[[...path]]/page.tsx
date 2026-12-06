import { VisitCalendar, type Visit } from "@/components/visit-calendar";
import { dayKey } from "@/lib/time";
import { getI18n } from "@/lib/i18n-server";
import { workspaceFor, verifiedUser } from "@/lib/workspace";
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
  const [i18n, routeParams, search] = await Promise.all([
    getI18n(),
    params,
    searchParams,
  ]);
  const { path = [] } = routeParams;
  const key = path.join("/");
  const customerId =
    path[0] === "customers" && path.length === 2 ? path[1] : "";
  const needCustomers = !key || key === "customers" || !!customerId;
  const needEvents = !key;
  const recentEvents = key === "reports" ? 100 : 0;
  const w = await workspaceFor(
    needCustomers,
    needEvents,
    customerId,
    recentEvents,
    key === "rewards",
  );
  const { client } = await verifiedUser();
  const shops =
    (w.membershipCount ?? 1) > 1
      ? await client.from("shops").select("id,name_ar,name_en")
      : { data: [], error: null };
  const { lang } = i18n;
  const { data: shopRows } = shops;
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
          rewardStamps={w.shop.reward_stamps}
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
    const [{ data: token, error }, activity] = await Promise.all([
      client.rpc("customer_qr", { c: c.id }),
      client
        .from("stamp_events")
        .select("*")
        .eq("shop_id", w.shop.id)
        .eq("customer_id", c.id)
        .order("created_at", { ascending: false }),
    ]);
    if (error || activity.error) throw Error("Customer details unavailable");
    screen = (
      <Details w={{ ...w, events: activity.data ?? [] }} c={c} token={token} />
    );
  } else if (key === "rewards") screen = <Rewards w={w} />;
  else if (key === "scan") screen = <ScanPage />;
  else if (key === "qr") screen = <ShopQR w={w} />;
  else if (key === "reports") {
    const customerIds = [
      ...new Set(w.events.map((event) => event.customer_id)),
    ];
    const [analytics, recentCustomers] = await Promise.all([
      client.rpc("review_analytics", { s: w.shop.id }),
      customerIds.length
        ? client.from("customers").select("*").in("id", customerIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (analytics.error || recentCustomers.error)
      throw Error("Reports unavailable");
    screen = (
      <Reports
        w={{ ...w, customers: recentCustomers.data ?? [] }}
        metrics={analytics.data as ReviewMetrics}
      />
    );
  } else if (key === "settings") screen = <Settings w={w} />;
  else notFound();
  return (
    <Shell
      w={w}
      path={key}
      memberships={(shopRows ?? []).map((s) => ({
        id: s.id,
        name: lang === "ar" ? s.name_ar : s.name_en,
      }))}
    >
      {screen}
    </Shell>
  );
}
