
import { createHash } from "node:crypto";
import Link from "next/link";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { acceptClientInvitationAction } from "@/app/client/actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ token: string }>;
};

export default async function InvitationPage({ params }: Props) {
  const { token } = await params;

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return <InvitationError message="This invitation link is invalid." />;
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const admin = createAdminClient();

  const { data: invitation, error } = await admin
    .from("client_invitations")
    .select("id,invited_email,event_id,expires_at,accepted_at,revoked_at,events(title,event_date,venue)")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !invitation) {
    return <InvitationError message="This invitation link is invalid or unavailable." />;
  }

  if (
    invitation.revoked_at ||
    new Date(invitation.expires_at).getTime() <= Date.now()
  ) {
    return <InvitationError message="This invitation has expired or been revoked. Please contact the studio." />;
  }

  if (invitation.accepted_at) {
    return <InvitationError message="This invitation has already been used. Please sign in to your client account." />;
  }

  const event = Array.isArray(invitation.events)
    ? invitation.events[0]
    : invitation.events;

  if (!event) {
    return <InvitationError message="The event connected to this invitation is unavailable." />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const emailMatches =
    user?.email?.trim().toLowerCase() === invitation.invited_email;

  const tokenQuery = `?token=${encodeURIComponent(token)}`;

  return (
    <main className="studio-main">
      <section
        className="panel"
        style={{ maxWidth: "560px", margin: "80px auto" }}
      >
        <p className="eyebrow">PRIVATE EVENT INVITATION</p>
        <h1>You’re invited.</h1>

        <p className="muted">
          You have been invited to access a private gallery at Mahamaya Studio.
        </p>

        <div style={{ margin: "28px 0" }}>
          <p className="eyebrow">YOUR EVENT</p>
          <h2>{event.title}</h2>

          {event.event_date && (
            <p className="muted">{event.event_date}</p>
          )}

          {event.venue && (
            <p className="muted">{event.venue}</p>
          )}
        </div>

        <p className="small muted">
          Invitation issued to: {invitation.invited_email}
        </p>

        <div className="form-stack" style={{ marginTop: "24px" }}>
          {user && emailMatches ? (
            <form action={acceptClientInvitationAction}>
              <input type="hidden" name="token" value={token} />
              <button className="button button-gold" type="submit">
                Accept invitation
              </button>
            </form>
          ) : user ? (
            <>
              <p className="small">
                You're signed in as {user.email}. This invitation was issued to
                a different email address.
              </p>
              <form action="/api/auth/logout" method="post">
                <button className="button" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                className="button button-gold"
                href={`/client/login${tokenQuery}`}
              >
                Sign in
              </Link>

              <Link
                className="button"
                href={`/client/register${tokenQuery}`}
              >
                Create client account
              </Link>
            </>
          )}
        </div>

        <p className="muted small" style={{ marginTop: "20px" }}>
          This invitation only grants access to the event shown above.
        </p>
      </section>
    </main>
  );
}

function InvitationError({ message }: { message: string }) {
  return (
    <main className="studio-main">
      <section
        className="panel"
        style={{ maxWidth: "560px", margin: "80px auto" }}
      >
        <p className="eyebrow">MAHAMAYA STUDIO</p>
        <h1>Invitation unavailable</h1>
        <p className="muted">{message}</p>
        <Link className="button button-gold" href="/client/login">
          Client sign in
        </Link>
      </section>
    </main>
  );
}
