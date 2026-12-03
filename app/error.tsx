"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="center">
      <section className="panel">
        <h1>تعذّر تحميل الصفحة</h1>
        <p>تحقق من الاتصال وإعداد مساحة العمل ثم حاول مجدداً.</p>
        <button onClick={reset}>إعادة المحاولة</button>
      </section>
    </main>
  );
}
