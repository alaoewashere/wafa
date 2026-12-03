import {
  createPrivateKey,
  createPublicKey,
  X509Certificate,
} from "node:crypto";

function clean(input: string | undefined) {
  let value = (input ?? "").trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  )
    value = value.slice(1, -1);
  return value.replace(/\\r\\n|\\n|\\r/g, "\n");
}

/** Accept PEM, escaped PEM, or base64 DER from a secret manager. */
export function certificatePem(input: string | undefined): string {
  let value = clean(input);
  const match = value.match(
    /-----BEGIN CERTIFICATE-----([\s\S]+?)-----END CERTIFICATE-----/,
  );
  try {
    if (match) {
      const body = match[1].replace(/\s/g, "");
      value = `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)?.join("\n")}\n-----END CERTIFICATE-----\n`;
      return new X509Certificate(value).toString();
    }
    return new X509Certificate(Buffer.from(value, "base64")).toString();
  } catch {
    throw new Error("Wallet certificate configuration is invalid");
  }
}

export function privateKeyPem(
  input: string | undefined,
  passphrase?: string,
): string {
  const value = clean(input);
  const candidates = [value, Buffer.from(value, "base64").toString("utf8")];
  for (const candidate of candidates) {
    if (!candidate.includes("-----BEGIN")) continue;
    try {
      return createPrivateKey({ key: candidate, passphrase })
        .export({ format: "pem", type: "pkcs8" })
        .toString();
    } catch {
      // Try the other common secret-manager encoding.
    }
  }
  for (const type of ["pkcs8", "pkcs1", "sec1"] as const) {
    try {
      return createPrivateKey({
        key: Buffer.from(value, "base64"),
        format: "der",
        type,
        passphrase,
      })
        .export({ format: "pem", type: "pkcs8" })
        .toString();
    } catch {
      // Continue through the supported DER key types.
    }
  }
  throw new Error("Wallet signing key configuration is invalid");
}

export function verifyWalletCredentials(
  cert: string | undefined,
  key: string | undefined,
) {
  const certificate = new X509Certificate(certificatePem(cert));
  const privateKey = createPrivateKey(privateKeyPem(key));
  const certificateKey = certificate.publicKey.export({
    format: "der",
    type: "spki",
  });
  const signerKey = createPublicKey(privateKey).export({
    format: "der",
    type: "spki",
  });
  if (!certificateKey.equals(signerKey))
    throw new Error("Wallet certificate and signing key do not match");
  return true;
}
