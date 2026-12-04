import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { apiRequest, queryString } from "../../lib/api";
import BookingDialog from "../../components/BookingDialog";
import MapView from "../../components/MapView";
import ServiceCard from "../../components/ServiceCard";

const categories = [
  ["all", "All services"],
  ["accommodation", "Stays"],
  ["activity", "Activities"],
  ["transport", "Transport"],
  ["guide", "Guides"],
  ["food", "Food"],
];

function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedService, setSelectedService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMap, setShowMap] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest(`/services${queryString({ search: searchParams.get("search"), category })}`)
      .then((data) => {
        if (active) setServices(data.services);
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
  }, [searchParams, category]);

  const submitSearch = (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const next = new URLSearchParams(searchParams);
    if (search.trim()) next.set("search", search.trim());
    else next.delete("search");
    setSearchParams(next);
  };

  const requestBooking = (service) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (user.role !== "traveller") {
      navigate("/provider/dashboard");
      return;
    }
    setSelectedService(service);
  };

  return (
    <main className="explore-page">
      <section className="explore-hero">
        <div className="explore-container">
          <span className="explore-label">PROVIDER-POWERED TRAVEL</span>
          <h1>Discover what’s actually available.</h1>
          <p>Explore stays, activities and local services listed by TravelMate providers.</p>
          <form className="explore-search-form" onSubmit={submitSearch}>
            <input
              className="explore-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search a destination or service"
              aria-label="Search services and destinations"
            />
            <button type="submit" className="tm-button tm-button-primary">Search</button>
          </form>
        </div>
      </section>

      <section className="explore-container explore-content">
        <div className="explore-heading">
          <div>
            <h2>Services from local providers</h2>
            <p>Destinations appear here only when providers have active listings.</p>
          </div>
          <button className="text-button" type="button" onClick={() => setShowMap((value) => !value)}>
            {showMap ? "Hide map" : "Show provider map"}
          </button>
        </div>

        <div className="explore-filters" aria-label="Filter by service type">
          {categories.map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={category === value ? "active" : ""}
              onClick={() => {
                setLoading(true);
                setError("");
                setCategory(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {showMap && (
          <MapView
            markers={services}
            height={400}
            className="explore-map"
          />
        )}

        {loading && <p className="page-status">Loading provider listings…</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {!loading && !error && services.length === 0 && (
          <div className="explore-empty">
            <h3>No matching provider listings yet</h3>
            <p>Try a different search, or check back as providers add services.</p>
            <Link to="/register">Become a provider <span aria-hidden="true">→</span></Link>
          </div>
        )}
        {!loading && !error && services.length > 0 && (
          <div className="accommodation-grid service-grid">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                actionLabel="Request booking"
                onAction={requestBooking}
              />
            ))}
          </div>
        )}
      </section>

      {selectedService && (
        <BookingDialog
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onBooked={() => {
            setSelectedService(null);
            navigate("/traveller/dashboard");
          }}
        />
      )}
    </main>
  );
}

export default Explore;
