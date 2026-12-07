import { randomBytes } from "node:crypto";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { JoinForm } from "@/components/forms";
import { getI18n } from "@/lib/i18n-server";
export const dynamic = "force-dynamic";
export default async function Join({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!/^[a-f0-9]{32}$/.test(slug)) notFound();
  const { data, error } = await (await db()).rpc("join_info", { slug });
  if (error || !data) notFound();
  const { lang } = await getI18n();
  const shopName = lang === "ar" ? data.name_ar : data.name_en || data.name_ar;
  const welcome =
    lang === "ar"
      ? `أهلاً بك في ${shopName}`
      : lang === "tr"
        ? `${shopName}, hoş geldiniz`
        : `Welcome to ${shopName}`;
  const programIntro =
    lang === "ar"
      ? "خمس زيارات والحلاقة السادسة هدية."
      : lang === "tr"
        ? "Beş ziyaret, altıncı saç kesimi bizden."
        : "Five visits, and your sixth haircut is free.";
  return (
    <main className="center" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <section className="auth-card">
        <img
          className="auth-logo"
          src="/brand/wafa-cat-logo-dark.svg"
          alt="Wafa"
        />
        <h1>{welcome}</h1>
        <p>
          {data.branch} · {programIntro}
        </p>
        <JoinForm
          slug={slug}
          card={randomBytes(32).toString("hex")}
          stamp={randomBytes(32).toString("hex")}
        />
      </section>
    </main>
  );
}
