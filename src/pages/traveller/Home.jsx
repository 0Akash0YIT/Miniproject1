import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="home-navbar">
      <div className="home-nav-inner">

        <Link to="/" className="home-logo">
          ✈ Travel<span>Mate</span>
        </Link>

        <nav className="home-nav-links">
          <a href="#home">Home</a>
          <a href="#destinations">Destinations</a>
          <a href="#features">Features</a>
          <a href="#providers">Providers</a>
        </nav>

        <div className="home-nav-actions">
          <Link to="/login" className="nav-login">
            Login
          </Link>

          <Link to="/register" className="nav-register">
            Get Started
          </Link>
        </div>

      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="home-hero" id="home">

      <div className="hero-inner">

        <div className="hero-text">

          <span className="hero-badge">
            Discover. Plan. Experience.
          </span>

          <h1>
            Your Journey.
            <br />
            <span>Your Way.</span>
          </h1>

          <p>
            Discover amazing destinations, plan personalised trips,
            connect with local providers and experience travel
            with better information.
          </p>

          <div className="hero-buttons">

            <Link to="/register" className="hero-primary-btn">
              Start Exploring →
            </Link>

            <a href="#destinations" className="hero-secondary-btn">
              Explore Destinations
            </a>

          </div>

          <div className="hero-trust">
            <span>✓ Discover destinations</span>
            <span>✓ Plan your budget</span>
            <span>✓ Connect locally</span>
          </div>

        </div>

      </div>

    </section>
  );
}

function SearchSection() {
  const handleSearch = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const destination = formData.get("destination").trim();

    if (!destination) {
      return;
    }

    window.location.href =
      `/destinations?search=${encodeURIComponent(destination)}`;
  };

  return (
    <section className="home-search-section">

      <div className="home-search-card">

        <div className="search-heading">
          <h2>Where do you want to go?</h2>

          <p>
            Start planning your next adventure.
          </p>
        </div>

        <form className="destination-search" onSubmit={handleSearch}>

          <input
            type="text"
            name="destination"
            placeholder="Search destinations..."
            aria-label="Search destinations"
            required
          />

          <button type="submit">
            Search Destinations
          </button>

        </form>

      </div>

    </section>
  );
}

const destinations = [
  {
    name: "Coorg",
    category: "Nature & Hills",
    description:
      "Explore coffee plantations, misty mountains and peaceful landscapes.",
    image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800",
  },
  {
    name: "Goa",
    category: "Beaches",
    description:
      "Discover beautiful beaches, local culture and coastal experiences.",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800",
  },
  {
    name: "Mysuru",
    category: "Culture & Heritage",
    description:
      "Experience historic architecture, local food and cultural attractions.",
    image:
      "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=800",
  },
];

function Destinations() {
  return (
    <section
      className="home-destinations section-padding"
      id="destinations"
    >

      <div className="container">

        <div className="section-top">

          <div>
            <span className="section-label">
              Explore Places
            </span>

            <h2>Popular Destinations</h2>

            <p>
              Find places worth exploring.
            </p>
          </div>

          <Link to="/register" className="view-all">
            Explore More →
          </Link>

        </div>

        <div className="destination-grid">

          {destinations.map((destination) => (

            <article
              className="destination-card"
              key={destination.name}
            >

              <img
                src={destination.image}
                alt={destination.name}
                className="destination-image"
                loading="lazy"
              />

              <div className="destination-info">

                <span className="destination-category">
                  {destination.category}
                </span>

                <h3>{destination.name}</h3>

                <p>{destination.description}</p>

                <Link to="/register">
                  Explore Destination →
                </Link>

              </div>

            </article>

          ))}

        </div>

      </div>

    </section>
  );
}

const features = [
  {
    icon: "🌍",
    title: "Discover Destinations",
    description:
      "Explore destinations and find useful information before travelling.",
  },
  {
    icon: "🗺️",
    title: "Plan Your Journey",
    description:
      "Create personalised itineraries based on your travel preferences.",
  },
  {
    icon: "💰",
    title: "Manage Your Budget",
    description:
      "Estimate trip expenses and keep track of your travel spending.",
  },
  {
    icon: "🏡",
    title: "Local Experiences",
    description:
      "Discover accommodations, local providers and community insights.",
  },
];

function Features() {
  return (
    <section
      className="home-features section-padding"
      id="features"
    >

      <div className="container">

        <div className="features-heading">

          <span className="section-label">
            Why TravelMate?
          </span>

          <h2>Everything You Need for Better Travel</h2>

          <p>
            Plan smarter, discover better and make informed
            travel decisions with useful information in one place.
          </p>

        </div>

        <div className="features-grid">

          {features.map((feature) => (

            <article
              className="feature-card"
              key={feature.title}
            >

              <div className="feature-icon">
                {feature.icon}
              </div>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>

            </article>

          ))}

        </div>

      </div>

    </section>
  );
}

function ProviderSection() {
  return (
    <section
      className="provider-banner"
      id="providers"
    >

      <div className="container provider-banner-inner">

        <div>

          <h2>Are You a Travel Service Provider?</h2>

          <p>
            List your accommodation, showcase your services
            and connect with travellers looking for local experiences.
          </p>

        </div>

        <Link
          to="/register"
          className="provider-banner-btn"
        >
          Join as a Provider →
        </Link>

      </div>

    </section>
  );
}

function Footer() {
  return (
    <footer className="home-footer">

      <div className="container">

        <div className="footer-content">

          <div className="footer-brand">

            <h2>✈ TravelMate</h2>

            <p>
              Your travel companion for discovering destinations,
              planning journeys and connecting with local experiences.
            </p>

          </div>

          <div className="footer-links">

            <div>
              <h3>Explore</h3>
              <a href="#home">Home</a>
              <a href="#destinations">Destinations</a>
              <a href="#features">Features</a>
            </div>

            <div>
              <h3>Account</h3>
              <Link to="/login">Login</Link>
              <Link to="/register">Create Account</Link>
            </div>

            <div>
              <h3>Community</h3>
              <a href="#providers">Providers</a>
              <a href="#features">Travel Features</a>
            </div>

          </div>

        </div>

        <div className="footer-bottom">
          © {new Date().getFullYear()} TravelMate. All rights reserved.
        </div>

      </div>

    </footer>
  );
}

function Home() {
  return (
    <div className="app">

      <Navbar />

      <main>
        <Hero />
        <SearchSection />
        <Destinations />
        <Features />
        <ProviderSection />
      </main>

      <Footer />

    </div>
  );
}

export default Home;