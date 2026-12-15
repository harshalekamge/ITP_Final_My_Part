// Recycling centres map (yonika branch). It now uses the stored coordinates of each
// centre (from the ITP recycle centre model) instead of geocoding every address.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import redMarker from "../images/location_red.png";

const redIcon = new L.Icon({ iconUrl: redMarker, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] });

const RecyclingMapPage = () => {
  const [centers, setCenters] = useState([]);
  const [district, setDistrict] = useState("All Districts");
  const [districts, setDistricts] = useState([]);

  useEffect(() => {
    fetch("/api/recycle-centers/districts").then((r) => r.json()).then((d) => setDistricts(d.districts || []));
  }, []);
  useEffect(() => {
    const q = district === "All Districts" ? "" : `?district=${encodeURIComponent(district)}`;
    fetch(`/api/recycle-centers${q}`).then((r) => r.json()).then((d) => setCenters(d.centers || []));
  }, [district]);

  return (
    <div style={{ padding: "1rem" }}>
      <h2 style={{ textAlign: "center" }}>Recycling Centres Map</h2>
      <div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginBottom: "1rem", flexWrap: "wrap" }}>
        <select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="District">
          {["All Districts", ...districts].map((d) => <option key={d}>{d}</option>)}
        </select>
        <span>{centers.length} centres</span>
        <Link to="/recycle-centers">List view</Link>
        <Link to="/recycling-directory">Directory and upcycling ideas</Link>
      </div>
      <MapContainer center={[7.8731, 80.7718]} zoom={7} style={{ height: "75vh", width: "100%" }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {centers.map((c) => (
          <Marker key={c._id} position={[c.lat, c.lng]} icon={redIcon}>
            <Popup>
              <b>{c.name}</b><br />
              {c.address}, {c.district}<br />
              {c.phone}<br />
              {(c.materialsAccepted && c.materialsAccepted.length ? c.materialsAccepted.join(", ") : c.accepted)}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default RecyclingMapPage;
