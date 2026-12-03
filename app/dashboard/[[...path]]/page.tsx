import { getI18n } from "@/lib/i18n-server";
import { workspace, verifiedUser } from "@/lib/workspace";
import {
  Shell,
  Overview,
  CustomerList,
  Details,
  Rewards,
  ShopQR,
  Reports,
  Settings,
} from "@/components/dashboard";
import { notFound } from "next/navigation";
export default async function Dashboard({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ q?: string; ready?: string }>;
}) {
  const { lang } = await getI18n();
  const w = await workspace();
  const { path = [] } = await params;
  const search = await searchParams;
  const key = path.join("/");
  const { client } = await verifiedUser();
  const { data: shops } = await client
    .from("shops")
    .select("id,name_ar,name_en");
  let screen: React.ReactNode;
  if (!key) screen = <Overview w={w} />;
  else if (key === "customers")
    screen = (
      <CustomerList w={w} query={search.q} ready={search.ready === "1"} />
    );
  else if (path[0] === "customers" && path.length === 2) {
    const c = w.customers.find((c) => c.id === path[1]);
    if (!c) notFound();
    const { data: token, error } = await client.rpc("customer_qr", { c: c.id });
    if (error) throw Error("QR unavailable");
    screen = <Details w={w} c={c} token={token} />;
  } else if (key === "rewards") screen = <Rewards w={w} />;
  else if (key === "qr") screen = <ShopQR w={w} />;
  else if (key === "reports") screen = <Reports w={w} />;
  else if (key === "settings") screen = <Settings w={w} />;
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
