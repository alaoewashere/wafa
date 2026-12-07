import { createHash, createSign } from "node:crypto";
import { rewardRuleText } from "./loyalty-progress";
import { resolveStampIconKey } from "./stamp-icons";

export type GoogleWalletCard = {
  serial: string;
  name: string;
  stamps: number;
  reward_stamps: number;
  stamp_icon?: string | null;
  shop_name: string;
  shop_name_en?: string;
  stamp_token: string;
};

type LocalizedCopy = {
  en: string;
  tr: string;
  ar: string;
};

const localized = ({ en, tr, ar }: LocalizedCopy) => ({
  defaultValue: { language: "en-US", value: en },
  translatedValues: [
    { language: "tr-TR", value: tr },
    { language: "ar", value: ar },
  ],
});

export function googleWalletClassId(issuerId: string, shopName: string) {
  const suffix = createHash("sha256")
    .update(shopName)
    .digest("hex")
    .slice(0, 32);
  return issuerId + ".wafa_" + suffix;
}

export function googleWalletObjectId(issuerId: string, serial: string) {
  const suffix = createHash("sha256").update(serial).digest("hex").slice(0, 40);
  return issuerId + "." + suffix;
}

export function buildGoogleWalletClass(
  card: GoogleWalletCard,
  issuerId: string,
  appUrl: string,
  logoUrl: string,
) {
  const shopName = card.shop_name_en?.trim() || card.shop_name;
  const stampIcon = resolveStampIconKey(card.stamp_icon);
  const hasEnglishShopName = Boolean(card.shop_name_en?.trim());
  const rule = {
    en: rewardRuleText(card.reward_stamps, "en", stampIcon) + ".",
    tr: rewardRuleText(card.reward_stamps, "tr", stampIcon) + ".",
    ar: rewardRuleText(card.reward_stamps, "ar", stampIcon),
  };
  return {
    id: googleWalletClassId(issuerId, shopName),
    issuerName: "Wafa",
    localizedIssuerName: localized({ en: "Wafa", tr: "Wafa", ar: "وفا" }),
    programName: shopName,
    localizedProgramName: {
      defaultValue: {
        language: hasEnglishShopName ? "en-US" : "ar",
        value: shopName,
      },
      translatedValues: hasEnglishShopName
        ? [{ language: "ar", value: card.shop_name }]
        : [],
    },
    programLogo: {
      sourceUri: { uri: logoUrl },
      contentDescription: localized({
        en: "Wafa loyalty logo",
        tr: "Wafa sadakat logosu",
        ar: "شعار وفا",
      }),
    },
    accountNameLabel: "Member",
    localizedAccountNameLabel: localized({
      en: "Member",
      tr: "Üye",
      ar: "الزبون",
    }),
    reviewStatus: "UNDER_REVIEW",
    hexBackgroundColor: "#131313",
    countryCode: "TR",
    homepageUri: { uri: appUrl },
    textModulesData: [
      {
        id: "reward",
        header: "Reward",
        localizedHeader: localized({
          en: "Reward",
          tr: "Ödül",
          ar: "المكافأة",
        }),
        body: rule.en,
        localizedBody: localized(rule),
      },
    ],
  };
}

export function buildGoogleWalletObject(
  card: GoogleWalletCard,
  issuerId: string,
  appUrl: string,
) {
  const stamps = Math.max(
    0,
    Math.min(card.reward_stamps, Math.floor(card.stamps)),
  );
  return {
    id: googleWalletObjectId(issuerId, card.serial),
    classId: googleWalletClassId(
      issuerId,
      card.shop_name_en?.trim() || card.shop_name,
    ),
    state: "ACTIVE",
    accountName: card.name,
    loyaltyPoints: {
      label: "Stamps",
      localizedLabel: localized({
        en: "Stamps",
        tr: "Damga",
        ar: "أختام",
      }),
      balance: { string: stamps + "/" + card.reward_stamps },
    },
    barcode: {
      type: "QR_CODE",
      value: appUrl + "/s/" + card.stamp_token,
      alternateText: "Wafa",
    },
  };
}

export function buildGoogleWalletClaims(
  card: GoogleWalletCard,
  issuerId: string,
  clientEmail: string,
  appUrl: string,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  return {
    iss: clientEmail,
    aud: "google",
    typ: "savetowallet",
    iat: nowSeconds,
    origins: [new URL(appUrl).hostname],
    payload: {
      loyaltyObjects: [buildGoogleWalletObject(card, issuerId, appUrl)],
    },
  };
}

function base64Url(value: string) {
  return Buffer.from(value).toString("base64url");
}

export function signGoogleWalletJwt(
  claims: Record<string, unknown>,
  privateKey: string,
) {
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(JSON.stringify(claims));
  const signingInput = header + "." + payload;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  return signingInput + "." + signer.sign(privateKey).toString("base64url");
}

export function googleWalletSaveUrl(jwt: string) {
  const url = "https://pay.google.com/gp/v/save/" + jwt;
  if (url.length > 1800)
    throw new Error("Google Wallet save link exceeds the safe length");
  return url;
}
