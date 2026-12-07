import { generateKeyPairSync, createVerify } from "node:crypto";
import { expect, test } from "vitest";
import {
  buildGoogleWalletClaims,
  buildGoogleWalletClass,
  googleWalletClassId,
  googleWalletObjectId,
  googleWalletSaveUrl,
  signGoogleWalletJwt,
  type GoogleWalletCard,
} from "@/lib/google-wallet-payload";

const card: GoogleWalletCard = {
  serial: "opaque-serial",
  name: "Test customer",
  stamps: 2,
  reward_stamps: 5,
  stamp_icon: "coffee",
  shop_name: "المحل",
  shop_name_en: "Test Barber",
  stamp_token: "b".repeat(64),
};

test("creates a localized loyalty pass with the personal scan QR", () => {
  const claims = buildGoogleWalletClaims(
    card,
    "338800000023242452",
    "wallet@example.iam.gserviceaccount.com",
    "https://wafa.example",
    1_800_000_000,
  );
  const object = claims.payload.loyaltyObjects[0];
  expect(claims.payload.loyaltyObjects).toHaveLength(1);
  expect(
    buildGoogleWalletClass(
      card,
      "338800000023242452",
      "https://wafa.example",
      "https://wafa.example/brand/wafa-cat.webp",
    ).reviewStatus,
  ).toBe("UNDER_REVIEW");
  expect(
    buildGoogleWalletClass(
      card,
      "338800000023242452",
      "https://wafa.example",
      "https://wafa.example/brand/wafa-cat.webp",
    ).localizedProgramName.translatedValues,
  ).toContainEqual({ language: "ar", value: "المحل" });
  expect(object.id).toBe(
    googleWalletObjectId("338800000023242452", "opaque-serial"),
  );
  expect(object.classId).toBe(
    googleWalletClassId("338800000023242452", "Test Barber"),
  );
  expect(googleWalletClassId("338800000023242452", "Another Barber")).not.toBe(
    object.classId,
  );
  expect(object.loyaltyPoints.balance.string).toBe("2/5");
  expect(
    buildGoogleWalletClass(
      card,
      "338800000023242452",
      "https://wafa.example",
      "https://wafa.example/brand/wafa-cat.webp",
    ).textModulesData[0].localizedBody.defaultValue.value,
  ).toBe("After 5 coffees, your next is free.");
  expect(object.barcode.value).toBe("https://wafa.example/s/" + "b".repeat(64));
});

test("signs a Google Wallet save link without exceeding the safe URL length", () => {
  const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const claims = buildGoogleWalletClaims(
    card,
    "338800000023242452",
    "wallet@example.iam.gserviceaccount.com",
    "https://wafa.example",
    1_800_000_000,
  );
  const jwt = signGoogleWalletJwt(
    claims,
    pair.privateKey
      .export({
        type: "pkcs8",
        format: "pem",
      })
      .toString(),
  );
  const url = googleWalletSaveUrl(jwt);
  expect(url.startsWith("https://pay.google.com/gp/v/save/")).toBe(true);
  expect(url.length).toBeLessThan(1800);

  const [header, payload, signature] = jwt.split(".");
  const verifier = createVerify("RSA-SHA256");
  verifier.update(header + "." + payload);
  verifier.end();
  expect(
    verifier.verify(pair.publicKey, Buffer.from(signature, "base64url")),
  ).toBe(true);
  expect(JSON.parse(Buffer.from(payload, "base64url").toString()).aud).toBe(
    "google",
  );
});

test("keeps save links short with a maximum-length customer name", () => {
  const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const claims = buildGoogleWalletClaims(
    { ...card, name: "Customer ".padEnd(100, "x") },
    "338800000023242452",
    "wallet@example.iam.gserviceaccount.com",
    "https://wafa.example",
    1_800_000_000,
  );
  const privateKey = pair.privateKey
    .export({
      type: "pkcs8",
      format: "pem",
    })
    .toString();
  expect(
    googleWalletSaveUrl(signGoogleWalletJwt(claims, privateKey)).length,
  ).toBeLessThan(1800);
});
