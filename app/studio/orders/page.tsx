import { createOrderAction, updateOrderStatusAction } from "@/app/actions/business";
import { requireOwner } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/format";

export default async function OrdersPage() {
  const { supabase } = await requireOwner();
  const [{ data: orders }, { data: clients }, { data: events }, { data: services }] = await Promise.all([
    supabase.from("orders").select("id,order_no,client_id,event_id,service_id,status,total,advance_paid,due_date,created_at,notes").order("created_at", { ascending: false }),
    supabase.from("clients").select("id,full_name").order("full_name"),
    supabase.from("events").select("id,title").order("created_at", { ascending: false }),
    supabase.from("services").select("id,name,price").eq("is_active", true).order("name"),
  ]);
  const clientNames = new Map((clients ?? []).map((row) => [row.id, row.full_name]));
  const eventNames = new Map((events ?? []).map((row) => [row.id, row.title]));
  const serviceNames = new Map((services ?? []).map((row) => [row.id, row.name]));

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">BUSINESS MANAGEMENT</p>
          <h1>Orders & bookings</h1>
          <p className="muted small">Track confirmed work, delivery status and advances.</p>
        </div>
      </header>
      <div className="dashboard-grid">
        <section className="panel">
          <p className="eyebrow">ORDER REGISTER</p>
          <h2>Recent orders <span className="count-pill">{orders?.length ?? 0}</span></h2>
          {orders?.length ? (
            <div className="event-list">
              {orders.map((order) => (
                <div className="event-row" key={order.id}>
                  <div className="event-thumb"><span>#{order.order_no.slice(-3)}</span></div>
                  <div className="event-info">
                    <strong>{order.order_no} · {clientNames.get(order.client_id) || "Client"}</strong>
                    <span>{eventNames.get(order.event_id || "") || "No event linked"} · {serviceNames.get(order.service_id || "") || "Custom service"}</span>
                    <b>{formatINR(order.total)} · Advance {formatINR(order.advance_paid)} · Balance {formatINR(Number(order.total) - Number(order.advance_paid))}</b>
                    <small>Due {formatDate(order.due_date)}</small>
                  </div>
                  <form action={updateOrderStatusAction} className="inline-form">
                    <input type="hidden" name="order_id" value={order.id} />
                    <select name="status" defaultValue={order.status} aria-label={`Status for ${order.order_no}`}>
                      <option value="booked">Booked</option>
                      <option value="in_progress">In progress</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button className="text-link">Save</button>
                  </form>
                </div>
              ))}
            </div>
          ) : <p className="muted small">No orders created yet.</p>}
        </section>
        <section className="panel">
          <p className="eyebrow">NEW BOOKING</p>
          <h2>Create order</h2>
          {clients?.length ? (
            <form action={createOrderAction} className="form-stack">
              <label>Order number<input name="order_no" required maxLength={40} placeholder="MG-ORD-001" /></label>
              <label>Client<select name="client_id" required><option value="">Choose client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.full_name}</option>)}</select></label>
              <label>Event<select name="event_id" defaultValue=""><option value="">Not linked to an event</option>{(events ?? []).map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label>
              <label>Service<select name="service_id" defaultValue=""><option value="">Custom / not specified</option>{(services ?? []).map((service) => <option key={service.id} value={service.id}>{service.name} · {formatINR(service.price)}</option>)}</select></label>
              <div className="form-row">
                <label>Total (₹)<input name="total" type="number" min="0" step="0.01" required /></label>
                <label>Advance received (₹)<input name="advance_paid" type="number" min="0" step="0.01" defaultValue="0" required /></label>
              </div>
              <label>Due date<input name="due_date" type="date" /></label>
              <label>Notes<textarea name="notes" rows={2} /></label>
              <button className="button button-gold">Save order</button>
            </form>
          ) : <p className="muted small">Add a client before creating an order.</p>}
        </section>
      </div>
    </main>
  );
}
