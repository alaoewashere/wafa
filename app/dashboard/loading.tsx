"use client";

import { useLanguage } from "@/components/language";

export default function Loading() {
  const { t } = useLanguage();

  return (
    <main className="center">
      <div className="panel" role="status">
        {t("جارٍ التحميل…")}
      </div>
    </main>
  );
}
