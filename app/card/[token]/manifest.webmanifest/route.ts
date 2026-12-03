import { cardManifest } from "@/lib/card-manifest";
import { db } from "@/lib/supabase";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 404 });
  const { data, error } = await (await db()).rpc("read_card", { token });
  if (error || !data) return new Response(null, { status: 404 });
  return Response.json(cardManifest(token), {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
