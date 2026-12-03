import { VisitForm } from "@/components/visit-calendar";
import { dayKey } from "@/lib/time";
import { db } from "@/lib/supabase";
import { redirect, notFound } from "next/navigation";
import { LoyaltyControls } from "@/components/forms";
import type { Customer } from "@/lib/types";
export const dynamic = "force-dynamic";
export default async function Scan({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const client = await db();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user?.email_confirmed_at)
    redirect("/login?next=" + encodeURIComponent("/s/" + token));
  const { data, error } = await client.rpc("scan_customer", { token });
  if (error || !data)
    return (
      <main className="center">
        <section className="auth-card">
          <h1>غير متاح</h1>
          <p>لا تملك صلاحية لهذه البطاقة أو أن الرابط غير صالح.</p>
        </section>
      </main>
    );
  const c = data as Customer;
  const { data: shop } = await client
    .from("shops")
    .select("*")
    .eq("id", c.shop_id)
    .single();
  if (!shop) notFound();
  return (
    <main className="center">
      <section className="auth-card scan">
        <img className="setup-logo" src="/brand/wafa-cat-icon.svg" alt="Wafa" />
        <h1>{c.name}</h1>
        <p>{shop.name_ar}</p>
        <div className="scan-count" dir="ltr">
          {c.stamps}
          <span> / 5</span>
        </div>
        <p>
          {c.stamps === 5
            ? "المكافأة جاهزة للاستبدال"
            : "كل زيارة تقرّبهم من الهدية."}
        </p>
        <VisitForm
          customers={[c]}
          day={dayKey(new Date(), shop.timezone)}
          token={token}
        />
        <LoyaltyControls
          key={c.version}
          customer={c}
          cooldown={shop.cooldown_minutes}
          timezone={shop.timezone}
        />
      </section>
    </main>
  );
}
