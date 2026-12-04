function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

function ServiceCard({ service, actionLabel = "View details", onAction }) {
  const providerName =
    service.provider?.businessProfile?.businessName ||
    service.provider?.fullName ||
    "Local provider";

  return (
    <article className="accommodation-card service-card">
      <div className="accommodation-image service-image">
        {service.imageUrl ? (
          <img
            src={service.imageUrl}
            alt={service.title}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        ) : (
          <div className="service-image-placeholder" aria-hidden="true">
            <span>✦</span>
            <small>{service.destination}</small>
          </div>
        )}
        <span>{service.category}</span>
      </div>
      <div className="accommodation-card-content">
        <div className="accommodation-card-title">
          <h3>{service.title}</h3>
        </div>
        <p className="accommodation-location">
          {service.destination}
          {service.address ? ` · ${service.address}` : ""}
        </p>
        <p className="service-provider">Provided by {providerName}</p>
        <p className="accommodation-description">{service.description}</p>
        {service.facilities?.length > 0 && (
          <div className="accommodation-facilities">
            {service.facilities.slice(0, 4).map((facility) => (
              <span key={facility}>{facility}</span>
            ))}
          </div>
        )}
        <div className="accommodation-card-footer">
          <div>
            <strong>{formatPrice(service.price)}</strong>
            <small>
              {service.priceUnit === "per_person"
                ? " per person"
                : service.priceUnit === "per_night"
                  ? " per night"
                  : service.priceUnit === "per_trip"
                    ? " per trip"
                    : " per service"}
            </small>
          </div>
          {onAction && (
            <button type="button" onClick={() => onAction(service)}>
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default ServiceCard;
