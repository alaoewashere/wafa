import type { Workspace } from "../lib/types";
const shop = "11111111-1111-4111-8111-111111111111";
const branch = "22222222-2222-4222-8222-222222222222";
export function fixture(): Workspace {
  const names = [
    "علي الهاشمي",
    "عمر كريم",
    "محمد سامر",
    "سجاد أحمد",
    "زين عباس",
    "حسن علي",
  ];
  const counts = [3, 5, 2, 4, 1, 0];
  const customers = names.map((name, i) => ({
    id: `33333333-3333-4333-8333-${String(i + 1).padStart(12, "0")}`,
    shop_id: shop,
    branch_id: branch,
    name,
    phone: null,
    stamps: counts[i],
    last_stamp_at: null,
    version: 0,
    created_at: "2026-12-01T07:00:00Z",
  }));
  return {
    shop: {
      id: shop,
      name_ar: "يوسف باربر",
      name_en: "Yousif Barber",
      slug: "a".repeat(32),
      timezone: "Europe/Istanbul",
      cooldown_minutes: 2880,
      reward_stamps: 5,
      stamp_icon: "scissors",
    },
    branch: { id: branch, shop_id: shop, name: "المنصور" },
    role: "owner",
    customers,
    events: customers.map((c, i) => ({
      id: `44444444-4444-4444-8444-${String(i + 1).padStart(12, "0")}`,
      shop_id: shop,
      customer_id: c.id,
      kind: i === 5 ? "join" : i === 4 ? "redeem" : "stamp",
      created_at: `2026-12-0${i < 2 ? 3 : 2}T${i % 2 ? "08" : "07"}:00:00Z`,
      actor_id: null,
      reason: null,
    })),
  };
}
