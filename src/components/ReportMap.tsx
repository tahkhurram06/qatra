"use client";

import { useEffect } from "react";
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { FloodWarning } from "@/lib/flood-warnings";
import { STATUS, TYPE_LABEL } from "@/lib/labels";
import { KARACHI_CENTER } from "@/lib/report-rules";
import type { Report } from "@/lib/types";

/** A place to move the map to. A new object moves it again. */
export interface Focus {
  lat: number;
  lng: number;
}

interface Props {
  reports: Report[];
  warnings: FloodWarning[];
  focus: Focus | null;
  selected: Report | null;
  onSelect: (id: string | null) => void;
}

// Drawn in this order, so new problems sit on top of fixed ones.
const ORDER = { fixed: 0, in_progress: 1, new: 2 };

function Controls({ focus, selected, onSelect }: Pick<Props, "focus" | "selected" | "onSelect">) {
  const map = useMap();
  useMapEvents({ click: () => onSelect(null) });

  useEffect(() => {
    if (focus) map.setView([focus.lat, focus.lng], 14);
  }, [map, focus]);

  const lat = selected?.lat;
  const lng = selected?.lng;

  // Move the chosen pin into the part of the map the details panel leaves free.
  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    map.panInside([lat, lng], {
      paddingTopLeft: [30, 30],
      paddingBottomRight: [30, map.getSize().y * 0.75],
    });
  }, [map, lat, lng]);

  return null;
}

export default function ReportMap({ reports, warnings, focus, selected, onSelect }: Props) {
  const sorted = [...reports].sort((a, b) => ORDER[a.status] - ORDER[b.status]);

  return (
    <MapContainer
      center={[KARACHI_CENTER.lat, KARACHI_CENTER.lng]}
      zoom={11}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {warnings.map((warning) => (
        <Circle
          key={`${warning.lat},${warning.lng}`}
          center={[warning.lat, warning.lng]}
          radius={warning.radius}
          interactive={false}
          pathOptions={{ color: STATUS.new.color, weight: 2, fillOpacity: 0.12 }}
        />
      ))}
      {sorted.map((report) => (
        <CircleMarker
          // Status is in the key so a pin is redrawn on top when it changes.
          key={`${report.id}-${report.status}`}
          center={[report.lat, report.lng]}
          radius={selected?.id === report.id ? 14 : 10}
          pathOptions={{
            color: selected?.id === report.id ? "#13245c" : "#fff",
            weight: 3,
            fillColor: STATUS[report.status].color,
            fillOpacity: 1,
          }}
          bubblingMouseEvents={false}
          eventHandlers={{ click: () => onSelect(report.id) }}
        >
          <Tooltip>
            {TYPE_LABEL[report.type]} · {STATUS[report.status].label}
          </Tooltip>
        </CircleMarker>
      ))}
      <Controls focus={focus} selected={selected} onSelect={onSelect} />
    </MapContainer>
  );
}
