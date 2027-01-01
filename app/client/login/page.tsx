import Link from "next/link";
import { clientLoginAction } from "@/app/client/actions";

type Props = {
  searchParams: Promise<{
    token?: string;
    registered?: string;
    email?: string;
  }>;
};

export default async function ClientLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const token = params.token ?? "";
  const validToken = /^[a-f0-9]{64}$/i.test(token);

  return (
    <main className="studio-main">
      <section className="panel" style={{ maxWidth: "460px", margin: "80px auto" }}>
        <p className="eyebrow">MAHAMAYA STUDIO</p>
        <h1>Client sign in</h1>
        <p className="muted small">
          Sign in to access your private event galleries.
        </p>

        {params.registered === "1" && (
          <p className="small">
            Registration submitted. Check your email for the verification link.
          </p>
        )}

        {!validToken && (
          <p className="small muted">
            Open your private event invitation to access its gallery.
          </p>
        )}

        <form action={clientLoginAction} className="form-stack">
          <input type="hidden" name="token" value={validToken ? token : ""} />

          <label>
            Email address
            <input
              name="email"
              type="email"
              defaultValue={params.email ?? ""}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button className="button button-gold" type="submit">
            Sign in
          </button>
        </form>

        {validToken && (
          <p className="small muted" style={{ marginTop: "20px" }}>
            New here?{" "}
            <Link href={`/client/register?token=${encodeURIComponent(token)}`}>
              Create your client account
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
