import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const defaultCenter = [12.9716, 77.5946];

const markerIcon = L.divIcon({
  className: "travelmate-map-marker",
  html: '<span aria-hidden="true"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapUpdater({ center, zoom, markers }) {
  const map = useMap();
  const markerKey = markers
    .map((item) => `${item.latitude},${item.longitude}`)
    .join("|");
  const centerLatitude = center[0];
  const centerLongitude = center[1];

  useEffect(() => {
    const bounds = markerKey
      ? markerKey.split("|").map((position) => position.split(",").map(Number))
      : [];
    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 12 });
    } else {
      map.setView([centerLatitude, centerLongitude], zoom);
    }
  }, [centerLatitude, centerLongitude, map, markerKey, zoom]);

  return null;
}

function LocationPicker({ onLocationSelect }) {
  useMapEvents({
    click(event) {
      onLocationSelect?.({
        latitude: Number(event.latlng.lat.toFixed(6)),
        longitude: Number(event.latlng.lng.toFixed(6)),
      });
    },
  });

  return null;
}

function MapWheelZoom() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const handleWheel = (event) => {
      if (!event.ctrlKey || event.deltaY === 0) return;

      event.preventDefault();
      event.stopPropagation();
      const direction = event.deltaY < 0 ? 1 : -1;
      const nextZoom = Math.max(
        map.getMinZoom(),
        Math.min(map.getMaxZoom(), map.getZoom() + direction)
      );
      map.setZoomAround(map.mouseEventToContainerPoint(event), nextZoom);
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [map]);

  return null;
}

function MapView({
  markers = [],
  selectedLocation,
  onLocationSelect,
  height = 360,
  className = "",
}) {
  const [mapVisible, setMapVisible] = useState(
    typeof IntersectionObserver === "undefined"
  );
  const [mapElement, setMapElement] = useState(null);
  const validMarkers = markers.filter(
    (item) => {
      if (
        item.latitude === undefined ||
        item.latitude === null ||
        item.latitude === "" ||
        item.longitude === undefined ||
        item.longitude === null ||
        item.longitude === ""
      ) {
        return false;
      }
      const latitude = Number(item.latitude);
      const longitude = Number(item.longitude);
      return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
      );
    }
  );
  const hasSelectedLocation =
    selectedLocation?.latitude !== undefined &&
    selectedLocation?.latitude !== null &&
    selectedLocation?.latitude !== "" &&
    selectedLocation?.longitude !== undefined &&
    selectedLocation?.longitude !== null &&
    selectedLocation?.longitude !== "" &&
    Number.isFinite(Number(selectedLocation.latitude)) &&
    Number.isFinite(Number(selectedLocation.longitude)) &&
    Number(selectedLocation.latitude) >= -90 &&
    Number(selectedLocation.latitude) <= 90 &&
    Number(selectedLocation.longitude) >= -180 &&
    Number(selectedLocation.longitude) <= 180;
  const center = hasSelectedLocation
    ? [Number(selectedLocation.latitude), Number(selectedLocation.longitude)]
    : validMarkers.length
      ? [Number(validMarkers[0].latitude), Number(validMarkers[0].longitude)]
      : defaultCenter;
  const zoom = validMarkers.length || hasSelectedLocation ? 11 : 5;

  useEffect(() => {
    if (!mapElement || mapVisible) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMapVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(mapElement);
    return () => observer.disconnect();
  }, [mapElement, mapVisible]);

  return (
    <div ref={setMapElement} className={`tm-map ${className}`} style={{ height }}>
      {!mapVisible ? (
        <div className="tm-map-placeholder" aria-live="polite">Map tiles load when this map is visible.</div>
      ) : (
        <>
          <MapContainer
            center={center}
            zoom={zoom}
            minZoom={3}
            maxZoom={14}
            scrollWheelZoom={false}
            style={{ height: "100%", width: "100%" }}
          >
            <MapUpdater center={center} zoom={zoom} markers={validMarkers} />
            <MapWheelZoom />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={14}
              updateWhenIdle
              updateWhenZooming={false}
              keepBuffer={0}
              noWrap
            />
            {validMarkers.map((item) => (
              <Marker
                key={item._id || `${item.latitude},${item.longitude}`}
                position={[Number(item.latitude), Number(item.longitude)]}
                icon={markerIcon}
              >
                <Popup>
                  <strong>{item.title || item.name || "TravelMate location"}</strong>
                  {(item.verifiedLocation || item.address) && (
                    <div>{item.verifiedLocation || item.address}</div>
                  )}
                  {item.destination && <div>{item.destination}</div>}
                </Popup>
              </Marker>
            ))}
            {hasSelectedLocation && (
              <Marker
                position={[
                  Number(selectedLocation.latitude),
                  Number(selectedLocation.longitude),
                ]}
                icon={markerIcon}
              >
                <Popup>Selected location</Popup>
              </Marker>
            )}
            {onLocationSelect && (
              <LocationPicker onLocationSelect={onLocationSelect} />
            )}
          </MapContainer>
          <div className="tm-map-help" role="note">
            Hold Ctrl while scrolling to zoom; drag the map to move.
          </div>
        </>
      )}
    </div>
  );
}

export default MapView;
