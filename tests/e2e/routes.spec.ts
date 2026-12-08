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
    expect(form).toContain('name="wallet_suggestion_enabled"');
    expect(form).toContain('name="wallet_suggestion_latitude"');
    expect(form).toContain('name="wallet_suggestion_longitude"');
    expect(form).toContain('name="wallet_suggestion_text_ar"');
    expect(form).toContain('name="wallet_suggestion_text_en"');
    expect(form).toContain('name="wallet_suggestion_text_tr"');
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

test("stamp icon picker previews the selection, preserves the gift slot, and fits phone widths", async ({
  page,
  request,
}) => {
  const response = await request.get("/visual-check/setup");
  test.skip(
    response.status() !== 200,
    "requires WAFA_VISUAL_TEST=1 dev server",
  );

  for (const width of [320, 390, 1360]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.context().addCookies([
      {
        name: "wafa-language",
        value: "en",
        domain: "localhost",
        path: "/",
      },
    ]);
    await page.goto("/visual-check/setup");
    const picker = page.locator(".stamp-icon-picker");
    const preview = page.locator(".stamp-icon-preview");
    const card = page.getByTestId("stamp-icon-preview");

    await expect(card.locator('[data-stamp-icon="scissors"]')).toHaveCount(4);
    await expect(card.locator(".card-rule b")).toHaveText("2 / 5");
    await expect(card.locator(".card-rule small")).toHaveText(
      "After 5 haircuts, your next is free",
    );
    await page.getByText("Coffee", { exact: true }).click();
    await expect(
      page.locator('input[name="stamp_icon"][value="coffee"]'),
    ).toBeChecked();
    await expect(card.locator('[data-stamp-icon="coffee"]')).toHaveCount(4);
    await expect(card.locator(".card-rule b")).toHaveText("2 / 5");
    await expect(card.locator(".card-rule small")).toHaveText(
      "After 5 coffees, your next is free",
    );
    await expect(card.locator(".card-progress-message")).toHaveText(
      "3 visits left until your free coffee",
    );
    const rewardSelect = page.locator('select[name="reward_stamps"]');
    await expect(rewardSelect).toHaveValue("5");
    await expect(rewardSelect.locator('option[value="2"]')).toHaveText(
      "2 visits → 3rd is free",
    );
    await rewardSelect.selectOption("2");
    await expect(card.locator(".card-rule b")).toHaveText("1 / 2");
    await expect(card.locator(".card-rule small")).toHaveText(
      "After 2 coffees, your next is free",
    );
    await expect(card.locator(".card-progress-message")).toHaveText(
      "1 visit left until your free coffee",
    );
    await expect(card.locator(".stamps > span")).toHaveCount(2);
    await expect(
      card.locator('[data-stamp-gift-slot="true"] svg.lucide-gift'),
    ).toHaveCount(1);
    await rewardSelect.selectOption("9");
    await expect(card.locator(".card-rule b")).toHaveText("2 / 9");
    await expect(card.locator(".card-rule small")).toHaveText(
      "After 9 coffees, your next is free",
    );
    await expect(card.locator(".stamps > span")).toHaveCount(9);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await rewardSelect.selectOption("5");
    await expect(
      card.locator('[data-stamp-gift-slot="true"] svg.lucide-gift'),
    ).toHaveCount(1);
    await expect(
      card.locator('[data-stamp-gift-slot="true"]'),
    ).not.toHaveAttribute("data-stamp-icon", /.+/);

    const pickerBox = await picker.boundingBox();
    const previewBox = await preview.boundingBox();
    expect(pickerBox).not.toBeNull();
    expect(previewBox).not.toBeNull();
    if (width <= 760) {
      expect(previewBox!.y).toBeGreaterThanOrEqual(
        pickerBox!.y + pickerBox!.height,
      );
    } else {
      expect(Math.abs(previewBox!.y - pickerBox!.y)).toBeLessThan(8);
      expect(previewBox!.x).toBeGreaterThan(
        pickerBox!.x + pickerBox!.width - 1,
      );
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }

  await page.context().addCookies([
    {
      name: "wafa-language",
      value: "ar",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/visual-check/setup");
  await page.locator('input[name="stamp_icon"][value="coffee"]').check({
    force: true,
  });
  await expect(
    page.locator(".stamp-icon-preview-card .card-rule small"),
  ).toHaveText("بعد 5 أكواب، القهوة التالية هدية");
  await expect(
    page.locator(".stamp-icon-preview-card .card-progress-message"),
  ).toHaveText("باقيلك 3 زيارات على القهوة المجانية");
  const arabicRewardSelect = page.locator('select[name="reward_stamps"]');
  await expect(
    arabicRewardSelect.locator('option[value="2"]'),
  ).toHaveText("بعد زيارتين، الزيارة التالية مجانية");
  await arabicRewardSelect.selectOption("2");
  await expect(
    page.locator(".stamp-icon-preview-card .card-rule b"),
  ).toHaveText("1 / 2");
  await expect(
    page.locator(".stamp-icon-preview-card .card-progress-message"),
  ).toHaveText("باقيلك زيارة وحدة على القهوة المجانية");
  for (const width of [320, 390, 1360]) {
    await page.setViewportSize({ width, height: 1100 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.context().addCookies([
    {
      name: "wafa-language",
      value: "tr",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/visual-check/setup");
  await expect(
    page.locator('select[name="reward_stamps"] option[value="2"]'),
  ).toHaveText("2 ziyaret → 3. ziyaret ücretsiz");
});

test("customer join language picker switches locale and fits phone widths", async ({
  page,
  request,
}) => {
  const response = await request.get("/visual-check/join");
  test.skip(
    response.status() !== 200,
    "requires WAFA_VISUAL_TEST=1 dev server",
  );

  for (const width of [320, 390, 1360]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/visual-check/join");
    await expect(
      page.getByRole("heading", { name: "أهلاً بك في Synthetic Shop" }),
    ).toBeVisible();
    const picker = page.locator(".join-language-options");
    const arabic = page.locator('input[name="language"][value="ar"]');
    const english = page.locator('input[name="language"][value="en"]');
    const turkish = page.locator('input[name="language"][value="tr"]');

    await expect(picker.locator('input[name="language"]')).toHaveCount(3);
    await expect(arabic).toBeChecked();
    await page.getByText("EN", { exact: true }).click();
    await expect(english).toBeChecked();
    await expect(
      page.getByRole("heading", { name: "Welcome to Synthetic Shop" }),
    ).toBeVisible();
    await expect(
      page.getByText("The shop saves your name", { exact: false }),
    ).toBeVisible();
    await page.getByText("TR", { exact: true }).click();
    await expect(turkish).toBeChecked();
    await expect(
      page.getByRole("heading", { name: "Synthetic Shop, hoş geldiniz" }),
    ).toBeVisible();
    await expect(
      page.getByText("Sadakat kartınızı yönetmek", { exact: false }),
    ).toBeVisible();
    await page.getByText("العربية", { exact: true }).click();
    await expect(arabic).toBeChecked();
    await expect(
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).resolves.toBe(true);
  }
});
