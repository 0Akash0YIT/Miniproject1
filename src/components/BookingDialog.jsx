import { useState } from "react";
import { apiRequest } from "../lib/api";

function todayAsInput() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function BookingDialog({ service, onClose, onBooked }) {
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiRequest("/bookings", {
        method: "POST",
        body: {
          serviceId: service._id,
          date,
          endDate: service.category === "accommodation" ? endDate : undefined,
          guests: Number(guests),
          message,
        },
      });
      onBooked();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="accommodation-modal-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="accommodation-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close booking dialog">×</button>
        <span className="page-label">BOOKING REQUEST</span>
        <h2 id="booking-title">{service.title}</h2>
        <p>{service.destination} · ₹{Number(service.price).toLocaleString("en-IN")} {service.priceUnit.replace("_", " ")}</p>
        <form className="booking-form" onSubmit={submit}>
          <label>
            {service.category === "accommodation" ? "Check-in date" : "Date"}
            <input type="date" min={todayAsInput()} value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
          {service.category === "accommodation" && (
            <label>
              Check-out date
              <input type="date" min={date || todayAsInput()} value={endDate} onChange={(event) => setEndDate(event.target.value)} required />
            </label>
          )}
          <label>
            Guests
            <input type="number" min="1" max={service.capacity} value={guests} onChange={(event) => setGuests(event.target.value)} required />
          </label>
          <label>
            Message to provider (optional)
            <textarea maxLength="1000" rows="3" value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="tm-button tm-button-primary" type="submit" disabled={busy}>
            {busy ? "Sending request…" : "Send booking request"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default BookingDialog;
