import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/api";

function BudgetCalculator() {
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState("");
  const [form, setForm] = useState({ title: "", category: "other", amount: "", date: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const trip = trips.find((item) => item._id === tripId);
  const spent = useMemo(
    () => trip?.expenses?.reduce((total, item) => total + Number(item.amount), 0) || 0,
    [trip]
  );
  const remaining = Number(trip?.budget || 0) - spent;
  const usagePercent = trip?.budget
    ? Math.min(100, Math.max(0, (spent / trip.budget) * 100))
    : 0;

  const loadTrips = async (selectedId) => {
    const data = await apiRequest("/trips");
    setTrips(data.trips);
    if (selectedId && data.trips.some((item) => item._id === selectedId)) {
      setTripId(selectedId);
    } else if (data.trips.length) {
      setTripId(data.trips[0]._id);
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest("/trips")
      .then((data) => {
        if (!active) return;
        setTrips(data.trips);
        if (data.trips.length) setTripId(data.trips[0]._id);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addExpense = async (event) => {
    event.preventDefault();
    if (!trip) return;
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest(`/trips/${trip._id}/expenses`, {
        method: "POST",
        body: { ...form, amount: Number(form.amount) },
      });
      await loadTrips(data.trip._id);
      setForm({ title: "", category: "other", amount: "", date: "" });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeExpense = async (expenseId) => {
    setError("");
    try {
      const data = await apiRequest(
        `/trips/${trip._id}/expenses/${expenseId}`,
        { method: "DELETE" }
      );
      await loadTrips(data.trip._id);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="budget-page">
      <div className="budget-container">
        <header className="budget-header">
          <div>
            <span className="page-label">TRIP COSTS</span>
            <h1>Expense tracker</h1>
            <p>Record actual costs against a trip budget.</p>
          </div>
          <Link to="/trip-planner">Plan a trip →</Link>
        </header>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? (
          <p className="page-status">Loading your budgets…</p>
        ) : trips.length === 0 ? (
          <div className="budget-empty">
            <span>₹</span>
            <h3>Create a trip before tracking expenses</h3>
            <p>Your trip budget and expenses will be stored together.</p>
            <Link to="/trip-planner" className="tm-button tm-button-primary">Create a trip</Link>
          </div>
        ) : (
          <>
            <label className="budget-trip-picker">
              Choose trip
              <select value={tripId} onChange={(event) => setTripId(event.target.value)}>
                {trips.map((item) => <option value={item._id} key={item._id}>{item.title} — {item.destination}</option>)}
              </select>
            </label>

            <section className="budget-overview">
              <article className="budget-summary-card">
                <span>TRIP BUDGET</span>
                <h2>₹{Number(trip?.budget || 0).toLocaleString("en-IN")}</h2>
                <p>{trip?.title}</p>
              </article>
              <article className="budget-summary-card">
                <span>RECORDED EXPENSES</span>
                <h2>₹{spent.toLocaleString("en-IN")}</h2>
                <p>{trip?.expenses?.length || 0} expense entries</p>
              </article>
              <article className={`budget-summary-card ${remaining < 0 ? "budget-danger" : "budget-success"}`}>
                <span>{remaining < 0 ? "OVER BUDGET" : "BUDGET REMAINING"}</span>
                <h2>₹{Math.abs(remaining).toLocaleString("en-IN")}</h2>
                <p>{remaining < 0 ? "Reduce or adjust your budget" : "Based on recorded expenses"}</p>
              </article>
            </section>

            <section className="budget-progress-card">
              <div className="budget-progress-heading">
                <h2>Budget used</h2>
                <strong>{usagePercent.toFixed(0)}%</strong>
              </div>
              <div className="budget-progress-track">
                <div className="budget-progress-fill" style={{ width: `${usagePercent}%` }} />
              </div>
              <p>{trip?.budget ? "Provider listing estimates are shown in your trip planner; record actual spending here." : "Set a trip budget in the trip planner to track your remaining budget."}</p>
            </section>

            <div className="budget-main-grid">
              <section className="budget-form-card">
                <h2>Add an expense</h2>
                <p>Keep a record of what you spend during the trip.</p>
                <form onSubmit={addExpense}>
                  <div className="form-group">
                    <label htmlFor="expense-title">Expense description</label>
                    <input id="expense-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required maxLength="120" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="expense-category">Category</label>
                    <select id="expense-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                      <option value="transport">Transport</option>
                      <option value="accommodation">Accommodation</option>
                      <option value="food">Food</option>
                      <option value="activities">Activities</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="expense-amount">Amount (₹)</label>
                    <input id="expense-amount" type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="expense-date">Date</label>
                    <input id="expense-date" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                  </div>
                  <button className="budget-add-btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Add expense"}</button>
                </form>
              </section>

              <section className="budget-breakdown-card">
                <h2>Expense history</h2>
                <p>Costs recorded for {trip?.destination}.</p>
                {!trip?.expenses?.length ? (
                  <div className="budget-empty">
                    <span>₹</span>
                    <h3>No expenses recorded</h3>
                    <p>Add your first expense to start tracking.</p>
                  </div>
                ) : (
                  <div className="expense-list">
                    {trip.expenses.map((expense) => (
                      <article className="expense-row" key={expense._id}>
                        <div>
                          <strong>{expense.title}</strong>
                          <small>{expense.category} · {new Date(expense.date).toLocaleDateString()}</small>
                        </div>
                        <strong>₹{Number(expense.amount).toLocaleString("en-IN")}</strong>
                        <button type="button" onClick={() => removeExpense(expense._id)} aria-label={`Delete ${expense.title}`}>×</button>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default BudgetCalculator;
