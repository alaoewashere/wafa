import { admin, passType, walletReady } from "@/lib/wallet";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      deviceLibraryIdentifier: string;
      passTypeIdentifier: string;
    }>;
  },
) {
  const { deviceLibraryIdentifier, passTypeIdentifier } = await params;
  if (
    !walletReady() ||
    passTypeIdentifier !== passType() ||
    !/^[A-Za-z0-9_-]{16,256}$/.test(deviceLibraryIdentifier)
  )
    return new Response(null, { status: 404 });
  try {
    const client = admin();
    const { data: device } = await client
      .from("wallet_devices")
      .select("device_id")
      .eq("device_id", deviceLibraryIdentifier)
      .maybeSingle();
    if (!device) return new Response(null, { status: 204 });
    const { data: registrations, error } = await client
      .from("wallet_registrations")
      .select("wallet_passes!inner(serial,update_tag)")
      .eq("device_id", deviceLibraryIdentifier);
    if (error) throw error;
    const since = Number(
      new URL(request.url).searchParams.get("passesUpdatedSince") ?? -1,
    );
    const current = (registrations ?? []).map(
      (r) =>
        r.wallet_passes as unknown as { serial: string; update_tag: number },
    );
    const updated = current.filter(
      (r) => !Number.isFinite(since) || r.update_tag > since,
    );
    if (!updated.length) return new Response(null, { status: 204 });
    return Response.json(
      {
        serialNumbers: updated.map((r) => r.serial),
        lastUpdated: String(Math.max(...current.map((r) => r.update_tag))),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Wallet update listing failed", error);
    return new Response(null, { status: 503 });
  }
}
