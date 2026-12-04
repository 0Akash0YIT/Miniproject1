import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { apiRequest } from "../../lib/api";

const features = [
  {
    number: "01",
    icon: "⌖",
    title: "Discover places",
    description:
      "Explore destinations and find useful information before you decide where to go.",
  },
  {
    number: "02",
    icon: "▤",
    title: "Build your trip",
    description:
      "Organise your itinerary, travel dates and trip details in one place.",
  },
  {
    number: "03",
    icon: "₹",
    title: "Stay on budget",
    description:
      "Estimate costs and keep track of your travel expenses as you go.",
  },
  {
    number: "04",
    icon: "⌂",
    title: "Find local stays",
    description:
      "Explore accommodation and connect with local travel service providers.",
  },
];

function Home() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [destination, setDestination] = useState("");
  const [destinations, setDestinations] = useState([]);
  const [destinationsLoading, setDestinationsLoading] = useState(true);
  const [destinationsError, setDestinationsError] = useState("");

  const isProvider = user?.role === "provider";

  useEffect(() => {
    let active = true;
    apiRequest("/destinations")
      .then((data) => {
        if (active) setDestinations(data.destinations);
      })
      .catch((error) => {
        if (active) setDestinationsError(error.message);
      })
      .finally(() => {
        if (active) setDestinationsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = destination.trim();

    if (!query) {
      navigate("/explore");
      return;
    }

    navigate(`/explore?search=${encodeURIComponent(query)}`);
  };

  return (
    <div className="tm-home">
      <main>
        <section className="tm-hero">
          <div className="tm-hero-image" />
          <div className="tm-container tm-hero-content">
            <span className="tm-eyebrow tm-hero-eyebrow">
              {isProvider
                ? "YOUR BUSINESS, MORE DISCOVERABLE"
                : "MAKE EVERY JOURNEY COUNT"}
            </span>

            <h1>
              {isProvider ? (
                <>
                  Bring your travel
                  <br />
                  business <em>to life.</em>
                </>
              ) : (
                <>
                  The world is
                  <br />
                  <em>yours to explore.</em>
                </>
              )}
            </h1>

            <p className="tm-hero-copy">
              {isProvider
                ? `Welcome back, ${user?.fullName || "provider"}. Manage your listings and connect with travellers looking for local experiences.`
                : "Discover places, shape your itinerary and plan your travel budget. Everything you need to plan a better trip, in one place."}
            </p>

            <div className="tm-hero-actions">
              {isProvider ? (
                <Link className="tm-button tm-button-primary" to="/provider/dashboard">
                  Go to provider dashboard <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <Link
                  className="tm-button tm-button-primary"
                  to={isAuthenticated ? "/traveller/dashboard" : "/register"}
                >
                  {isAuthenticated ? "Open my dashboard" : "Start planning"} <span aria-hidden="true">→</span>
                </Link>
              )}

              <a className="tm-button tm-button-ghost" href="#destinations">
                Browse destinations
              </a>
            </div>

            {!isProvider && (
              <div className="tm-hero-note">
                <span>✦</span> Discover · Plan · Travel with confidence
              </div>
            )}
          </div>

          {!isProvider && (
            <div className="tm-search-wrap">
              <form className="tm-search-card" onSubmit={handleSearch}>
                <label htmlFor="tm-destination-search">
                  <span className="tm-search-icon">⌕</span>
                  <span>
                    <strong>Where to next?</strong>
                    <small>Search a destination</small>
                  </span>
                </label>
                <input
                  id="tm-destination-search"
                  type="search"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  placeholder="Try Goa, Coorg, Mysuru..."
                />
                <button className="tm-button tm-button-primary" type="submit">
                  Search places <span aria-hidden="true">→</span>
                </button>
              </form>
            </div>
          )}
        </section>

        <section className="tm-section tm-destinations" id="destinations">
          <div className="tm-container">
            <div className="tm-section-heading">
              <div>
                <span className="tm-eyebrow">A LITTLE INSPIRATION</span>
                <h2>Places worth the journey.</h2>
                <p>Start with a place that matches the kind of trip you have in mind.</p>
              </div>
              <Link className="tm-text-link" to="/explore">
                Explore all places <span aria-hidden="true">→</span>
              </Link>
            </div>

            {destinationsError ? (
              <p className="form-error" role="alert">{destinationsError}</p>
            ) : destinationsLoading ? (
              <p className="page-status">Finding destinations with active provider listings…</p>
            ) : destinations.length === 0 ? (
              <div className="explore-empty">
                <h3>Provider destinations are coming soon</h3>
                <p>TravelMate only features places where providers have listed real services.</p>
                {!isProvider && <Link to="/register">List a service as a provider →</Link>}
              </div>
            ) : (
              <div className="tm-destination-grid">
                {destinations.map((place, index) => (
                <article className={`tm-destination-card tm-destination-card-${index + 1}`} key={place._id}>
                  <Link to={`/explore?search=${encodeURIComponent(place._id)}`} className="tm-destination-photo-link" aria-label={`Explore ${place._id}`}>
                    {place.imageUrl ? <img src={place.imageUrl} alt={`${place._id} provider listing`} loading="lazy" /> : <span className="tm-destination-placeholder" aria-hidden="true">✦</span>}
                    <span className="tm-photo-tag">{place.serviceCount} provider listing{place.serviceCount === 1 ? "" : "s"}</span>
                  </Link>
                  <div className="tm-destination-details">
                    <div>
                      <span className="tm-destination-region">{place.categories.join(" · ")}</span>
                      <h3>{place._id}</h3>
                      <p>Services from local providers, with prices from ₹{Number(place.lowestPrice).toLocaleString("en-IN")}.</p>
                    </div>
                    <Link to={`/explore?search=${encodeURIComponent(place._id)}`} className="tm-round-link" aria-label={`Explore ${place._id}`}>
                      ↗
                    </Link>
                  </div>
                </article>
              ))}
              </div>
            )}
          </div>
        </section>

        {!isProvider && (
          <section className="tm-section tm-planning">
            <div className="tm-container tm-planning-layout">
              <div className="tm-planning-intro">
                <span className="tm-eyebrow">LESS GUESSWORK, MORE GETAWAY</span>
                <h2>Good trips start with a better plan.</h2>
                <p>
                  Keep the important parts of your journey organised, from the first idea
                  to the final expense.
                </p>
                <Link className="tm-button tm-button-dark" to={isAuthenticated ? "/trip-planner" : "/register"}>
                  Plan your trip <span aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="tm-feature-list">
                {features.map((feature) => (
                  <article className="tm-feature-item" key={feature.number}>
                    <span className="tm-feature-number">{feature.number}</span>
                    <span className="tm-feature-icon" aria-hidden="true">{feature.icon}</span>
                    <div>
                      <h3>{feature.title}</h3>
                      <p>{feature.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="tm-provider-cta">
          <div className="tm-container tm-provider-cta-inner">
            <div>
              <span className="tm-eyebrow">FOR LOCAL TRAVEL BUSINESSES</span>
              <h2>{isProvider ? "Your next customer could be planning a trip now." : "Share what makes your place special."}</h2>
              <p>
                {isProvider
                  ? "Keep your services current and make it easier for travellers to discover what you offer."
                  : "Showcase your accommodation, activities or local services to people planning their next journey."}
              </p>
            </div>
            <Link
              className="tm-button tm-button-light"
              to={isProvider ? "/provider/services" : isAuthenticated ? "/traveller/dashboard" : "/register"}
            >
              {isProvider ? "Manage your services" : isAuthenticated ? "My dashboard" : "Join TravelMate"} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="tm-footer">
        <div className="tm-container tm-footer-main">
          <div className="tm-footer-brand">
            <Link to="/" className="tm-brand"><span className="tm-brand-mark">✈</span> Travel<span>Mate</span></Link>
            <p>Discover places. Plan journeys. Make memories.</p>
          </div>
          <div className="tm-footer-links">
            <div>
              <strong>Explore</strong>
              <a href="#destinations">Destinations</a>
              <Link to="/explore">Explore places</Link>
            </div>
            <div>
              <strong>Your account</strong>
              {isAuthenticated ? (
                <Link to={isProvider ? "/provider/dashboard" : "/traveller/dashboard"}>Dashboard</Link>
              ) : (
                <>
                  <Link to="/login">Log in</Link>
                  <Link to="/register">Create account</Link>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="tm-container tm-footer-bottom">
          <span>© {new Date().getFullYear()} TravelMate</span>
          <span>Made for better journeys.</span>
        </div>
      </footer>
    </div>
  );
}

export default Home;
