import { requireOwner } from "@/lib/auth";
import { formatINR } from "@/lib/format";

export default async function ReportsPage() {
  const { supabase } = await requireOwner();
  const [{ data: invoices }, { data: expenses }, { data: orders }] = await Promise.all([
    supabase.from("invoices").select("total,status"),
    supabase.from("expenses").select("amount"),
    supabase.from("orders").select("total,advance_paid,status"),
  ]);

  const paidRevenue = (invoices ?? [])
    .filter((row) => row.status === "paid")
    .reduce((sum, row) => sum + Number(row.total || 0), 0);

  const pendingInvoices = (invoices ?? [])
    .filter((row) => ["sent", "overdue"].includes(row.status))
    .reduce((sum, row) => sum + Number(row.total || 0), 0);

  const expenseTotal = (expenses ?? []).reduce((sum, row) => sum + Number(row.amount || 0), 0);

  const activeOrderBalance = (orders ?? [])
    .filter((row) => !["cancelled", "delivered"].includes(row.status))
    .reduce((sum, row) => sum + Math.max(0, Number(row.total || 0) - Number(row.advance_paid || 0)), 0);

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">BUSINESS OVERVIEW</p>
          <h1>Reports</h1>
          <p className="muted small">A summary of recorded invoices, orders and expenses.</p>
        </div>
      </header>
      <section className="stats">
        <div><span>PAID INVOICES</span><strong>{formatINR(paidRevenue)}</strong><small>Invoices marked paid</small></div>
        <div><span>RECORDED EXPENSES</span><strong>{formatINR(expenseTotal)}</strong><small>All saved expense entries</small></div>
        <div><span>NET RECORDED</span><strong>{formatINR(paidRevenue - expenseTotal)}</strong><small>Paid invoices less expenses</small></div>
        <div><span>PENDING INVOICES</span><strong>{formatINR(pendingInvoices)}</strong><small>Sent and overdue invoices</small></div>
      </section>
      <section className="panel" style={{ marginTop: 20 }}>
        <p className="eyebrow">ORDER PIPELINE</p>
        <h2>Outstanding order balances</h2>
        <p style={{ fontSize: 26, color: "var(--wine)", margin: "12px 0" }}>{formatINR(activeOrderBalance)}</p>
        <p className="hint">This is the remaining balance on booked and in-progress orders, based on the total and advance amounts recorded. It is separate from invoice totals and is not added to revenue, to avoid double-counting.</p>
      </section>
      <p className="hint" style={{ marginTop: 14 }}>These reports use the records currently saved in Mahamaya Gallery. They are not bank reconciliation or audited accounts.</p>
    </main>
  );
}
