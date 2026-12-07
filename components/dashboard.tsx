import { ReviewAnalytics, type ReviewMetrics } from "./review-analytics";
import { getI18n } from "@/lib/i18n-server";
import { LanguageSelect } from "./language";
import Link from "next/link";
import {
  LayoutGrid,
  Users,
  Gift,
  QrCode,
  ChartNoAxesCombined,
  Scissors,
  Star,
  LogOut,
  Camera,
} from "lucide-react";
import { CameraScanner } from "./camera-scanner";
import { signOut, selectWorkspace } from "@/app/actions";
import { AddCustomer, SettingsForm, QRTools, LoyaltyControls } from "./forms";
import { dayKey, displayTime, weekCounts, qualifyingEvents } from "@/lib/time";
import type { Customer, StampEvent, Workspace } from "@/lib/types";
import QRCode from "qrcode";
import { rewardRuleText, visitsRemainingMessage } from "@/lib/loyalty-progress";
import { resolveStampIconKey } from "@/lib/stamp-icons";
import { StampSymbol } from "./stamp-symbol";
export const navigation = [
  ["", "نظرة عامة", LayoutGrid],
  ["customers", "الزبائن", Users],
  ["rewards", "المكافآت", Gift],
  ["qr", "رمز المحل", QrCode],
  ["reports", "التقارير والسجل", ChartNoAxesCombined],
  ["settings", "إعدادات المحل", Scissors],
] as const;
export async function Shell({
  w,
  path,
  children,
  memberships = [],
}: {
  w: Workspace;
  path: string;
  children: React.ReactNode;
  memberships?: { id: string; name: string }[];
}) {
  const { t, lang } = await getI18n();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard">
          <img
            className="wordmark"
            src="/brand/wafa-cat-logo-dark.svg"
            alt="Wafa"
          />
        </Link>
        <div className="shop-context">
          <Scissors size={20} />
          <div>
            <strong data-no-translate>
              {lang === "ar" ? w.shop.name_ar : w.shop.name_en}
            </strong>
            <small data-no-translate>{w.branch.name}</small>
          </div>
        </div>
        {memberships.length > 1 && (
          <form action={selectWorkspace}>
            <label>
              {t("مساحة العمل")}
              <select name="shop" defaultValue={w.shop.id}>
                {memberships.map((s) => (
                  <option key={s.id} value={s.id} data-no-translate>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="secondary">{t("اختيار")}</button>
          </form>
        )}
        <LanguageSelect className="language" />
        <small className="nav-caption">{t("مساحة العمل")}</small>
        <nav>
          {navigation.map(([href, label, Icon]) => (
            <Link
              key={href}
              prefetch={true}
              className={
                path === href ||
                (href === "customers" && path.startsWith("customers/"))
                  ? "active"
                  : ""
              }
              href={"/dashboard" + (href ? "/" + href : "")}
            >
              <Icon size={19} />
              <span>{t(label)}</span>
            </Link>
          ))}
        </nav>
        <form action={signOut} className="logout">
          <button className="secondary">
            <LogOut size={18} /> {t("تسجيل الخروج")}
          </button>
        </form>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <form action={signOut} className="mobile-logout">
            <button className="secondary" aria-label={t("تسجيل الخروج")}>
              <LogOut size={18} />
            </button>
          </form>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
export async function Heading({
  title,
  subtitle,
  children,
  preserveTitle = false,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
  preserveTitle?: boolean;
}) {
  const { t, lang } = await getI18n();
  return (
    <div className="page-heading">
      <div>
        <h1 data-no-translate={preserveTitle || undefined}>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export async function Empty({
  text = "لا توجد عمليات بعد. تبدأ الحكاية مع أول زيارة.",
}: {
  text?: string;
}) {
  const { t, lang } = await getI18n();
  return (
    <div className="empty">
      <img src="/brand/wafa-cat-icon.svg" alt="" />
      <p>{t(text)}</p>
    </div>
  );
}
export async function QR({ value }: { value: string }) {
  const { t, lang } = await getI18n();
  const src = await QRCode.toDataURL(value, {
    width: 256,
    margin: 3,
    errorCorrectionLevel: "M",
  });
  return <img className="qr" src={src} alt={t("رمز QR")} />;
}
export async function LoyaltyCard({
  name,
  shop,
  stamps,
  rewardStamps,
  stampIconKey = "scissors",
  children,
  languageCookie = "wafa-language",
}: {
  name: string;
  shop: string;
  stamps: number;
  rewardStamps: number;
  stampIconKey?: string | null;
  children?: React.ReactNode;
  languageCookie?: string;
}) {
  const { t, lang } = await getI18n(languageCookie);
  const stampSymbolKey = resolveStampIconKey(stampIconKey);
  return (
    <div className="loyalty-card">
      <div className="card-top">
        <img src="/brand/wafa-cat-logo-light.svg" alt="Wafa" />
        <small data-no-translate>{shop}</small>
      </div>
      <div className="card-person">
        <div>
          <strong data-no-translate>{name}</strong>
          <small>{t("بطاقة الولاء")}</small>
        </div>
        <img src="/brand/wafa-cat.webp" alt="" />
      </div>
      <div
        className="stamps"
        aria-label={
          lang === "ar"
            ? `${stamps} من ${rewardStamps} أختام`
            : `${stamps}/${rewardStamps}`
        }
      >
        {Array.from({ length: rewardStamps }, (_, i) => (
          <span
            key={i}
            className={i < stamps ? "filled" : ""}
            data-stamp-icon={
              i === rewardStamps - 1 && stamps < rewardStamps
                ? undefined
                : stampSymbolKey
            }
            data-stamp-gift-slot={
              i === rewardStamps - 1 && stamps < rewardStamps
                ? "true"
                : undefined
            }
          >
            {i === rewardStamps - 1 && stamps < rewardStamps ? (
              <Gift />
            ) : (
              <StampSymbol iconKey={stampSymbolKey} />
            )}
          </span>
        ))}
      </div>
      <div className="card-rule">
        <small>{rewardRuleText(rewardStamps, lang, stampSymbolKey)}</small>
        <b dir="ltr">
          {stamps} / {rewardStamps}
        </b>
      </div>
      <p className="card-progress-message">
        {visitsRemainingMessage(stamps, rewardStamps, lang, stampSymbolKey)}
      </p>
      {children}
    </div>
  );
}
export async function Activity({
  events,
  customers,
  zone,
  compact = false,
}: {
  events: StampEvent[];
  customers: Customer[];
  zone: string;
  compact?: boolean;
}) {
  const { t, lang } = await getI18n();
  const names: Record<string, string> = {
    join: t("انضم للولاء"),
    stamp: t("انضاف ختم حلاقة"),
    override: t("انضاف ختم مع تجاوز الانتظار"),
    undo: t("تم التراجع عن ختم"),
    redeem: t("استلم حلاقة مجانية"),
  };
  if (!events.length) return <Empty />;
  const list = (
    <div className={compact ? "activity activity-compact" : "activity"}>
      {events.map((e) => (
        <div className="activity-row" key={e.id}>
          <span className="event-icon">
            {e.kind === "redeem" ? (
              <Gift size={18} />
            ) : e.kind === "join" ? (
              <Users size={18} />
            ) : (
              <Scissors size={18} />
            )}
          </span>
          <div>
            <strong data-no-translate>
              {customers.find((c) => c.id === e.customer_id)?.name ?? t("زبون")}
            </strong>
            <small>{names[e.kind]}</small>
          </div>
          <time>{displayTime(e.created_at, zone, lang)}</time>
        </div>
      ))}
    </div>
  );
  return compact ? (
    <div
      className="activity-scroll"
      role="region"
      aria-label={t("سجل العمليات")}
      tabIndex={0}
    >
      {list}
    </div>
  ) : (
    list
  );
}
export async function Overview({ w }: { w: Workspace }) {
  const { t, lang } = await getI18n();
  const today = dayKey(new Date(), w.shop.timezone);
  const stats = [
    [t("الزبائن المشتركين"), w.customers.length, Users],
    [
      t("أختام اليوم"),
      qualifyingEvents(w.events).filter(
        (e) => dayKey(e.created_at, w.shop.timezone) === today,
      ).length,
      Scissors,
    ],
    [
      t("مكافآت جاهزة"),
      w.customers.filter((c) => c.stamps >= w.shop.reward_stamps).length,
      Gift,
    ],
    [
      t("مكافآت استُخدمت"),
      w.events.filter((e) => e.kind === "redeem").length,
      Star,
    ],
  ] as const;
  const c = w.customers[0];
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span>
            <Scissors size={18} /> {t("برنامج ولاء")}{" "}
            <span data-no-translate>
              {lang === "ar" ? w.shop.name_ar : w.shop.name_en}
            </span>
          </span>
          <h1>
            {t("كل زيارة تقرّبهم")}
            <br />
            {t("من الهدية.")}
          </h1>
          <p>{t("ختم للحلاقة اليوم، وسبب يخلي زبونك يرجع باچر.")}</p>
          <div className="actions">
            <Link className="button primary" href="/dashboard/scan">
              <Camera size={18} /> {t("امسح رمز الزبون")}
            </Link>
            <Link className="button secondary" href="/dashboard/qr">
              <QrCode size={18} /> {t("رمز انضمام المحل")}
            </Link>
            <Link className="button secondary" href="/dashboard/customers">
              {t("بطاقات الزبائن")}
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <div className="orbit">
            <img src="/brand/wafa-cat.webp" alt={t("قط وفا الأسود")} />
          </div>
          <small>WAFA BARBER CLUB</small>
        </div>
      </section>
      <div className="stats">
        {stats.map(([label, value, Icon]) => (
          <section className="panel stat" key={label}>
            <div>
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <b>{value}</b>
          </section>
        ))}
      </div>
      <div className="columns">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>{t("آخر العمليات")}</h2>
              <p>{t("الزيارات والأختام والمكافآت")}</p>
            </div>
            <Link
              className="button secondary compact"
              href="/dashboard/reports"
            >
              {t("عرض السجل")}
            </Link>
          </div>
          <Activity
            events={w.events.slice(0, 4)}
            customers={w.customers}
            zone={w.shop.timezone}
          />
        </section>
        <section className="panel">
          <h2>{t("بطاقة الزبون")}</h2>
          <p>{t("هنا يبين تقدّم الزبون نحو الحلاقة المجانية.")}</p>
          {c ? (
            <>
              <LoyaltyCard
                name={c.name}
                shop={lang === "ar" ? w.shop.name_ar : w.shop.name_en}
                stamps={c.stamps}
                rewardStamps={w.shop.reward_stamps}
                stampIconKey={w.shop.stamp_icon}
              />
              <Link
                className="button secondary full"
                href={"/dashboard/customers/" + c.id}
              >
                {t("افتح بطاقة الزبون")}
              </Link>
            </>
          ) : (
            <Empty text={t("ستظهر بطاقة أول زبون هنا.")} />
          )}
        </section>
      </div>
    </>
  );
}
export async function ScanPage() {
  const { t } = await getI18n();
  return (
    <>
      <Heading
        title={t("امسح رمز الزبون")}
        subtitle={t("امسح رمز بطاقة الزبون لفتح صفحة الختم.")}
      />
      <section className="panel scan-panel">
        <CameraScanner appUrl={process.env.APP_URL ?? ""} />
      </section>
    </>
  );
}
export async function CustomerList({
  w,
  query = "",
  ready = false,
}: {
  w: Workspace;
  query?: string;
  ready?: boolean;
}) {
  const { t, lang } = await getI18n();
  const customers = w.customers.filter(
    (c) =>
      (!ready || c.stamps >= w.shop.reward_stamps) &&
      (c.name.includes(query) || c.phone?.includes(query)),
  );
  return (
    <>
      <Heading
        title={t("الزبائن")}
        subtitle={t("لكل زبون بطاقة ورمز خاص بيه.")}
      >
        <AddCustomer />
      </Heading>
      <section className="panel">
        <form className="search" method="get">
          <input
            name="q"
            aria-label={t("ابحث بالاسم أو رقم الهاتف")}
            placeholder={t("ابحث بالاسم أو رقم الهاتف")}
            defaultValue={query}
          />
          <button className="secondary">{t("بحث")}</button>
          {ready && <input type="hidden" name="ready" value="1" />}
        </form>
        <div className="filters">
          <Link
            className={!ready ? "selected" : ""}
            href="/dashboard/customers"
          >
            {t("الكل")}
          </Link>
          <Link
            className={ready ? "selected" : ""}
            href="/dashboard/customers?ready=1"
          >
            {t("مكافآت جاهزة")}
          </Link>
        </div>
        {customers.length ? (
          customers.map((c) => (
            <Link
              className="customer-row"
              key={c.id}
              href={"/dashboard/customers/" + c.id}
            >
              <span className="avatar">{c.name[0]}</span>
              <div>
                <strong data-no-translate>{c.name}</strong>
                <small>{t("بطاقة ولاء رقمية")}</small>
              </div>
              {c.stamps >= w.shop.reward_stamps ? (
                <span className="badge">{t("مكافأة جاهزة")}</span>
              ) : (
                <b dir="ltr">
                  {c.stamps} / {w.shop.reward_stamps}
                </b>
              )}
            </Link>
          ))
        ) : (
          <Empty
            text={
              query
                ? t("لا توجد نتائج مطابقة.")
                : t("لا يوجد زبائن بعد. شارك رمز المحل للبدء.")
            }
          />
        )}
      </section>
    </>
  );
}
export async function Details({
  w,
  c,
  token,
}: {
  w: Workspace;
  c: Customer;
  token: string;
}) {
  const { t, lang } = await getI18n();
  return (
    <>
      <Heading
        title={c.name}
        subtitle={t("بطاقة الزبون وسجل الولاء")}
        preserveTitle
      >
        <Link className="button secondary" href="/dashboard/customers">
          {t("كل الزبائن")}
        </Link>
      </Heading>
      <div className="columns">
        <section className="panel">
          <div className="person-heading">
            <span className="avatar">{c.name[0]}</span>
            <div>
              <h2 data-no-translate>{c.name}</h2>
              <p>{t("عضو ببرنامج الولاء")}</p>
            </div>
          </div>
          <div className="notice">
            <StampSymbol iconKey={resolveStampIconKey(w.shop.stamp_icon)} />
            <div>
              <strong>
                {visitsRemainingMessage(
                  c.stamps,
                  w.shop.reward_stamps,
                  lang,
                  w.shop.stamp_icon,
                )}
              </strong>
              <p>
                {rewardRuleText(w.shop.reward_stamps, lang, w.shop.stamp_icon)}
              </p>
            </div>
          </div>
          <LoyaltyControls
            key={c.version}
            customer={c}
            cooldown={w.shop.cooldown_minutes}
            timezone={w.shop.timezone}
            rewardStamps={w.shop.reward_stamps}
          />
          <h2 className="divider">{t("سجل الزبون")}</h2>
          <Activity
            events={w.events.filter((e) => e.customer_id === c.id)}
            customers={[c]}
            zone={w.shop.timezone}
          />
        </section>
        <section className="panel">
          <LoyaltyCard
            name={c.name}
            shop={lang === "ar" ? w.shop.name_ar : w.shop.name_en}
            stamps={c.stamps}
            rewardStamps={w.shop.reward_stamps}
            stampIconKey={w.shop.stamp_icon}
          >
            <div className="qr-inset">
              <QR value={process.env.APP_URL + "/s/" + token} />
              <p>{t("رمز الزبون الشخصي · للمسح عند الحلاق")}</p>
            </div>
          </LoyaltyCard>
        </section>
      </div>
    </>
  );
}
export async function Rewards({ w }: { w: Workspace }) {
  const { t, lang } = await getI18n();
  const ready = w.customers.filter((c) => c.stamps >= w.shop.reward_stamps);
  return (
    <>
      <Heading
        title={t("المكافآت")}
        subtitle={rewardRuleText(w.shop.reward_stamps, lang, w.shop.stamp_icon)}
      />
      <div className="columns">
        <section className="panel">
          <div className="section-heading">
            <h2>{t("جاهزة للاستبدال")}</h2>
            <span className="badge">{ready.length}</span>
          </div>
          {ready.length ? (
            ready.map((c) => (
              <div className="reward-row" key={c.id}>
                <div>
                  <strong data-no-translate>{c.name}</strong>
                  <small>{t("جمّع كل الأختام")}</small>
                </div>
                <LoyaltyControls
                  key={c.version}
                  customer={c}
                  cooldown={w.shop.cooldown_minutes}
                  timezone={w.shop.timezone}
                  rewardStamps={w.shop.reward_stamps}
                />
              </div>
            ))
          ) : (
            <Empty text={t("المكافآت الجاهزة ستظهر هنا.")} />
          )}
        </section>
        <section className="panel">
          <div className="notice">
            <div>
              <h3>{t("حلاقة على حساب المحل")}</h3>
              <p>{t("بعد الاستبدال نحفظ العملية، والبطاقة تبدي من الصفر.")}</p>
            </div>
            <img src="/brand/wafa-cat.webp" alt="" />
          </div>
        </section>
      </div>
    </>
  );
}
export async function ShopQR({ w }: { w: Workspace }) {
  const { t, lang } = await getI18n();
  const url = process.env.APP_URL + "/j/" + w.shop.slug;
  return (
    <>
      <Heading
        title={t("رمز انضمام المحل")}
        subtitle={t(
          "هذا الرمز ثابت للانضمام. مو نفس رمز الزبون اللي ينمسح لإضافة الأختام.",
        )}
      />
      <div className="columns">
        <section className="panel poster">
          <h2 data-no-translate>
            {lang === "ar" ? w.shop.name_ar : w.shop.name_en}
          </h2>
          <p data-no-translate>{w.branch.name}</p>
          <QR value={url} />
          <p>{t("امسح الرمز وانضم لبرنامج الولاء.")}</p>
          <QRTools url={url} />
        </section>
        <section className="panel print-hide">
          <div className="notice">
            <QrCode />
            <div>
              <h3>{t("خلّه يم المرآة أو الكاشير")}</h3>
              <p>{t("الزبون يمسح الرمز، يكتب اسمه، وتطلع بطاقته.")}</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export async function Reports({
  w,
  metrics,
}: {
  w: Workspace;
  metrics: ReviewMetrics;
}) {
  const { t, lang } = await getI18n();
  const days = weekCounts(w.events, w.shop.timezone);
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <>
      <Heading
        title={t("التقارير والسجل")}
        subtitle={t("تابع زيارات الزبائن والأختام والمكافآت بمكان واحد.")}
      />
      <ReviewAnalytics data={metrics} />
      <div className="columns">
        <section className="panel">
          <h2>{t("سجل العمليات")}</h2>
          <p>
            {t("الأحدث أولاً ·")}
            {w.shop.timezone}
          </p>
          <Activity
            events={w.events}
            customers={w.customers}
            zone={w.shop.timezone}
            compact
          />
        </section>
        <section className="panel">
          <h2>{t("الأختام بالأسبوع")}</h2>
          <p>{t("عدد الحلاقات المسجلة في آخر ٧ أيام")}</p>
          <div className="chart">
            {days.map((d) => (
              <div key={d.day}>
                <span>{d.count}</span>
                <div className="bar-track">
                  <div
                    className="bar"
                    style={{ height: `${(d.count / max) * 100}%` }}
                  />
                </div>
                <small>
                  {new Intl.DateTimeFormat(lang, {
                    weekday: "short",
                    timeZone: "UTC",
                  }).format(new Date(d.day + "T12:00:00Z"))}
                </small>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
export async function Settings({ w }: { w: Workspace }) {
  const { t, lang } = await getI18n();
  return (
    <>
      <Heading
        title={t("إعدادات المحل")}
        subtitle={t("غيّر بيانات المحل اللي يراها الزبون واضبط ختم الزيارات.")}
      />
      <div className="columns">
        <section className="panel">
          <h2>{t("بيانات المحل")}</h2>
          <SettingsForm
            shop={w.shop}
            branch={w.branch}
            owner={w.role === "owner"}
          />
        </section>
        <section className="panel">
          <h2>{t("برنامج الولاء")}</h2>
          <p>{t("خمس زيارات مدفوعة، والحلاقة السادسة مجانية.")}</p>
          <Link className="button secondary" href="/dashboard/qr">
            {t("رابط ورمز انضمام المحل")}
          </Link>
        </section>
      </div>
    </>
  );
}
export async function Brand() {
  const { t, lang } = await getI18n();
  const palette = [
    ["#F2F2F2", "var(--wafa-light-gray)", "رمادي فاتح"],
    ["#DAD9D4", "var(--wafa-warm-gray)", "رمادي دافئ"],
    ["#9D9C98", "var(--wafa-medium-gray)", "رمادي متوسط"],
    ["#E63D3A", "var(--wafa-red)", "أحمر"],
    ["#131313", "var(--wafa-charcoal)", "فحمي"],
  ];
  const logos = [
    ["dark", "شعار وفا للأسطح الفاتحة"],
    ["light", "شعار وفا للأسطح الداكنة"],
    ["icon", "أيقونة وفا"],
  ];
  return (
    <>
      <Heading
        title="هوية وفا"
        subtitle="شعار وفا، ألوان الهوية، وشخصية وفا. هوية المنصة مستقلة عن هوية محلك."
      />
      <section className="panel">
        <h2>ملفات الشعار</h2>
        <div className="brand-grid">
          {logos.map(([variant, title]) => {
            const file =
              variant === "icon"
                ? "wafa-cat-icon.svg"
                : `wafa-cat-logo-${variant}.svg`;
            return (
              <article key={variant}>
                <div className={"logo-preview " + variant}>
                  <img src={"/brand/" + file} alt={title} />
                </div>
                <h3>{title}</h3>
                <a href={"/brand/" + file} download>
                  تنزيل SVG
                </a>
              </article>
            );
          })}
        </div>
      </section>
      <section className="panel palette">
        <h2>ألوان الهوية</h2>
        <div>
          {palette.map(([hex, token, label]) => (
            <div key={hex}>
              <b
                style={{
                  background: token,
                  color: hex === "#131313" ? "white" : "var(--wafa-charcoal)",
                }}
              >
                {hex}
              </b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="panel mascot-panel">
        <div>
          <h2>شخصية وفا</h2>
          <p>قط وفا المجسّم، بالعيون الهادئة والذيل المطوي.</p>
          <a className="button secondary" download href="/brand/wafa-cat.webp">
            تنزيل WebP
          </a>
        </div>
        <div className="orbit">
          <img src="/brand/wafa-cat.webp" alt="قط وفا" />
        </div>
      </section>
    </>
  );
}
