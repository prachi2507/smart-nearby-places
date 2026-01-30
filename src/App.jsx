import { useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ================= ICONS ================= */

const userIcon = new L.Icon({
  iconUrl: "https://maps.gstatic.com/mapfiles/ms2/micons/blue-dot.png",
  iconSize: [32, 32]
});

const placeIcon = new L.Icon({
  iconUrl: "https://maps.gstatic.com/mapfiles/ms2/micons/red-dot.png",
  iconSize: [32, 32]
});

/* ============ MOOD → OSM TAG MAPPING ============ */

const moodTags = {
  work: { amenity: ["library", "cafe", "coworking_space"] },
  date: { amenity: ["restaurant", "cinema", "park"] },
  food: { amenity: ["fast_food", "restaurant"] },
  budget: { amenity: ["fast_food", "food_court"] }
};

function App() {
  const [mood, setMood] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ============ GET USER LOCATION ============ */

  const getUserLocation = () => {
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setUserLocation([lat, lon]);
        fetchPlaces(lat, lon);
      },
      () => {
        alert("Location permission denied");
        setLoading(false);
      }
    );
  };

  /* ============ FETCH PLACES ============ */

  const fetchPlaces = async (lat, lon) => {
    const amenities = moodTags[mood].amenity;

    const query = `
      [out:json];
      (
        ${amenities
          .map(
            (a) => `
          node["amenity"="${a}"](around:1500,${lat},${lon});
          way["amenity"="${a}"](around:1500,${lat},${lon});
        `
          )
          .join("")}
      );
      out center tags;
    `;

    try {
      const res = await fetch(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          body: query
        }
      );

      const data = await res.json();

      const results = data.elements
        .filter((el) => el.tags?.name)
        .map((el) => ({
          id: el.id,
          name: el.tags.name,
          lat: el.lat || el.center?.lat,
          lon: el.lon || el.center?.lon
        }));

      setPlaces(results);
    } catch {
      alert("Failed to load nearby places");
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div className="bg-light min-vh-100 py-4">
      <div className="container">

        {/* HEADER */}
        <div className="text-center mb-4">
          <h2 className="fw-bold">Smart Nearby Places</h2>
          <p className="text-muted">
            Discover places around you based on your mood
          </p>
        </div>

        {/* CONTROLS CARD */}
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <label className="form-label fw-semibold">
              Select your mood
            </label>

            <select
              className="form-select mb-3"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
            >
              <option value="">Choose mood</option>
              <option value="work">Work / Study</option>
              <option value="date">Date</option>
              <option value="food">Quick Bite</option>
              <option value="budget">Budget Friendly</option>
            </select>

            <button
              className="btn btn-primary w-100"
              disabled={!mood || loading}
              onClick={getUserLocation}
            >
              {loading ? "Finding places..." : "Find Nearby Places"}
            </button>
          </div>
        </div>

        {/* MAP */}
        {userLocation && (
          <div className="card shadow-sm mb-4">
            <div className="card-body p-0">
              <MapContainer
                center={userLocation}
                zoom={15}
                style={{ height: "400px", width: "100%" }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                <Marker position={userLocation} icon={userIcon}>
                  <Popup>Your location</Popup>
                </Marker>

                {places.map((p) => (
                  <Marker
                    key={p.id}
                    position={[p.lat, p.lon]}
                    icon={placeIcon}
                  >
                    <Popup>{p.name}</Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>
        )}

        {/* RESULTS */}
        {userLocation && (
          <div className="card shadow-sm">
            <div className="card-body">
              <h6 className="fw-semibold mb-3">
                Places Found: {places.length}
              </h6>

              {places.length === 0 ? (
                <p className="text-muted">
                  No places found nearby for this mood.
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {places.map((p) => (
                    <li key={p.id} className="list-group-item">
                      {p.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
