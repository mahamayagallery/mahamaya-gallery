import { createExpenseAction } from "@/app/actions/business";
import { requireOwner } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/format";

export default async function ExpensesPage() {
  const { supabase } = await requireOwner();
  const { data: expenses } = await supabase.from("expenses")
    .select("id,expense_date,category,description,amount,payment_method,reference")
    .order("expense_date", { ascending: false })
    .limit(250);
  const total = (expenses ?? []).reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

  return (
    <main className="studio-main">
      <header className="studio-top">
        <div>
          <p className="eyebrow">BUSINESS MANAGEMENT</p>
          <h1>Expenses</h1>
          <p className="muted small">Record studio and project costs.</p>
        </div>
      </header>
      <div className="dashboard-grid">
        <section className="panel">
          <p className="eyebrow">EXPENSE REGISTER</p>
          <h2>Recorded expenses</h2>
          <div className="stats" style={{ gridTemplateColumns: "1fr", marginBottom: 18 }}>
            <div><span>LISTED EXPENSES</span><strong>{formatINR(total)}</strong><small>{expenses?.length ?? 0} entries</small></div>
          </div>
          {expenses?.length ? (
            <div className="event-list">
              {expenses.map((expense) => (
                <div className="event-row" key={expense.id}>
                  <div className="event-thumb"><span>₹</span></div>
                  <div className="event-info">
                    <strong>{expense.description}</strong>
                    <span>{expense.category} · {formatDate(expense.expense_date)}</span>
                    <small>{expense.payment_method || "Payment method not recorded"}{expense.reference ? ` · ${expense.reference}` : ""}</small>
                  </div>
                  <b>{formatINR(expense.amount)}</b>
                </div>
              ))}
            </div>
          ) : <p className="muted small">No expenses recorded yet.</p>}
        </section>
        <section className="panel">
          <p className="eyebrow">NEW EXPENSE</p>
          <h2>Record a cost</h2>
          <form action={createExpenseAction} className="form-stack">
            <label>Date<input type="date" name="expense_date" /></label>
            <label>Category<input name="category" required maxLength={80} placeholder="Travel, equipment, editing…" /></label>
            <label>Description<input name="description" required maxLength={160} /></label>
            <label>Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
            <label>Payment method<input name="payment_method" placeholder="UPI, cash, bank transfer…" /></label>
            <label>Reference<input name="reference" placeholder="Optional transaction reference" /></label>
            <label>Notes<textarea name="notes" rows={2} /></label>
            <button className="button button-gold">Save expense</button>
          </form>
        </section>
      </div>
    </main>
  );
}
