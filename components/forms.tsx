"use client";
import { useLanguage, LanguageSelect } from "./language";
import { useActionState, useState } from "react";
import {
  authenticate,
  setup,
  settings,
  join,
  addCustomer,
  loyalty,
} from "@/app/actions";
import type { ActionState, Shop, Customer } from "@/lib/types";
import type { Branch } from "@/lib/types";
import { DEFAULT_WALLET_SUGGESTION_TEXT } from "@/lib/wallet-suggestions";
import { StampIconPicker } from "./stamp-icon-picker";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
const copy = {
  tr: {
    welcome: "Tekrar hoş geldiniz",
    intro: "Mağazanızın siparişlerini yönetmek için giriş yapın.",
    email: "E-posta adresi",
    password: "Şifre",
    continue: "Devam et",
    setup: "İşletmenizi hazırlayalım",
    setupIntro: "Berberiniz ve ilk şubeniz için bir çalışma alanı oluşturun.",
    en: "İşletmenin İngilizce adı",
    ar: "İşletmenin Arapça adı",
    branch: "Şube adı",
    zone: "Saat dilimi",
    create: "Çalışma alanı oluştur",
  },
  ar: {
    welcome: "أهلاً برجعتك",
    intro: "سجّل دخولك لإدارة طلبات محلك.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    continue: "متابعة",
    setup: "خلّينا نجهّز محلك",
    setupIntro: "أنشئ مساحة العمل لمحل الحلاقة وفرعك الأول.",
    en: "اسم محل الحلاقة بالإنكليزي",
    ar: "اسم محل الحلاقة بالعربي",
    branch: "اسم الفرع",
    zone: "المنطقة الزمنية",
    create: "إنشاء مساحة العمل",
  },
  en: {
    welcome: "Welcome back",
    intro: "Sign in to manage your shop’s orders.",
    email: "Email address",
    password: "Password",
    continue: "Continue",
    setup: "Let’s set up your shop",
    setupIntro: "Create a workspace for your barbershop and first branch.",
    en: "Shop name in English",
    ar: "Shop name in Arabic",
    branch: "Branch name",
    zone: "Time zone",
    create: "Create workspace",
  },
};
const TIME_ZONES = ["Europe/Istanbul", "Asia/Riyadh", "UTC"] as const;
export function Feedback({ state }: { state: ActionState }) {
  const { t, lang: locale } = useLanguage();
  return (
    <>
      {state.error && (
        <p className="feedback error" role="alert">
          {t(state.error)}
        </p>
      )}
      {state.message && (
        <p className="feedback" role="status">
          {t(state.message)}
        </p>
      )}
    </>
  );
}

type FieldInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onInvalid" | "onInput"
> & {
  label: string;
  requiredMessage?: string;
  invalidMessage?: string;
};

/**
 * Keeps browser validation accessible, while replacing the browser-specific
 * tooltip with an inline message that matches the Wafa UI.
 */
function FieldInput({
  label,
  requiredMessage = "هذا الحقل مطلوب",
  invalidMessage = "تحقق من القيمة المدخلة",
  ...props
}: FieldInputProps) {
  const { t, lang: locale } = useLanguage();
  const [error, setError] = useState("");
  return (
    <label className={error ? "form-field has-error" : "form-field"}>
      <span>{label}</span>
      <input
        {...props}
        aria-invalid={error ? true : undefined}
        onInvalid={(event) => {
          event.preventDefault();
          setError(
            event.currentTarget.validity.valueMissing
              ? t(requiredMessage)
              : t(invalidMessage),
          );
        }}
        onInput={() => setError("")}
      />
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </label>
  );
}

type FieldSelectProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  "onInvalid" | "onChange"
> & {
  label: string;
  requiredMessage?: string;
  children: React.ReactNode;
};

function FieldSelect({
  label,
  requiredMessage = "هذا الحقل مطلوب",
  children,
  ...props
}: FieldSelectProps) {
  const { t, lang: locale } = useLanguage();
  const [error, setError] = useState("");
  return (
    <label className={error ? "form-field has-error" : "form-field"}>
      <span>{label}</span>
      <select
        {...props}
        aria-invalid={error ? true : undefined}
        onInvalid={(event) => {
          event.preventDefault();
          setError(t(requiredMessage));
        }}
        onChange={() => setError("")}
      >
        {children}
      </select>
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </label>
  );
}

