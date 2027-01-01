
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentOwner } from "@/lib/auth";
import { PasswordField } from "@/components/password-field";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const owner = await getCurrentOwner();
  if (owner) redirect("/studio");

  const params = await searchParams;

  return (
    <main className="owner-login">
      <section className="owner-login-visual">
        <div className="owner-visual-overlay" />

        <Link href="/" className="owner-visual-brand">
          <Image
            src="/media/mahamaya-studio-logo.webp"
            alt="Mahamaya Studio"
            width={48}
            height={48}
            priority
          />
          <span>
            MAHAMAYA
            <small>STUDIO</small>
          </span>
        </Link>

        <div className="owner-visual-copy">
          <span className="owner-kicker">
            THE ART OF PRESERVING MOMENTS
          </span>
          <h1>
            Every frame
            <br />
            holds a <em>story.</em>
          </h1>
          <p>
            Behind every beautiful memory is a vision,
            a passion and a story worth preserving.
          </p>
        </div>

        <span className="owner-visual-credit">
          MAHAMAYA STUDIO · PURI, ODISHA
        </span>
      </section>

      <section className="owner-login-panel">
        <div className="owner-login-inner">
          <div className="owner-mobile-brand">
            <Image
              src="/media/mahamaya-studio-logo.webp"
              alt="Mahamaya Studio"
              width={42}
              height={42}
              priority
            />
            <span>MAHAMAYA <i>STUDIO</i></span>
          </div>

          <div className="owner-login-heading">
            <span className="owner-kicker">PRIVATE OWNER ACCESS</span>
            <h2>Welcome <em>back.</em></h2>
            <p>
              Your creative workspace awaits.
              Sign in to manage your studio.
            </p>
          </div>

          {params.error === "not-owner" && (
            <p className="auth-message" role="alert">
              This account is not authorised for the owner workspace.
            </p>
          )}

          {params.error === "invalid" && (
            <p className="auth-message" role="alert">
              Email or password is incorrect. Please try again.
            </p>
          )}

          <form
            action="/api/auth/login"
            method="post"
            className="auth-form owner-auth-form"
          >
            <label htmlFor="owner-email">EMAIL ADDRESS</label>
            <input
              id="owner-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              placeholder="Enter your owner email"
            />

            <label htmlFor="owner-password">PASSWORD</label>
            <PasswordField />

            <button className="auth-submit" type="submit">
              <span>ENTER WORKSPACE</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <Link className="auth-back-link" href="/forgot-password">
            Forgot your password?
          </Link>

          <div className="owner-security-note">
            <span aria-hidden="true">◇</span>
            SECURE · PRIVATE · OWNER ONLY
          </div>
        </div>

        <footer className="owner-login-footer">
          © {new Date().getFullYear()} MAHAMAYA STUDIO
          <span>ALL RIGHTS RESERVED</span>
        </footer>
      </section>
    </main>
  );
}
