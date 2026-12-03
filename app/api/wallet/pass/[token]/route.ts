import { db } from "@/lib/supabase";
import { buildPass, passResponse, walletCard, walletReady } from "@/lib/wallet";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 404 });
  if (!walletReady())
    return new Response("Wallet unavailable", { status: 503 });
  const { data, error } = await (await db()).rpc("read_card", { token });
  if (error || !data?.wallet_serial) return new Response(null, { status: 404 });
  try {
    const card = await walletCard(data.wallet_serial);
    if (!card) return new Response(null, { status: 404 });
    return passResponse(
      await buildPass(
        card,
        new URL(request.url).searchParams.get("lang") ?? "ar",
      ),
    );
  } catch (error) {
    console.error("Wallet pass generation failed", error);
    return new Response("Wallet unavailable", { status: 503 });
  }
}
