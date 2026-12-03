export default function NotFound() {
  return (
    <main className="center">
      <section className="auth-card">
        <img className="setup-logo" src="/brand/wafa-cat-icon.svg" alt="Wafa" />
        <h1>الرابط غير متاح</h1>
        <p>تحقق من الرمز أو اطلب رابطاً جديداً من المحل.</p>
        <a className="button secondary" href="/login">
          تسجيل الدخول
        </a>
      </section>
    </main>
  );
}
