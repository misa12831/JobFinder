import { useEffect, useRef } from "react";
import type { Job } from "../types/job";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface JobMapProps {
  jobs:Job[];
  onSelect: (id: string) => void;
}

export function coordinates(job:Job): [number, number] | null {
  const values = job?.workplace_address?.coordinates;
  if (
    !Array.isArray(values) ||
    values.length < 2 ||
    values[0] == null ||
    values[1] == null 
    //values[0] === "" ||
    //values[1] === ""
  )
  return null;
  

  const [lon, lat] = values.map(Number);
  return Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
    ? [lat, lon]
    : null;
}

export default function JobMap({ jobs, onSelect }: JobMapProps) {
  const element = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null >(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  useEffect(() => {
    if (element.current === null) {
      throw new Error("element.current not found");
    }
    map.current = L.map(element.current).setView([62.2, 16], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current);
    const resize = new ResizeObserver(() => map.current?.invalidateSize());
    resize.observe(element.current);
    return () => {
      resize.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (map.current === null) {
      throw new Error("map.current not found");
    } 
    const layer = L.layerGroup().addTo(map.current);
    const points = [];
    for (const job of jobs) {
      const point = coordinates(job);
      if (!point) continue;
      points.push(point);
      const label = document.createElement("span");
      label.textContent = job.headline || "Annons";
      const marker = L.circleMarker(point, {
        radius: 8,
        color: "#fff",
        weight: 2,
        fillColor: "#236e59",
        fillOpacity: 1,
      });
      marker.bindTooltip(label);
      marker.on("click", () => selectRef.current(job.id));
      marker.addTo(layer);
    }
    if (points.length)
      map.current.fitBounds(points, { padding: [35, 35], maxZoom: 12 });
    return () => {layer.remove();
  }}, [jobs]);
  return (
    <section className="map-panel" aria-label="Karta över jobbannonser">
      <div ref={element} className="map" />
      <p className="muted">
        {jobs.filter(coordinates).length} annonser med koordinater. Samtliga
        annonser kan även väljas i listan.
      </p>
    </section>
  );
}
