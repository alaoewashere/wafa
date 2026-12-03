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
} from "lucide-react";
import { signOut, selectWorkspace } from "@/app/actions";
import { AddCustomer, SettingsForm, QRTools, LoyaltyControls } from "./forms";
import { dayKey, displayTime, weekCounts, qualifyingEvents } from "@/lib/time";
import type { Customer, StampEvent, Workspace } from "@/lib/types";
import QRCode from "qrcode";
export const navigation = [
  ["", "نظرة عامة", LayoutGrid],
  ["customers", "الزبائن", Users],
  ["rewards", "المكافآت", Gift],
  ["qr", "رمز المحل", QrCode],
  ["reports", "التقارير والسجل", ChartNoAxesCombined],
  ["settings", "إعدادات المحل", Scissors],
  ["brand", "هوية وفا", Star],
] as const;
export function Shell({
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
            <strong>{w.shop.name_ar}</strong>
            <small>{w.branch.name}</small>
          </div>
        </div>
        {memberships.length > 1 && (
          <form action={selectWorkspace}>
            <label>
              مساحة العمل
              <select name="shop" defaultValue={w.shop.id}>
                {memberships.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="secondary">اختيار</button>
          </form>
        )}
        <small className="nav-caption">مساحة العمل</small>
        <nav>
          {navigation.map(([href, label, Icon]) => (
            <Link
              key={href}
              className={
                path === href ||
                (href === "customers" && path.startsWith("customers/"))
                  ? "active"
                  : ""
              }
              href={"/dashboard" + (href ? "/" + href : "")}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <form action={signOut} className="logout">
          <button className="secondary">
            <LogOut size={18} /> تسجيل الخروج
          </button>
        </form>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <strong>{w.shop.name_ar}</strong>
          <span>{w.branch.name}</span>
          <form action={signOut} className="mobile-logout">
            <button className="secondary" aria-label="تسجيل الخروج">
              <LogOut size={18} />
            </button>
          </form>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export function Empty({
  text = "لا توجد عمليات بعد. تبدأ الحكاية مع أول زيارة.",
}: {
  text?: string;
}) {
  return (
    <div className="empty">
      <img src="/brand/wafa-cat-icon.svg" alt="" />
      <p>{text}</p>
    </div>
  );
}
export async function QR({ value }: { value: string }) {
  const src = await QRCode.toDataURL(value, {
    width: 256,
    margin: 3,
    errorCorrectionLevel: "M",
  });
  return <img className="qr" src={src} alt="رمز QR" />;
}
export function LoyaltyCard({
  name,
  shop,
  stamps,
  children,
}: {
  name: string;
  shop: string;
  stamps: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="loyalty-card">
      <div className="card-top">
        <img src="/brand/wafa-cat-logo-light.svg" alt="Wafa" />
        <small>{shop}</small>
      </div>
      <div className="card-person">
        <div>
          <strong>{name}</strong>
          <small>بطاقة الولاء</small>
        </div>
        <img src="/brand/wafa-cat.webp" alt="" />
      </div>
      <div className="stamps" aria-label={`${stamps} من 5 أختام`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={i < stamps ? "filled" : ""}>
            {i === 4 && stamps < 5 ? <Gift /> : <Scissors />}
          </span>
        ))}
      </div>
      <div className="card-rule">
        <small>٥ حلاقات، والسادسة هدية</small>
        <b dir="ltr">{stamps} / 5</b>
      </div>
      {children}
    </div>
  );
}
export function Activity({
  events,
  customers,
  zone,
}: {
  events: StampEvent[];
  customers: Customer[];
  zone: string;
}) {
  const names: Record<string, string> = {
    join: "انضم للولاء",
    stamp: "انضاف ختم حلاقة",
    override: "انضاف ختم مع تجاوز الانتظار",
    undo: "تم التراجع عن ختم",
    redeem: "استلم حلاقة مجانية",
  };
  return events.length ? (
    <div className="activity">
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
            <strong>
              {customers.find((c) => c.id === e.customer_id)?.name ?? "زبون"}
            </strong>
            <small>{names[e.kind]}</small>
          </div>
          <time>{displayTime(e.created_at, zone)}</time>
        </div>
      ))}
    </div>
  ) : (
    <Empty />
  );
}
export function Overview({ w }: { w: Workspace }) {
  const today = dayKey(new Date(), w.shop.timezone);
  const stats = [
    ["الزبائن المشتركين", w.customers.length, Users],
    [
      "أختام اليوم",
      qualifyingEvents(w.events).filter(
        (e) => dayKey(e.created_at, w.shop.timezone) === today,
      ).length,
      Scissors,
    ],
    ["مكافآت جاهزة", w.customers.filter((c) => c.stamps === 5).length, Gift],
    [
      "مكافآت استُخدمت",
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
            <Scissors size={18} /> برنامج ولاء {w.shop.name_ar}
          </span>
          <h1>
            كل زيارة تقرّبهم
            <br />
            من الهدية.
          </h1>
          <p>ختم للحلاقة اليوم، وسبب يخلي زبونك يرجع باچر.</p>
          <div className="actions">
            <Link className="button primary" href="/dashboard/qr">
              <QrCode size={18} /> رمز انضمام المحل
            </Link>
            <Link className="button secondary" href="/dashboard/customers">
              بطاقات الزبائن
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <div className="orbit">
            <img src="/brand/wafa-cat.webp" alt="قط وفا الأسود" />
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
              <h2>آخر العمليات</h2>
              <p>الزيارات والأختام والمكافآت</p>
            </div>
            <Link
              className="button secondary compact"
              href="/dashboard/reports"
            >
              عرض السجل
            </Link>
          </div>
          <Activity
            events={w.events.slice(0, 4)}
            customers={w.customers}
            zone={w.shop.timezone}
          />
        </section>
        <section className="panel">
          <h2>بطاقة الزبون</h2>
          <p>هنا يبين تقدّم الزبون نحو الحلاقة المجانية.</p>
          {c ? (
            <>
              <LoyaltyCard
                name={c.name}
                shop={w.shop.name_ar}
                stamps={c.stamps}
              />
              <Link
                className="button secondary full"
                href={"/dashboard/customers/" + c.id}
              >
                افتح بطاقة الزبون
              </Link>
            </>
          ) : (
            <Empty text="ستظهر بطاقة أول زبون هنا." />
          )}
        </section>
      </div>
    </>
  );
}
export function CustomerList({
  w,
  query = "",
  ready = false,
}: {
  w: Workspace;
  query?: string;
  ready?: boolean;
}) {
  const customers = w.customers.filter(
    (c) =>
      (!ready || c.stamps === 5) &&
      (c.name.includes(query) || c.phone?.includes(query)),
  );
  return (
    <>
      <Heading title="الزبائن" subtitle="لكل زبون بطاقة ورمز خاص بيه.">
        <AddCustomer />
      </Heading>
      <section className="panel">
        <form className="search" method="get">
          <input
            name="q"
            aria-label="ابحث بالاسم أو رقم الهاتف"
            placeholder="ابحث بالاسم أو رقم الهاتف"
            defaultValue={query}
          />
          <button className="secondary">بحث</button>
          {ready && <input type="hidden" name="ready" value="1" />}
        </form>
        <div className="filters">
          <Link
            className={!ready ? "selected" : ""}
            href="/dashboard/customers"
          >
            الكل
          </Link>
          <Link
            className={ready ? "selected" : ""}
            href="/dashboard/customers?ready=1"
          >
            مكافآت جاهزة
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
                <strong>{c.name}</strong>
                <small>بطاقة ولاء رقمية</small>
              </div>
              {c.stamps === 5 ? (
                <span className="badge">مكافأة جاهزة</span>
              ) : (
                <b dir="ltr">{c.stamps} / 5</b>
              )}
            </Link>
          ))
        ) : (
          <Empty
            text={
              query
                ? "لا توجد نتائج مطابقة."
                : "لا يوجد زبائن بعد. شارك رمز المحل للبدء."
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
  return (
    <>
      <Heading title={c.name} subtitle="بطاقة الزبون وسجل الولاء">
        <Link className="button secondary" href="/dashboard/customers">
          كل الزبائن
        </Link>
      </Heading>
      <div className="columns">
        <section className="panel">
          <div className="person-heading">
            <span className="avatar">{c.name[0]}</span>
            <div>
              <h2>{c.name}</h2>
              <p>عضو ببرنامج الولاء</p>
            </div>
          </div>
          <div className="notice">
            <Scissors />
            <div>
              <strong>
                {c.stamps === 5
                  ? "المكافأة جاهزة"
                  : `باقي ${5 - c.stamps} للمكافأة`}
              </strong>
              <p>بعد ٥ أختام، الحلاقة السادسة هدية.</p>
            </div>
          </div>
          <LoyaltyControls
            key={c.version}
            customer={c}
            cooldown={w.shop.cooldown_minutes}
            timezone={w.shop.timezone}
          />
          <h2 className="divider">سجل الزبون</h2>
          <Activity
            events={w.events.filter((e) => e.customer_id === c.id)}
            customers={[c]}
            zone={w.shop.timezone}
          />
        </section>
        <section className="panel">
          <LoyaltyCard name={c.name} shop={w.shop.name_ar} stamps={c.stamps}>
            <div className="qr-inset">
              <QR value={process.env.APP_URL + "/s/" + token} />
              <p>رمز الزبون الشخصي · للمسح عند الحلاق</p>
            </div>
          </LoyaltyCard>
        </section>
      </div>
    </>
  );
}
export function Rewards({ w }: { w: Workspace }) {
  const ready = w.customers.filter((c) => c.stamps === 5);
  return (
    <>
      <Heading
        title="المكافآت"
        subtitle="خمس حلاقات مدفوعة، والحلاقة السادسة هدية."
      />
      <div className="columns">
        <section className="panel">
          <div className="section-heading">
            <h2>جاهزة للاستبدال</h2>
            <span className="badge">{ready.length}</span>
          </div>
          {ready.length ? (
            ready.map((c) => (
              <div className="reward-row" key={c.id}>
                <div>
                  <strong>{c.name}</strong>
                  <small>جمّع كل الأختام</small>
                </div>
                <LoyaltyControls
                  key={c.version}
                  customer={c}
                  cooldown={w.shop.cooldown_minutes}
                  timezone={w.shop.timezone}
                />
              </div>
            ))
          ) : (
            <Empty text="المكافآت الجاهزة ستظهر هنا." />
          )}
        </section>
        <section className="panel">
          <div className="notice">
            <div>
              <h3>حلاقة على حساب المحل</h3>
              <p>بعد الاستبدال نحفظ العملية، والبطاقة تبدي من الصفر.</p>
            </div>
            <img src="/brand/wafa-cat.webp" alt="" />
          </div>
        </section>
      </div>
    </>
  );
}
export async function ShopQR({ w }: { w: Workspace }) {
  const url = process.env.APP_URL + "/j/" + w.shop.slug;
  return (
    <>
      <Heading
        title="رمز انضمام المحل"
        subtitle="هذا الرمز ثابت للانضمام. مو نفس رمز الزبون اللي ينمسح لإضافة الأختام."
      />
      <div className="columns">
        <section className="panel poster">
          <h2>{w.shop.name_ar}</h2>
          <p>{w.branch.name}</p>
          <QR value={url} />
          <p>امسح الرمز وانضم لبرنامج الولاء.</p>
          <QRTools url={url} />
        </section>
        <section className="panel print-hide">
          <div className="notice">
            <QrCode />
            <div>
              <h3>خلّه يم المرآة أو الكاشير</h3>
              <p>الزبون يمسح الرمز، يكتب اسمه، وتطلع بطاقته.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export function Reports({ w }: { w: Workspace }) {
  const days = weekCounts(w.events, w.shop.timezone);
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <>
      <Heading
        title="التقارير والسجل"
        subtitle="تابع زيارات الزبائن والأختام والمكافآت بمكان واحد."
      />
      <div className="columns">
        <section className="panel">
          <h2>سجل العمليات</h2>
          <p>الأحدث أولاً · {w.shop.timezone}</p>
          <Activity
            events={w.events}
            customers={w.customers}
            zone={w.shop.timezone}
          />
        </section>
        <section className="panel">
          <h2>الأختام بالأسبوع</h2>
          <p>عدد الحلاقات المسجلة في آخر ٧ أيام</p>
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
                  {new Intl.DateTimeFormat("ar", {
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
export function Settings({ w }: { w: Workspace }) {
  return (
    <>
      <Heading
        title="إعدادات المحل"
        subtitle="غيّر بيانات المحل اللي يراها الزبون واضبط ختم الزيارات."
      />
      <div className="columns">
        <section className="panel">
          <h2>بيانات المحل</h2>
          <SettingsForm
            shop={w.shop}
            branch={w.branch.name}
            owner={w.role === "owner"}
          />
        </section>
        <section className="panel">
          <h2>برنامج الولاء</h2>
          <p>خمس زيارات مدفوعة، والحلاقة السادسة مجانية.</p>
          <Link className="button secondary" href="/dashboard/qr">
            رابط ورمز انضمام المحل
          </Link>
        </section>
      </div>
    </>
  );
}
export function Brand() {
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
          {["#F2F2F2", "#DAD9D4", "#9D9C98", "#E63D3A", "#131313"].map(
            (color, i) => (
              <div key={color}>
                <b
                  style={{
                    background: color,
                    color: i === 4 ? "white" : "#131313",
                  }}
                >
                  {color}
                </b>
                <span>
                  {
                    ["رمادي فاتح", "رمادي دافئ", "رمادي متوسط", "أحمر", "فحمي"][
                      i
                    ]
                  }
                </span>
              </div>
            ),
          )}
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
