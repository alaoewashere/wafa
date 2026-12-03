import {
  admin,
  authorized,
  passType,
  walletCard,
  walletReady,
} from "@/lib/wallet";
export const runtime = "nodejs";
type Params = {
  params: Promise<{
    deviceLibraryIdentifier: string;
    passTypeIdentifier: string;
    serialNumber: string;
  }>;
};
async function resolve(request: Request, context: Params) {
  const { deviceLibraryIdentifier, passTypeIdentifier, serialNumber } =
    await context.params;
  if (
    !walletReady() ||
    passTypeIdentifier !== passType() ||
    !/^[A-Za-z0-9_-]{16,256}$/.test(deviceLibraryIdentifier)
  )
    return null;
  const card = await walletCard(serialNumber);
  if (!card || !authorized(request, card.auth_token)) return null;
  return { card, deviceLibraryIdentifier };
}
export async function POST(request: Request, context: Params) {
  try {
    const result = await resolve(request, context);
    if (!result) return new Response(null, { status: 401 });
    const body = await request.json();
    if (
      typeof body.pushToken !== "string" ||
      !/^[A-Za-z0-9_-]{16,512}$/.test(body.pushToken)
    )
      return new Response(null, { status: 400 });
    const client = admin();
    const { error: deviceError } = await client
      .from("wallet_devices")
      .upsert({
        device_id: result.deviceLibraryIdentifier,
        push_token: body.pushToken,
      });
    if (deviceError) throw deviceError;
    const { data: prior } = await client
      .from("wallet_registrations")
      .select("device_id")
      .eq("customer_id", result.card.customer_id)
      .eq("device_id", result.deviceLibraryIdentifier)
      .maybeSingle();
    if (prior) return new Response(null, { status: 200 });
    const { error } = await client
      .from("wallet_registrations")
      .insert({
        customer_id: result.card.customer_id,
        device_id: result.deviceLibraryIdentifier,
      });
    if (error) throw error;
    return new Response(null, { status: 201 });
  } catch (error) {
    console.error("Wallet registration failed", error);
    return new Response(null, { status: 503 });
  }
}
export async function DELETE(request: Request, context: Params) {
  try {
    const result = await resolve(request, context);
    if (!result) return new Response(null, { status: 401 });
    const client = admin();
    const { error } = await client
      .from("wallet_registrations")
      .delete()
      .eq("customer_id", result.card.customer_id)
      .eq("device_id", result.deviceLibraryIdentifier);
    if (error) throw error;
    return new Response(null, { status: 200 });
  } catch (error) {
    console.error("Wallet unregistration failed", error);
    return new Response(null, { status: 503 });
  }
}
