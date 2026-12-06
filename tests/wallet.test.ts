import { afterEach, expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPass } from "@/lib/wallet";

const previous = { ...process.env };
afterEach(() => {
  process.env = { ...previous };
});

test("a signed store card contains the personal scan QR and stable serial", async () => {
  const dir = mkdtempSync(join(tmpdir(), "wafa-wallet-"));
  try {
    const cert = join(dir, "cert.pem");
    const key = join(dir, "key.pem");
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-subj",
        "/CN=Test Pass",
        "-days",
        "1",
        "-keyout",
        key,
        "-out",
        cert,
      ],
      { stdio: "ignore" },
    );
    process.env.SUPABASE_SECRET_KEY = "sb_secret_test-only";
    process.env.APP_URL = "https://wafa.example";
    process.env.WALLET_PASS_TYPE_ID = "pass.example.wafa";
    process.env.WALLET_TEAM_ID = "TESTTEAM12";
    process.env.WALLET_SIGNER_CERT = readFileSync(cert, "utf8");
    process.env.WALLET_SIGNER_KEY = readFileSync(key, "utf8");
    process.env.WALLET_WWDR_CERT = readFileSync(cert, "utf8");
    const card = {
      serial: "opaque-serial",
      auth_token: "a".repeat(64),
      customer_id: "test",
      name: "زبون",
      stamps: 5,
      version: 2,
      shop_name: "المحل",
      shop_name_en: "Test Barber",
      stamp_token: "b".repeat(64),
      wallet_suggestion_enabled: true,
      wallet_suggestion_latitude: 41.0082,
      wallet_suggestion_longitude: 28.9784,
      wallet_suggestion_text_en: "You’re near the barber.",
    } as const;
    const bytes = await buildPass(card, "en");
    const file = join(dir, "test.pkpass");
    writeFileSync(file, bytes);
    const json = JSON.parse(
      execFileSync("unzip", ["-p", file, "pass.json"], { encoding: "utf8" }),
    );
    expect(json.storeCard.auxiliaryFields[0].value).toBe("Test Barber");
    expect(
      execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }),
    ).toContain("strip@2x.png");
    expect(json.serialNumber).toBe("opaque-serial");
    expect(json.storeCard.headerFields[0].value).toBe("5/5");
    expect(json.locations).toEqual([
      {
        latitude: 41.0082,
        longitude: 28.9784,
        relevantText: "You’re near the barber.",
      },
    ]);
    expect(json.barcodes[0].message).toBe(
      `https://wafa.example/s/${"b".repeat(64)}`,
    );
    const signature = join(dir, "signature");
    const manifest = join(dir, "manifest.json");
    const verified = join(dir, "verified.json");
    writeFileSync(signature, execFileSync("unzip", ["-p", file, "signature"]));
    writeFileSync(
      manifest,
      execFileSync("unzip", ["-p", file, "manifest.json"]),
    );
    execFileSync(
      "openssl",
      [
        "smime",
        "-verify",
        "-inform",
        "DER",
        "-in",
        signature,
        "-content",
        manifest,
        "-noverify",
        "-out",
        verified,
      ],
      { stdio: "ignore" },
    );
    expect(readFileSync(verified, "utf8")).toBe(readFileSync(manifest, "utf8"));

    for (const disabledCard of [
      { ...card, wallet_suggestion_enabled: false },
      { ...card, wallet_suggestion_latitude: 91 },
    ]) {
      const disabledBytes = await buildPass(disabledCard, "en");
      const disabledFile = join(dir, "without-location.pkpass");
      writeFileSync(disabledFile, disabledBytes);
      const disabledJson = JSON.parse(
        execFileSync("unzip", ["-p", disabledFile, "pass.json"], {
          encoding: "utf8",
        }),
      );
      expect(disabledJson).not.toHaveProperty("locations");
      expect(disabledJson.serialNumber).toBe(json.serialNumber);
      expect(disabledJson.passTypeIdentifier).toBe(json.passTypeIdentifier);
      expect(disabledJson.authenticationToken).toBe(json.authenticationToken);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
