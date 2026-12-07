import { afterEach, expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { buildPass } from "@/lib/wallet";
import { walletArtwork } from "@/lib/wallet-art";
import { walletRewardLabel } from "@/lib/loyalty-progress";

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
    const bytes = await buildPass(
      {
        serial: "opaque-serial",
        auth_token: "a".repeat(64),
        customer_id: "test",
        name: "زبون",
        stamps: 5,
        reward_stamps: 5,
        stamp_icon: "coffee",
        version: 2,
        shop_name: "المحل",
        shop_name_en: "Test Barber",
        stamp_token: "b".repeat(64),
      },
      "en",
    );
    const file = join(dir, "test.pkpass");
    writeFileSync(file, bytes);
    const json = JSON.parse(
      execFileSync("unzip", ["-p", file, "pass.json"], { encoding: "utf8" }),
    );
    const walletIcon = execFileSync("unzip", ["-p", file, "icon@2x.png"]);
    const { data: iconPixels, info: iconInfo } = await sharp(walletIcon)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const iconPixel = (x: number, y: number) => [
      ...iconPixels.subarray(
        (y * iconInfo.width + x) * 4,
        (y * iconInfo.width + x) * 4 + 4,
      ),
    ];
    expect(iconInfo.width).toBe(116);
    expect(iconInfo.height).toBe(116);
    expect(iconPixel(0, 0)[3]).toBe(0);
    expect(iconPixel(10, 58).slice(0, 3)).toEqual([23, 23, 23]);
    expect(iconPixel(55, 44).slice(0, 3)).toEqual([242, 242, 242]);
    expect(iconPixel(109, 86).slice(0, 3)).toEqual([230, 61, 58]);
    expect(json.storeCard.auxiliaryFields[1].value).toBe("زبون");
    expect(json.storeCard.auxiliaryFields[2].value).toBe("Test Barber");
    expect(
      execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }),
    ).toContain("strip@2x.png");
    expect(json.serialNumber).toBe("opaque-serial");
    expect(json.passTypeIdentifier).toBe("pass.example.wafa");
    expect(json.authenticationToken).toBe("a".repeat(64));
    expect(json.storeCard.headerFields[0].value).toBe("5/5");
    expect(json.storeCard.secondaryFields ?? []).toEqual([]);
    expect(json.storeCard.auxiliaryFields[0]).toMatchObject({
      key: "reward_name",
      label: "Reward",
      value: "Free coffee",
    });
    expect(json.storeCard.primaryFields).toEqual([]);
    expect(json.storeCard.backFields[0].value).toBe(
      "After 5 coffees, your next is free",
    );
    expect(json.barcodes[0].message).toBe(
      `https://wafa.example/s/${"b".repeat(64)}`,
    );

    const suggestionCard = {
      serial: "opaque-serial",
      auth_token: "a".repeat(64),
      customer_id: "test",
      name: "زبون",
      stamps: 3,
      reward_stamps: 5,
      stamp_icon: "coffee",
      version: 3,
      shop_name: "المحل",
      shop_name_en: "Test Barber",
      stamp_token: "b".repeat(64),
      wallet_suggestion_enabled: true,
      wallet_suggestion_latitude: 41.0082,
      wallet_suggestion_longitude: 28.9784,
      wallet_suggestion_text_ar: "إنت قريب من الصالون. افتح بطاقة الأختام.",
      wallet_suggestion_text_en:
        "You’re near the barbershop. Open your stamp card.",
      wallet_suggestion_text_tr: "Salona yakınsınız. Damga kartınızı açın.",
    };
    for (const [locale, text] of [
      ["ar", suggestionCard.wallet_suggestion_text_ar],
      ["en", suggestionCard.wallet_suggestion_text_en],
      ["tr", suggestionCard.wallet_suggestion_text_tr],
    ] as const) {
      const localized = await buildPass(suggestionCard, locale);
      const localizedFile = join(dir, `suggestion-${locale}.pkpass`);
      writeFileSync(localizedFile, localized);
      const localizedJson = JSON.parse(
        execFileSync("unzip", ["-p", localizedFile, "pass.json"], {
          encoding: "utf8",
        }),
      );
      expect(localizedJson.locations).toEqual([
        { latitude: 41.0082, longitude: 28.9784, relevantText: text },
      ]);
      expect(localizedJson.storeCard.auxiliaryFields[0].value).toBe(
        walletRewardLabel(locale, "coffee"),
      );
      expect(localizedJson.serialNumber).toBe(json.serialNumber);
      expect(localizedJson.passTypeIdentifier).toBe(json.passTypeIdentifier);
      expect(localizedJson.authenticationToken).toBe(json.authenticationToken);
    }

    for (const invalidSuggestion of [
      { ...suggestionCard, wallet_suggestion_enabled: false },
      { ...suggestionCard, wallet_suggestion_latitude: 91 },
      { ...suggestionCard, wallet_suggestion_longitude: -181 },
      {
        ...suggestionCard,
        wallet_suggestion_longitude: null,
      },
    ]) {
      const omitted = await buildPass(invalidSuggestion, "ar");
      const omittedFile = join(
        dir,
        `suggestion-omitted-${Math.random()}.pkpass`,
      );
      writeFileSync(omittedFile, omitted);
      const omittedJson = JSON.parse(
        execFileSync("unzip", ["-p", omittedFile, "pass.json"], {
          encoding: "utf8",
        }),
      );
      expect(omittedJson).not.toHaveProperty("locations");
      expect(omittedJson.serialNumber).toBe(json.serialNumber);
      expect(omittedJson.passTypeIdentifier).toBe(json.passTypeIdentifier);
      expect(omittedJson.authenticationToken).toBe(json.authenticationToken);
    }

    for (const stamps of [3, 4, 5]) {
      const updated = await buildPass(
        {
          serial: "opaque-serial",
          auth_token: "a".repeat(64),
          customer_id: "test",
          name: "زبون",
          stamps,
          reward_stamps: 5,
          stamp_icon: "coffee",
          version: stamps,
          shop_name: "المحل",
          shop_name_en: "Test Barber",
          stamp_token: "b".repeat(64),
        },
        "en",
      );
      const updatedFile = join(dir, `progress-${stamps}.pkpass`);
      writeFileSync(updatedFile, updated);
      const updatedJson = JSON.parse(
        execFileSync("unzip", ["-p", updatedFile, "pass.json"], {
          encoding: "utf8",
        }),
      );
      expect(updatedJson.storeCard.auxiliaryFields[0].value).toBe(
        "Free coffee",
      );
      expect(updatedJson.storeCard.headerFields[0].value).toBe(`${stamps}/5`);
      expect(updatedJson.serialNumber).toBe("opaque-serial");
      expect(updatedJson.authenticationToken).toBe("a".repeat(64));
    }
    const coffeeArt = execFileSync("unzip", [
      "-p",
      join(dir, "progress-3.pkpass"),
      "strip@2x.png",
    ]);
    const scissorsArt = (await walletArtwork(3, 5, false, "scissors"))[
      "strip@2x.png"
    ];
    expect(Buffer.compare(coffeeArt, scissorsArt)).not.toBe(0);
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
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
