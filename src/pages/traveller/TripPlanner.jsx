import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../../lib/api";
import ServiceCard from "../../components/ServiceCard";

const initialForm = (destination) => ({
  title: destination ? `${destination} trip` : "",
  origin: "",
  destination,
  startDate: "",
  endDate: "",
  travellers: 1,
  budget: "",
  preferences: "",
});

function estimateService(service, trip) {
  if (!service) return 0;
  if (service.priceUnit === "per_person") {
    return Number(service.price) * Number(trip.travellers);
  }
  if (service.priceUnit === "per_night") {
    const nights = Math.max(
      1,
      Math.ceil((new Date(trip.endDate) - new Date(trip.startDate)) / 86400000)
    );
    return Number(service.price) * nights;
  }
  return Number(service.price);
}

function TripPlanner() {
  const [searchParams] = useSearchParams();
  const requestedTripId = searchParams.get("tripId");
  const [form, setForm] = useState(() => initialForm(searchParams.get("destination") || ""));
  const [trips, setTrips] = useState([]);
  const [activeTripId, setActiveTripId] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activeTrip = trips.find((trip) => trip._id === activeTripId) || null;

  const loadTrips = async (keepId) => {
    const data = await apiRequest("/trips");
    setTrips(data.trips);
    if (keepId && data.trips.some((trip) => trip._id === keepId)) {
      setActiveTripId(keepId);
    } else if (data.trips.length) {
      setActiveTripId(data.trips[0]._id);
    } else {
      setActiveTripId("");
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest("/trips")
      .then((data) => {
        if (!active) return;
        setTrips(data.trips);
        if (data.trips.length) {
          setActiveTripId(
            data.trips.some((trip) => trip._id === requestedTripId)
              ? requestedTripId
              : data.trips[0]._id
          );
        }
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
  }, [requestedTripId]);

  useEffect(() => {
    if (!activeTrip) {
      return;
    }
    let active = true;
    apiRequest(`/services?destination=${encodeURIComponent(activeTrip.destination)}`)
      .then((data) => {
        if (active) {
          setSuggestions(
            data.services.filter((service) => {
              const startsBeforeTripEnds =
                !service.availableFrom ||
                new Date(service.availableFrom) <= new Date(activeTrip.endDate);
              const endsAfterTripStarts =
                !service.availableTo ||
                new Date(service.availableTo) >= new Date(activeTrip.startDate);
              return (
                Number(service.capacity) >= Number(activeTrip.travellers) &&
                startsBeforeTripEnds &&
                endsAfterTripStarts
              );
            })
          );
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [activeTrip]);

  const itineraryEstimate = useMemo(
    () =>
      activeTrip?.selectedServices?.reduce(
        (total, item) => total + estimateService(item.service, activeTrip),
        0
      ) || 0,
    [activeTrip]
  );

  const submitTrip = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/trips", {
        method: "POST",
        body: {
          ...form,
          travellers: Number(form.travellers),
          budget: Number(form.budget || 0),
          preferences: form.preferences
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        },
      });
      await loadTrips(data.trip._id);
      setNotice("Trip saved. Provider listings for this destination are ready to add.");
      setForm(initialForm(""));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const addService = async (service) => {
    setError("");
    setNotice("");
    try {
      const tripDays = Math.max(
        1,
        Math.ceil((new Date(activeTrip.endDate) - new Date(activeTrip.startDate)) / 86400000) + 1
      );
      const itineraryDate = new Date(activeTrip.startDate);
      itineraryDate.setDate(
        itineraryDate.getDate() +
          Math.min(activeTrip.selectedServices?.length || 0, tripDays - 1)
      );
      const data = await apiRequest(`/trips/${activeTrip._id}/services`, {
        method: "POST",
        body: {
          serviceId: service._id,
          day: itineraryDate.toISOString().slice(0, 10),
        },
      });
      setTrips((current) =>
        current.map((trip) => (trip._id === data.trip._id ? data.trip : trip))
      );
      setNotice(`${service.title} added to your itinerary.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateItineraryDate = async (serviceId, day) => {
    setError("");
    try {
      const data = await apiRequest(
        `/trips/${activeTrip._id}/services/${serviceId}`,
        { method: "PATCH", body: { day } }
      );
      setTrips((current) =>
        current.map((trip) => (trip._id === data.trip._id ? data.trip : trip))
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const removeService = async (serviceId) => {
    try {
      const data = await apiRequest(
        `/trips/${activeTrip._id}/services/${serviceId}`,
        { method: "DELETE" }
      );
      setTrips((current) =>
        current.map((trip) => (trip._id === data.trip._id ? data.trip : trip))
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteTrip = async (tripId) => {
    setError("");
    try {
      await apiRequest(`/trips/${tripId}`, { method: "DELETE" });
      await loadTrips(activeTripId === tripId ? "" : activeTripId);
      setNotice("Trip deleted.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="trip-planner-page">
      <div className="trip-planner-container">
        <header className="trip-planner-header">
          <div>
            <span className="page-label">YOUR TRAVEL WORKSPACE</span>
            <h1>Plan a trip</h1>
            <p>Create a trip, then build its itinerary from real provider listings.</p>
          </div>
          <Link to="/traveller/dashboard">← Dashboard</Link>
        </header>

        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="trip-message" role="status">{notice}</p>}

        <div className="trip-planner-layout">
          <section className="trip-form-card">
            <h2>Start with your trip details</h2>
            <p>Your saved plans are private to your account.</p>
            <form onSubmit={submitTrip}>
              <div className="form-group">
                <label htmlFor="trip-title">Trip name</label>
                <input id="trip-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required maxLength="120" />
              </div>
              <div className="trip-form-row">
                <div className="form-group">
                  <label htmlFor="trip-origin">Starting location</label>
                  <input id="trip-origin" value={form.origin} onChange={(event) => setForm({ ...form, origin: event.target.value })} placeholder="e.g. Bengaluru" />
                </div>
                <div className="form-group">
                  <label htmlFor="trip-destination">Destination</label>
                  <input id="trip-destination" value={form.destination} onChange={(event) => setForm({ ...form, destination: event.target.value })} required placeholder="Choose a provider-supported destination" />
                </div>
              </div>
              <div className="trip-form-row">
                <div className="form-group">
                  <label htmlFor="trip-start">Start date</label>
                  <input id="trip-start" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} required />
                </div>
                <div className="form-group">
                  <label htmlFor="trip-end">End date</label>
                  <input id="trip-end" type="date" min={form.startDate} value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} required />
                </div>
              </div>
              <div className="trip-form-row">
                <div className="form-group">
                  <label htmlFor="trip-travellers">Number of travellers</label>
                  <input id="trip-travellers" type="number" min="1" max="100" value={form.travellers} onChange={(event) => setForm({ ...form, travellers: event.target.value })} required />
                </div>
                <div className="form-group">
                  <label htmlFor="trip-budget">Total budget (₹)</label>
                  <input id="trip-budget" type="number" min="0" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} placeholder="Optional" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="trip-preferences">Preferences (comma separated)</label>
                <input id="trip-preferences" value={form.preferences} onChange={(event) => setForm({ ...form, preferences: event.target.value })} placeholder="Nature, food, culture" />
              </div>
              <button className="trip-submit-btn" type="submit" disabled={busy}>
                {busy ? "Saving trip…" : "Save trip"}
              </button>
            </form>
          </section>

          <section className="saved-trips-section">
            <div className="saved-trips-heading">
              <div>
                <h2>My trips</h2>
                <p>Select a trip to plan its provider-backed itinerary.</p>
              </div>
              <span>{trips.length} saved</span>
            </div>
            {loading ? (
              <p className="page-status">Loading trips…</p>
            ) : trips.length === 0 ? (
              <div className="empty-trips">
                <span>🧳</span>
                <h3>Your next trip starts here</h3>
                <p>Save your trip details to see matching local services.</p>
              </div>
            ) : (
              <div className="saved-trips-list">
                {trips.map((trip) => (
                  <article className={`saved-trip-card ${activeTripId === trip._id ? "selected-trip" : ""}`} key={trip._id}>
                    <button className="trip-select-button" type="button" onClick={() => setActiveTripId(trip._id)}>
                      <span className="saved-trip-type">{trip.travellers} traveller{trip.travellers === 1 ? "" : "s"}</span>
                      <h3>{trip.title}</h3>
                      <p>{trip.origin ? `${trip.origin} → ` : ""}{trip.destination}</p>
                      <p>{new Date(trip.startDate).toLocaleDateString()} – {new Date(trip.endDate).toLocaleDateString()}</p>
                      <strong>Budget: ₹{Number(trip.budget).toLocaleString("en-IN")}</strong>
                    </button>
                    <button className="delete-trip-btn" type="button" onClick={() => deleteTrip(trip._id)} aria-label={`Delete ${trip.title}`}>Delete</button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {activeTrip && (
          <section className="trip-itinerary-section">
            <div className="trip-itinerary-header">
              <div>
                <span className="page-label">PROVIDER MATCHES</span>
                <h2>{activeTrip.destination}: suggested services</h2>
                <p>Listings match the destination you saved. Add the ones you want to your plan.</p>
              </div>
              <Link to={`/explore?search=${encodeURIComponent(activeTrip.destination)}`}>Explore all →</Link>
            </div>
            <div className="trip-estimate">
              <span>Selected provider services estimate</span>
              <strong>₹{itineraryEstimate.toLocaleString("en-IN")}</strong>
            </div>
            {activeTrip.selectedServices?.length > 0 && (
              <div className="itinerary-selected-list">
                {activeTrip.selectedServices.map((item) => (
                  <div className="itinerary-selected-item" key={item.service?._id || item._id}>
                    <span>{item.service?.title || "Unavailable listing"}</span>
                    <input
                      type="date"
                      min={new Date(activeTrip.startDate).toISOString().slice(0, 10)}
                      max={new Date(activeTrip.endDate).toISOString().slice(0, 10)}
                      value={item.day ? new Date(item.day).toISOString().slice(0, 10) : ""}
                      onChange={(event) => updateItineraryDate(item.service?._id, event.target.value)}
                      aria-label={`Schedule ${item.service?.title || "service"}`}
                    />
                    <strong>₹{estimateService(item.service, activeTrip).toLocaleString("en-IN")}</strong>
                    {item.service && <button type="button" onClick={() => removeService(item.service._id)}>Remove</button>}
                  </div>
                ))}
              </div>
            )}
            {suggestions.length === 0 ? (
              <div className="explore-empty">
                <h3>No provider listings in this destination yet</h3>
                <p>TravelMate won’t invent services where providers haven’t listed any.</p>
              </div>
            ) : (
              <div className="accommodation-grid service-grid">
                {suggestions.map((service) => {
                  const alreadyAdded = activeTrip.selectedServices?.some(
                    (item) => item.service?._id === service._id || item.service === service._id
                  );
                  return (
                    <ServiceCard
                      key={service._id}
                      service={service}
                      actionLabel={alreadyAdded ? "Added" : "Add to itinerary"}
                      onAction={alreadyAdded ? undefined : addService}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

export default TripPlanner;
