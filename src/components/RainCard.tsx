import type { RainOutlook } from "@/lib/rain";
import { useLang, useT } from "@/lib/i18n";
import Icon from "./Icon";

const english = (at: number) =>
  new Date(at).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "Asia/Karachi" });

/** Urdu names the part of the day instead of saying AM or PM. */
function urduHour(at: number) {
  const h = Number(
    new Date(at).toLocaleTimeString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Karachi" }),
  );
  const part = h < 5 || h >= 20 ? "رات" : h < 12 ? "صبح" : h < 17 ? "دوپہر" : "شام";
  return `${part} ${h % 12 || 12}`;
}

/** Warns before the water arrives, not after. */
export default function RainCard({ rain }: { rain: RainOutlook }) {
  const t = useT();
  const hour = useLang() === "ur" ? urduHour : english;
  const heavy = rain.level === "heavy";
  const wettest = Math.max(...rain.hours.map((h) => h.mm), 0.1);

  return (
    <section
      aria-label={t("Rain forecast")}
      className={`mt-3 animate-rise rounded-2xl p-4 ${heavy ? "bg-status-progress text-navy" : "bg-foam"}`}
    >
      <div className="flex items-start gap-3">
        <Icon name="rain" className="size-7" />
        <div className="min-w-0 flex-1">
          <h2 className="font-sans font-semibold tracking-normal">
            {rain.level === "none" && t("No rain expected in the next 24 hours")}
            {rain.level === "light" && t("Rain likely around {time}", { time: hour(rain.peakAt!) })}
            {heavy && t("Heavy rain expected around {time}", { time: hour(rain.peakAt!) })}
          </h2>
          {rain.level !== "none" && (
            <p className="text-sm">
              {t("About {mm} mm in the next 24 hours.", { mm: rain.total })}
              {heavy && " " + t("Low-lying streets may flood. Avoid underpasses and park on higher ground.")}
            </p>
          )}
        </div>
      </div>
      {rain.level !== "none" && (
        <div aria-hidden="true" dir="ltr">
          <div className="mt-3 flex h-12 items-end gap-0.5">
            {rain.hours.map((h, i) => (
              <span
                key={h.at}
                className={`flex-1 animate-rise rounded-t-sm ${heavy ? "bg-navy" : "bg-accent"}`}
                style={{ height: `${Math.max(4, (h.mm / wettest) * 100)}%`, animationDelay: `${i * 20}ms` }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs">
            <span>{hour(rain.hours[0].at)}</span>
            <span>{hour(rain.hours[rain.hours.length - 1].at)}</span>
          </div>
        </div>
      )}
      <p className="mt-1.5 ps-10 text-xs opacity-80">
        {t("Forecast by")}{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">
          Open-Meteo
        </a>
      </p>
    </section>
  );
}
