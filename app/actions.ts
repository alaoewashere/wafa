"use server";
import { validGoogleMapsUrl } from "@/lib/google-maps";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { notifyWallet, notifyWalletShop } from "@/lib/wallet";
import { notifyGoogleWallet } from "@/lib/google-wallet";
import { db } from "@/lib/supabase";
import { verifiedUser, workspaceFor } from "@/lib/workspace";
import type { ActionState } from "@/lib/types";
import { DEFAULT_WALLET_SUGGESTION_TEXT } from "@/lib/wallet-suggestions";
import { STAMP_ICON_KEYS } from "@/lib/stamp-icons";
const name = z.string().trim().min(1).max(100);
const timeZone = z.enum(["Europe/Istanbul", "Asia/Riyadh", "UTC"]);
const fields = z.object({
  en: name,
  ar: name,
  branch: name,
  zone: timeZone,
});
const setupFields = fields.extend({
  stamp_icon: z.enum(STAMP_ICON_KEYS),
  reward_stamps: z.coerce.number().int().min(2).max(9),
});
const walletSuggestionSchema = z
  .object({
    wallet_suggestion_enabled: z.boolean(),
    wallet_suggestion_latitude: z.number().finite().nullable(),
    wallet_suggestion_longitude: z.number().finite().nullable(),
    wallet_suggestion_text_ar: z.string().trim().min(1).max(120),
    wallet_suggestion_text_en: z.string().trim().min(1).max(120),
    wallet_suggestion_text_tr: z.string().trim().min(1).max(120),
  })
  .superRefine((value, ctx) => {
    const hasLatitude = value.wallet_suggestion_latitude !== null;
    const hasLongitude = value.wallet_suggestion_longitude !== null;
    if (
      hasLatitude !== hasLongitude ||
      (value.wallet_suggestion_enabled && !hasLatitude) ||
      (hasLatitude &&
        (value.wallet_suggestion_latitude! < -90 ||
          value.wallet_suggestion_latitude! > 90 ||
          value.wallet_suggestion_longitude! < -180 ||
          value.wallet_suggestion_longitude! > 180))
    ) {
      ctx.addIssue({ code: "custom", message: "invalid_wallet_suggestion" });
    }
  });
function parseWalletSuggestion(form: FormData) {
  const coordinate = (key: string) => {
    const value = String(form.get(key) ?? "").trim();
    if (!value) return null;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return Number.NaN;
    return Number(value);
  };
  const message = (key: string, fallback: string) => {
    const value = form.get(key);
    return value === null ? fallback : String(value);
  };
  return walletSuggestionSchema.safeParse({
    wallet_suggestion_enabled:
      form.get("wallet_suggestion_enabled") === "true",
    wallet_suggestion_latitude: coordinate("wallet_suggestion_latitude"),
    wallet_suggestion_longitude: coordinate("wallet_suggestion_longitude"),
    wallet_suggestion_text_ar: message(
      "wallet_suggestion_text_ar",
      DEFAULT_WALLET_SUGGESTION_TEXT.ar,
    ),
    wallet_suggestion_text_en: message(
      "wallet_suggestion_text_en",
      DEFAULT_WALLET_SUGGESTION_TEXT.en,
    ),
    wallet_suggestion_text_tr: message(
      "wallet_suggestion_text_tr",
      DEFAULT_WALLET_SUGGESTION_TEXT.tr,
    ),
  });
}
const safeNext = (v: FormDataEntryValue | null) =>
  typeof v === "string" && /^\/s\/[a-f0-9]{64}$/.test(v) ? v : "/dashboard";
