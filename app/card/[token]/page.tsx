import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { LoyaltyCard, QR } from "@/components/dashboard";
import { walletReady } from "@/lib/wallet";
export const dynamic = "force-dynamic";
export default async function Card({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const { data, error } = await (await db()).rpc("read_card", { token });
  if (error || !data) notFound();
  return (
    <main className="center">
      <section className="public-card">
        <LoyaltyCard
          name={data.name}
          shop={data.shop_name}
          stamps={data.stamps}
        >
          <div className="qr-inset">
            <QR value={process.env.APP_URL + "/s/" + data.stamp_token} />
            <p>خلّي الحلاق يمسح رمزك ليضيف الختم.</p>
          </div>
        </LoyaltyCard>
        <p>احفظ رابط البطاقة في المفضلة. لا تشاركه مع الآخرين.</p>
        {walletReady() && (
          <a
            className="wallet-badge"
            href={`/api/wallet/pass/${token}`}
            aria-label="إضافة إلى Apple Wallet"
          >
            <img
              src="https://developer.apple.com/assets/elements/badges/add-to-apple-wallet/add-to-apple-wallet.svg"
              alt="Add to Apple Wallet"
              referrerPolicy="no-referrer"
            />
          </a>
        )}
        <a className="button secondary full" href={"/card/" + token}>
          تحديث البطاقة
        </a>
      </section>
    </main>
  );
}
