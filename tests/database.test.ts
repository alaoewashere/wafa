import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
let db: PGlite;
const alice = randomUUID(),
  bob = randomUUID(),
  unverified = randomUUID();
let a: string, b: string, ca: string, cb: string, slugA: string;
const card = "a".repeat(64),
  stamp = "b".repeat(64);
async function query<T = Record<string, unknown>>(
  q: string,
  p: unknown[] = [],
) {
  return (await db.query<T>(q, p)).rows;
}
async function as(user: string | null, sql: string, p: unknown[] = []) {
  await db.exec("reset role");
  await query("select set_config('request.jwt.claim.sub',$1,false)", [
    user ?? "",
  ]);
  await db.exec("set role " + (user ? "authenticated" : "anon"));
  return query(sql, p);
}
async function change(
  action: string,
  version: number,
  request = randomUUID(),
  customer = ca,
  user = alice,
  reason: string | null = null,
) {
  return as(user, "select public.loyalty_action($1,$2,$3,$4,$5) as result", [
    customer,
    action,
    request,
    version,
    reason,
  ]);
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;`,
  );
  await query(
    "insert into auth.users values ($1,now(),false),($2,now(),false),($3,null,false)",
    [alice, bob, unverified],
  );
  await db.exec(
    readFileSync("supabase/migrations/20261203021210_wafa_core.sql", "utf8"),
  );
  a = String(
    (
      await as(
        alice,
        "select public.setup_workspace('Atlas','أطلس','الأول','Europe/Istanbul') as id",
      )
    )[0].id,
  );
  b = String(
    (
      await as(
        bob,
        "select public.setup_workspace('Second','الثاني','الثاني','Asia/Baghdad') as id",
      )
    )[0].id,
  );
  slugA = String((await as(alice, "select slug from public.shops"))[0].slug);
  const slugB = String(
    (await as(bob, "select slug from public.shops"))[0].slug,
  );
  ca = String(
    (
      await as(null, "select public.join_customer($1,$2,$3,$4,$5) as id", [
        slugA,
        "Synthetic A",
        "",
        card,
        stamp,
      ])
    )[0].id,
  );
  cb = String(
    (
      await as(null, "select public.join_customer($1,$2,$3,$4,$5) as id", [
        slugB,
        "Synthetic B",
        "",
        "c".repeat(64),
        "d".repeat(64),
      ])
    )[0].id,
  );
});
afterAll(async () => {
  await db?.close();
});
describe("actual migration with two tenant roles", () => {
  it("verified setup is idempotent and returning membership resolves only own shop", async () => {
    expect(
      (
        await as(
          alice,
          "select public.setup_workspace('Again','آخر','فرع','Europe/Istanbul') as id",
        )
      )[0].id,
    ).toBe(a);
    expect(
      (await as(alice, "select id from public.shops")).map((r) => r.id),
    ).toEqual([a]);
    expect(
      (await as(bob, "select id from public.shops")).map((r) => r.id),
    ).toEqual([b]);
  });
  it("unverified and signed-out callers cannot create a workspace", async () => {
    await expect(
      as(
        unverified,
        "select public.setup_workspace('No','لا','لا','Europe/Istanbul')",
      ),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(
        null,
        "select public.setup_workspace('No','لا','لا','Europe/Istanbul')",
      ),
    ).rejects.toThrow("permission denied");
  });
  it("name-only join is replay safe and read card excludes phones and tenant IDs", async () => {
    const result = await as(
      null,
      "select public.join_customer($1,$2,$3,$4,$5) as id",
      [slugA, "Synthetic A", "", card, stamp],
    );
    expect(result[0].id).toBe(ca);
    const row = (
      await as(null, "select public.read_card($1) as card", [card])
    )[0].card as Record<string, unknown>;
    expect(row.stamps).toBe(0);
    expect(row.stamp_token).toBe(stamp);
    expect(row).not.toHaveProperty("phone");
    expect(row).not.toHaveProperty("shop_id");
    expect(
      (
        await as(alice, "select phone from public.customers where id=$1", [ca])
      )[0].phone,
    ).toBe(null);
  });
  it("RLS blocks cross-tenant reads, direct writes, anonymous listing, and token table access", async () => {
    expect(
      await as(alice, "select * from public.customers where id=$1", [cb]),
    ).toEqual([]);
    await expect(
      as(alice, "update public.customers set stamps=5 where id=$1", [ca]),
    ).rejects.toThrow("permission denied");
    await expect(as(null, "select * from public.customers")).rejects.toThrow(
      "permission denied",
    );
    await expect(
      as(alice, "select * from private.customer_tokens"),
    ).rejects.toThrow("permission denied");
    await expect(change("stamp", 0, randomUUID(), cb)).rejects.toThrow(
      "unauthorized",
    );
    await expect(
      as(null, "select public.scan_customer($1)", [stamp]),
    ).rejects.toThrow("permission denied");
    await expect(
      as(bob, "select public.scan_customer($1)", [stamp]),
    ).rejects.toThrow("unauthorized");
  });
  it("QR reads never increment progress; correct staff can resolve card", async () => {
    const row = (
      await as(alice, "select public.scan_customer($1) as c", [stamp])
    )[0].c as { stamps: number };
    expect(row.stamps).toBe(0);
    expect(
      (await as(null, "select public.read_card($1) as c", [stamp]))[0].c,
    ).toBe(null);
  });
  it("stamp replay is idempotent and rapid different requests cannot increment twice", async () => {
    const request = randomUUID();
    await change("stamp", 0, request);
    expect(
      ((await change("stamp", 0, request))[0].result as { replayed: boolean })
        .replayed,
    ).toBe(true);
    await expect(change("stamp", 0)).rejects.toThrow("stale_version");
    await expect(change("stamp", 1)).rejects.toThrow("cooldown");
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [ca])
      )[0].stamps,
    ).toBe(1);
  });
  it("undo compensates latest event and restores cooldown", async () => {
    await change("undo", 1);
    const c = (
      await as(
        alice,
        "select stamps,last_stamp_at from public.customers where id=$1",
        [ca],
      )
    )[0];
    expect(c.stamps).toBe(0);
    expect(c.last_stamp_at).toBe(null);
    await expect(change("undo", 2)).rejects.toThrow("undo_expired");
  });
  it("undo expires after 60 seconds", async () => {
    await change("stamp", 2);
    await db.exec("reset role");
    await query(
      "update public.stamp_events set created_at=now()-interval '61 seconds' where customer_id=$1 and kind='stamp'",
      [ca],
    );
    await expect(change("undo", 3)).rejects.toThrow("undo_expired");
  });
  it("cooldown boundary allows a stamp at 48 hours, but not before", async () => {
    await db.exec("reset role");
    await query(
      "update public.customers set last_stamp_at=clock_timestamp()-interval '48 hours'+interval '5 seconds' where id=$1",
      [ca],
    );
    await expect(change("stamp", 3)).rejects.toThrow("cooldown");
    await db.exec("reset role");
    await query(
      "update public.customers set last_stamp_at=clock_timestamp()-interval '48 hours' where id=$1",
      [ca],
    );
    await change("stamp", 3);
  });
  it("override needs a reason, is audited and stops at 5", async () => {
    await expect(change("override", 4)).rejects.toThrow(
      "override_reason_required",
    );
    for (let v = 4; v < 7; v++)
      await change(
        "override",
        v,
        randomUUID(),
        ca,
        alice,
        "Synthetic explicit override",
      );
    await expect(
      change("override", 7, randomUUID(), ca, alice, "Test cap"),
    ).rejects.toThrow("reward_ready");
    expect(
      (
        await as(
          alice,
          "select count(*)::int as n from public.stamp_events where kind='override'",
        )
      )[0].n,
    ).toBe(3);
  });
  it("redeem resets once and cannot be undone or repeated with a new key", async () => {
    const request = randomUUID();
    await change("redeem", 7, request);
    await change("redeem", 7, request);
    await expect(change("redeem", 8)).rejects.toThrow("not_ready");
    await expect(change("undo", 8)).rejects.toThrow("undo_expired");
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [ca])
      )[0].stamps,
    ).toBe(0);
  });
  it("owner-only settings, invalid timezone, tenant foreign keys and audit immutability", async () => {
    await expect(
      as(bob, "select public.save_settings($1,$2,$3,$4,$5,$6)", [
        a,
        "A",
        "أ",
        "B",
        "Europe/Istanbul",
        0,
      ]),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(alice, "select public.save_settings($1,$2,$3,$4,$5,$6)", [
        a,
        "A",
        "أ",
        "B",
        "invalid",
        0,
      ]),
    ).rejects.toThrow("invalid_timezone");
    await expect(as(alice, "delete from public.stamp_events")).rejects.toThrow(
      "permission denied",
    );
    await db.exec("reset role");
    const branch = (
      await query("select id from public.branches where shop_id=$1", [b])
    )[0].id;
    await expect(
      query(
        "insert into public.customers(shop_id,branch_id,name) values($1,$2,$3)",
        [a, branch, "Invalid tenant"],
      ),
    ).rejects.toThrow("foreign key");
  });
  it("undoing an override restores the preceding stamp cooldown", async () => {
    await change("stamp", 8);
    const before = (
      await as(
        alice,
        "select last_stamp_at from public.customers where id=$1",
        [ca],
      )
    )[0].last_stamp_at;
    await change("override", 9, randomUUID(), ca, alice, "Synthetic override");
    await change("undo", 10);
    const after = (
      await as(
        alice,
        "select stamps,last_stamp_at from public.customers where id=$1",
        [ca],
      )
    )[0];
    expect(after.stamps).toBe(1);
    expect(after.last_stamp_at).toEqual(before);
  });
  it("simultaneously submitted requests with the same version apply only once", async () => {
    await as(
      alice,
      "select public.save_settings($1,'Atlas','أطلس','الأول','Europe/Istanbul',0)",
      [a],
    );
    const results = await Promise.allSettled([
      query("select public.loyalty_action($1,'stamp',$2,11,null)", [
        ca,
        randomUUID(),
      ]),
      query("select public.loyalty_action($1,'stamp',$2,11,null)", [
        ca,
        randomUUID(),
      ]),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [ca])
      )[0].stamps,
    ).toBe(2);
  });
});
