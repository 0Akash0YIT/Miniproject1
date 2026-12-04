import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../../lib/api";
import MediaUpload from "../../components/MediaUpload";

const blankForm = {
  title: "",
  category: "accommodation",
  destination: "",
  address: "",
  locationLink: "",
  description: "",
  price: "",
  priceUnit: "per_night",
  capacity: 1,
  facilities: "",
  imageUrl: "",
  availableFrom: "",
  availableTo: "",
  status: "active",
};

function AddService() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankForm);
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    apiRequest("/services/mine")
      .then((data) => {
        const service = data.services.find((item) => item._id === id);
        if (!service) throw new Error("That listing was not found in your provider account.");
        if (active) {
          setForm({
            ...blankForm,
            ...service,
            price: String(service.price),
            capacity: String(service.capacity),
            facilities: service.facilities.join(", "),
            locationLink: service.locationLink ?? "",
          });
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
  }, [id]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const generateDescription = async () => {
    setGeneratingDescription(true);
    setError("");
    try {
      const data = await apiRequest("/ai/listing-description", {
        method: "POST",
        body: {
          title: form.title,
          category: form.category,
          destination: form.destination,
          address: form.address,
          price: Number(form.price),
          priceUnit: form.priceUnit,
          capacity: Number(form.capacity),
          facilities: form.facilities
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        },
      });
      update("description", data.description);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGeneratingDescription(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...form,
      price: Number(form.price),
      capacity: Number(form.capacity),
      facilities: form.facilities
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      locationLink: form.locationLink.trim(),
      availableFrom: form.availableFrom || undefined,
      availableTo: form.availableTo || undefined,
    };
    try {
      await apiRequest(id ? `/services/${id}` : "/services", {
        method: id ? "PUT" : "POST",
        body: payload,
      });
      navigate("/provider/services");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="add-service-page">
      <div className="add-service-container">
        <Link className="add-service-back" to="/provider/services">← Back to my services</Link>
        <header className="add-service-heading">
          <span className="page-label">PROVIDER LISTING</span>
          <h1>{id ? "Edit your listing" : "Add a service"}</h1>
          <p>Accurate prices, capacity and location help travellers plan with confidence.</p>
        </header>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <p className="page-status">Loading listing…</p> : (
          <form className="add-service-form" onSubmit={save}>
            <section className="add-service-section">
              <h2>Service details</h2>
              <div className="add-service-form-grid">
                <div className="add-service-field">
                  <label htmlFor="service-title">Listing title</label>
                  <input id="service-title" value={form.title} onChange={(event) => update("title", event.target.value)} maxLength="120" required />
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-category">Category</label>
                  <select id="service-category" value={form.category} onChange={(event) => update("category", event.target.value)}>
                    <option value="accommodation">Accommodation</option>
                    <option value="activity">Activity</option>
                    <option value="transport">Transport</option>
                    <option value="guide">Local guide</option>
                    <option value="food">Food experience</option>
                    <option value="other">Other service</option>
                  </select>
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-destination">Destination</label>
                  <input id="service-destination" value={form.destination} onChange={(event) => update("destination", event.target.value)} maxLength="120" required placeholder="e.g. Coorg" />
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-address">Address or area</label>
                  <input id="service-address" value={form.address} onChange={(event) => update("address", event.target.value)} maxLength="200" placeholder="Locality, town or landmark" />
                </div>
              </div>
              <div className="add-service-field">
                <label htmlFor="service-description">Description</label>
                <textarea id="service-description" value={form.description} onChange={(event) => update("description", event.target.value)} maxLength="3000" required />
                <button
                  type="button"
                  className="ai-draft-button"
                  onClick={generateDescription}
                  disabled={generatingDescription || !form.title.trim() || !form.destination.trim()}
                >
                  {generatingDescription ? "Drafting description…" : "Draft with AI"}
                </button>
              </div>
            </section>

            <section className="add-service-section">
              <h2>Price and availability</h2>
              <div className="add-service-form-grid">
                <div className="add-service-field">
                  <label htmlFor="service-price">Price (₹)</label>
                  <input id="service-price" type="number" min="0" step="0.01" value={form.price} onChange={(event) => update("price", event.target.value)} required />
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-price-unit">Price applies</label>
                  <select id="service-price-unit" value={form.priceUnit} onChange={(event) => update("priceUnit", event.target.value)}>
                    <option value="per_person">Per person</option>
                    <option value="per_night">Per night</option>
                    <option value="per_trip">Per trip</option>
                    <option value="per_service">Per service</option>
                  </select>
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-capacity">Maximum guests</label>
                  <input id="service-capacity" type="number" min="1" value={form.capacity} onChange={(event) => update("capacity", event.target.value)} required />
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-status">Listing status</label>
                  <select id="service-status" value={form.status} onChange={(event) => update("status", event.target.value)}>
                    <option value="active">Available to travellers</option>
                    <option value="inactive">Hidden from discovery</option>
                  </select>
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-available-from">Available from (optional)</label>
                  <input id="service-available-from" type="date" value={form.availableFrom ? String(form.availableFrom).slice(0, 10) : ""} onChange={(event) => update("availableFrom", event.target.value)} />
                </div>
                <div className="add-service-field">
                  <label htmlFor="service-available-to">Available until (optional)</label>
                  <input id="service-available-to" type="date" min={form.availableFrom ? String(form.availableFrom).slice(0, 10) : undefined} value={form.availableTo ? String(form.availableTo).slice(0, 10) : ""} onChange={(event) => update("availableTo", event.target.value)} />
                </div>
              </div>
              <div className="add-service-field">
                <label htmlFor="service-facilities">Facilities or features</label>
                <input id="service-facilities" value={form.facilities} onChange={(event) => update("facilities", event.target.value)} placeholder="Wi-Fi, breakfast, parking (comma separated)" />
              </div>
              <div className="add-service-field">
                <label>Photo (optional)</label>
                <MediaUpload value={form.imageUrl} onChange={(value) => update("imageUrl", value)} />
                <label htmlFor="service-image-url">Or use a public photo URL</label>
                <input id="service-image-url" type="url" value={form.imageUrl.startsWith("/uploads/") ? "" : form.imageUrl} onChange={(event) => update("imageUrl", event.target.value)} placeholder="https://…" />
              </div>
            </section>

            <section className="add-service-section">
              <h2>Service location</h2>
              <p className="map-instructions">In Google Maps or another supported map, open your service location and copy its link. Paste the link below; TravelMate will find the place and add it to the traveller map. Google Maps short share links are supported.</p>
              <div className="add-service-field">
                <label htmlFor="service-location-link">Google Maps or other map link</label>
                <input
                  id="service-location-link"
                  type="url"
                  value={form.locationLink}
                  onChange={(event) => update("locationLink", event.target.value)}
                  maxLength="2048"
                  required
                  placeholder="https://maps.google.com/…"
                  autoComplete="url"
                />
              </div>
            </section>
            <div className="add-service-actions">
              <Link className="add-service-cancel" to="/provider/services">Cancel</Link>
              <button className="add-service-submit" type="submit" disabled={busy}>{busy ? "Saving…" : id ? "Save changes" : "Publish listing"}</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default AddService;
