import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
assert.equal(
  new URL(url).hostname,
  "kccvhdgmvvtkkflffjje.supabase.co",
  "This check only targets the approved Wafa development project.",
);
const headers = { apikey: key, "Content-Type": "application/json" };
for (const table of [
  "shops",
  "shop_memberships",
  "branches",
  "customers",
  "stamp_events",
]) {
  const response = await fetch(`${url}/rest/v1/${table}?select=*`, { headers });
  assert.ok(
    [401, 403].includes(response.status),
    `anonymous ${table} should be denied`,
  );
  console.log(`PASS anonymous ${table} access denied`);
}
const card = await fetch(`${url}/rest/v1/rpc/read_card`, {
  method: "POST",
  headers,
  body: JSON.stringify({ token: randomBytes(32).toString("hex") }),
});
assert.equal(card.status, 200);
assert.equal(await card.json(), null);
console.log("PASS invalid card reveals no data");
const scan = await fetch(`${url}/rest/v1/rpc/scan_customer`, {
  method: "POST",
  headers,
  body: JSON.stringify({ token: randomBytes(32).toString("hex") }),
});
assert.ok([401, 403].includes(scan.status));
console.log("PASS anonymous scan cannot resolve or stamp");
const login = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    email: `wafa-test-${randomUUID()}@example.invalid`,
    password: randomBytes(32).toString("hex"),
  }),
});
assert.equal(login.status, 400);
const error = await login.json();
assert.equal(error.error_code, "invalid_credentials");
console.log(
  "PASS real Supabase Auth rejects invalid credentials; no account created",
);
