import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { apiRequest } from "../../lib/api";
import AIAssistant from "../../components/AIAssistant";

function TravellerDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/trips"), apiRequest("/bookings/mine")])
      .then(([tripData, bookingData]) => {
        if (!active) return;
        setTrips(tripData.trips);
        setBookings(bookingData.bookings);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelBooking = async (bookingId) => {
    setError("");
    try {
      const data = await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: "PATCH",
      });
      setBookings((current) =>
        current.map((booking) =>
          booking._id === bookingId ? data.booking : booking
        )
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">

        <div className="dashboard-welcome">
          <span className="dashboard-label">TRAVELLER DASHBOARD</span>

          <h1>
            Welcome, {user?.fullName || "Traveller"}!
          </h1>

          <p>
            Your next adventure starts here. Discover destinations
            and plan your next journey.
          </p>
        </div>

        <div className="dashboard-grid">

          <Link to="/explore" className="dashboard-card">
            <span>🌍</span>
            <h3>Explore Destinations</h3>
            <p>Discover places worth visiting.</p>
          </Link>

          <Link to="/trip-planner" className="dashboard-card">
            <span>🧳</span>
            <h3>Plan a Trip</h3>
            <p>Create and organize your travel plans.</p>
          </Link>

          <Link to="/budget-calculator" className="dashboard-card">
            <span>💰</span>
            <h3>Budget Calculator</h3>
            <p>Estimate and manage your travel expenses.</p>
          </Link>

          <Link to="/accommodations" className="dashboard-card">
            <span>🏨</span>
            <h3>Find Accommodation</h3>
            <p>Explore places to stay during your journey.</p>
          </Link>

        </div>

        <AIAssistant
          endpoint="/ai/traveller-companion"
          title="Your travel companion"
          description="Get trip-planning help grounded in your saved trips and active provider listings."
          placeholder="Ask about planning your trip…"
        />

        {error && <p className="form-error" role="alert">{error}</p>}

        <section className="traveller-dashboard-section">
          <div className="traveller-section-heading">
            <div>
              <h2>Your saved trips</h2>
              <p>{trips.length} trip{trips.length === 1 ? "" : "s"} saved to your account.</p>
            </div>
            <Link to="/trip-planner">Plan another trip →</Link>
          </div>
          {trips.length === 0 ? (
            <div className="dashboard-empty">
              <p>You haven’t saved a trip yet.</p>
              <Link to="/trip-planner">Start planning</Link>
            </div>
          ) : (
            <div className="traveller-trip-list">
              {trips.map((trip) => (
                <article className="traveller-trip-row" key={trip._id}>
                  <div>
                    <strong>{trip.title}</strong>
                    <span>{trip.destination} · {new Date(trip.startDate).toLocaleDateString()} – {new Date(trip.endDate).toLocaleDateString()}</span>
                  </div>
                  <Link to={`/trip-planner?tripId=${trip._id}`}>Open itinerary</Link>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="traveller-dashboard-section">
          <div className="traveller-section-heading">
            <div>
              <h2>Booking requests</h2>
              <p>Track responses from providers.</p>
            </div>
            <Link to="/accommodations">Find a stay →</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="dashboard-empty"><p>No booking requests yet.</p></div>
          ) : (
            <div className="traveller-trip-list">
              {bookings.map((booking) => (
                <article className="traveller-trip-row" key={booking._id}>
                  <div>
                    <strong>{booking.service?.title || "Service listing"}</strong>
                    <span>{booking.service?.destination} · {new Date(booking.date).toLocaleDateString()} · {booking.status}</span>
                  </div>
                  <div className="traveller-booking-actions">
                    <span>₹{Number(booking.totalPrice).toLocaleString("en-IN")}</span>
                    {booking.status === "pending" && <button type="button" onClick={() => cancelBooking(booking._id)}>Cancel request</button>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}

export default TravellerDashboard;