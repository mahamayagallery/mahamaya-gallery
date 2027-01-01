import Link from "next/link";
import { verifyClientOtpAction } from "@/app/client/verify/actions";

type Props = {
  searchParams: Promise<{
    email?: string;
    next?: string;
    token?: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function VerifyClientPage({ searchParams }: Props) {
  const params = await searchParams;
  const email = (params.email || "").trim().toLowerCase();
  const requestedNext = params.next || "/my-library";
  const safeNext =
    requestedNext === "/my-library" ||
    /^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(requestedNext) ||
    /^\/invite\/[a-f0-9]{64}$/i.test(requestedNext)
      ? requestedNext
      : "/my-library";
  const token = params.token || "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return (
      <main className="studio-main">
        <section className="panel" style={{ maxWidth: "460px", margin: "80px auto" }}>
          <h1>Invalid verification request</h1>
          <Link className="button" href="/client/register">
            Back to registration
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="studio-main">
      <section className="panel" style={{ maxWidth: "460px", margin: "80px auto" }}>
        <p className="eyebrow">MAHAMAYA STUDIO</p>
        <h1>Verify your email</h1>
        <p className="muted small">
          Enter the eight-digit code sent to <strong>{email}</strong>.
        </p>

        <form action={verifyClientOtpAction} className="form-stack">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={safeNext} />
          <input type="hidden" name="token" value={token} />

          <label>
            Verification code
            <input
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              minLength={8}
              maxLength={8}
              placeholder="00000000"
              required
            />
          </label>

          <button className="button button-gold" type="submit">
            Verify email
          </button>
        </form>

        <p className="small muted" style={{ marginTop: "20px" }}>
          Having trouble?{" "}
          <Link href={`/client/register?next=${encodeURIComponent(safeNext)}`}>
            Return to registration
          </Link>
        </p>
      </section>
    </main>
  );
}
