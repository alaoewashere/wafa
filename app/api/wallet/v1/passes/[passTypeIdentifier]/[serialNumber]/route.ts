import {
  authorized,
  buildPass,
  passResponse,
  passType,
  walletCard,
  walletReady,
} from "@/lib/wallet";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      passTypeIdentifier: string;
      serialNumber: string;
      lang?: string;
    }>;
  },
) {
  const { passTypeIdentifier, serialNumber, lang } = await params;
  if (passTypeIdentifier !== passType() || !walletReady())
    return new Response(null, { status: 404 });
  try {
    const card = await walletCard(serialNumber);
    if (!card || !authorized(request, card.auth_token))
      return new Response(null, { status: 401 });
    return passResponse(await buildPass(card, lang));
  } catch (error) {
    console.error("Wallet update failed", error);
    return new Response(null, { status: 503 });
  }
}
