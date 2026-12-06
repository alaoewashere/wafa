export type Shop = {
  id: string;
  name_en: string;
  name_ar: string;
  slug: string;
  timezone: string;
  cooldown_minutes: number;
  reward_stamps: number;
  stamp_icon?: import("@/lib/stamp-icons").StampIconKey | null;
  google_maps_url?: string | null;
};
export type Branch = {
  id: string;
  shop_id: string;
  name: string;
  wallet_suggestion_enabled?: boolean;
  wallet_suggestion_latitude?: number | null;
  wallet_suggestion_longitude?: number | null;
  wallet_suggestion_text_ar?: string;
  wallet_suggestion_text_en?: string;
  wallet_suggestion_text_tr?: string;
};
export type Customer = {
  id: string;
  shop_id: string;
  branch_id: string | null;
  name: string;
  phone: string | null;
  stamps: number;
  last_stamp_at: string | null;
  version: number;
  created_at: string;
};
export type StampEvent = {
  id: string;
  shop_id: string;
  customer_id: string;
  kind: string;
  created_at: string;
  actor_id: string | null;
  reason: string | null;
  reference_id?: string | null;
};
export type Workspace = {
  shop: Shop;
  branch: Branch;
  role: string;
  customers: Customer[];
  events: StampEvent[];
  membershipCount?: number;
};
export type ActionState = { error?: string; message?: string };