export async function authenticate(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const input = z
    .object({ email: z.email(), password: z.string().min(6).max(128) })
    .safeParse(Object.fromEntries(form));
  if (!input.success)
    return {
      error:
        "تحقق من البريد وكلمة المرور (٦ أحرف على الأقل). / Check your email and password.",
    };
  const client = await db();
  const result = await client.auth.signInWithPassword(input.data);
  if (!result.error && result.data.user?.email_confirmed_at) {
    redirect(safeNext(form.get("next")));
  }
  // Never use a typed email as identity. A failed login cannot create a workspace.
  // signUp requires provider email confirmation and never signs in an existing account.
  const registered = await client.auth.signUp({
    ...input.data,
    options: {
      emailRedirectTo:
        process.env.APP_URL +
        "/auth/callback?next=" +
        encodeURIComponent(safeNext(form.get("next"))),
    },
  });
  if (registered.data.session) {
    await client.auth.signOut();
    return {
      error:
        "يجب تفعيل تأكيد البريد في إعدادات المصادقة. / Email confirmation must be enabled.",
    };
  }
  return {
    message:
      "إذا كانت البيانات مناسبة، ستصلك رسالة تحقق. إن كان لديك حساب، تحقق من كلمة المرور. / Check your inbox to verify a new account, or check your existing password.",
  };
}
export async function setup(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = setupFields.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "أكمل الحقول الأربعة واختر منطقة زمنية صالحة." };
  const walletSuggestion = parseWalletSuggestion(form);
  if (!walletSuggestion.success)
    return {
      error:
        "تحقق من إحداثيات الفرع ورسائل اقتراح Wallet باللغات الثلاث.",
    };
  const { client } = await verifiedUser();
  const { stamp_icon, reward_stamps, ...workspaceFields } = parsed.data;
  const { error } = await client.rpc("setup_workspace_wallet_stamp_icon", {
    ...workspaceFields,
    ...walletSuggestion.data,
    icon_key: stamp_icon,
    reward_count: reward_stamps,
  });
  if (error)
    return {
      error:
        "تعذّر إنشاء مساحة العمل. تحقق من إعداد قاعدة البيانات وحاول مجدداً.",
    };
  redirect("/dashboard");
}
export async function signOut() {
  const client = await db();
  await client.auth.signOut();
  redirect("/login");
}
export async function selectWorkspace(form: FormData) {
  const { client, user } = await verifiedUser();
  const id = String(form.get("shop"));
  const { data } = await client
    .from("shop_memberships")
    .select("shop_id")
    .eq("shop_id", id)
    .eq("user_id", user.id)
    .eq("active", true)
    .single();
  if (data)
    (await cookies()).set("wafa-workspace", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.APP_URL?.startsWith("https:"),
    });
  redirect("/dashboard");
}
export async function settings(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  if (!validGoogleMapsUrl(String(form.get("maps") ?? "").trim()))
    return { error: "أدخل رابط Google Maps صالحاً يبدأ بـ https://" };
  const parsed = fields
    .extend({
      cooldown: z.coerce.number().int().min(0).max(8760),
      maps: z.string().trim().max(2048).refine(validGoogleMapsUrl),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "تحقق من الحقول والمنطقة الزمنية." };
  const walletSuggestion = parseWalletSuggestion(form);
  if (!walletSuggestion.success)
    return {
      error:
        "تحقق من إحداثيات الفرع ورسائل اقتراح Wallet باللغات الثلاث.",
    };
  const w = await workspaceFor(false, false);
  const client = await db();
  const { error } = await client.rpc("save_review_settings_wallet", {
    s: w.shop.id,
    ...parsed.data,
    cooldown: parsed.data.cooldown * 60,
    ...walletSuggestion.data,
  });
  if (error) return { error: "تعذّر الحفظ. تعديل الإعدادات متاح للمالك فقط." };
  const changedKeys = [
    "wallet_suggestion_enabled",
    "wallet_suggestion_latitude",
    "wallet_suggestion_longitude",
    "wallet_suggestion_text_ar",
    "wallet_suggestion_text_en",
    "wallet_suggestion_text_tr",
  ] as const;
  const suggestionChanged = changedKeys.some((key) => {
    const previous = w.branch[key];
    const next = walletSuggestion.data[key];
    if (key === "wallet_suggestion_latitude" || key === "wallet_suggestion_longitude") {
      return (previous == null ? null : Number(previous)) !== next;
    }
    if (key === "wallet_suggestion_enabled") return (previous ?? false) !== next;
    if (key === "wallet_suggestion_text_ar")
      return (previous ?? DEFAULT_WALLET_SUGGESTION_TEXT.ar) !== next;
    if (key === "wallet_suggestion_text_en")
      return (previous ?? DEFAULT_WALLET_SUGGESTION_TEXT.en) !== next;
    return (previous ?? DEFAULT_WALLET_SUGGESTION_TEXT.tr) !== next;
  });
  if (suggestionChanged)
    after(async () => {
      try {
        await notifyWalletShop(w.shop.id);
      } catch {
        console.error("Wallet notification failed after location suggestion update");
      }
    });
  revalidatePath("/dashboard");
  return { message: "تم حفظ التعديلات" };
}
export async function join(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = z
    .object({
      slug: z.string().regex(/^[a-f0-9]{32}$/),
      name,
      phone: z.string().trim().max(32),
      card: z.string().regex(/^[a-f0-9]{64}$/),
      stamp: z.string().regex(/^[a-f0-9]{64}$/),
      language: z.enum(["ar", "en", "tr"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "أدخل اسمك. رقم الهاتف اختياري." };
  const client = await db();
  const p = parsed.data;
  const { error } = await client.rpc("join_customer", {
    slug: p.slug,
    customer_name: p.name,
    phone: p.phone,
    card_token: p.card,
    stamp_token: p.stamp,
  });
  if (error) return { error: "تعذّر الانضمام الآن. حاول لاحقاً." };
  const cookieStore = await cookies();
  const languageCookie = {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
  cookieStore.set("wafa-language", p.language, languageCookie);
  cookieStore.set("wafa-card-language", p.language, languageCookie);
  redirect("/card/" + p.card);
}
export async function addCustomer(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const w = await workspaceFor(false, false);
  const parsed = z
    .object({ name, phone: z.string().max(32) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "تحقق من اسم الزبون ورقم الهاتف." };
  const client = await db();
  const cardToken = randomBytes(32).toString("hex");
  const { error } = await client.rpc("join_customer", {
    slug: w.shop.slug,
    customer_name: parsed.data.name,
    phone: parsed.data.phone,
    card_token: cardToken,
    stamp_token: randomBytes(32).toString("hex"),
  });
  if (error) return { error: "تعذّرت إضافة الزبون." };
  revalidatePath("/dashboard");
  redirect("/card/" + cardToken);
}
const messages: Record<string, string> = {
  cooldown: "لم تنتهِ مدة الانتظار بعد.",
  reward_ready: "المكافأة جاهزة. أكّد الاستبدال قبل إضافة ختم جديد.",
  not_ready: "المكافأة غير جاهزة للاستبدال.",
  undo_expired: "انتهت مهلة التراجع أو تغيّرت البطاقة.",
  stale_version: "تغيّرت البطاقة. حدّث الصفحة قبل المحاولة.",
  unauthorized: "لا تملك صلاحية لهذا الزبون.",
  override_reason_required: "اكتب سبب تجاوز الانتظار.",
};
export async function loyalty(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const p = z
    .object({
      customer: z.uuid(),
      action: z.enum(["stamp", "override", "undo", "redeem"]),
      request: z.uuid(),
      version: z.coerce.number().int().min(0),
      reason: z.string().max(500).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "طلب غير صالح." };
  const { client } = await verifiedUser();
  const { data, error } = await client.rpc("loyalty_action", {
    c: p.data.customer,
    action: p.data.action,
    request: p.data.request,
    expected_version: p.data.version,
    reason: p.data.reason ?? null,
  });
  if (error)
    return {
      error:
        messages[error.message] ?? "تعذّرت العملية. حدّث الصفحة وحاول مجدداً.",
    };
  if (!data?.replayed)
    after(async () => {
      try {
        await notifyWallet(p.data.customer);
      } catch (notificationError) {
        console.error("Wallet notification failed", notificationError);
      }
      try {
        await notifyGoogleWallet(p.data.customer);
      } catch {
        console.error("Google Wallet notification failed");
      }
    });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/s/[token]", "page");
  revalidatePath("/card/[token]", "page");
  return {
    message:
      p.data.action === "undo"
        ? "تم التراجع عن الختم"
        : p.data.action === "redeem"
          ? "تم استبدال المكافأة"
          : "تمت إضافة الختم",
  };
}

export async function recordVisit(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = z
    .object({
      customer: z.uuid(),
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      token: z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "طلب غير صالح." };
  const { client } = await verifiedUser();
  const { error } = await client.rpc("record_visit", {
    c: parsed.data.customer,
    d: parsed.data.day,
    scan_token: parsed.data.token ?? null,
  });
  if (error) return { error: "تعذّرت العملية. حدّث الصفحة وحاول مجدداً." };
  revalidatePath("/dashboard", "layout");
  return { message: "تم تسجيل الزيارة" };
}
export async function stampVisitDay(
  _: ActionState,
  form: FormData,
): Promise<ActionState & { stamped?: number; skipped?: number }> {
  const day = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .safeParse(form.get("day"));
  if (!day.success) return { error: "طلب غير صالح." };
  const w = await workspaceFor(false, false);
  const { client } = await verifiedUser();
  const { data, error } = await client.rpc("stamp_visit_day", {
    s: w.shop.id,
    d: day.data,
  });
  if (error) return { error: "تعذّرت العملية. حدّث الصفحة وحاول مجدداً." };
  after(async () => {
    for (const id of data.customers as string[]) {
      try {
        await notifyWallet(id);
      } catch {
        console.error("Wallet notification failed after daily stamping");
      }
      try {
        await notifyGoogleWallet(id);
      } catch {
        console.error("Google Wallet notification failed after daily stamping");
      }
    }
  });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/s/[token]", "page");
  revalidatePath("/card/[token]", "page");
  return {
    message: "اكتملت العملية",
    stamped: data.stamped,
    skipped: data.skipped,
  };
}

export async function chooseCardLanguage(form: FormData) {
  const p = z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      language: z.enum(["ar", "en", "tr"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return;
  const jar = await cookies();
  jar.set("wafa-card-language", p.data.language, {
    path: "/",
    maxAge: 31536000,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  redirect(`/card/${p.data.token}`);
}
export async function submitReview(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const p = z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      rating: z.coerce.number().int().min(1).max(5),
      comment: z.string().trim().max(600).default(""),
      locale: z.enum(["ar", "en", "tr"]),
      tags: z
        .array(z.enum(["easy", "helpful", "fast", "confusing", "problem"]))
        .max(5),
    })
    .safeParse({ ...Object.fromEntries(form), tags: form.getAll("tags") });
  if (!p.success) return { error: "تحقق من التقييم وحاول مجدداً." };
  const { error } = await (await db()).rpc("submit_customer_review", p.data);
  if (error) return { error: "تعذّر إرسال التقييم. حاول مجدداً." };
  revalidatePath("/dashboard");
  revalidatePath(`/card/${p.data.token}`);
  return { message: "شكراً على رأيك!" };
}
export async function openMaps(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const token = z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .safeParse(form.get("token"));
  if (!token.success) return { error: "طلب غير صالح." };
  const { data, error } = await (
    await db()
  ).rpc("open_customer_maps", { token: token.data });
  if (error || !data || !validGoogleMapsUrl(data))
    return { error: "تعذّر فتح رابط المحل. حاول مجدداً." };
  revalidatePath("/dashboard");
  redirect(data);
}
