import { randomBytes } from "node:crypto";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { JoinForm } from "@/components/forms";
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
  return (
    <main className="center">
      <section className="auth-card">
        <img
          className="auth-logo"
          src="/brand/wafa-cat-logo-dark.svg"
          alt="Wafa"
        />
        <h1>أهلاً بك في {data.name_ar}</h1>
        <p>{data.branch} · خمس زيارات والحلاقة السادسة هدية.</p>
        <JoinForm
          slug={slug}
          card={randomBytes(32).toString("hex")}
          stamp={randomBytes(32).toString("hex")}
        />
      </section>
    </main>
  );
}
