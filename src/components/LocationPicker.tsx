"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { KARACHI_CENTER, MAP_LIMITS } from "@/lib/report-rules";

export interface Point {
  lat: number;
  lng: number;
}

function Controls({ point, onPick }: { point: Point | null; onPick: (p: Point) => void }) {
  const map = useMap();

  useMapEvents({
    click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });

  useEffect(() => {
    if (point) map.setView([point.lat, point.lng], Math.max(map.getZoom(), 16));
  }, [map, point]);

  return null;
}

/** A small map: tap to place the pin or to correct the GPS position. */
export default function LocationPicker(props: {
  point: Point | null;
  onPick: (p: Point) => void;
}) {
  return (
    <MapContainer
      center={[KARACHI_CENTER.lat, KARACHI_CENTER.lng]}
      zoom={11}
      minZoom={10}
      maxBounds={MAP_LIMITS}
      maxBoundsViscosity={1}
      scrollWheelZoom={false}
      className="isolate h-60 w-full rounded-xl lg:h-96"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {props.point && (
        <CircleMarker
          center={[props.point.lat, props.point.lng]}
          radius={11}
          pathOptions={{ color: "#fff", weight: 3, fillColor: "#0a5f8c", fillOpacity: 1 }}
        />
      )}
      <Controls {...props} />
    </MapContainer>
  );
}
