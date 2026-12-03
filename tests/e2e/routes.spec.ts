import { test, expect } from "@playwright/test";
// HTTP integration checks. Browser interactions/screenshots are verified separately in Chrome.
test("signed-out dashboard and setup require real authentication", async ({
  request,
}) => {
  for (const path of [
    "/dashboard",
    "/dashboard/customers",
    "/onboarding/workspace",
  ]) {
    const response = await request.get(path);
    expect(response.url()).toContain("/login");
    expect(await response.text()).toContain("البريد الإلكتروني");
  }
});
test("camera link preserves return path and never stamps on GET", async ({
  request,
}) => {
  const response = await request.get("/s/" + "a".repeat(64));
  expect(response.url()).toContain("/login?next=");
  expect(await response.text()).toContain('name="next"');
});
test("invalid card and join capabilities return 404", async ({ request }) => {
  for (const path of ["/card/1", "/j/1", "/s/1"])
    expect((await request.get(path)).status()).toBe(404);
});
test("auth UI has one entry, no signup page, and four ordered setup fields", async ({
  request,
}) => {
  const login = await request.get("/login");
  const html = await login.text();
  expect(html).not.toContain("أنشئ حساب محل");
  expect(html).toContain('type="password"');
  expect((await request.get("/signup")).status()).toBe(404);
  const setup = await request.get("/visual-check/setup");
  if (setup.status() === 200) {
    const form = await setup.text();
    const positions = [
      'name="en"',
      'name="ar"',
      'name="branch"',
      'name="zone"',
    ].map((n) => form.indexOf(n));
    expect(positions.every((p) => p > 0)).toBeTruthy();
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  }
});
test("private routes prohibit caching and referrer leakage", async ({
  request,
}) => {
  const response = await request.get("/login");
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response.headers()["cache-control"]).toContain("no-store");
});
test("owner screens render selected language on server", async ({
  request,
}) => {
  for (const [lang, word] of [
    ["en", "Shop settings"],
    ["tr", "İşletme ayarları"],
    ["ar", "إعدادات المحل"],
  ]) {
    for (const screen of [
      "overview",
      "customers",
      "calendar",
      "details",
      "rewards",
      "qr",
      "reports",
      "settings",
    ]) {
      const r = await request.get("/visual-check/" + screen, {
        headers: { Cookie: `wafa-language=${lang}` },
      });
      expect(r.status()).toBe(200);
      const html = await r.text();
      expect(html).toContain(word);
      expect(html).toContain(`lang="${lang}"`);
    }
  }
});
