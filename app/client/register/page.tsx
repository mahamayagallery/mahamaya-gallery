import Link from "next/link";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { clientRegisterAction } from "@/app/client/actions";

type Props = {
  searchParams: Promise<{ token?: string }>;
};

export const dynamic = "force-dynamic";

export default async function ClientRegisterPage({ searchParams }: Props) {
  const { token = "" } = await searchParams;

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    redirect("/client/login");
  }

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

  return (
    <main className="studio-main">
      <section className="panel" style={{ maxWidth: "460px", margin: "80px auto" }}>
        <p className="eyebrow">MAHAMAYA STUDIO</p>
        <h1>Create your account</h1>

        <p className="muted small">Your invitation is reserved for:</p>
        <p><strong>{invitation.invited_email}</strong></p>

        <form action={clientRegisterAction} className="form-stack">
          <input type="hidden" name="token" value={token} />

          <label>
            Email address
            <input
              name="email"
              type="email"
              defaultValue={invitation.invited_email}
              readOnly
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
            Create account
          </button>
        </form>

        <p className="small muted" style={{ marginTop: "20px" }}>
          Already registered?{" "}
          <Link href={`/client/login?token=${encodeURIComponent(token)}`}>
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
