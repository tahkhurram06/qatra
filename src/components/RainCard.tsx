import type { RainOutlook } from "@/lib/rain";
import Icon from "./Icon";

const hour = (at: number) =>
  new Date(at).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "Asia/Karachi" });

/** Warns before the water arrives, not after. */
export default function RainCard({ rain }: { rain: RainOutlook }) {
  const heavy = rain.level === "heavy";
  const wettest = Math.max(...rain.hours.map((h) => h.mm), 0.1);

  return (
    <section
      aria-label="Rain forecast"
      className={`mt-3 animate-rise rounded-2xl p-4 ${heavy ? "bg-status-progress text-navy" : "bg-foam"}`}
    >
      <div className="flex items-start gap-3">
        <Icon name="rain" className="size-7" />
        <div className="min-w-0 flex-1">
          <h2 className="font-sans font-semibold tracking-normal">
            {rain.level === "none" && "No rain expected in the next 24 hours"}
            {rain.level === "light" && `Rain likely around ${hour(rain.peakAt!)}`}
            {heavy && `Heavy rain expected around ${hour(rain.peakAt!)}`}
          </h2>
          {rain.level !== "none" && (
            <p className="text-sm">
              About {rain.total} mm in the next 24 hours.
              {heavy && " Low-lying streets may flood. Avoid underpasses and park on higher ground."}
            </p>
          )}
        </div>
      </div>
      {rain.level !== "none" && (
        <div aria-hidden="true">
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
      <p className="mt-1.5 pl-10 text-xs opacity-80">
        Forecast by{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">
          Open-Meteo
        </a>
      </p>
    </section>
  );
}
