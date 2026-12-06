import { CardExperience } from "@/components/card-experience";
import { LanguageProvider } from "@/components/language";
import { cookies } from "next/headers";
import { getI18n } from "@/lib/i18n-server";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { LoyaltyCard, QR } from "@/components/dashboard";
import { walletReady } from "@/lib/wallet";
import { googleWalletReady } from "@/lib/google-wallet";
import { publicAppUrl } from "@/lib/public-url";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  return { manifest: `/card/${token}/manifest.webmanifest` };
}
export default async function Card({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const { data, error } = await (await db()).rpc("read_card", { token });
  if (error || !data) notFound();
  const { lang, t } = await getI18n("wafa-card-language");
  const { data: context, error: contextError } = await (
    await db()
  ).rpc("customer_review_context", { token });
  if (contextError) throw Error("Card unavailable");
  const chosen = ["ar", "en", "tr"].includes(
    (await cookies()).get("wafa-card-language")?.value ?? "",
  );
  const shop =
    lang === "ar" ? data.shop_name : (context?.shop_name_en ?? data.shop_name);
  return (
    <main className="center" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <LanguageProvider initial={lang}>
        <section className="public-card">
          <CardExperience
            token={token}
            chosen={chosen}
            reviewed={!!context?.reviewed}
            maps={!!context?.google_maps_url}
            shop={shop}
            wallet={walletReady()}
            googleWallet={googleWalletReady()}
          >
            <LoyaltyCard
              name={data.name}
              shop={shop}
              stamps={data.stamps}
              rewardStamps={data.reward_stamps}
              stampIconKey={data.stamp_icon}
              languageCookie="wafa-card-language"
            >
              <div className="qr-inset">
                <QR value={publicAppUrl() + "/s/" + data.stamp_token} />
                <p>{t("خلّي الحلاق يمسح رمزك ليضيف الختم.")}</p>
              </div>
            </LoyaltyCard>
          </CardExperience>
        </section>
      </LanguageProvider>
    </main>
  );
}
