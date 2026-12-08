import { beforeEach, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({
  db: async () => ({ auth: mocks, rpc: mocks.rpc }),
}));
vi.mock("@/lib/workspace", () => ({
  verifiedUser: async () => ({ client: { rpc: mocks.rpc } }),
  workspaceFor: vi.fn(),
  workspace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Error("REDIRECT " + url);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
import { authenticate, setup } from "../app/actions";
function form(next = "/dashboard") {
  const f = new FormData();
  f.set("email", "synthetic@example.invalid");
  f.set("password", "synthetic-test-only");
  f.set("next", next);
  return f;
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.signInWithPassword.mockResolvedValue({
    error: { code: "invalid_credentials" },
    data: { user: null },
  });
  mocks.signUp.mockResolvedValue({ error: null, data: { session: null } });
  mocks.rpc.mockResolvedValue({ error: null });
});
it("incorrect password never routes to setup or dashboard and does not attach an account", async () => {
  const result = await authenticate({}, form());
  expect(result.message).toContain("تحقق");
  expect(mocks.signInWithPassword).toHaveBeenCalledOnce();
  expect(mocks.signUp).toHaveBeenCalledOnce();
});
it("new account must complete email verification before any redirect", async () => {
  expect(await authenticate({}, form())).toHaveProperty("message");
});
it("verified returning account redirects to workspace resolver without signup", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    error: null,
    data: { user: { email_confirmed_at: "2026-12-03" } },
  });
  await expect(authenticate({}, form())).rejects.toThrow("REDIRECT /dashboard");
  expect(mocks.signUp).not.toHaveBeenCalled();
});
it("unverified account cannot enter even if provider returns a user", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    error: null,
    data: { user: { email_confirmed_at: null } },
  });
  expect(await authenticate({}, form())).toHaveProperty("message");
});
it("misconfigured confirmation-disabled signup signs out and fails closed", async () => {
  mocks.signUp.mockResolvedValue({ error: null, data: { session: {} } });
  expect(await authenticate({}, form())).toHaveProperty("error");
  expect(mocks.signOut).toHaveBeenCalledOnce();
});
it("camera return path survives login while external redirects are rejected", async () => {
  mocks.signInWithPassword.mockResolvedValue({
    error: null,
    data: { user: { email_confirmed_at: "2026-12-03" } },
  });
  await expect(authenticate({}, form("/s/" + "a".repeat(64)))).rejects.toThrow(
    "REDIRECT /s/",
  );
  await expect(
    authenticate({}, form("https://example.invalid")),
  ).rejects.toThrow("REDIRECT /dashboard");
});

function workspaceForm({
  enabled = false,
  latitude = "",
  longitude = "",
  stampIcon = "scissors",
  rewardStamps = "5",
} = {}) {
  const f = new FormData();
  f.set("en", "Atlas Barbers");
  f.set("ar", "حلاقة أطلس");
  f.set("branch", "Central");
  f.set("zone", "Europe/Istanbul");
  f.set("stamp_icon", stampIcon);
  f.set("reward_stamps", rewardStamps);
  if (enabled) f.set("wallet_suggestion_enabled", "true");
  if (latitude) f.set("wallet_suggestion_latitude", latitude);
  if (longitude) f.set("wallet_suggestion_longitude", longitude);
  return f;
}

it("workspace setup sends the chosen stamp icon and opt-in details to the atomic setup action", async () => {
  const f = workspaceForm({
    enabled: true,
    latitude: "41.0082",
    longitude: "28.9784",
  });
  f.set("wallet_suggestion_text_ar", "نص عربي للفرع");
  f.set("wallet_suggestion_text_en", "A short English suggestion");
  f.set("wallet_suggestion_text_tr", "Kısa Türkçe öneri");
  await expect(setup({}, f)).rejects.toThrow("REDIRECT /dashboard");
  expect(mocks.rpc).toHaveBeenCalledWith("setup_workspace_wallet_stamp_icon", {
    en: "Atlas Barbers",
    ar: "حلاقة أطلس",
    branch: "Central",
    zone: "Europe/Istanbul",
    wallet_suggestion_enabled: true,
    wallet_suggestion_latitude: 41.0082,
    wallet_suggestion_longitude: 28.9784,
    wallet_suggestion_text_ar: "نص عربي للفرع",
    wallet_suggestion_text_en: "A short English suggestion",
    wallet_suggestion_text_tr: "Kısa Türkçe öneri",
    icon_key: "scissors",
    reward_count: 5,
  });
});

it("workspace setup passes a selected coffee icon", async () => {
  const f = workspaceForm({ stampIcon: "coffee" });
  await expect(setup({}, f)).rejects.toThrow("REDIRECT /dashboard");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "setup_workspace_wallet_stamp_icon",
    expect.objectContaining({ icon_key: "coffee" }),
  );
});

it("workspace setup passes the selected reward threshold", async () => {
  const f = workspaceForm({ stampIcon: "coffee", rewardStamps: "2" });
  await expect(setup({}, f)).rejects.toThrow("REDIRECT /dashboard");
  expect(mocks.rpc).toHaveBeenCalledWith(
    "setup_workspace_wallet_stamp_icon",
    expect.objectContaining({ icon_key: "coffee", reward_count: 2 }),
  );
});

it.each(["1", "10", "2.5", "invalid"])(
  "workspace setup rejects invalid reward threshold %s before calling the database",
  async (rewardStamps) => {
    const result = await setup({}, workspaceForm({ rewardStamps }));
    expect(result).toHaveProperty("error");
    expect(mocks.rpc).not.toHaveBeenCalled();
  },
);

it("workspace setup rejects unknown stamp icon keys before calling the database", async () => {
  const result = await setup({}, workspaceForm({ stampIcon: "skull" }));
  expect(result).toHaveProperty("error");
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("workspace setup rejects an opted-in branch without valid coordinates", async () => {
  const result = await setup(
    {},
    workspaceForm({ enabled: true, latitude: "91", longitude: "28.9784" }),
  );
  expect(result).toHaveProperty("error");
  expect(mocks.rpc).not.toHaveBeenCalled();
});
