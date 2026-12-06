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
const loadWorkspace = cache(
  async (
    includeCustomers: boolean,
    includeEvents: boolean,
    customerId: string,
    recentEvents: number,
    readyCustomers: boolean,
  ): Promise<Workspace> => {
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
    const shop = await client
      .from("shops")
      .select("*")
      .eq("id", member.shop_id)
      .single();
    if (shop.error)
      throw Error("تعذّر تحميل بيانات المحل. تحقق من إعداد قاعدة البيانات.");
    const [branch, customers, events] = await Promise.all([
      client
        .from("branches")
        .select("*")
        .eq("shop_id", member.shop_id)
        .order("created_at")
        .limit(1)
        .single(),
      customerId
        ? client
            .from("customers")
            .select("*")
            .eq("shop_id", member.shop_id)
            .eq("id", customerId)
            .then((result) => ({ data: result.data, error: result.error }))
        : includeCustomers
          ? allRows(client, "customers", member.shop_id)
          : readyCustomers
            ? client
                .from("customers")
                .select("*")
                .eq("shop_id", member.shop_id)
                .gte("stamps", shop.data.reward_stamps)
                .order("created_at", { ascending: false })
            : Promise.resolve({ data: [], error: null }),
      includeEvents || recentEvents > 0
        ? recentEvents > 0
          ? client
              .from("stamp_events")
              .select("*")
              .eq("shop_id", member.shop_id)
              .order("created_at", { ascending: false })
              .limit(recentEvents)
              .then((result) => ({ data: result.data, error: result.error }))
          : allRows(client, "stamp_events", member.shop_id)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if ([branch, customers, events].some((r) => r.error))
      throw Error("تعذّر تحميل البيانات. حاول مجدداً.");
    return {
      shop: shop.data,
      branch: branch.data,
      customers: customers.data ?? [],
      events: events.data ?? [],
      role: member.role,
      membershipCount: members.length,
    } as Workspace;
  },
);

export const workspace = () => loadWorkspace(true, true, "", 0, false);
export const workspaceFor = (
  customers: boolean,
  events: boolean,
  customerId = "",
  recentEvents = 0,
  readyCustomers = false,
) => loadWorkspace(customers, events, customerId, recentEvents, readyCustomers);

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
