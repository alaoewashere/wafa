import { AuthForm } from "@/components/forms";
import { verifiedUser } from "@/lib/workspace";
import { redirect } from "next/navigation";
export default async function Setup() {
  const { client, user } = await verifiedUser();
  const { data, error } = await client
    .from("shop_memberships")
    .select("shop_id")
    .eq("user_id", user.id)
    .eq("active", true)
    .limit(1);
  if (error) throw Error("Database setup required");
  if (data?.length) redirect("/dashboard");
  return (
    <main className="center">
      <AuthForm kind="setup" />
    </main>
  );
}
