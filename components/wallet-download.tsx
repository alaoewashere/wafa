"use client";
import { useState } from "react";

export function WalletDownload({ token }: { token: string }) {
  const [lang, setLang] = useState("");
  return (
    <div className="wallet-download">
      <label htmlFor="wallet-language">
        لغة بطاقة Wallet · Wallet language · Kart dili
      </label>
      <select
        id="wallet-language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        dir="ltr"
      >
        <option value="" disabled>
          TR / EN / AR
        </option>
        <option value="tr">TR — Türkçe</option>
        <option value="en">EN — English</option>
        <option value="ar">AR — العربية</option>
      </select>
      {lang && (
        <a
          className="wallet-badge"
          href={`/api/wallet/pass/${token}?lang=${lang}`}
        >
          <img
            src="https://developer.apple.com/assets/elements/badges/add-to-apple-wallet/add-to-apple-wallet.svg"
            alt="Add to Apple Wallet"
            referrerPolicy="no-referrer"
          />
        </a>
      )}
    </div>
  );
}
