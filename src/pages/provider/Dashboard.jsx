import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { apiRequest } from "../../lib/api";
import AIAssistant from "../../components/AIAssistant";

function ProviderDashboard() {
  const { user } = useAuth();
  const [serviceCount, setServiceCount] = useState(0);
  const [activeServiceCount, setActiveServiceCount] = useState(0);
  const [pendingBookings, setPendingBookings] = useState(0);
  const [bookingCount, setBookingCount] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/services/mine"), apiRequest("/provider/bookings")])
      .then(([serviceData, bookingData]) => {
        if (!active) return;
        setServiceCount(serviceData.services.length);
        setActiveServiceCount(
          serviceData.services.filter((service) => service.status === "active").length
        );
        setBookingCount(bookingData.bookings.length);
        setPendingBookings(
          bookingData.bookings.filter((booking) => booking.status === "pending").length
        );
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const dashboardCards = [
    {
      icon: "🏨",
      title: "My Services",
      description: "View and manage your listed travel services.",
      link: "/provider/services",
      button: "Manage Services",
    },
    {
      icon: "➕",
      title: "Add a Service",
      description: "Create a new accommodation or travel service listing.",
      link: "/provider/add-service",
      button: "Add Service",
    },
    {
      icon: "📅",
      title: "Bookings",
      description: "View and manage booking requests from travellers.",
      link: "/provider/bookings",
      button: "View Bookings",
    },
    {
      icon: "👤",
      title: "Business Profile",
      description: "Manage your business information and contact details.",
      link: "/provider/profile",
      button: "Edit Profile",
    },
  ];

  return (
    <main className="provider-dashboard">
      <div className="provider-dashboard-container">

        <section className="provider-welcome">
          <div>
            <span className="provider-dashboard-label">
              PROVIDER CONTROL PANEL
            </span>

            <h1>
              Welcome, {user?.fullName || "Provider"}!
            </h1>

            <p>
              Manage your travel business, showcase your services
              and connect with travellers.
            </p>
          </div>

          <div className="provider-welcome-icon">
            🏢
          </div>
        </section>

        <section className="provider-stats">

          <div className="provider-stat-card">
            <span>📦</span>
            <div>
              <p>Total Services</p>
              <h2>{serviceCount}</h2>
            </div>
          </div>

          <div className="provider-stat-card">
            <span>📅</span>
            <div>
              <p>Booking Requests</p>
              <h2>{pendingBookings}</h2>
            </div>
          </div>

          <div className="provider-stat-card">
            <span>⭐</span>
            <div>
              <p>Average Rating</p>
              <h2>{activeServiceCount}</h2>
            </div>
          </div>

          <div className="provider-stat-card">
            <span>👥</span>
            <div>
              <p>Total Booking Requests</p>
              <h2>{bookingCount}</h2>
            </div>
          </div>

        </section>

        {loadError && <p className="form-error" role="alert">{loadError}</p>}

        <AIAssistant
          endpoint="/ai/provider-assistant"
          title="Your business assistant"
          description="Ask about your own listings and booking requests."
          placeholder="Ask about your services or bookings…"
        />

        <section className="provider-dashboard-section">

          <div className="provider-section-heading">
            <div>
              <h2>Business Management</h2>
              <p>Access your provider tools.</p>
            </div>
          </div>

          <div className="provider-dashboard-grid">

            {dashboardCards.map((card) => (
              <Link
                to={card.link}
                className="provider-dashboard-card"
                key={card.title}
              >
                <span className="provider-card-icon">
                  {card.icon}
                </span>

                <h3>{card.title}</h3>

                <p>{card.description}</p>

                <span className="provider-card-link">
                  {card.button} →
                </span>
              </Link>
            ))}

          </div>

        </section>

        <section className="provider-getting-started">

          <div>
            <span>🚀</span>
          </div>

          <div>
            <h2>Get Your Business Started</h2>

            <p>
              Start by creating your first service listing.
              Add your property details, pricing, facilities
              and availability to reach potential travellers.
            </p>

            <Link to="/provider/add-service">
              Create Your First Listing →
            </Link>
          </div>

        </section>

      </div>
    </main>
  );
}

export default ProviderDashboard;