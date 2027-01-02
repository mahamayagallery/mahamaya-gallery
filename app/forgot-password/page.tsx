import Link from "next/link";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const params = await searchParams;
  return (
    <main className="auth-screen">
      <Link className="brand auth-brand" href="/" aria-label="Mahamaya Studio home">
        <img src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio logo" />
        <span>MAHAMAYA <i>STUDIO</i></span>
      </Link>
      <section className="auth-card">
        <p className="eyebrow">ACCOUNT RECOVERY</p>
        <h1>Return to your <em>workspace.</em></h1>
        <p className="auth-description">Enter the registered owner email address. We’ll send a secure link to choose a new password.</p>
        {params.sent === "1" ? (
          <p className="auth-message success-box">If the address belongs to the studio owner, a recovery link has been sent. Check your inbox and spam folder.</p>
        ) : (
          <form action="/api/auth/password-reset" method="post" className="auth-form">
            <label htmlFor="recovery-email">Owner email</label>
            <input id="recovery-email" name="email" type="email" autoComplete="email" required placeholder="Enter your registered email" />
            <button className="auth-submit" type="submit">Send recovery link <span aria-hidden="true">↗</span></button>
          </form>
        )}
        {params.error === "expired" && <p className="auth-message">That recovery link has expired. Request a new one.</p>}
        <Link className="auth-back-link" href="/login">← Back to owner access</Link>
      </section>
      <p className="auth-foot">MAHAMAYA STUDIO <span>·</span> PRIVATE OWNER ACCESS</p>
    </main>
  );
}
