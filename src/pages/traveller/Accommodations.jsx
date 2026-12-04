import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/useAuth";
import BookingDialog from "../../components/BookingDialog";
import MapView from "../../components/MapView";
import ServiceCard from "../../components/ServiceCard";

function Accommodations() {
  const [listings, setListings] = useState([]);
  const [destination, setDestination] = useState("");
  const [maxPrice, setMaxPrice] = useState(100000);
  const [groupSize, setGroupSize] = useState(1);
  const [showMap, setShowMap] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest("/services?category=accommodation")
      .then((data) => {
        if (active) setListings(data.services);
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

  const results = useMemo(
    () =>
      listings.filter((service) => {
        const matchesDestination = service.destination
          .toLowerCase()
          .includes(destination.trim().toLowerCase());
        return (
          matchesDestination &&
          Number(service.price) <= maxPrice &&
          Number(service.capacity) >= groupSize
        );
      }),
    [listings, destination, maxPrice, groupSize]
  );

  const requestBooking = (service) => {
    if (user?.role === "traveller") setSelectedService(service);
    else navigate(user ? "/provider/dashboard" : "/login");
  };

  return (
    <main className="accommodation-page">
      <section className="accommodation-hero">
        <div className="accommodation-container">
          <span>PROVIDER-LISTED ACCOMMODATION</span>
          <h1>Find a place to stay.</h1>
          <p>Compare real stays shared by local TravelMate providers.</p>
          <input
            type="search"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="Filter by destination"
            aria-label="Filter stays by destination"
          />
        </div>
      </section>

      <section className="accommodation-container accommodation-content">
        <div className="accommodation-heading">
          <div>
            <h2>Available stays</h2>
            <p>{results.length} provider listing{results.length === 1 ? "" : "s"}</p>
          </div>
          <button type="button" className="text-button" onClick={() => setShowMap((value) => !value)}>
            {showMap ? "Hide map" : "Show map"}
          </button>
        </div>

        <div className="accommodation-layout">
          <aside className="accommodation-filters">
            <h3>Refine your search</h3>
            <div className="filter-group">
              <h4>Group size</h4>
              <input
                type="number"
                min="1"
                max="100"
                value={groupSize}
                onChange={(event) => setGroupSize(Math.max(1, Number(event.target.value) || 1))}
                aria-label="Number of guests"
              />
            </div>
            <div className="filter-group">
              <h4>Maximum listed price</h4>
              <strong>₹{Number(maxPrice).toLocaleString("en-IN")}</strong>
              <input
                type="range"
                min="500"
                max="100000"
                step="500"
                value={maxPrice}
                onChange={(event) => setMaxPrice(Number(event.target.value))}
                aria-label="Maximum listed price"
              />
            </div>
            <button
              className="reset-filters-btn"
              type="button"
              onClick={() => {
                setDestination("");
                setMaxPrice(100000);
                setGroupSize(1);
              }}
            >
              Reset filters
            </button>
          </aside>

          <div>
            {showMap && <MapView markers={results} height={360} className="results-map" />}
            {loading && <p className="page-status">Loading available stays…</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            {!loading && !error && results.length === 0 && (
              <div className="accommodation-empty">
                <span>⌂</span>
                <h3>No matching stays yet</h3>
                <p>Providers have not listed accommodation matching these filters.</p>
                <Link to="/explore">Explore all provider services</Link>
              </div>
            )}
            {!loading && !error && results.length > 0 && (
              <div className="accommodation-grid">
                {results.map((service) => (
                  <ServiceCard
                    key={service._id}
                    service={service}
                    actionLabel="Request booking"
                    onAction={requestBooking}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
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

export default Accommodations;