export function AuthForm({
  kind,
  next = "",
  verificationError = false,
}: {
  kind: "login" | "setup";
  next?: string;
  verificationError?: boolean;
}) {
  const { t, lang: locale } = useLanguage();
  const { lang } = useLanguage();
  const authCopy = copy[lang];
  const [state, action, pending] = useActionState(
    kind === "login" ? authenticate : setup,
    {},
  );
  return (
    <section
      className={"auth-card " + (kind === "setup" ? "setup-card" : "")}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <LanguageSelect className="language" />
      {kind === "login" ? (
        <img
          className="auth-logo"
          src="/brand/wafa-cat-logo-dark.svg"
          alt="Wafa"
        />
      ) : (
        <img className="setup-logo" src="/brand/wafa-cat-icon.svg" alt="Wafa" />
      )}
      <h1>{kind === "login" ? authCopy.welcome : authCopy.setup}</h1>
      <p>{kind === "login" ? authCopy.intro : authCopy.setupIntro}</p>
      <form action={action}>
        {kind === "login" ? (
          <>
            <input type="hidden" name="next" value={next} />
            <FieldInput
              label={authCopy.email}
              type="email"
              dir="ltr"
              name="email"
              autoComplete="email"
              placeholder="barber@example.com"
              required
              maxLength={254}
              requiredMessage={
                lang === "ar"
                  ? "اكتب بريدك الإلكتروني"
                  : lang === "tr"
                    ? "E-posta adresinizi girin"
                    : "Enter your email address"
              }
              invalidMessage={
                lang === "ar"
                  ? "اكتب بريداً إلكترونياً صحيحاً"
                  : lang === "tr"
                    ? "Geçerli bir e-posta adresi girin"
                    : "Enter a valid email address"
              }
            />
            <FieldInput
              label={authCopy.password}
              type="password"
              name="password"
              minLength={6}
              maxLength={128}
              autoComplete="current-password"
              required
              requiredMessage={
                lang === "ar"
                  ? "اكتب كلمة المرور"
                  : lang === "tr"
                    ? "Şifrenizi girin"
                    : "Enter your password"
              }
              invalidMessage={
                lang === "ar"
                  ? "كلمة المرور ٦ أحرف على الأقل"
                  : lang === "tr"
                    ? "En az 6 karakter kullanın"
                    : "Use at least 6 characters"
              }
            />
          </>
        ) : (
          <>
            <div className="setup-workspace-fields">
              <WorkspaceFields t={authCopy} />
            </div>
            <StampIconPicker />
            <WalletSuggestionFields />
          </>
        )}
        <Feedback state={state} />
        {verificationError && (
          <p role="alert">{t("تعذّر التحقق من الرابط. اطلب رسالة جديدة.")}</p>
        )}
        <button className="primary full" disabled={pending} aria-busy={pending}>
          {pending
            ? "…"
            : kind === "login"
              ? authCopy.continue
              : authCopy.create}
        </button>
      </form>
    </section>
  );
}
function WorkspaceFields({
  t = copy.ar,
  shop,
  branch,
}: {
  t?: typeof copy.ar;
  shop?: Shop;
  branch?: string;
}) {
  const { lang: locale } = useLanguage();
  return (
    <>
      <FieldInput
        label={t.en}
        name="en"
        dir="ltr"
        defaultValue={shop?.name_en}
        placeholder="Atlas Barbers"
        required
        maxLength={100}
        requiredMessage={
          t.en === copy.ar.en
            ? "اكتب اسم المحل بالإنكليزي"
            : locale === "tr"
              ? "İşletme adını girin"
              : "Enter the shop name"
        }
      />
      <FieldInput
        label={t.ar}
        name="ar"
        dir="rtl"
        defaultValue={shop?.name_ar}
        placeholder="حلاقة أطلس"
        required
        maxLength={100}
        requiredMessage={
          t.en === copy.ar.en
            ? "اكتب اسم المحل بالعربي"
            : locale === "tr"
              ? "Arapça işletme adını girin"
              : "Enter the Arabic shop name"
        }
      />
      <FieldInput
        label={t.branch}
        name="branch"
        defaultValue={branch}
        placeholder={
          locale === "ar"
            ? "مثلاً: المنصور"
            : locale === "tr"
              ? "Örn. Merkez"
              : "e.g. Central"
        }
        required
        maxLength={100}
        requiredMessage={
          t.en === copy.ar.en
            ? "اكتب اسم الفرع"
            : locale === "tr"
              ? "Şube adını girin"
              : "Enter the branch name"
        }
      />
      <FieldSelect
        label={t.zone}
        name="zone"
        dir="ltr"
        defaultValue={shop?.timezone ?? "Europe/Istanbul"}
        required
        requiredMessage={
          t.en === copy.ar.en
            ? "اختر المنطقة الزمنية"
            : locale === "tr"
              ? "Saat dilimi seçin"
              : "Choose a time zone"
        }
      >
        <option value="" disabled>
          {t.en === copy.ar.en
            ? "اختر المنطقة الزمنية"
            : locale === "tr"
              ? "Saat dilimi seçin"
              : "Choose a time zone"}
        </option>
        {TIME_ZONES.map((z) => (
          <option key={z} value={z}>
            {z}
          </option>
        ))}
      </FieldSelect>
      <small className="field-hint">Europe/Istanbul · Asia/Riyadh · UTC</small>
    </>
  );
}
export function SettingsForm({
  shop,
  branch,
  owner,
}: {
  shop: Shop;
  branch: Branch;
  owner: boolean;
}) {
  const { t, lang: locale } = useLanguage();
  const [state, action, pending] = useActionState(settings, {});
  return (
    <form action={action}>
      <fieldset disabled={!owner}>
        <WorkspaceFields t={copy[locale]} shop={shop} branch={branch.name} />
        <label>
          {t("رابط المحل على Google Maps")}
          <input
            type="url"
            name="maps"
            dir="ltr"
            maxLength={2048}
            placeholder="https://maps.app.goo.gl/…"
            defaultValue={shop.google_maps_url ?? ""}
          />
        </label>
        <p>
          {t(
            "الصق رابط المحل أو رابط تقييم Google. سيُفتح للزبون بعد تقييم وفا.",
          )}
        </p>
        <FieldInput
          label={t("المدة بين الأختام (ساعة)")}
          type="number"
          name="cooldown"
          min={0}
          max={8760}
          defaultValue={shop.cooldown_minutes / 60}
          required
          requiredMessage={t("اكتب مدة الانتظار")}
        />
        <p>{t("الافتراضي ٤٨ ساعة. يمكن تجاوز الانتظار مع تسجيل السبب.")}</p>
        <WalletSuggestionFields
          initialEnabled={branch.wallet_suggestion_enabled ?? false}
          initialLatitude={branch.wallet_suggestion_latitude}
          initialLongitude={branch.wallet_suggestion_longitude}
          initialTextAr={branch.wallet_suggestion_text_ar}
          initialTextEn={branch.wallet_suggestion_text_en}
          initialTextTr={branch.wallet_suggestion_text_tr}
        />
        <Feedback state={state} />
        <button className="primary" disabled={pending} aria-busy={pending}>
          {t("احفظ التعديلات")}
        </button>
      </fieldset>
      {!owner && <p>{t("تعديل الإعدادات متاح للمالك فقط.")}</p>}
    </form>
  );
}

