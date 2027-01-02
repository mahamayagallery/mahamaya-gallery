import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function dateLabel(value: string | null | undefined) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function ClientsPage() {
  const { user } = await requireOwner();
  const admin = createAdminClient();

  const [
    eventsResult,
    accessResult,
    photosResult,
    facesResult,
    consentsResult,
    usersResult,
  ] = await Promise.all([
    admin
      .from("events")
      .select("id,title,event_date,venue,status,cover_path")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),

    admin
      .from("gallery_link_access")
      .select("id,user_id,event_id,owner_id,granted_at")
      .eq("owner_id", user.id)
      .order("granted_at", { ascending: false }),

    admin
      .from("photos")
      .select("id,event_id,face_index_status")
      .eq("owner_id", user.id),

    admin
      .from("photo_faces")
      .select("id,event_id"),

    admin
      .from("face_search_consents")
      .select("id,event_id"),

    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const events = eventsResult.data ?? [];
  const photos = photosResult.data ?? [];

  const ownEventIds = new Set(events.map((event) => event.id));

  const faces = (facesResult.data ?? []).filter((face) =>
    ownEventIds.has(face.event_id)
  );

  const consents = (consentsResult.data ?? []).filter((consent) =>
    ownEventIds.has(consent.event_id)
  );

  const authUsers = usersResult.data?.users ?? [];

  const userById = new Map(
    authUsers.map((account) => [account.id, account])
  );

  const eventById = new Map(
    events.map((event) => [event.id, event])
  );

  const ownerEmail = user.email?.trim().toLowerCase();

  // Exclude the studio owner's own account from guest records.
  const accesses = (accessResult.data ?? []).filter((access) => {
    if (access.user_id === user.id) return false;

    const accountEmail = userById.get(access.user_id)?.email?.trim().toLowerCase();
    return !ownerEmail || accountEmail !== ownerEmail;
  });

  const accountIds = [...new Set(accesses.map((access) => access.user_id))];

  const accounts = accountIds
    .map((id) => userById.get(id))
    .filter((account): account is NonNullable<typeof account> => Boolean(account))
    .sort((a, b) => {
      const aDate = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bDate = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bDate - aDate;
    });

  const totalFaces = faces.length;

  const totalIndexedPhotos = photos.filter(
    (photo) => photo.face_index_status === "indexed"
  ).length;

  const totalPhotos = photos.length;

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">STUDIO · CLIENT ACCOUNTS</p>
          <h1>Clients & guests</h1>
          <p className="muted small">
            Account activity and event galleries accessed through your private gallery links.
          </p>
        </div>
      </header>

      <section className="dashboard-grid" style={{ marginBottom: 24 }}>
        <article className="panel">
          <p className="eyebrow">REGISTERED ACCOUNTS</p>
          <h2>{accounts.length}</h2>
          <p className="muted small">Accounts with gallery access</p>
        </article>

        <article className="panel">
          <p className="eyebrow">GALLERY ACCESS RECORDS</p>
          <h2>{accesses.length}</h2>
          <p className="muted small">Event-specific access records</p>
        </article>

        <article className="panel">
          <p className="eyebrow">FACE INDEX</p>
          <h2>{totalFaces}</h2>
          <p className="muted small">
            Faces indexed · {totalIndexedPhotos}/{totalPhotos} photos indexed
          </p>
        </article>
      </section>

      <section className="panel">
        <div style={{ marginBottom: 20 }}>
          <p className="eyebrow">ACCOUNT DIRECTORY</p>
          <h2>Registered clients and guests</h2>
          <p className="muted small">
            Accounts appear here automatically after opening a private event gallery link.
            This section is informational; access is not managed here.
          </p>
        </div>

        {accounts.length === 0 ? (
          <div style={{ padding: "30px 0" }}>
            <h3>No gallery visitors yet</h3>
            <p className="muted small">
              When someone signs in through a private gallery link, their account
              and event access activity will appear here.
            </p>
          </div>
        ) : (
          <div className="event-list">
            {accounts.map((account) => {
              const accountAccesses = accesses.filter(
                (access) => access.user_id === account.id
              );

              const verified = Boolean(account.email_confirmed_at);

              return (
                <article
                  key={account.id}
                  className="panel"
                  style={{ marginBottom: 16, padding: 20 }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 16,
                    }}
                  >
                    <div style={{ display: "flex", gap: 14, minWidth: 240 }}>
                      <div
                        className="event-thumb"
                        style={{
                          width: 48,
                          height: 48,
                          flexShrink: 0,
                          borderRadius: "50%",
                        }}
                      >
                        <span>
                          {(account.email || "G").slice(0, 1).toUpperCase()}
                        </span>
                      </div>

                      <div className="event-info">
                        <h3 style={{ margin: 0 }}>
                          {account.email || "Guest account"}
                        </h3>
                        <span>
                          Registered {dateLabel(account.created_at)}
                        </span>
                        <span>
                          Last sign in {dateLabel(account.last_sign_in_at)}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      <span className="badge">Registered account</span>
                      <span className="badge">
                        {verified ? "Email verified" : "Email unverified"}
                      </span>
                      <span className="badge">
                        {accountAccesses.length} gallery access record(s)
                      </span>
                    </div>
                  </div>

                  <div style={{ marginTop: 18 }}>
                    <p className="eyebrow">GALLERY ACCESS HISTORY</p>

                    <div className="event-list">
                      {accountAccesses.map((access) => {
                        const event = eventById.get(access.event_id);

                        const eventPhotos = photos.filter(
                          (photo) => photo.event_id === access.event_id
                        );

                        const eventFaces = faces.filter(
                          (face) => face.event_id === access.event_id
                        );

                        const indexedPhotos = eventPhotos.filter(
                          (photo) => photo.face_index_status === "indexed"
                        ).length;

                        return (
                          <div
                            key={access.id}
                            className="event-row"
                            style={{
                              alignItems: "flex-start",
                              flexWrap: "wrap",
                              gap: 14,
                            }}
                          >
                            <div className="event-info" style={{ minWidth: 220 }}>
                              <strong>
                                {event?.title || "Event unavailable"}
                              </strong>
                              <span>
                                {event?.event_date
                                  ? dateLabel(event.event_date)
                                  : "Date not set"}
                                {event?.venue ? ` · ${event.venue}` : ""}
                              </span>
                              <span>
                                {event?.status || "Event status unavailable"}
                              </span>
                              <span>
                                Access recorded {dateLabel(access.granted_at)}
                              </span>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: 16,
                                alignItems: "center",
                              }}
                            >
                              <div>
                                <span className="muted small">Photos</span>
                                <strong style={{ display: "block" }}>
                                  {eventPhotos.length}
                                </strong>
                              </div>

                              <div>
                                <span className="muted small">Indexed photos</span>
                                <strong style={{ display: "block" }}>
                                  {indexedPhotos}
                                </strong>
                              </div>

                              <div>
                                <span className="muted small">Indexed faces</span>
                                <strong style={{ display: "block" }}>
                                  {eventFaces.length}
                                </strong>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel" style={{ marginTop: 24 }}>
        <p className="eyebrow">FACE SEARCH OVERVIEW</p>
        <h2>Event indexing summary</h2>

        <div className="event-list">
          {events.map((event) => {
            const eventPhotos = photos.filter(
              (photo) => photo.event_id === event.id
            );

            const indexed = eventPhotos.filter(
              (photo) => photo.face_index_status === "indexed"
            ).length;

            const eventFaces = faces.filter(
              (face) => face.event_id === event.id
            );

            const eventConsents = consents.filter(
              (consent) => consent.event_id === event.id
            );

            return (
              <div className="event-row" key={event.id}>
                <div className="event-info">
                  <strong>{event.title}</strong>
                  <span>
                    {dateLabel(event.event_date)} · {event.status}
                  </span>
                </div>

                <div style={{ textAlign: "right" }}>
                  <strong>{eventFaces.length} faces</strong>
                  <p className="muted small">
                    {indexed}/{eventPhotos.length} photos indexed
                  </p>
                  <p className="muted small">
                    {eventConsents.length} event-wide search consents
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
