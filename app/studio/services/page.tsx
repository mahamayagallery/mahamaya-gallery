import { createServiceAction, toggleServiceAction } from "@/app/actions/business";
import { requireOwner } from "@/lib/auth";
import { formatINR } from "@/lib/format";

export default async function ServicesPage() {
  const { supabase } = await requireOwner();
  const { data: services } = await supabase.from("services")
    .select("id,name,category,description,price,duration_days,is_active,created_at")
    .order("created_at", { ascending: false });

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">BUSINESS MANAGEMENT</p>
          <h1>Services & packages</h1>
          <p className="muted small">Maintain your photography services and package prices.</p>
        </div>
      </header>
      <div className="dashboard-grid">
        <section className="panel">
          <p className="eyebrow">SERVICE CATALOGUE</p>
          <h2>Saved services <span className="count-pill">{services?.length ?? 0}</span></h2>
          {services?.length ? (
            <div className="event-list">
              {services.map((service) => (
                <div className="event-row" key={service.id}>
                  <div className="event-thumb"><span>✦</span></div>
                  <div className="event-info">
                    <strong>{service.name}</strong>
                    <span>{service.category}{service.duration_days ? ` · ${service.duration_days} days` : ""}</span>
                    {service.description && <small>{service.description}</small>}
                    <b>{formatINR(service.price)}</b>
                  </div>
                  <span className={`status ${service.is_active ? "published" : "archived"}`}>{service.is_active ? "active" : "inactive"}</span>
                  <form action={toggleServiceAction}>
                    <input type="hidden" name="service_id" value={service.id} />
                    <input type="hidden" name="is_active" value={String(!service.is_active)} />
                    <button className="text-link">{service.is_active ? "Deactivate" : "Activate"}</button>
                  </form>
                </div>
              ))}
            </div>
          ) : <p className="muted small">No services yet. Add your first package.</p>}
        </section>
        <section className="panel">
          <p className="eyebrow">NEW SERVICE</p>
          <h2>Add a package</h2>
          <form action={createServiceAction} className="form-stack">
            <label>Service / package name<input name="name" required minLength={2} maxLength={120} placeholder="Wedding photography" /></label>
            <label>Category<input name="category" defaultValue="Photography" maxLength={80} /></label>
            <label>Description<textarea name="description" rows={3} maxLength={1000} /></label>
            <label>Price (₹)<input name="price" type="number" min="0" step="0.01" required /></label>
            <label>Duration (days)<input name="duration_days" type="number" min="1" step="1" placeholder="Optional" /></label>
            <button className="button button-gold">Save service</button>
          </form>
        </section>
      </div>
    </main>
  );
}
