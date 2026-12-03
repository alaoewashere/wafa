import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { connect } from "node:http2";
import { createClient } from "@supabase/supabase-js";
import { PKPass } from "passkit-generator";
import sharp from "sharp";
import { certificatePem, privateKeyPem } from "./wallet-pem";

export const passType = () => process.env.WALLET_PASS_TYPE_ID ?? "";
export const walletReady = () =>
  Boolean(
    process.env.SUPABASE_SECRET_KEY &&
    process.env.WALLET_PASS_TYPE_ID &&
    process.env.WALLET_TEAM_ID &&
    (process.env.WALLET_SIGNER_CERT_PEM || process.env.WALLET_SIGNER_CERT) &&
    (process.env.WALLET_SIGNER_KEY_PEM || process.env.WALLET_SIGNER_KEY) &&
    (process.env.WALLET_WWDR_CERT_PEM || process.env.WALLET_WWDR_CERT) &&
    process.env.APP_URL?.startsWith("https://"),
  );
export function admin() {
  if (!process.env.SUPABASE_SECRET_KEY)
    throw new Error("Wallet database key missing");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
export type WalletCard = {
  serial: string;
  auth_token: string;
  customer_id: string;
  name: string;
  stamps: number;
  version: number;
  shop_name: string;
  stamp_token: string;
};
export async function walletCard(serial: string): Promise<WalletCard | null> {
  const { data, error } = await admin().rpc("wallet_card", { serial });
  if (error) throw error;
  return data as WalletCard | null;
}
export async function buildPass(card: WalletCard, language: string = "ar") {
  const lang = language === "tr" || language === "en" ? language : "ar";
  const text = {
    ar: {
      card: "بطاقة ولاء وفا",
      stamps: "الأختام",
      customer: "الزبون",
      shop: "المحل",
      reward: "المكافأة",
      ready: "مكافأتك جاهزة",
      rule: "خمس حلاقات، والسادسة هدية",
      scan: "امسح لإضافة ختم",
    },
    en: {
      card: "Wafa loyalty card",
      stamps: "Stamps",
      customer: "Customer",
      shop: "Shop",
      reward: "Reward",
      ready: "Your reward is ready",
      rule: "Five haircuts, the sixth is free",
      scan: "Scan to add a stamp",
    },
    tr: {
      card: "Wafa sadakat kartı",
      stamps: "Damgalar",
      customer: "Müşteri",
      shop: "İşletme",
      reward: "Ödül",
      ready: "Ödülünüz hazır",
      rule: "Beş saç kesimi, altıncısı hediye",
      scan: "Damga eklemek için tarayın",
    },
  }[lang];
  if (!walletReady()) throw new Error("Wallet signing is not configured");
  const artwork = await readFile(
    join(process.cwd(), "public/brand/wafa-cat.webp"),
  );
  const icon = await sharp(artwork)
    .resize(58, 58, { fit: "contain", background: "#131313" })
    .png()
    .toBuffer();
  const icon2x = await sharp(artwork)
    .resize(116, 116, { fit: "contain", background: "#131313" })
    .png()
    .toBuffer();
  const logo = await sharp(artwork)
    .resize(60, 60, { fit: "contain", background: "#131313" })
    .png()
    .toBuffer();
  const logo2x = await sharp(artwork)
    .resize(120, 120, { fit: "contain", background: "#131313" })
    .png()
    .toBuffer();
  const pass = new PKPass(
    {
      "icon.png": icon,
      "icon@2x.png": icon2x,
      "logo.png": logo,
      "logo@2x.png": logo2x,
      "pass.json": Buffer.from(
        JSON.stringify({
          formatVersion: 1,
          passTypeIdentifier: passType(),
          teamIdentifier: process.env.WALLET_TEAM_ID,
          organizationName: "Wafa",
          description: text.card,
          serialNumber: card.serial,
          authenticationToken: card.auth_token,
          webServiceURL: `${process.env.APP_URL}/api/wallet/${lang}`,
          logoText: "وفا",
          backgroundColor: "rgb(19, 19, 19)",
          foregroundColor: "rgb(255, 255, 255)",
          labelColor: "rgb(218, 217, 212)",
          storeCard: {
            primaryFields: [
              { key: "stamps", label: text.stamps, value: `${card.stamps}/5` },
            ],
            secondaryFields: [
              { key: "customer", label: text.customer, value: card.name },
            ],
            auxiliaryFields: [
              { key: "shop", label: text.shop, value: card.shop_name },
            ],
            backFields: [
              {
                key: "reward",
                label: text.reward,
                value: card.stamps === 5 ? text.ready : text.rule,
              },
            ],
          },
          barcodes: [
            {
              format: "PKBarcodeFormatQR",
              message: `${process.env.APP_URL}/s/${card.stamp_token}`,
              messageEncoding: "iso-8859-1",
              altText: text.scan,
            },
          ],
        }),
      ),
    },
    {
      wwdr: certificatePem((process.env.WALLET_WWDR_CERT_PEM || process.env.WALLET_WWDR_CERT)),
      signerCert: certificatePem((process.env.WALLET_SIGNER_CERT_PEM || process.env.WALLET_SIGNER_CERT)),
      signerKey: privateKeyPem(
        (process.env.WALLET_SIGNER_KEY_PEM || process.env.WALLET_SIGNER_KEY),
        process.env.WALLET_SIGNER_KEY_PASSPHRASE,
      ),
    },
  );
  return pass.getAsBuffer();
}
export const passResponse = (bytes: Buffer) =>
  new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": "attachment; filename=wafa.pkpass",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
export function authorized(request: Request, token: string) {
  return (
    token.length >= 16 &&
    request.headers.get("authorization") === `ApplePass ${token}`
  );
}
export async function notifyWallet(customerId: string) {
  if (!walletReady()) return;
  const client = admin();
  const { data: registrations, error: registrationError } = await client
    .from("wallet_registrations")
    .select("device_id")
    .eq("customer_id", customerId);
  if (registrationError) throw registrationError;
  if (!registrations?.length) return;
  const { data: devices, error: deviceError } = await client
    .from("wallet_devices")
    .select("device_id,push_token")
    .in(
      "device_id",
      registrations.map((r) => r.device_id),
    );
  if (deviceError) throw deviceError;
  if (!devices?.length) return;
  const session = connect("https://api.push.apple.com", {
    cert: certificatePem((process.env.WALLET_SIGNER_CERT_PEM || process.env.WALLET_SIGNER_CERT)),
    key: privateKeyPem(
      (process.env.WALLET_SIGNER_KEY_PEM || process.env.WALLET_SIGNER_KEY),
      process.env.WALLET_SIGNER_KEY_PASSPHRASE,
    ),
  });
  const failures: Error[] = [];
  session.on("error", (error) => failures.push(error));
  try {
    for (const device of devices) {
      try {
        await new Promise<void>((resolve, reject) => {
          const req = session.request({
            ":method": "POST",
            ":path": `/3/device/${device.push_token}`,
            "apns-topic": passType(),
            "apns-push-type": "background",
            "content-type": "application/json",
          });
          let status = 0;
          req.on("response", (headers) => {
            status = Number(headers[":status"]);
          });
          req.on("data", () => {});
          req.on("end", () =>
            status === 200
              ? resolve()
              : reject(new Error(`APNs status ${status}`)),
          );
          req.on("error", reject);
          req.setTimeout(10000, () => req.close());
          req.end("{}");
        });
      } catch (error) {
        failures.push(
          error instanceof Error ? error : new Error(String(error)),
        );
      }
    }
  } finally {
    session.close();
  }
  if (failures.length)
    throw new AggregateError(failures, "One or more Wallet pushes failed");
}
