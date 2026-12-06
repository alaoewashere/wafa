import { VisitForm } from "@/components/visit-calendar";
import { dayKey } from "@/lib/time";
import { db } from "@/lib/supabase";
import { getI18n } from "@/lib/i18n-server";
import { redirect, notFound } from "next/navigation";
import { LoyaltyControls } from "@/components/forms";
import type { Customer } from "@/lib/types";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Scan({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const { t, lang } = await getI18n();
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
          <h1>{t("غير متاح")}</h1>
          <p>{t("لا تملك صلاحية لهذه البطاقة أو أن الرابط غير صالح.")}</p>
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
        <Link className="button secondary scan-back" href="/dashboard">
          {lang === "ar" ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          {t("العودة إلى لوحة التحكم")}
        </Link>
        <img className="setup-logo" src="/brand/wafa-cat-icon.svg" alt="Wafa" />
        <h1>{c.name}</h1>
        <p>{lang === "ar" ? shop.name_ar : shop.name_en}</p>
        <div className="scan-count" dir="ltr">
          {c.stamps}
          <span> / {shop.reward_stamps}</span>
        </div>
        <p>
          {c.stamps >= shop.reward_stamps
            ? t("المكافأة جاهزة للاستبدال")
            : t("كل زيارة تقرّبهم من الهدية.")}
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
          rewardStamps={shop.reward_stamps}
          timezone={shop.timezone}
        />
      </section>
    </main>
  );
}
