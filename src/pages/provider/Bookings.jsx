import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api";

const filters = ["all", "pending", "accepted", "rejected", "cancelled"];

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = async () => {
    const data = await apiRequest("/provider/bookings");
    setBookings(data.bookings);
  };

  useEffect(() => {
    let active = true;
    apiRequest("/provider/bookings")
      .then((data) => {
        if (active) setBookings(data.bookings);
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

  const filtered = useMemo(
    () => bookings.filter((booking) => filter === "all" || booking.status === filter),
    [bookings, filter]
  );
  const pendingCount = bookings.filter((booking) => booking.status === "pending").length;

  const updateStatus = async (booking, status) => {
    setError("");
    try {
      await apiRequest(`/bookings/${booking._id}/status`, {
        method: "PATCH",
        body: { status },
      });
      await loadBookings();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="provider-bookings-page">
      <div className="provider-bookings-container">
        <header className="provider-bookings-header">
          <span className="provider-bookings-label">BOOKING MANAGEMENT</span>
          <h1>Booking requests</h1>
          <p>Review and respond to travellers who want to book your services.</p>
        </header>
        {error && <p className="form-error" role="alert">{error}</p>}
        <section className="provider-bookings-stats">
          <article className="provider-booking-stat"><span>Total requests</span><h2>{bookings.length}</h2></article>
          <article className="provider-booking-stat"><span>Awaiting response</span><h2>{pendingCount}</h2></article>
          <article className="provider-booking-stat"><span>Accepted</span><h2>{bookings.filter((item) => item.status === "accepted").length}</h2></article>
          <article className="provider-booking-stat"><span>Rejected or cancelled</span><h2>{bookings.filter((item) => ["rejected", "cancelled"].includes(item.status)).length}</h2></article>
        </section>
        <section className="provider-bookings-section">
          <div className="provider-bookings-toolbar">
            <div><h2>Requests</h2><p>Booking requests are stored in TravelMate; no payment is collected.</p></div>
            <div className="provider-booking-filters">
              {filters.map((item) => (
                <button type="button" className={filter === item ? "active" : ""} key={item} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)}</button>
              ))}
            </div>
          </div>
          {loading ? <p className="page-status">Loading requests…</p> : filtered.length === 0 ? (
            <div className="provider-bookings-empty">
              <div className="provider-bookings-empty-icon">▤</div>
              <h3>No {filter === "all" ? "" : `${filter} `}booking requests</h3>
              <p>When travellers request one of your active services, the request will appear here.</p>
            </div>
          ) : (
            <div className="booking-list">
              {filtered.map((booking) => (
                <article className="booking-row" key={booking._id}>
                  <div className="booking-primary">
                    <div className="booking-title-row">
                      <h3>{booking.service?.title || "Service listing"}</h3>
                      <span className={`service-status-badge ${booking.status}`}>{booking.status}</span>
                    </div>
                    <p>{booking.traveller?.fullName} · {booking.traveller?.email}</p>
                    <p>{new Date(booking.date).toLocaleDateString()} · {booking.guests} guest{booking.guests === 1 ? "" : "s"}</p>
                    {booking.message && <blockquote>{booking.message}</blockquote>}
                  </div>
                  <div className="booking-total">
                    <strong>₹{Number(booking.totalPrice).toLocaleString("en-IN")}</strong>
                    <small>estimated</small>
                  </div>
                  {booking.status === "pending" && (
                    <div className="booking-actions">
                      <button type="button" onClick={() => updateStatus(booking, "accepted")}>Accept</button>
                      <button type="button" onClick={() => updateStatus(booking, "rejected")}>Reject</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Bookings;
