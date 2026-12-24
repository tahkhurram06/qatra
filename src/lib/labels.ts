import type { ReportStatus, ReportType } from "./types";

/** `color` is for map pins, `badge` for labels in the page. */
export const STATUS: Record<ReportStatus, { label: string; color: string; badge: string }> = {
  new: { label: "New", color: "#d92d20", badge: "bg-status-new text-white" },
  in_progress: {
    label: "In progress",
    color: "#f5b700",
    badge: "bg-status-progress text-navy",
  },
  fixed: { label: "Fixed", color: "#15803d", badge: "bg-status-fixed text-white" },
};

export const TYPE_LABEL: Record<ReportType, string> = {
  flood: "Flooded street",
  leak: "Water leak",
};

export function timeAgo(then: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - then) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}
