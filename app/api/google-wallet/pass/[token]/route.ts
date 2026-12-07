import { db } from "@/lib/supabase";
import {
  createGoogleWalletSaveUrl,
  googleWalletReady,
} from "@/lib/google-wallet";

export const runtime = "nodejs";

const privateResponseHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 404 });
  if (!googleWalletReady())
    return new Response("Google Wallet unavailable", {
      status: 503,
      headers: privateResponseHeaders,
    });

  const client = await db();
  const { data, error } = await client.rpc("read_card", { token });
  const stamps = Number(data?.stamps);
  const rewardStamps = Number(data?.reward_stamps);
  if (
    error ||
    !data?.wallet_serial ||
    typeof data.name !== "string" ||
    typeof data.shop_name !== "string" ||
    typeof data.stamp_token !== "string" ||
    !Number.isSafeInteger(stamps) ||
    stamps < 0 ||
    !Number.isSafeInteger(rewardStamps) ||
    rewardStamps < 1
  )
    return new Response(null, { status: 404, headers: privateResponseHeaders });
  try {
    const { data: context, error: contextError } = await client.rpc(
      "customer_review_context",
      { token },
    );
    if (contextError || !context)
      return new Response(null, {
        status: 404,
        headers: privateResponseHeaders,
      });
    const card = {
      serial: data.wallet_serial,
      name: data.name,
      stamps,
      reward_stamps: rewardStamps,
      stamp_icon: data.stamp_icon,
      shop_name: data.shop_name,
      shop_name_en: context.shop_name_en ?? undefined,
      stamp_token: data.stamp_token,
    };
    const location = await createGoogleWalletSaveUrl(card);
    return new Response(null, {
      status: 303,
      headers: { ...privateResponseHeaders, Location: location },
    });
  } catch (error) {
    console.error("Google Wallet save link generation failed", error);
    return new Response("Google Wallet unavailable", {
      status: 503,
      headers: privateResponseHeaders,
    });
  }
}
