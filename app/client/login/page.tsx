import Link from "next/link";
import { clientLoginAction } from "@/app/client/actions";

type Props = {
  searchParams: Promise<{
    token?: string;
    next?: string;
    registered?: string;
    email?: string;
    account?: string;
  }>;
};

export default async function ClientLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const token = params.token ?? "";
  const validToken = /^[a-f0-9]{64}$/i.test(token);
  const requestedNext = params.next ?? "/my-library";
  const safeNext =
    requestedNext === "/my-library" ||
    /^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(requestedNext)
      ? requestedNext
      : "/my-library";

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

        {params.account === "exists" && (
          <div className="panel" style={{ marginBottom: "20px" }}>
            <strong>Account already exists</strong>
            <p className="muted small">
              An account with this email is already registered. Please sign in
              using your existing password to continue to your gallery.
            </p>
          </div>
        )}

        <form action={clientLoginAction} className="form-stack">
          <input type="hidden" name="token" value={validToken ? token : ""} />
          <input type="hidden" name="next" value={safeNext} />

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

        <p className="small muted" style={{ marginTop: "20px" }}>
          New here?{" "}
          <Link href={validToken
            ? `/client/register?token=${encodeURIComponent(token)}`
            : `/client/register?next=${encodeURIComponent(safeNext)}`}>
            Create your client account
          </Link>
        </p>
      </section>
    </main>
  );
}
