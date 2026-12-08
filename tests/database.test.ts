import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { visitsRemainingMessage } from "@/lib/loyalty-progress";
let db: PGlite;
const alice = randomUUID(),
  bob = randomUUID(),
  charlie = randomUUID(),
  dave = randomUUID(),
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
    `create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;`,
  );
  await db.exec("reset role");
  await query(
    "insert into auth.users values ($1,now(),false),($2,now(),false),($3,now(),false),($4,now(),false),($5,null,false)",
    [alice, bob, charlie, dave, unverified],
  );
  await db.exec(
    readFileSync("supabase/migrations/20261203021210_wafa_core.sql", "utf8"),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261203155912_customer_visit_calendar.sql",
      "utf8",
    ),
  );
  await db.exec(
    "create table public.wallet_registrations(customer_id uuid not null,device_id text not null,primary key(customer_id,device_id));",
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261203162915_customer_reviews.sql",
      "utf8",
    ),
  );
  await db.exec(
    "create sequence public.wallet_update_tags; create table public.wallet_passes(customer_id uuid primary key references public.customers(id),serial text not null unique,auth_token text not null,update_tag bigint not null default nextval('public.wallet_update_tags')); create function public.wallet_card(serial text) returns jsonb language sql stable security definer set search_path='' as $$select null::jsonb$$;",
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261205100000_shop_reward_threshold.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261206010508_wallet_lock_screen_suggestions.sql",
      "utf8",
    ),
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
  // Apply after shops already exist to verify the default for legacy shops.
  await db.exec("reset role");
  await db.exec(
    readFileSync(
      "supabase/migrations/20261206174436_shop_stamp_icon_picker.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261206180000_wallet_card_reward_suggestions.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261207090000_wallet_stamp_icon_in_pass.sql",
      "utf8",
    ),
  );
  await db.exec(
    readFileSync(
      "supabase/migrations/20261208160144_shop_reward_visit_choice.sql",
      "utf8",
    ),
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
  await db.exec("reset role");
  await query(
    "insert into public.wallet_passes(customer_id,serial,auth_token) values ($1,'serial-a',$2),($3,'serial-b',$4)",
    [ca, "a".repeat(64), cb, "c".repeat(64)],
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
  it("persists a validated owner-selected icon per shop and returns it for that shop's cards", async () => {
    await db.exec("reset role");
    expect(
      (await query("select stamp_icon from public.shops where id=$1", [a]))[0]
        .stamp_icon,
    ).toBe("scissors");
    expect(
      (await query("select stamp_icon from public.shops where id=$1", [b]))[0]
        .stamp_icon,
    ).toBe("scissors");

    const result = await as(
      alice,
      "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8) as id",
      [
        "Atlas",
        "أطلس",
        "الأول",
        "Europe/Istanbul",
        "إنت قريب من الصالون. افتح بطاقة الأختام.",
        "You’re near the barbershop. Open your stamp card.",
        "Salona yakınsınız. Damga kartınızı açın.",
        "coffee",
      ],
    );
    expect(result[0].id).toBe(a);
    await db.exec("reset role");

    expect(
      (await query("select stamp_icon from public.shops where id=$1", [a]))[0]
        .stamp_icon,
    ).toBe("coffee");
    expect(
      (await query("select stamp_icon from public.shops where id=$1", [b]))[0]
        .stamp_icon,
    ).toBe("scissors");
    const cardA = (
      await as(null, "select public.read_card($1) as card", [card])
    )[0].card as Record<string, unknown>;
    const cardB = (
      await as(null, "select public.read_card($1) as card", ["c".repeat(64)])
    )[0].card as Record<string, unknown>;
    expect(cardA.stamp_icon).toBe("coffee");
    expect(cardB.stamp_icon).toBe("scissors");
    expect(cardA.stamps).toBe(0);
    expect(cardB.stamps).toBe(0);

    await db.exec("reset role");
    await query(
      "insert into public.shop_memberships(shop_id,user_id,role) values ($1,$2,'barber')",
      [a, dave],
    );
    await expect(
      as(
        dave,
        "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8)",
        [
          "Atlas",
          "أطلس",
          "الأول",
          "Europe/Istanbul",
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
          "paw",
        ],
      ),
    ).rejects.toThrow("unauthorized");
    await db.exec("reset role");
    expect(
      (await query("select stamp_icon from public.shops where id=$1", [a]))[0]
        .stamp_icon,
    ).toBe("coffee");

    await expect(
      as(
        alice,
        "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8)",
        [
          "Atlas",
          "أطلس",
          "الأول",
          "Europe/Istanbul",
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
          "unknown",
        ],
      ),
    ).rejects.toThrow("invalid_stamp_icon");
  });
  it("saves a 2–9 visit reward per shop for web cards and Wallet", async () => {
    for (const rewardCount of [2, 9]) {
      const result = await as(
        alice,
        "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8,$9) as id",
        [
          "Atlas",
          "أطلس",
          "الأول",
          "Europe/Istanbul",
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
          "coffee",
          rewardCount,
        ],
      );
      expect(result[0].id).toBe(a);
      await db.exec("reset role");
      const values = (
        await query(
          "select (public.read_card($1)->>'reward_stamps')::integer as card_reward, (public.wallet_card('serial-a')->>'reward_stamps')::integer as wallet_reward, (select reward_stamps from public.shops where id=$2) as reward_stamps",
          [card, a],
        )
      )[0];
      expect(values).toEqual({
        reward_stamps: rewardCount,
        card_reward: rewardCount,
        wallet_reward: rewardCount,
      });
    }
    await db.exec("reset role");
    expect(
      (
        await query("select reward_stamps from public.shops where id=$1", [b])
      )[0].reward_stamps,
    ).toBe(5);

    for (const invalidCount of [1, 10]) {
      await expect(
        as(
          alice,
          "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8,$9)",
          [
            "Atlas",
            "أطلس",
            "الأول",
            "Europe/Istanbul",
            "إنت قريب من الصالون. افتح بطاقة الأختام.",
            "You’re near the barbershop. Open your stamp card.",
            "Salona yakınsınız. Damga kartınızı açın.",
            "coffee",
            invalidCount,
          ],
        ),
      ).rejects.toThrow("invalid_reward_count");
    }

    await db.exec("reset role");
    await expect(
      as(
        dave,
        "select public.setup_workspace_wallet_stamp_icon($1,$2,$3,$4,false,null,null,$5,$6,$7,$8,$9)",
        [
          "Atlas",
          "أطلس",
          "الأول",
          "Europe/Istanbul",
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
          "coffee",
          3,
        ],
      ),
    ).rejects.toThrow("unauthorized");
    await db.exec("reset role");
    await query("update public.shops set reward_stamps=5 where id=$1", [a]);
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
  it("keeps Wallet suggestion opt-in off, validates setup, and refreshes the same pass on setting changes", async () => {
    await db.exec("reset role");
    const initialBranch = (
      await query(
        "select id,wallet_suggestion_enabled,wallet_suggestion_latitude,wallet_suggestion_longitude from public.branches where shop_id=$1",
        [a],
      )
    )[0];
    expect(initialBranch.wallet_suggestion_enabled).toBe(false);
    expect(initialBranch.wallet_suggestion_latitude).toBe(null);
    const original = (
      await query(
        "select serial,auth_token,update_tag from public.wallet_passes where customer_id=$1",
        [ca],
      )
    )[0];

    await expect(
      as(
        charlie,
        "select public.setup_workspace_wallet($1,$2,$3,$4,true,$5,$6,$7,$8,$9)",
        [
          "Third",
          "الثالث",
          "Third branch",
          "Europe/Istanbul",
          91,
          29,
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
        ],
      ),
    ).rejects.toThrow("invalid_wallet_suggestion");
    const thirdShop = (
      await as(
        charlie,
        "select public.setup_workspace_wallet($1,$2,$3,$4,true,$5,$6,$7,$8,$9) as id",
        [
          "Third",
          "الثالث",
          "Third branch",
          "Europe/Istanbul",
          41.0082,
          28.9784,
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
        ],
      )
    )[0].id;
    const configuredBranch = (
      await query(
        "select wallet_suggestion_enabled,wallet_suggestion_latitude,wallet_suggestion_longitude from public.branches where shop_id=$1",
        [thirdShop],
      )
    )[0];
    expect(configuredBranch.wallet_suggestion_enabled).toBe(true);
    expect(Number(configuredBranch.wallet_suggestion_latitude)).toBe(41.0082);
    expect(Number(configuredBranch.wallet_suggestion_longitude)).toBe(28.9784);

    await db.exec("reset role");
    await expect(
      as(
        bob,
        "select public.save_review_settings_wallet($1,$2,$3,$4,$5,$6,$7,true,$8,$9,$10,$11,$12)",
        [
          a,
          "Atlas",
          "أطلس",
          "الأول",
          "Europe/Istanbul",
          0,
          null,
          41.0082,
          28.9784,
          "إنت قريب من الصالون. افتح بطاقة الأختام.",
          "You’re near the barbershop. Open your stamp card.",
          "Salona yakınsınız. Damga kartınızı açın.",
        ],
      ),
    ).rejects.toThrow("unauthorized");
    await as(
      alice,
      "select public.save_review_settings_wallet($1,$2,$3,$4,$5,$6,$7,true,$8,$9,$10,$11,$12)",
      [
        a,
        "Atlas",
        "أطلس",
        "الأول",
        "Europe/Istanbul",
        0,
        null,
        41.0082,
        28.9784,
        "إنت قريب من الصالون. افتح بطاقة الأختام.",
        "You’re near the barbershop. Open your stamp card.",
        "Salona yakınsınız. Damga kartınızı açın.",
      ],
    );
    await db.exec("reset role");
    const enabledPass = (
      await query(
        "select serial,auth_token,update_tag from public.wallet_passes where customer_id=$1",
        [ca],
      )
    )[0];
    expect(enabledPass.serial).toBe(original.serial);
    expect(enabledPass.auth_token).toBe(original.auth_token);
    expect(Number(enabledPass.update_tag)).toBeGreaterThan(
      Number(original.update_tag),
    );
    const passCardText = (
      await query("select public.wallet_card('serial-a')::text as card")
    )[0].card;
    const passCard = JSON.parse(String(passCardText));
    expect(passCard.wallet_suggestion_enabled).toBe(true);
    expect(passCard.wallet_suggestion_latitude).toBe(41.0082);
    expect(passCard.wallet_suggestion_text_ar).toBe(
      "إنت قريب من الصالون. افتح بطاقة الأختام.",
    );

    await as(
      alice,
      "select public.save_review_settings_wallet($1,$2,$3,$4,$5,$6,$7,false,null,null,$8,$9,$10)",
      [
        a,
        "Atlas",
        "أطلس",
        "الأول",
        "Europe/Istanbul",
        0,
        null,
        "إنت قريب من الصالون. افتح بطاقة الأختام.",
        "You’re near the barbershop. Open your stamp card.",
        "Salona yakınsınız. Damga kartınızı açın.",
      ],
    );
    await db.exec("reset role");
    const disabledPass = (
      await query(
        "select serial,auth_token,update_tag from public.wallet_passes where customer_id=$1",
        [ca],
      )
    )[0];
    expect(disabledPass.serial).toBe(original.serial);
    expect(disabledPass.auth_token).toBe(original.auth_token);
    expect(Number(disabledPass.update_tag)).toBeGreaterThan(
      Number(enabledPass.update_tag),
    );
    const disabledCard = JSON.parse(
      String(
        (await query("select public.wallet_card('serial-a')::text as card"))[0]
          .card,
      ),
    );
    expect(disabledCard.wallet_suggestion_enabled).toBe(false);
    expect(disabledCard.wallet_suggestion_latitude).toBe(null);
  });
  it("undoing an override restores the preceding stamp cooldown", async () => {
    await change("stamp", 8);
    // Keep event timestamps distinct so PGlite's fast clock cannot make UUID
    // tie-breaking choose the earlier stamp instead of the later override.
    await new Promise((resolve) => setTimeout(resolve, 10));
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

  it("keeps web and Apple Wallet progress in sync through stamp, undo, ready, and redemption", async () => {
    const cardToken = "e".repeat(64);
    const stampToken = "f".repeat(64);
    const customer = String(
      (
        await as(null, "select public.join_customer($1,$2,$3,$4,$5) as id", [
          slugA,
          "Progress fixture",
          "",
          cardToken,
          stampToken,
        ])
      )[0].id,
    );
    await db.exec("reset role");
    await query(
      "insert into public.wallet_passes(customer_id,serial,auth_token) values ($1,'serial-progress',$2)",
      [customer, "d".repeat(64)],
    );
    await query(
      "update public.customers set stamps=3,version=0,last_stamp_at=null where id=$1",
      [customer],
    );
    await query("update public.shops set stamp_icon='coffee' where id=$1", [a]);
    const state = async () => {
      const web = (
        await as(null, "select public.read_card($1) as card", [cardToken])
      )[0].card as {
        stamps: number;
        reward_stamps: number;
        stamp_icon: string;
      };
      await db.exec("reset role");
      const wallet = (
        await query<{
          card: { stamps: number; reward_stamps: number; stamp_icon: string };
        }>("select public.wallet_card('serial-progress') as card")
      )[0].card;
      expect(wallet).toMatchObject({
        stamps: web.stamps,
        reward_stamps: web.reward_stamps,
        stamp_icon: web.stamp_icon,
      });
      return visitsRemainingMessage(
        web.stamps,
        web.reward_stamps,
        "ar",
        web.stamp_icon,
      );
    };

    expect(await state()).toBe("باقيلك زيارتين على القهوة المجانية");
    await change("stamp", 0, randomUUID(), customer);
    expect(await state()).toBe("باقيلك زيارة وحدة على القهوة المجانية");
    await change("undo", 1, randomUUID(), customer);
    expect(await state()).toBe("باقيلك زيارتين على القهوة المجانية");
    await change("stamp", 2, randomUUID(), customer);
    await db.exec("reset role");
    await query("update public.customers set last_stamp_at=null where id=$1", [
      customer,
    ]);
    await change("stamp", 3, randomUUID(), customer);
    expect(await state()).toBe("قهوتك المجانية جاهزة");
    await change("redeem", 4, randomUUID(), customer);
    expect(await state()).toBe("باقيلك 5 زيارات على القهوة المجانية");
  });

  it("enforces a threshold read from that shop's rule", async () => {
    await db.exec("reset role");
    await query("update public.shops set reward_stamps=3 where id=$1", [b]);
    await query("update public.customers set stamps=3 where id=$1", [cb]);
    const card = (
      await as(null, "select public.read_card($1) as card", ["c".repeat(64)])
    )[0].card as { stamps: number; reward_stamps: number };
    expect(card).toMatchObject({ stamps: 3, reward_stamps: 3 });
    await expect(change("stamp", 0, randomUUID(), cb, bob)).rejects.toThrow(
      "reward_ready",
    );
    await change("redeem", 0, randomUUID(), cb, bob);
    expect(
      (
        await as(bob, "select stamps from public.customers where id=$1", [cb])
      )[0].stamps,
    ).toBe(0);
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

describe("visit calendar", () => {
  it("owner records an idempotent missed visit; other tenant and anonymous callers cannot", async () => {
    const day = String(
      (
        await as(
          alice,
          "select (clock_timestamp() at time zone 'Europe/Istanbul')::date::text as d",
        )
      )[0].d,
    );
    await as(alice, "select public.record_visit($1,$2)", [ca, day]);
    await as(alice, "select public.record_visit($1,$2)", [ca, day]);
    expect(
      (
        await as(
          alice,
          "select count(*)::int n from public.customer_visits where customer_id=$1 and visit_day=$2",
          [ca, day],
        )
      )[0].n,
    ).toBe(1);
    expect(
      await as(
        bob,
        "select * from public.customer_visits where customer_id=$1",
        [ca],
      ),
    ).toEqual([]);
    await expect(
      as(bob, "select public.record_visit($1,$2)", [ca, day]),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(null, "select public.record_visit($1,$2)", [ca, day]),
    ).rejects.toThrow("permission denied");
    await expect(
      as(alice, "select public.record_visit($1,'2099-01-01')", [ca]),
    ).rejects.toThrow("invalid_day");
    await expect(
      as(bob, "select public.stamp_visit_day($1,$2)", [a, day]),
    ).rejects.toThrow("unauthorized");
  });
  it("bulk skips stamped visits, applies to unstamped visits once, and ignores joins", async () => {
    const day = String(
      (
        await as(
          alice,
          "select (clock_timestamp() at time zone 'Europe/Istanbul')::date::text as d",
        )
      )[0].d,
    );
    const add = async (n: string) =>
      String(
        (
          await as(null, "select public.join_customer($1,$2,'',$3,$4) id", [
            slugA,
            n,
            randomUUID().replaceAll("-", "").repeat(2),
            randomUUID().replaceAll("-", "").repeat(2),
          ])
        )[0].id,
      );
    const fresh = await add("Fresh visitor"),
      absent = await add("Not visited");
    await as(alice, "select public.record_visit($1,$2)", [fresh, day]);
    const result = (
      await as(alice, "select public.stamp_visit_day($1,$2) result", [a, day])
    )[0].result as { stamped: number; skipped: number };
    expect(result.stamped).toBe(1);
    expect(result.skipped).toBeGreaterThan(0);
    expect(
      (
        (
          await as(alice, "select public.stamp_visit_day($1,$2) result", [
            a,
            day,
          ])
        )[0].result as { stamped: number }
      ).stamped,
    ).toBe(0);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [
          fresh,
        ])
      )[0].stamps,
    ).toBe(1);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [
          absent,
        ])
      )[0].stamps,
    ).toBe(0);
    // Undo remains an explicit decision, not silently reversed by a bulk retry.
    await change("undo", 1, randomUUID(), fresh);
    expect(
      (
        (
          await as(alice, "select public.stamp_visit_day($1,$2) result", [
            a,
            day,
          ])
        )[0].result as { stamped: number }
      ).stamped,
    ).toBe(0);
  });
  it("barbers can register a verified personal scan but cannot manually add visits or bulk stamp", async () => {
    const barber = randomUUID();
    await db.exec("reset role");
    await query("insert into auth.users values($1,now(),false)", [barber]);
    await query(
      "insert into public.shop_memberships(shop_id,user_id,role) values($1,$2,'barber')",
      [a, barber],
    );
    const day = String(
      (
        await as(
          barber,
          "select (clock_timestamp() at time zone 'Europe/Istanbul')::date::text as d",
        )
      )[0].d,
    );
    await as(barber, "select public.record_visit($1,$2,$3)", [ca, day, stamp]);
    await expect(
      as(barber, "select public.record_visit($1,$2)", [ca, day]),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(barber, "select public.stamp_visit_day($1,$2)", [a, day]),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(barber, "select public.record_visit($1,$2,$3)", [
        ca,
        day,
        "d".repeat(64),
      ]),
    ).rejects.toThrow("unauthorized");
  });
});

describe("daily stamping limits", () => {
  it("keeps cooldown and cap, and concurrent bulk submissions award only once", async () => {
    await db.exec("reset role");
    await query("update public.shops set cooldown_minutes=2880 where id=$1", [
      a,
    ]);
    const day = String(
      (
        await as(
          alice,
          "select (clock_timestamp() at time zone 'Europe/Istanbul')::date::text d",
        )
      )[0].d,
    );
    const ids: string[] = [];
    for (const n of [
      "Cooldown visitor",
      "Reward visitor",
      "Eligible visitor",
    ]) {
      ids.push(
        String(
          (
            await as(null, "select public.join_customer($1,$2,'',$3,$4) id", [
              slugA,
              n,
              randomUUID().replaceAll("-", "").repeat(2),
              randomUUID().replaceAll("-", "").repeat(2),
            ])
          )[0].id,
        ),
      );
    }
    await db.exec("reset role");
    await query(
      "update public.customers set stamps=1,last_stamp_at=clock_timestamp()-interval '1 hour' where id=$1",
      [ids[0]],
    );
    await query("update public.customers set stamps=5 where id=$1", [ids[1]]);
    for (const id of ids)
      await as(alice, "select public.record_visit($1,$2)", [id, day]);
    const results = await Promise.all([
      query("select public.stamp_visit_day($1,$2) r", [a, day]),
      query("select public.stamp_visit_day($1,$2) r", [a, day]),
    ]);
    expect(
      results.reduce(
        (sum, r) => sum + (r[0].r as { stamped: number }).stamped,
        0,
      ),
    ).toBe(1);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [
          ids[0],
        ])
      )[0].stamps,
    ).toBe(1);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [
          ids[1],
        ])
      )[0].stamps,
    ).toBe(5);
    expect(
      (
        await as(alice, "select stamps from public.customers where id=$1", [
          ids[2],
        ])
      )[0].stamps,
    ).toBe(1);
  });
});

