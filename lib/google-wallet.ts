import { admin, walletCard } from "./wallet";
import { publicAppUrl } from "./public-url";
import {
  buildGoogleWalletClaims,
  buildGoogleWalletClass,
  buildGoogleWalletObject,
  googleWalletObjectId,
  googleWalletSaveUrl,
  signGoogleWalletJwt,
  type GoogleWalletCard,
} from "./google-wallet-payload";

const oauthTokenUrl = "https://oauth2.googleapis.com/token";
const walletApiUrl = "https://walletobjects.googleapis.com/walletobjects/v1";
const walletScope = "https://www.googleapis.com/auth/wallet_object.issuer";
type ServiceAccount = {
  client_email?: string;
  private_key?: string;
  token_uri?: string;
};
let tokenCache: { value: string; expiresAt: number } | undefined;

function issuerId() {
  return process.env.GOOGLE_WALLET_ISSUER_ID ?? "";
}

function serviceAccount(): Required<
  Pick<ServiceAccount, "client_email" | "private_key">
> & { token_uri: string } {
  const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Google Wallet service account is not configured");
  let parsed: ServiceAccount;
  try {
    parsed = JSON.parse(raw) as ServiceAccount;
  } catch {
    throw new Error("Google Wallet service account JSON is invalid");
  }
  if (
    !parsed.client_email ||
    !parsed.private_key ||
    (parsed.token_uri && parsed.token_uri !== oauthTokenUrl)
  )
    throw new Error("Google Wallet service account fields are invalid");
  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key,
    token_uri: oauthTokenUrl,
  };
}

function publicLogoUrl(appUrl: string) {
  const candidate =
    process.env.GOOGLE_WALLET_LOGO_URL ||
    appUrl + "/brand/google-wallet/program-logo.png";
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export function googleWalletReady() {
  const appUrl = publicAppUrl();
  return Boolean(
    /^\d+$/.test(issuerId()) &&
      process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON &&
      appUrl.startsWith("https://") &&
      publicLogoUrl(appUrl),
  );
}

export async function createGoogleWalletSaveUrl(card: GoogleWalletCard) {
  if (!googleWalletReady())
    throw new Error("Google Wallet is not configured for this deployment");
  const appUrl = publicAppUrl();
  const logoUrl = publicLogoUrl(appUrl);
  const account = serviceAccount();
  const token = await accessToken();
  const passClass = buildGoogleWalletClass(card, issuerId(), appUrl, logoUrl);
  const classUrl =
    walletApiUrl + "/loyaltyClass/" + encodeURIComponent(passClass.id);
  const existing = await fetch(classUrl, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
  if (existing.status === 404) {
    const created = await fetch(walletApiUrl + "/loyaltyClass", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(passClass),
      cache: "no-store",
    });
    if (!created.ok && created.status !== 409)
      throw new Error(
        "Google Wallet class setup failed (" + created.status + ")",
      );
  } else if (!existing.ok) {
    throw new Error(
      "Google Wallet class check failed (" + existing.status + ")",
    );
  }
  const claims = buildGoogleWalletClaims(
    card,
    issuerId(),
    account.client_email,
    appUrl,
  );
  return googleWalletSaveUrl(
    signGoogleWalletJwt(claims, account.private_key),
  );
}

async function accessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000)
    return tokenCache.value;

  const account = serviceAccount();
  const now = Math.floor(Date.now() / 1000);
  const assertion = signGoogleWalletJwt(
    {
      iss: account.client_email,
      scope: walletScope,
      aud: account.token_uri,
      iat: now,
      exp: now + 3600,
    },
    account.private_key,
  );
  const response = await fetch(account.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error("Google Wallet authorization failed (" + response.status + ")");
  const result = (await response.json()) as {
    access_token?: unknown;
    expires_in?: unknown;
  };
  if (typeof result.access_token !== "string")
    throw new Error("Google Wallet authorization returned no access token");
  const expiresIn =
    typeof result.expires_in === "number" ? result.expires_in : 3600;
  tokenCache = {
    value: result.access_token,
    expiresAt: Date.now() + Math.max(0, expiresIn - 60) * 1000,
  };
  return tokenCache.value;
}

export async function notifyGoogleWallet(customerId: string) {
  if (!googleWalletReady() || !process.env.SUPABASE_SECRET_KEY) return;
  const client = admin();
  const { data, error } = await client
    .from("wallet_passes")
    .select("serial")
    .eq("customer_id", customerId)
    .maybeSingle();
  if (error) throw error;
  if (!data?.serial) return;

  const card = await walletCard(data.serial);
  if (!card) return;
  const object = buildGoogleWalletObject(
    card,
    issuerId(),
    publicAppUrl(),
  );
  const token = await accessToken();
  const response = await fetch(
    walletApiUrl + "/loyaltyObject/" +
      encodeURIComponent(googleWalletObjectId(issuerId(), card.serial)),
    {
      method: "PATCH",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        accountName: object.accountName,
        loyaltyPoints: object.loyaltyPoints,
        barcode: object.barcode,
        notifyPreference: "NOTIFY",
      }),
      cache: "no-store",
    },
  );
  if (response.status === 404) return;
  if (!response.ok)
    throw new Error("Google Wallet pass update failed (" + response.status + ")");
}
