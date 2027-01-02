import Link from "next/link";
import Image from "next/image";

export default async function ClientForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; next?: string }>;
}) {
  const params = await searchParams;
  const requested = params.next ?? "/my-library";
  const safePath = /^\/my-library(?:\/[0-9a-f-]{36})?(?:\?[^\s]*)?$/.test(requested)
    || /^\/g\/[a-z0-9-]+(?:\?[^\s]*)?$/.test(requested);
  const next = safePath ? requested : "/my-library";

  return (
    <main className="auth-screen">
      <Link className="brand auth-brand" href="/">
        <Image
          src="/media/mahamaya-studio-logo.webp"
          alt="Mahamaya Studio"
          width={54}
          height={54}
          priority
        />
        <span>MAHAMAYA <i>GALLERY</i></span>
      </Link>

      <section className="auth-card">
        <p className="eyebrow">PRIVATE GALLERY ACCESS</p>
        <h1>Find your way <em>back.</em></h1>
        <p className="muted">Enter the email address linked to your private gallery account.</p>

        {params.sent === "1" ? (
          <p className="success-box">
            If an account exists for that address, a recovery link has been sent. Please check your inbox and spam folder.
          </p>
        ) : (
          <form action="/api/client/password-reset" method="post" className="form-stack">
            <input type="hidden" name="next" value={next} />
            <label>
              Email address
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <button className="button button-gold" type="submit">Send recovery link</button>
          </form>
        )}

        <Link className="text-link" href={`/client/login?next=${encodeURIComponent(next)}`}>
          ← Back to sign in
        </Link>
      </section>
      <footer className="guest-footer">Every moment deserves to be remembered · Mahamaya Gallery</footer>
    </main>
  );
}
