"use client";

import { divIcon, type DivIcon } from "leaflet";
import { useEffect } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
  ZoomControl,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { FloodWarning } from "@/lib/flood-warnings";
import { useT } from "@/lib/i18n";
import { STATUS, TYPE_LABEL } from "@/lib/labels";
import { KARACHI_CENTER, MAP_LIMITS } from "@/lib/report-rules";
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

// New problems sit on top of fixed ones.
const LAYER = { fixed: 0, in_progress: 1000, new: 2000 };

const GLYPH = {
  flood:
    "M10 17.500c1.200 0 1.200-1 2.400-1s1.200 1 2.400 1 1.200-1 2.400-1 1.200 1 2.400 1 1.200-1 2.400-1M10 21.500c1.200 0 1.200-1 2.400-1s1.200 1 2.400 1 1.200-1 2.400-1 1.200 1 2.400 1 1.200-1 2.400-1M12 13.500l4-3 4 3",
  leak: "M16 11.500c2.700 3.200 4 5.200 4 7a4 4 0 0 1-8 0c0-1.800 1.300-3.800 4-7Z",
};

// Kept for reuse: a new icon object would redraw the pin at every refresh.
const icons = new Map<string, DivIcon>();

function pin(report: Report, label: string, selected: boolean) {
  const urgent = report.status === "new" && (report.urgency ?? 0) >= 4;
  const key = [label, urgent, selected].join();
  const saved = icons.get(key);
  if (saved) return saved;

  const ink = report.status === "in_progress" ? "#072b3f" : "#fff";
  const icon = divIcon({
    className: "",
    iconSize: [34, 42],
    iconAnchor: [17, 41],
    tooltipAnchor: [0, -38],
    html: `<div class="pin-drop"><div class="pin ${selected ? "pin-selected" : ""} ${urgent ? "pin-urgent" : ""}"><svg viewBox="0 0 32 40">
      <path d="M16 38.500C24.500 29.500 30 23 30 16a14 14 0 1 0-28 0c0 7 5.500 13.500 14 22.500Z" fill="${STATUS[report.status].color}" stroke="#fff" stroke-width="2.5"/>
      <path d="${GLYPH[report.type]}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg><span class="sr-only">${label}</span></div></div>`,
  });
  icons.set(key, icon);
  return icon;
}

function Controls({ focus, selected, onSelect }: Pick<Props, "focus" | "selected" | "onSelect">) {
  const map = useMap();
  useMapEvents({ click: () => onSelect(null) });

  useEffect(() => {
    if (focus) map.setView([focus.lat, focus.lng], 14);
  }, [map, focus]);

  const lat = selected?.lat;
  const lng = selected?.lng;
  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    map.setView([lat, lng], Math.max(map.getZoom(), 14));
  }, [map, lat, lng]);

  return null;
}

export default function ReportMap({ reports, warnings, focus, selected, onSelect }: Props) {
  const t = useT();
  return (
    <MapContainer
      center={[KARACHI_CENTER.lat, KARACHI_CENTER.lng]}
      zoom={11}
      minZoom={10}
      maxBounds={MAP_LIMITS}
      maxBoundsViscosity={1}
      zoomControl={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />
      {warnings.map((warning) => (
        <Circle
          key={`${warning.lat},${warning.lng}`}
          center={[warning.lat, warning.lng]}
          radius={warning.radius}
          interactive={false}
          pathOptions={{ color: STATUS.new.color, weight: 2, dashArray: "6 6", fillOpacity: 0.14 }}
        />
      ))}
      {reports.map((report) => {
        const label = `${t(TYPE_LABEL[report.type])}, ${t(STATUS[report.status].label).toLowerCase()}`;
        const active = selected?.id === report.id;
        return (
          <Marker
            key={report.id}
            position={[report.lat, report.lng]}
            icon={pin(report, label, active)}
            zIndexOffset={active ? 5000 : LAYER[report.status]}
            eventHandlers={{ click: () => onSelect(report.id) }}
          >
            <Tooltip direction="top">{label}</Tooltip>
          </Marker>
        );
      })}
      <Controls focus={focus} selected={selected} onSelect={onSelect} />
    </MapContainer>
  );
}
