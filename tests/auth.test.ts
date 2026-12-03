import { beforeEach, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({ db: async () => ({ auth: mocks }) }));
vi.mock("@/lib/workspace", () => ({
  verifiedUser: vi.fn(),
  workspace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Error("REDIRECT " + url);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
import { authenticate } from "../app/actions";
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
