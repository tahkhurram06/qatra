import type { ReportStatus, ReportType } from "./types";

/** `color` is for map pins, `badge` for labels in the page. */
export const STATUS: Record<ReportStatus, { label: string; color: string; badge: string }> = {
  new: { label: "New", color: "#d13a26", badge: "bg-status-new text-white" },
  in_progress: {
    label: "In progress",
    color: "#f2b01e",
    badge: "bg-status-progress text-navy",
  },
  fixed: { label: "Fixed", color: "#15803d", badge: "bg-status-fixed text-white" },
};

export const TYPE_LABEL: Record<ReportType, string> = {
  flood: "Flooded street",
  leak: "Water leak",
};

const english = (text: string, values?: { n: number }) => text.replace("{n}", String(values?.n));

/** Pass the screen's `t` to get it in the chosen language. */
export function timeAgo(then: number, now: number, t: (text: string, values?: { n: number }) => string = english) {
  const minutes = Math.max(0, Math.floor((now - then) / 60_000));
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{n} min ago", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? t("1 h ago") : t("{n} h ago", { n: hours });
  const days = Math.floor(hours / 24);
  return days === 1 ? t("1 day ago") : t("{n} days ago", { n: days });
}
