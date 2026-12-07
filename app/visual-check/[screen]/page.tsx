import { CardExperience } from "@/components/card-experience";
import { LoyaltyCard } from "@/components/dashboard";
import { VisitCalendar } from "@/components/visit-calendar";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fixture } from "@/tests/fixtures";
import { AuthForm, JoinForm } from "@/components/forms";
import { getI18n } from "@/lib/i18n-server";
import {
  Shell,
  Overview,
  CustomerList,
  Details,
  Rewards,
  ShopQR,
  Reports,
  Settings,
  Brand,
} from "@/components/dashboard";
export const dynamic = "force-dynamic";
// Synthetic visual harness only. No deployed build or public host can enable it.
export default async function Preview({
  params,
}: {
  params: Promise<{ screen: string }>;
}) {
  const host = (await headers()).get("host") ?? "";
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.WAFA_VISUAL_TEST !== "1" ||
    !/^localhost:\d+$/.test(host)
  )
    notFound();
  const { screen } = await params;
  const w = fixture();
  if (screen === "login" || screen === "setup")
    return (
      <main className="center">
        <AuthForm kind={screen} />
      </main>
    );
  if (screen === "join") {
    const { lang } = await getI18n();
    const welcome =
      lang === "ar"
        ? "أهلاً بك في Synthetic Shop"
        : lang === "tr"
          ? "Synthetic Shop, hoş geldiniz"
          : "Welcome to Synthetic Shop";
    const programIntro =
      lang === "ar"
        ? "خمس زيارات والحلاقة السادسة هدية."
        : lang === "tr"
          ? "Beş ziyaret, altıncı saç kesimi bizden."
          : "Five visits, and your sixth haircut is free.";
    return (
      <main className="center" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
        <section className="auth-card">
          <img
            className="auth-logo"
            src="/brand/wafa-cat-logo-dark.svg"
            alt="Wafa"
          />
          <h1>{welcome}</h1>
          <p>Synthetic Branch · {programIntro}</p>
          <JoinForm
            slug={"a".repeat(32)}
            card={"b".repeat(64)}
            stamp={"c".repeat(64)}
          />
        </section>
      </main>
    );
  }
  let body: React.ReactNode;
  switch (screen) {
    case "overview":
      body = <Overview w={w} />;
      break;
    case "customer-card":
    case "card-language":
    case "card-thanks":
      return (
        <main className="center">
          <section className="public-card">
            <p className="fixture-label">
              Synthetic preview — no real customer
            </p>
            <CardExperience
              token={"a".repeat(64)}
              chosen={screen !== "card-language"}
              reviewed={screen === "card-thanks"}
              maps={true}
              shop="Synthetic Barber"
              wallet={true}
              googleWallet={true}
            >
              <LoyaltyCard
                name="Test customer"
                shop="Synthetic Barber"
                stamps={2}
                rewardStamps={w.shop.reward_stamps}
                stampIconKey={w.shop.stamp_icon}
              />
            </CardExperience>
          </section>
        </main>
      );
    case "calendar":
      body = (
        <VisitCalendar
          visits={[
            {
              id: "fixture",
              customer_id: w.customers[0].id,
              visit_day: "2026-12-03",
              stamped_event: null,
              source: "scan",
            },
          ]}
          customers={w.customers}
          month="2026-12"
          day="2026-12-03"
          today="2026-12-03"
          owner={true}
          rewardStamps={w.shop.reward_stamps}
        />
      );
      break;
    case "customers":
      body = <CustomerList w={w} />;
      break;
    case "details":
      body = <Details w={w} c={w.customers[0]} token={"b".repeat(64)} />;
      break;
    case "rewards":
      body = <Rewards w={w} />;
      break;
    case "qr":
      body = <ShopQR w={w} />;
      break;
    case "reports":
      body = (
        <Reports
          w={w}
          metrics={{
            rating: 4.5,
            reviews: 2,
            maps: 3,
            wallet: 4,
            recent: [
              {
                rating: 5,
                tags: ["easy"],
                comment: "Synthetic review",
                created_at: "2026-12-03T12:00:00Z",
              },
              {
                rating: 4,
                tags: ["helpful", "fast"],
                comment: "Rewards are clear and easy to follow.",
                created_at: "2026-12-02T12:00:00Z",
              },
            ],
          }}
        />
      );
      break;
    case "settings":
      body = <Settings w={w} />;
      break;
    case "brand":
      body = <Brand />;
      break;
    default:
      notFound();
  }
  return (
    <>
      <div className="fixture-label">
        بيانات اختبار محلية · Synthetic visual fixture
      </div>
      <Shell
        w={w}
        path={
          screen === "overview"
            ? ""
            : screen === "details"
              ? "customers/fixture"
              : screen
        }
      >
        {body}
      </Shell>
    </>
  );
}
