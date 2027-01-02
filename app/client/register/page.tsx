import Link from "next/link";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { clientRegisterAction } from "@/app/client/actions";

type Props = {
  searchParams: Promise<{ token?: string; next?: string }>;
};

export const dynamic = "force-dynamic";

export default async function ClientRegisterPage({ searchParams }: Props) {
  const { token = "", next: requestedNext = "/my-library" } = await searchParams;
  const next =
    requestedNext === "/my-library" ||
    /^\/g\/[a-z0-9-]+(?:\?page=[1-9][0-9]*)?$/.test(requestedNext)
      ? requestedNext
      : "/my-library";
  const hasToken = token.length > 0;

  if (hasToken && !/^[a-f0-9]{64}$/i.test(token)) {
    redirect("/client/login");
  }

  let invitedEmail = "";

  if (hasToken) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const admin = createAdminClient();

    const { data: invitation } = await admin
      .from("client_invitations")
      .select("invited_email,expires_at,accepted_at,revoked_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (
      !invitation ||
      invitation.accepted_at ||
      invitation.revoked_at ||
      new Date(invitation.expires_at).getTime() <= Date.now()
    ) {
      redirect("/client/login");
    }

    invitedEmail = invitation.invited_email;
  }

  return (
    <main className="guest-shell guest-auth-shell">
      <section className="panel guest-auth-panel">
        <p className="eyebrow">MAHAMAYA GALLERY · PRIVATE ACCESS</p>
        <h1>Create your account</h1>

        {hasToken ? (
          <>
            <p className="muted small">Your invitation is reserved for:</p>
            <p><strong>{invitedEmail}</strong></p>
            <p className="muted small">This invitation grants access only to its specified event.</p>
          </>
        ) : (
          <p className="muted small">
            Create your account to access your private library. Event galleries appear only after you accept their invitations.
          </p>
        )}

        <form action={clientRegisterAction} className="form-stack">
          <input type="hidden" name="token" value={hasToken ? token : ""} />
          <input type="hidden" name="next" value={next} />

          <label>
            Email address
            <input
              name="email"
              type="email"
              defaultValue={invitedEmail}
              readOnly={hasToken}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Create password
            <input
              name="password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </label>

          <button className="button button-gold" type="submit">
            Create account &amp; send OTP
          </button>
        </form>

        <p className="small muted" style={{ marginTop: "20px" }}>
          Already registered?{" "}
          <Link href={hasToken ? `/client/login?token=${encodeURIComponent(token)}` : `/client/login?next=${encodeURIComponent(next)}`}>
            Sign in
          </Link>
        </p>
      </section>
      <footer className="guest-footer">
        Every moment deserves to be remembered · Mahamaya Gallery
      </footer>
    </main>
  );
}
