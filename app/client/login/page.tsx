import Link from "next/link";
import Image from "next/image";
import { clientLoginAction } from "@/app/client/actions";

type Props = {
  searchParams: Promise<{
    token?: string;
    next?: string;
    registered?: string;
    email?: string;
    account?: string;
    error?: string;
  }>;
};

export default async function ClientLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const token = params.token ?? "";
  const validToken = /^[a-f0-9]{64}$/i.test(token);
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
        <h1>Welcome <em>back.</em></h1>
        <p className="muted">Sign in to revisit your private collections and cherished moments.</p>

        {params.registered === "1" && (
          <p className="success-box">Registration submitted. Check your email for the verification link.</p>
        )}
        {params.error === "expired" && (
          <p className="alert">That recovery link has expired. Please request another.</p>
        )}
        {params.error === "verify-email" && (
          <p className="alert">Please verify your email address before accessing your gallery.</p>
        )}
        {params.account === "exists" && (
          <div className="panel">
            <strong>Account already exists</strong>
            <p className="muted small">Please sign in using your existing password.</p>
          </div>
        )}

        <form action={clientLoginAction} className="form-stack">
          <input type="hidden" name="token" value={validToken ? token : ""} />
          <input type="hidden" name="next" value={next} />
          <label>
            Email address
            <input name="email" type="email" defaultValue={params.email ?? ""} autoComplete="email" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="button button-gold" type="submit">Sign in</button>
        </form>

        <p className="small auth-secondary-link">
          <Link href={`/client/forgot-password?next=${encodeURIComponent(next)}`}>Forgot password?</Link>
        </p>
        <p className="small muted auth-secondary-link">
          New here? <Link href={validToken ? `/client/register?token=${encodeURIComponent(token)}` : `/client/register?next=${encodeURIComponent(next)}`}>Create your client account</Link>
        </p>
      </section>
      <footer className="guest-footer">Every moment deserves to be remembered · Mahamaya Gallery</footer>
    </main>
  );
}
