import Link from "next/link";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

const WAVE = "M0 20c50 0 50-14 100-14s50 14 100 14 50-14 100-14 50 14 100 14 50-14 100-14 50 14 100 14 50-14 100-14 50 14 100 14v40H0Z";

function Wave({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 800 60" preserveAspectRatio="none" className={`absolute bottom-0 left-0 w-[200%] animate-wave ${className}`}>
      <path d={WAVE} />
    </svg>
  );
}

/** The top of the home screen. Rain falls when it is forecast. */
export default function Hero({ raining }: { raining: boolean }) {
  const t = useT();
  return (
    <div className="relative isolate overflow-hidden rounded-2xl bg-navy p-5 pb-16 text-white lg:p-6 lg:pb-16">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {raining &&
          Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              className="rain-drop absolute top-0 h-5 w-px animate-rain bg-water"
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-((i * 0.29) % 0.9)}s` }}
            />
          ))}
        <Wave className="h-14 fill-sea/60" />
        <Wave className="h-10 fill-water/50 [animation-direction:reverse] [animation-duration:13s]" />
        <Wave className="h-6 fill-water [animation-duration:7s]" />
      </div>
      <h1 className="animate-rise text-3xl font-bold leading-[1.1] lg:text-[2.1rem]">
        {t("Water trouble in your street? Put it on the map.")}
      </h1>
      <p className="mt-2 animate-rise text-white/85 [animation-delay:80ms]">
        {t("Report leaks and flooded streets in Karachi, and follow each one until it is fixed.")}
      </p>
      <div className="mt-4 grid animate-rise grid-cols-2 gap-2 [animation-delay:160ms]">
        <Link href="/report" className="btn whitespace-nowrap bg-white px-2 text-navy hover:bg-foam">
          <Icon name="camera" />
          {t("Report it")}
        </Link>
        <Link href="/tanker" className="btn whitespace-nowrap border border-white/50 bg-navy px-2 hover:border-white">
          <Icon name="truck" />
          {t("Get a tanker")}
        </Link>
      </div>
    </div>
  );
}
