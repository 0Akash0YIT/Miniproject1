import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/api";

function MyServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadServices = async () => {
    const data = await apiRequest("/services/mine");
    setServices(data.services);
  };

  useEffect(() => {
    let active = true;
    apiRequest("/services/mine")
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
  }, []);

  const deactivate = async (service) => {
    setError("");
    try {
      await apiRequest(`/services/${service._id}`, { method: "DELETE" });
      await loadServices();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const activeCount = services.filter((service) => service.status === "active").length;
  const categories = new Set(services.map((service) => service.category)).size;

  return (
    <main className="my-services-page">
      <div className="my-services-container">
        <header className="my-services-header">
          <div>
            <span className="page-label">PROVIDER INVENTORY</span>
            <h1>My services</h1>
            <p>Keep your listings and availability up to date.</p>
          </div>
          <Link className="my-services-add-btn" to="/provider/add-service">+ Add a listing</Link>
        </header>
        {error && <p className="form-error" role="alert">{error}</p>}
        <section className="my-services-summary">
          <article className="my-services-summary-card"><span>All listings</span><h2>{services.length}</h2></article>
          <article className="my-services-summary-card"><span>Active listings</span><h2>{activeCount}</h2></article>
          <article className="my-services-summary-card"><span>Service categories</span><h2>{categories}</h2></article>
        </section>
        {loading ? (
          <p className="page-status">Loading your listings…</p>
        ) : services.length === 0 ? (
          <section className="my-services-empty">
            <div className="my-services-empty-icon">⌂</div>
            <h2>Your provider inventory starts here</h2>
            <p>Add your first accommodation, activity, transport or local service. Travellers will discover it in destinations you actually serve.</p>
            <Link className="my-services-empty-btn" to="/provider/add-service">Create your first listing</Link>
          </section>
        ) : (
          <section className="my-services-list">
            {services.map((service) => (
              <article className="my-service-card" key={service._id}>
                <div className="service-listing-heading">
                  <div>
                    <span className={`service-status-badge ${service.status}`}>{service.status}</span>
                    <h2>{service.title}</h2>
                    <p>{service.category} · {service.destination}</p>
                  </div>
                  <strong>₹{Number(service.price).toLocaleString("en-IN")} <small>{service.priceUnit.replace("_", " ")}</small></strong>
                </div>
                <p className="service-listing-description">{service.description}</p>
                <div className="service-listing-actions">
                  <Link to={`/provider/add-service/${service._id}`}>Edit listing</Link>
                  {service.status === "active" && (
                    <button type="button" onClick={() => deactivate(service)}>Remove from discovery</button>
                  )}
                  {service.status === "inactive" && <span>Inactive listings are hidden from travellers.</span>}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

export default MyServices;