function WalletSuggestionFields({
  initialEnabled = false,
  initialLatitude,
  initialLongitude,
  initialTextAr,
  initialTextEn,
  initialTextTr,
}: {
  initialEnabled?: boolean;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  initialTextAr?: string;
  initialTextEn?: string;
  initialTextTr?: string;
}) {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(initialEnabled);
  return (
    <section className="wallet-suggestion-settings">
      <label className="wallet-suggestion-toggle">
        <input
          type="checkbox"
          name="wallet_suggestion_enabled"
          value="true"
          checked={enabled}
          onChange={(event) => setEnabled(event.currentTarget.checked)}
        />
        <span>{t("اقتراح بطاقة Apple Wallet على شاشة القفل (اختياري)")}</span>
      </label>
      <p className="field-hint">
        {t(
          "قد يعرض iOS بطاقة Wallet قرب هذا الفرع. هذا اقتراح من Wallet وليس إشعاراً مرسلاً، ولا يطلب موقع الزبون أو يخزّنه.",
        )}
      </p>
      <div hidden={!enabled}>
        <div className="wallet-suggestion-coordinates">
          <FieldInput
            label={t("خط العرض")}
            name="wallet_suggestion_latitude"
            type="number"
            inputMode="decimal"
            step="any"
            min={-90}
            max={90}
            required={enabled}
            disabled={!enabled}
            defaultValue={initialLatitude ?? ""}
            dir="ltr"
          />
          <FieldInput
            label={t("خط الطول")}
            name="wallet_suggestion_longitude"
            type="number"
            inputMode="decimal"
            step="any"
            min={-180}
            max={180}
            required={enabled}
            disabled={!enabled}
            defaultValue={initialLongitude ?? ""}
            dir="ltr"
          />
        </div>
        <p className="field-hint">
          {t("استخدم إحداثيات الفرع الدقيقة التي تحققت منها.")}
        </p>
        <FieldInput
          label={t("رسالة اقتراح Wallet بالعربية")}
          name="wallet_suggestion_text_ar"
          maxLength={120}
          required={enabled}
          disabled={!enabled}
          defaultValue={
            initialTextAr ?? DEFAULT_WALLET_SUGGESTION_TEXT.ar
          }
          dir="rtl"
        />
        <FieldInput
          label={t("رسالة اقتراح Wallet بالإنجليزية")}
          name="wallet_suggestion_text_en"
          maxLength={120}
          required={enabled}
          disabled={!enabled}
          defaultValue={
            initialTextEn ?? DEFAULT_WALLET_SUGGESTION_TEXT.en
          }
          dir="ltr"
        />
        <FieldInput
          label={t("رسالة اقتراح Wallet بالتركية")}
          name="wallet_suggestion_text_tr"
          maxLength={120}
          required={enabled}
          disabled={!enabled}
          defaultValue={
            initialTextTr ?? DEFAULT_WALLET_SUGGESTION_TEXT.tr
          }
          dir="ltr"
        />
      </div>
    </section>
  );
}
export function JoinForm({
  slug,
  card,
  stamp,
}: {
  slug: string;
  card: string;
  stamp: string;
}) {
  const { t, lang: locale, setLanguage } = useLanguage();
  const [state, action, pending] = useActionState(join, {});
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="card" value={card} />
      <input type="hidden" name="stamp" value={stamp} />
      <fieldset className="join-language" aria-label={t("لغة البطاقة")}>
        <legend>{t("لغة البطاقة")}</legend>
        <div className="join-language-options" dir="ltr">
          {(
            [
              ["tr", "TR"],
              ["en", "EN"],
              ["ar", "العربية"],
            ] as const
          ).map(([value, label]) => (
            <label
              className="join-language-option"
              key={value}
              data-selected={locale === value}
            >
              <input
                type="radio"
                name="language"
                value={value}
                checked={locale === value}
                onChange={() => setLanguage(value)}
              />
              <span>{label}</span>
              {locale === value && (
                <span className="join-language-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <FieldInput
        label={t("اسمك")}
        name="name"
        maxLength={100}
        autoComplete="name"
        required
        requiredMessage={t("اكتب اسمك")}
      />
      <label>
        {t("رقم الهاتف (اختياري)")}
        <input
          name="phone"
          maxLength={32}
          type="tel"
          dir="ltr"
          autoComplete="tel"
        />
      </label>
      <p>
        {t(
          "يُحفظ اسمك ورقمك إن أضفته لدى المحل لإدارة بطاقة الولاء. لا تشارك رابط بطاقتك.",
        )}
      </p>
      <Feedback state={state} />
      <button className="primary full" disabled={pending} aria-busy={pending}>
        {pending ? t("جارٍ إنشاء البطاقة…") : t("احصل على بطاقتك")}
      </button>
    </form>
  );
}
export function AddCustomer() {
  const { t, lang: locale } = useLanguage();
  const [state, action, pending] = useActionState(addCustomer, {});
  return (
    <Modal title={t("إضافة زبون")} trigger={t("إضافة زبون +")}>
      <form action={action}>
        <FieldInput
          label={t("اسم الزبون")}
          name="name"
          required
          maxLength={100}
          requiredMessage={t("اكتب اسم الزبون")}
        />
        <label>
          {t("رقم الهاتف (اختياري)")}
          <input name="phone" type="tel" maxLength={32} />
        </label>
        <Feedback state={state} />
        <button disabled={pending} aria-busy={pending}>
          {t("إضافة الزبون")}
        </button>
      </form>
    </Modal>
  );
}
export function Modal({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger: string;
  children: React.ReactNode;
}) {
  const { t, lang: locale } = useLanguage();
  return (
    <Dialog.Root>
      <Dialog.Trigger className="button dark">{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal" dir={locale === "ar" ? "rtl" : "ltr"}>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>
            {t("راجع التفاصيل قبل التأكيد.")}
          </Dialog.Description>
          <Dialog.Close className="close" aria-label={t("إغلاق")}>
            <X size={18} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function LoyaltyControls({
  customer,
  cooldown,
  rewardStamps,
  timezone,
}: {
  customer: Customer;
  cooldown: number;
  rewardStamps: number;
  timezone: string;
}) {
  const { t, lang: locale } = useLanguage();
  const next = customer.last_stamp_at
    ? new Date(new Date(customer.last_stamp_at).getTime() + cooldown * 60000)
    : null;
  const waiting = next && next > new Date();
  return (
    <div className="loyalty-controls">
      {waiting && customer.stamps < rewardStamps && (
        <p>
          {t("الختم التالي:")}{" "}
          {new Intl.DateTimeFormat(locale, {
            timeZone: timezone,
            dateStyle: "medium",
            timeStyle: "short",
          }).format(next)}
        </p>
      )}
      {customer.stamps >= rewardStamps ? (
        <Modal
          title={t("تأكيد استبدال المكافأة")}
          trigger={t("استبدال المكافأة")}
        >
          <p>
            {t("هل استلم الزبون الحلاقة المجانية؟ ستبدأ البطاقة من الصفر.")}
          </p>
          <Mutation
            customer={customer}
            kind="redeem"
            label={t("تأكيد الاستبدال")}
          />
        </Modal>
      ) : (
        <>
          <Mutation
            customer={customer}
            kind="stamp"
            label={t("أضف ختم حلاقة +")}
            disabled={!!waiting}
          />
          {waiting && (
            <Modal
              title={t("تجاوز مدة الانتظار")}
              trigger={t("تجاوز الانتظار")}
            >
              <Mutation
                customer={customer}
                kind="override"
                label={t("تأكيد التجاوز")}
              />
            </Modal>
          )}
        </>
      )}
      <Mutation
        customer={customer}
        kind="undo"
        label={t("تراجع عن آخر ختم (٦٠ ثانية)")}
      />
    </div>
  );
}
function Mutation({
  customer,
  kind,
  label,
  disabled = false,
}: {
  customer: Customer;
  kind: string;
  label: string;
  disabled?: boolean;
}) {
  const { t, lang: locale } = useLanguage();
  const [state, action, pending] = useActionState(loyalty, {});
  const [request] = useState(() => crypto.randomUUID());
  return (
    <form action={action}>
      <input type="hidden" name="customer" value={customer.id} />
      <input type="hidden" name="action" value={kind} />
      <input type="hidden" name="version" value={customer.version} />
      <input type="hidden" name="request" value={request} />
      {kind === "override" && (
        <FieldInput
          label={t("سبب التجاوز")}
          name="reason"
          minLength={3}
          maxLength={500}
          required
          requiredMessage={t("اكتب سبب التجاوز")}
          invalidMessage={t("اكتب ٣ أحرف على الأقل")}
        />
      )}
      <button
        className={kind === "undo" ? "secondary" : "dark"}
        disabled={disabled || pending || !!state.message}
        aria-busy={pending}
      >
        {pending ? t("جارٍ الحفظ…") : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}
export function QRTools({ url }: { url: string }) {
  const { t, lang: locale } = useLanguage();
  const [message, setMessage] = useState("");
  return (
    <div className="qr-tools">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setMessage(t("تم نسخ الرابط"));
          } catch {
            setMessage(url);
          }
        }}
      >
        {t("انسخ رابط الانضمام")}
      </button>
      <button className="secondary" onClick={() => window.print()}>
        {t("اطبع الرمز")}
      </button>
      <a className="button secondary" href={url}>
        {t("جرّب صفحة الانضمام")}
      </a>
      <p role="status">{message}</p>
    </div>
  );
}
