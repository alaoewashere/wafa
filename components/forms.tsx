"use client";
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
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
const copy = {
  tr: {
    welcome: "Tekrar hoş geldiniz",
    intro:
      "E-posta adresinizi ve şifrenizi girin. İlk ziyaretiniz mi? Adresinizi doğrulamak için e-posta göndereceğiz.",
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
    intro: "ادخل بريدك وكلمة المرور. أول مرة؟ سنرسل لك رسالة لتأكيد بريدك.",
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
    intro:
      "Enter your email and password. First visit? We’ll send an email to verify your address.",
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
  return (
    <>
      {state.error && (
        <p className="feedback error" role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="feedback" role="status">
          {state.message}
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
              ? requiredMessage
              : invalidMessage,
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
  const [error, setError] = useState("");
  return (
    <label className={error ? "form-field has-error" : "form-field"}>
      <span>{label}</span>
      <select
        {...props}
        aria-invalid={error ? true : undefined}
        onInvalid={(event) => {
          event.preventDefault();
          setError(requiredMessage);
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
  const [lang, setLang] = useState<"ar" | "en" | "tr">("ar");
  const t = copy[lang];
  const [state, action, pending] = useActionState(
    kind === "login" ? authenticate : setup,
    {},
  );
  return (
    <section
      className={"auth-card " + (kind === "setup" ? "setup-card" : "")}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <select
        className="language"
        aria-label="Language / Dil / اللغة"
        value={lang}
        onChange={(e) => setLang(e.target.value as "ar" | "en" | "tr")}
      >
        <option value="ar">AR</option>
        <option value="en">EN</option>
        <option value="tr">TR</option>
      </select>
      {kind === "login" ? (
        <img
          className="auth-logo"
          src="/brand/wafa-cat-logo-dark.svg"
          alt="Wafa"
        />
      ) : (
        <img className="setup-logo" src="/brand/wafa-cat-icon.svg" alt="Wafa" />
      )}
      <h1>{kind === "login" ? t.welcome : t.setup}</h1>
      <p>{kind === "login" ? t.intro : t.setupIntro}</p>
      <form action={action}>
        {kind === "login" ? (
          <>
            <input type="hidden" name="next" value={next} />
            <FieldInput
              label={t.email}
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
              label={t.password}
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
          <WorkspaceFields t={t} />
        )}
        <Feedback state={state} />
        {verificationError && (
          <p role="alert">تعذّر التحقق من الرابط. اطلب رسالة جديدة.</p>
        )}
        <button className="primary full" disabled={pending}>
          {pending ? "…" : kind === "login" ? t.continue : t.create}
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
            : "Enter the Arabic shop name"
        }
      />
      <FieldInput
        label={t.branch}
        name="branch"
        defaultValue={branch}
        placeholder="مثلاً: المنصور"
        required
        maxLength={100}
        requiredMessage={
          t.en === copy.ar.en ? "اكتب اسم الفرع" : "Enter the branch name"
        }
      />
      <FieldSelect
        label={t.zone}
        name="zone"
        dir="ltr"
        defaultValue={shop?.timezone ?? "Europe/Istanbul"}
        required
        requiredMessage={
          t.en === copy.ar.en ? "اختر المنطقة الزمنية" : "Choose a time zone"
        }
      >
        <option value="" disabled>
          {t.en === copy.ar.en ? "اختر المنطقة الزمنية" : "Choose a time zone"}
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
  branch: string;
  owner: boolean;
}) {
  const [state, action, pending] = useActionState(settings, {});
  return (
    <form action={action}>
      <fieldset disabled={!owner}>
        <WorkspaceFields shop={shop} branch={branch} />
        <FieldInput
          label="المدة بين الأختام (ساعة)"
          type="number"
          name="cooldown"
          min={0}
          max={8760}
          defaultValue={shop.cooldown_minutes / 60}
          required
          requiredMessage="اكتب مدة الانتظار"
        />
        <p>الافتراضي ٤٨ ساعة. يمكن تجاوز الانتظار مع تسجيل السبب.</p>
        <Feedback state={state} />
        <button className="primary" disabled={pending}>
          احفظ التعديلات
        </button>
      </fieldset>
      {!owner && <p>تعديل الإعدادات متاح للمالك فقط.</p>}
    </form>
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
  const [state, action, pending] = useActionState(join, {});
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="card" value={card} />
      <input type="hidden" name="stamp" value={stamp} />
      <FieldInput
        label="اسمك"
        name="name"
        maxLength={100}
        autoComplete="name"
        required
        requiredMessage="اكتب اسمك"
      />
      <label>
        رقم الهاتف (اختياري)
        <input
          name="phone"
          maxLength={32}
          type="tel"
          dir="ltr"
          autoComplete="tel"
        />
      </label>
      <p>
        يُحفظ اسمك ورقمك إن أضفته لدى المحل لإدارة بطاقة الولاء. لا تشارك رابط
        بطاقتك.
      </p>
      <Feedback state={state} />
      <button className="primary full" disabled={pending}>
        {pending ? "جارٍ إنشاء البطاقة…" : "احصل على بطاقتك"}
      </button>
    </form>
  );
}
export function AddCustomer() {
  const [state, action, pending] = useActionState(addCustomer, {});
  return (
    <Modal title="إضافة زبون" trigger="إضافة زبون +">
      <form action={action}>
        <FieldInput
          label="اسم الزبون"
          name="name"
          required
          maxLength={100}
          requiredMessage="اكتب اسم الزبون"
        />
        <label>
          رقم الهاتف (اختياري)
          <input name="phone" type="tel" maxLength={32} />
        </label>
        <Feedback state={state} />
        <button disabled={pending}>إضافة الزبون</button>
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
  return (
    <Dialog.Root>
      <Dialog.Trigger className="button dark">{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal" dir="rtl">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>راجع التفاصيل قبل التأكيد.</Dialog.Description>
          <Dialog.Close className="close" aria-label="إغلاق">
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
  timezone,
}: {
  customer: Customer;
  cooldown: number;
  timezone: string;
}) {
  const next = customer.last_stamp_at
    ? new Date(new Date(customer.last_stamp_at).getTime() + cooldown * 60000)
    : null;
  const waiting = next && next > new Date();
  return (
    <div className="loyalty-controls">
      {waiting && customer.stamps < 5 && (
        <p>
          الختم التالي:{" "}
          {new Intl.DateTimeFormat("ar", {
            timeZone: timezone,
            dateStyle: "medium",
            timeStyle: "short",
          }).format(next)}
        </p>
      )}
      {customer.stamps === 5 ? (
        <Modal title="تأكيد استبدال المكافأة" trigger="استبدال المكافأة">
          <p>هل استلم الزبون الحلاقة المجانية؟ ستبدأ البطاقة من الصفر.</p>
          <Mutation customer={customer} kind="redeem" label="تأكيد الاستبدال" />
        </Modal>
      ) : (
        <>
          <Mutation
            customer={customer}
            kind="stamp"
            label="أضف ختم حلاقة +"
            disabled={!!waiting}
          />
          {waiting && (
            <Modal title="تجاوز مدة الانتظار" trigger="تجاوز الانتظار">
              <Mutation
                customer={customer}
                kind="override"
                label="تأكيد التجاوز"
              />
            </Modal>
          )}
        </>
      )}
      <Mutation
        customer={customer}
        kind="undo"
        label="تراجع عن آخر ختم (٦٠ ثانية)"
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
          label="سبب التجاوز"
          name="reason"
          minLength={3}
          maxLength={500}
          required
          requiredMessage="اكتب سبب التجاوز"
          invalidMessage="اكتب ٣ أحرف على الأقل"
        />
      )}
      <button
        className={kind === "undo" ? "secondary" : "dark"}
        disabled={disabled || pending || !!state.message}
      >
        {pending ? "جارٍ الحفظ…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}
export function QRTools({ url }: { url: string }) {
  const [message, setMessage] = useState("");
  return (
    <div className="qr-tools">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setMessage("تم نسخ الرابط");
          } catch {
            setMessage(url);
          }
        }}
      >
        انسخ رابط الانضمام
      </button>
      <button className="secondary" onClick={() => window.print()}>
        اطبع الرمز
      </button>
      <a className="button secondary" href={url}>
        جرّب صفحة الانضمام
      </a>
      <p role="status">{message}</p>
    </div>
  );
}
