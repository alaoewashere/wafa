"use client";
import { useState } from "react";

export function WalletDownload({
  token,
  language,
}: {
  token: string;
  language?: string;
}) {
  const [lang, setLang] = useState(language ?? "");
  return (
    <div className="wallet-download">
      {!language && (
        <select
          aria-label="Wallet language"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
        >
          <option value="" disabled>
            TR / EN / AR
          </option>
          <option value="tr">TR</option>
          <option value="en">EN</option>
          <option value="ar">AR</option>
        </select>
      )}
      {(language || lang) && (
        <a
          className="wallet-badge"
          href={`/api/wallet/pass/${token}?lang=${language || lang}`}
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