describe("customer reviews and engagement", () => {
  it("owner saves a Google destination atomically; wrong tenants and unsafe URLs are rejected", async () => {
    const args = [
      a,
      "Atlas",
      "أطلس",
      "الأول",
      "Europe/Istanbul",
      2880,
      "https://maps.app.goo.gl/Example",
    ];
    await as(
      alice,
      "select public.save_review_settings($1,$2,$3,$4,$5,$6,$7)",
      args,
    );
    await expect(
      as(bob, "select public.save_review_settings($1,$2,$3,$4,$5,$6,$7)", args),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(alice, "select public.save_review_settings($1,$2,$3,$4,$5,$6,$7)", [
        ...args.slice(0, 6),
        "https://evil.example/maps",
      ]),
    ).rejects.toThrow("invalid_maps_url");
    const ctx = (
      await as(null, "select public.customer_review_context($1) c", [card])
    )[0].c as Record<string, unknown>;
    expect(ctx.google_maps_url).toBe(args[6]);
    expect(ctx.shop_name_en).toBe("Atlas");
    expect(ctx).not.toHaveProperty("customer_id");
    expect(
      (
        await as(null, "select public.customer_review_context($1) c", [stamp])
      )[0].c,
    ).toBe(null);
  });
  it("one bounded review per card, with no anonymous listing or cross-tenant reads", async () => {
    await as(null, "select public.submit_customer_review($1,1,$2,$3,'en')", [
      card,
      ["problem"],
      "Synthetic feedback",
    ]);
    await as(null, "select public.submit_customer_review($1,5,$2,$3,'en')", [
      card,
      ["easy"],
      "Replay",
    ]);
    await expect(
      as(null, "select public.submit_customer_review($1,5,$2,$3,'en')", [
        stamp,
        [],
        "",
      ]),
    ).rejects.toThrow("invalid_card");
    await expect(
      as(null, "select public.submit_customer_review($1,6,$2,$3,'en')", [
        card,
        [],
        "",
      ]),
    ).rejects.toThrow("invalid_review");
    await expect(
      as(null, "select * from public.customer_reviews"),
    ).rejects.toThrow("permission denied");
    expect(
      await as(bob, "select * from public.customer_reviews where shop_id=$1", [
        a,
      ]),
    ).toEqual([]);
    const rows = await as(
      alice,
      "select rating,comment from public.customer_reviews where shop_id=$1",
      [a],
    );
    expect(rows).toEqual([{ rating: 1, comment: "Synthetic feedback" }]);
  });
  it("Google opens work for low ratings and count once; Wallet counts cards not devices", async () => {
    for (let i = 0; i < 2; i++)
      expect(
        (await as(null, "select public.open_customer_maps($1) url", [card]))[0]
          .url,
      ).toBe("https://maps.app.goo.gl/Example");
    await expect(
      as(null, "select public.open_customer_maps($1)", [stamp]),
    ).rejects.toThrow("invalid_card");
    await db.exec("reset role");
    await query(
      "insert into public.wallet_registrations values($1,'device-a'),($1,'device-b'),($2,'device-c')",
      [ca, cb],
    );
    const metrics = (
      await as(alice, "select public.review_analytics($1) m", [a])
    )[0].m as Record<string, unknown>;
    expect(metrics.rating).toBe(1);
    expect(metrics.reviews).toBe(1);
    expect(metrics.maps).toBe(1);
    expect(metrics.wallet).toBe(1);
    await expect(
      as(bob, "select public.review_analytics($1)", [a]),
    ).rejects.toThrow("unauthorized");
    await expect(
      as(null, "select public.review_analytics($1)", [a]),
    ).rejects.toThrow("permission denied");
  });
});
