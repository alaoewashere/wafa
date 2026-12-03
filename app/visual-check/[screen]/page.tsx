import { VisitCalendar } from "@/components/visit-calendar";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fixture } from "@/tests/fixtures";
import { AuthForm } from "@/components/forms";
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
  let body: React.ReactNode;
  switch (screen) {
    case "overview":
      body = <Overview w={w} />;
      break;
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
      body = <Reports w={w} />;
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
