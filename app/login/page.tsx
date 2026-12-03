import { AuthForm } from "@/components/forms";
import { db } from "@/lib/supabase";
import { redirect } from "next/navigation";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const {
    data: { user },
  } = await (await db()).auth.getUser();
  if (user?.email_confirmed_at) redirect("/dashboard");
  const p = await searchParams;
  return (
    <main className="center">
      <AuthForm kind="login" next={p.next} verificationError={!!p.error} />
    </main>
  );
}
