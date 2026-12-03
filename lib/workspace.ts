import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "./supabase";
import type { Workspace } from "./types";
export const verifiedUser = cache(async () => {
  const client = await db();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || !user.email_confirmed_at || user.is_anonymous)
    redirect("/login");
  return { client, user };
});
export const workspace = cache(async (): Promise<Workspace> => {
  const { client, user } = await verifiedUser();
  const { data: members, error } = await client
    .from("shop_memberships")
    .select("shop_id,role")
    .eq("user_id", user.id)
    .eq("active", true)
    .order("created_at");
  if (error)
    throw Error("تعذّر تحميل مساحة العمل. تحقق من إعداد قاعدة البيانات.");
  if (!members?.length) redirect("/onboarding/workspace");
  const selected = (await cookies()).get("wafa-workspace")?.value;
  const member = members.find((m) => m.shop_id === selected) ?? members[0];
  const results = await Promise.all([
    client.from("shops").select("*").eq("id", member.shop_id).single(),
    client
      .from("branches")
      .select("*")
      .eq("shop_id", member.shop_id)
      .order("created_at")
      .limit(1)
      .single(),
    allRows(client, "customers", member.shop_id),
    allRows(client, "stamp_events", member.shop_id),
  ]);
  if (results.some((r) => r.error))
    throw Error("تعذّر تحميل البيانات. حاول مجدداً.");
  return {
    shop: results[0].data,
    branch: results[1].data,
    customers: results[2].data ?? [],
    events: results[3].data ?? [],
    role: member.role,
  } as Workspace;
});

async function allRows(
  client: Awaited<ReturnType<typeof db>>,
  table: "customers" | "stamp_events",
  shop: string,
) {
  let data: Record<string, unknown>[] = [];
  for (let offset = 0; ; offset += 1000) {
    const result = await client
      .from(table)
      .select("*")
      .eq("shop_id", shop)
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 999);
    if (result.error) return { data: null, error: result.error };
    data = data.concat(result.data ?? []);
    if ((result.data?.length ?? 0) < 1000) return { data, error: null };
  }
}
