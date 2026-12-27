/** The next 24 hours of rain in Karachi. */
export interface RainOutlook {
  level: "none" | "light" | "heavy";
  /** Millimetres expected in total. */
  total: number;
  /** The wettest hour, or null when no rain is expected. */
  peakAt: number | null;
  hours: { at: number; mm: number }[];
}

/** An hour counts only if the rain is likely enough to be worth a mention. */
const LIKELY = 40;
const HEAVY_TOTAL = 10;
const HEAVY_HOUR = 5;

export function readForecast(hourly: {
  time: number[];
  precipitation: (number | null)[];
  precipitation_probability: (number | null)[];
}): RainOutlook {
  const hours = hourly.time.map((time, i) => ({
    at: time * 1000,
    mm: (hourly.precipitation_probability[i] ?? 0) >= LIKELY ? (hourly.precipitation[i] ?? 0) : 0,
  }));
  const total = hours.reduce((sum, hour) => sum + hour.mm, 0);
  const peak = hours.reduce((a, b) => (b.mm > a.mm ? b : a), { at: 0, mm: 0 });

  let level: RainOutlook["level"] = "light";
  if (total < 0.5) level = "none";
  else if (total >= HEAVY_TOTAL || peak.mm >= HEAVY_HOUR) level = "heavy";

  return {
    level,
    total: Math.round(total * 10) / 10,
    peakAt: level === "none" ? null : peak.at,
    hours,
  };
}
