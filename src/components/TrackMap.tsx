"use client";

import { divIcon } from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { MAP_LIMITS } from "@/lib/report-rules";
import type { Point } from "@/lib/types";

const TRUCK = divIcon({
  className: "",
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  html: `<span class="flex size-9 items-center justify-center rounded-full border-2 border-white bg-sea shadow-lg">
    <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round">
      <path d="M2 6h11v10H2zM13 10h5l3 3v3h-8M6 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1"/></svg></span>`,
});

/** Keeps the truck (and the home, if known) in view as it moves. */
function Follow({ truck, home }: { truck: Point; home: Point | null }) {
  const map = useMap();
  useEffect(() => {
    if (home) {
      map.fitBounds([[truck.lat, truck.lng], [home.lat, home.lng]], { padding: [40, 40], maxZoom: 16 });
    } else map.setView([truck.lat, truck.lng], 15);
  }, [map, truck.lat, truck.lng, home]);
  return null;
}

export default function TrackMap({ truck, home }: { truck: Point; home: Point | null }) {
  return (
    <MapContainer
      center={[truck.lat, truck.lng]}
      zoom={15}
      minZoom={10}
      maxBounds={MAP_LIMITS}
      scrollWheelZoom={false}
      className="isolate h-52 w-full rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {home && (
        <CircleMarker
          center={[home.lat, home.lng]}
          radius={9}
          pathOptions={{ color: "#fff", weight: 3, fillColor: "#d13a26", fillOpacity: 1 }}
        />
      )}
      <Marker position={[truck.lat, truck.lng]} icon={TRUCK} />
      <Follow truck={truck} home={home} />
    </MapContainer>
  );
}
