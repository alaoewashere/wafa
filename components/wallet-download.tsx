"use client";
import { useState } from "react";

export function WalletDownload({
  token,
  language,
  googleWallet = false,
  appleWallet = true,
}: {
  token: string;
  language?: string;
  googleWallet?: boolean;
  appleWallet?: boolean;
}) {
  const [lang, setLang] = useState(language ?? "");
  const selectedLanguage = language || lang;
  const googleButton =
    selectedLanguage === "ar"
      ? "/brand/google-wallet/ar_add_to_google_wallet_add-wallet-badge.svg"
      : selectedLanguage === "tr"
        ? "/brand/google-wallet/tr_add_to_google_wallet_add-wallet-badge.svg"
        : "/brand/google-wallet/enUS_add_to_google_wallet_add-wallet-badge.svg";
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
      {(language || lang) && appleWallet && (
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
      {(language || lang) && googleWallet && (
        <a
          className="google-wallet-badge"
          href={`/api/google-wallet/pass/${token}`}
          aria-label="Add to Google Wallet"
        >
          <img
            src={googleButton}
            alt="Add to Google Wallet"
            referrerPolicy="no-referrer"
          />
        </a>
      )}
    </div>
  );
}
