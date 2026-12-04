import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";

const initialProfile = {
  businessName: "",
  description: "",
  address: "",
  destination: "",
  website: "",
  contactEmail: "",
  locationLink: "",
};

function BusinessProfile() {
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/provider/profile")
      .then((data) => {
        if (active) {
          setProfile({
            ...initialProfile,
            ...data.profile.businessProfile,
            locationLink: data.profile.businessProfile?.locationLink ?? "",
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
  }, []);

  const update = (key, value) => {
    setProfile((current) => ({ ...current, [key]: value }));
    setSuccess("");
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest("/provider/profile", {
        method: "PUT",
        body: { ...profile, locationLink: profile.locationLink.trim() },
      });
      setProfile((current) => ({
        ...current,
        ...data.profile.businessProfile,
      }));
      setSuccess(
        `Business profile saved. Location verified: ${data.profile.businessProfile.verifiedLocation}.`
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="business-profile-page">
      <div className="business-profile-container">
        <header className="business-profile-header">
          <span className="business-profile-label">PROVIDER BUSINESS</span>
          <h1>Business profile</h1>
          <p>Tell travellers who you are and where you operate.</p>
        </header>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <p className="page-status">Loading profile…</p> : (
          <form className="business-profile-form" onSubmit={save}>
            <section className="business-profile-section">
              <div className="business-profile-section-heading">
                <h2>Business details</h2>
                <p>This profile helps travellers identify your listings.</p>
              </div>
              <div className="business-profile-grid">
                <div className="business-profile-field">
                  <label htmlFor="business-name">Business name</label>
                  <input id="business-name" value={profile.businessName} onChange={(event) => update("businessName", event.target.value)} maxLength="120" />
                </div>
                <div className="business-profile-field">
                  <label htmlFor="business-destination">Primary destination</label>
                  <input id="business-destination" value={profile.destination} onChange={(event) => update("destination", event.target.value)} placeholder="e.g. Coorg" />
                </div>
                <div className="business-profile-field">
                  <label htmlFor="business-email">Public contact email</label>
                  <input id="business-email" type="email" value={profile.contactEmail} onChange={(event) => update("contactEmail", event.target.value)} />
                </div>
                <div className="business-profile-field">
                  <label htmlFor="business-website">Website (optional)</label>
                  <input id="business-website" type="url" value={profile.website} onChange={(event) => update("website", event.target.value)} placeholder="https://" />
                </div>
                <div className="business-profile-field business-profile-wide">
                  <label htmlFor="business-address">Address</label>
                  <input id="business-address" value={profile.address} onChange={(event) => update("address", event.target.value)} />
                </div>
                <div className="business-profile-field business-profile-wide">
                  <label htmlFor="business-description">About your business</label>
                  <textarea id="business-description" value={profile.description} onChange={(event) => update("description", event.target.value)} maxLength="2000" />
                </div>
              </div>
            </section>

            <section className="business-profile-section">
              <div className="business-profile-section-heading">
                <h2>Business location</h2>
                <p>Paste a map link for your business location. An unavailable or unverified location will not be saved.</p>
              </div>
              <p className="map-instructions">Open your business in Google Maps, OpenStreetMap, Apple Maps, or Bing Maps and copy its link. Google Maps short share links are supported.</p>
              <div className="business-profile-field">
                <label htmlFor="business-location-link">Google Maps or other map link</label>
                <input
                  id="business-location-link"
                  type="url"
                  value={profile.locationLink}
                  onChange={(event) => update("locationLink", event.target.value)}
                  maxLength="2048"
                  required
                  placeholder="https://maps.google.com/…"
                  autoComplete="url"
                />
              </div>
            </section>
            {success && <p className="business-profile-message" role="status">{success}</p>}
            <div className="business-profile-actions"><button type="submit" disabled={busy}>{busy ? "Saving…" : "Save business profile"}</button></div>
          </form>
        )}
      </div>
    </main>
  );
}

export default BusinessProfile;
