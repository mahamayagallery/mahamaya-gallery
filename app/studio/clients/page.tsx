import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { revokeClientEventAccessAction } from "@/app/actions/client-access";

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
    clientsResult,
    eventsResult,
    accessResult,
    photosResult,
    facesResult,
    consentsResult,
    usersResult,
  ] = await Promise.all([
    admin
      .from("clients")
      .select("id,owner_id,full_name,email,phone,notes,client_user_id,created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),

    admin
      .from("events")
      .select("id,title,event_date,venue,status,cover_path")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),

    admin
      .from("client_event_access")
      .select("id,client_id,event_id,granted_at,revoked_at")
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

  const clients = clientsResult.data ?? [];
  const events = eventsResult.data ?? [];
  const accesses = accessResult.data ?? [];
  const photos = photosResult.data ?? [];
  const ownEventIds = new Set(events.map((event) => event.id));
  const faces = (facesResult.data ?? []).filter((face) =>
    ownEventIds.has(face.event_id)
  );
  const consents = (consentsResult.data ?? []).filter((consent) =>
    ownEventIds.has(consent.event_id)
  );
  const authUsers = usersResult.data?.users ?? [];

  const userById = new Map(authUsers.map((account) => [account.id, account]));
  const eventById = new Map(events.map((event) => [event.id, event]));

  const registeredCount = clients.filter(
    (client) =>
      client.client_user_id &&
      userById.has(client.client_user_id)
  ).length;

  const activeAccessCount = accesses.filter(
    (access) => !access.revoked_at
  ).length;

  const totalFaces = faces.length;

  const totalIndexedPhotos = photos.filter(
    (photo) => photo.face_index_status === "indexed"
  ).length;

  const totalPhotos = photos.length;

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">STUDIO CRM · CLIENT INTELLIGENCE</p>
          <h1>Clients & guests</h1>
          <p className="muted small">
            Registered accounts, event assignments, gallery access and face-search activity.
          </p>
        </div>
      </header>

      <section className="dashboard-grid" style={{ marginBottom: 24 }}>
        <article className="panel">
          <p className="eyebrow">CLIENT RECORDS</p>
          <h2>{clients.length}</h2>
          <p className="muted small">Total clients</p>
        </article>
        <article className="panel">
          <p className="eyebrow">REGISTERED</p>
          <h2>{registeredCount}</h2>
          <p className="muted small">Linked user accounts</p>
        </article>
        <article className="panel">
          <p className="eyebrow">ACTIVE ACCESS</p>
          <h2>{activeAccessCount}</h2>
          <p className="muted small">Event permissions</p>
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
          <p className="eyebrow">CLIENT DIRECTORY</p>
          <h2>All clients and registered users</h2>
          <p className="muted small">
            Each profile shows account registration, assigned events and event-specific access.
          </p>
        </div>

        {clients.length === 0 ? (
          <div style={{ padding: "30px 0" }}>
            <h3>No client records yet</h3>
            <p className="muted small">
              Client records appear here when they are created and assigned through your studio workflow.
            </p>
          </div>
        ) : (
          <div className="event-list">
            {clients.map((client) => {
              const account = client.client_user_id
                ? userById.get(client.client_user_id)
                : undefined;

              const registered = Boolean(account);
              const emailVerified = Boolean(account?.email_confirmed_at);

              const clientAccess = accesses.filter(
                (access) => access.client_id === client.id
              );

              const activeAssignments = clientAccess.filter(
                (access) => !access.revoked_at
              );

              const revokedAssignments = clientAccess.filter(
                (access) => Boolean(access.revoked_at)
              );

              return (
                <article
                  key={client.id}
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
                        <span>{client.full_name?.slice(0, 1).toUpperCase() || "C"}</span>
                      </div>
                      <div className="event-info">
                        <h3 style={{ margin: 0 }}>{client.full_name}</h3>
                        <span>{client.email || account?.email || "No email recorded"}</span>
                        <span>{client.phone || "No phone recorded"}</span>
                        <span>Added {dateLabel(client.created_at)}</span>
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
                      <span className="badge">
                        {registered ? "Registered account" : "Not registered"}
                      </span>
                      {registered && (
                        <span className="badge">
                          {emailVerified ? "Email verified" : "Email unverified"}
                        </span>
                      )}
                      <span className="badge">
                        {activeAssignments.length} active event(s)
                      </span>
                    </div>
                  </div>

                  {registered && account && (
                    <div
                      style={{
                        marginTop: 16,
                        padding: 14,
                        borderRadius: 10,
                        background: "var(--surface, rgba(255,255,255,0.035))",
                      }}
                    >
                      <p className="eyebrow">ACCOUNT DETAILS</p>
                      <div className="dashboard-grid">
                        <div>
                          <span className="muted small">Account email</span>
                          <p className="small">{account.email || "—"}</p>
                        </div>
                        <div>
                          <span className="muted small">Registered</span>
                          <p className="small">{dateLabel(account.created_at)}</p>
                        </div>
                        <div>
                          <span className="muted small">Last sign in</span>
                          <p className="small">{dateLabel(account.last_sign_in_at)}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: 18 }}>
                    <p className="eyebrow">EVENT ASSIGNMENTS & FACE DETAILS</p>

                    {clientAccess.length === 0 ? (
                      <p className="muted small">No event assignments recorded.</p>
                    ) : (
                      <div className="event-list">
                        {clientAccess.map((access) => {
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
                                <strong>{event?.title || "Event unavailable"}</strong>
                                <span>
                                  {event?.event_date
                                    ? dateLabel(event.event_date)
                                    : "Date not set"}
                                  {event?.venue ? ` · ${event.venue}` : ""}
                                </span>
                                <span>
                                  Granted {dateLabel(access.granted_at)}
                                </span>
                                <span>
                                  {access.revoked_at
                                    ? `Revoked ${dateLabel(access.revoked_at)}`
                                    : "Access currently active"}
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

                              {!access.revoked_at && (
                                <form action={revokeClientEventAccessAction}>
                                  <input
                                    type="hidden"
                                    name="client_id"
                                    value={client.id}
                                  />
                                  <input
                                    type="hidden"
                                    name="event_id"
                                    value={access.event_id}
                                  />
                                  <button
                                    className="button button-secondary"
                                    type="submit"
                                  >
                                    Revoke access
                                  </button>
                                </form>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {client.notes && (
                    <div style={{ marginTop: 16 }}>
                      <p className="eyebrow">STUDIO NOTES</p>
                      <p className="muted small">{client.notes}</p>
                    </div>
                  )}

                  {revokedAssignments.length > 0 && (
                    <p className="muted small" style={{ marginTop: 12 }}>
                      {revokedAssignments.length} revoked assignment(s) retained in history.
                    </p>
                  )}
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
                  <span>{dateLabel(event.event_date)} · {event.status}</span>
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
