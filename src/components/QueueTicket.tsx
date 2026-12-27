"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { distance } from "@/lib/geo";
import { timeAgo } from "@/lib/labels";
import type { TankerTicket } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import { saveTicket } from "@/lib/use-ticket";
import AlertsButton from "./AlertsButton";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

// Leaflet needs the browser, so it is not rendered on the server.
const TrackMap = dynamic(() => import("./TrackMap"), {
  ssr: false,
  loading: () => <div className="h-52 rounded-xl bg-water/10" />,
});

export default function QueueTicket({ id }: { id: string }) {
  const { data: ticket, now, failed, missing, refresh } = usePoll<TankerTicket>(
    `/api/tankers/${encodeURIComponent(id)}`,
  );
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setError("");
    try {
      const response = await fetch(`/api/tankers/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "The request could not be cancelled.");
      }
      refresh();
    } catch {
      setError("No connection. Check your internet and try again.");
    }
    setConfirming(false);
  }

  const startOver = (label: string) => (
    <button type="button" onClick={() => saveTicket(null)} className="btn btn-main mt-6 w-full">
      {label}
    </button>
  );

  let content;
  if (missing) {
    content = (
      <>
        <h1 className="text-3xl font-bold">{t("Request not found")}</h1>
        <p className="mt-2 text-ink/75">{t("We could not find your earlier request.")}</p>
        {startOver(t("Request a tanker"))}
      </>
    );
  } else if (!ticket) {
    content = <p className="text-ink/75">{t(failed ? "Can't connect. Trying again…" : "Loading…")}</p>;
  } else if (ticket.status === "on_the_way") {
    content = (
      <>
        <div className="-mx-6 -mt-6 rounded-t-2xl bg-sea px-6 pb-8 pt-7 text-white lg:-mx-8 lg:-mt-8">
          <h1 className="animate-pop text-3xl font-bold" aria-live="assertive">
            {t("Your tanker is on the way")}
          </h1>
          <p className="mt-2">{t("Please be home. Staff may call you.")}</p>
          <div className="relative mt-6 h-12" aria-hidden="true" dir="ltr">
            <span className="absolute inset-x-0 bottom-1 h-0.5 animate-road bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.6)_0_14px,transparent_14px_24px)]" />
            <Icon name="home" className="absolute bottom-1.5 right-0 size-9" />
            <span className="absolute bottom-1 animate-approach" style={{ left: "70%" }}>
              <Icon name="truck" className="size-10 animate-drive" />
            </span>
          </div>
        </div>
        <p className="mt-5 font-semibold">
          {t("{gallons} gallons to {area}", { gallons: ticket.gallons.toLocaleString("en-US"), area: ticket.area })}
        </p>
        {ticket.price !== null && (
          <p className="mt-1 text-lg font-bold">
            {t("Agreed price: Rs {n}", { n: ticket.price.toLocaleString("en-US") })}
          </p>
        )}
        <div className="mt-4">
          {ticket.truck ? (
            <>
              <TrackMap truck={ticket.truck} home={ticket.home} />
              <p className="mt-2 text-sm font-medium">
                {ticket.home &&
                  t("{n} km from you", { n: (distance(ticket.truck, ticket.home) / 1000).toFixed(1) }) + " · "}
                {t("Truck seen {ago}", { ago: timeAgo(ticket.truck.at, now, t) })}
              </p>
            </>
          ) : (
            <p className="rounded-xl bg-mist p-3 text-sm">
              {t("The truck appears on a map once the driver shares their location.")}
            </p>
          )}
        </div>
        <p className="mt-2 text-xs text-ink/70">
          {t(failed ? "Can't refresh. Trying again…" : "This updates on its own.")}
        </p>
      </>
    );
  } else if (ticket.status === "declined") {
    content = (
      <>
        <h1 className="text-3xl font-bold text-danger">{t("Cancelled by staff")}</h1>
        <p className="mt-2 text-ink/75">
          {t("Your tanker request was cancelled by the team. You can send a new one.")}
        </p>
        {startOver(t("Request again"))}
      </>
    );
  } else if (ticket.status === "delivered") {
    content = (
      <>
        <h1 className="text-3xl font-bold">{t("Tanker delivered")}</h1>
        <p className="mt-2 text-ink/75">{t("Your request is complete.")}</p>
        {startOver(t("Request another"))}
      </>
    );
  } else if (ticket.status === "cancelled") {
    content = (
      <>
        <h1 className="text-3xl font-bold">{t("Request cancelled")}</h1>
        <p className="mt-2 text-ink/75">{t("You cancelled it and left the queue.")}</p>
        {startOver(t("Request a tanker"))}
      </>
    );
  } else {
    const ahead = (ticket.position ?? 1) - 1;
    content = (
      <>
        <div className="-mx-6 -mt-6 rounded-t-2xl bg-navy px-6 pb-8 pt-7 text-white lg:-mx-8 lg:-mt-8">
          <h1 className="text-xl font-semibold">{t("Your place in the queue")}</h1>
          <p className="mt-3 font-display text-8xl font-bold leading-none text-water" aria-live="polite">
            {/* The key replays the animation when the place changes. */}
            <span key={ticket.position} className="inline-block animate-pop">
              #{ticket.position}
            </span>
          </p>
          <p className="mt-4 text-lg">
            {ahead === 0
              ? t("You're next.")
              : t(ahead === 1 ? "1 request ahead of you." : "{n} requests ahead of you.", { n: ahead })}
          </p>
          {/* The tanker drives closer as the queue moves. */}
          <div className="relative mt-6 h-12" aria-hidden="true" dir="ltr">
            <span className="absolute inset-x-0 bottom-1 h-0.5 animate-road bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.5)_0_14px,transparent_14px_24px)]" />
            <Icon name="home" className="absolute bottom-1.5 right-0 size-9 text-water" />
            <span
              className="absolute bottom-1 transition-[left] duration-1000 ease-in-out"
              style={{ left: `${Math.max(0, 74 - ahead * 14)}%` }}
            >
              <Icon name="truck" className="size-10 animate-drive" />
            </span>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-2 text-sm">
          {[
            [t("Water"), t("{n} gal", { n: ticket.gallons.toLocaleString("en-US") })],
            [t("Area"), ticket.area],
            [t("Requested"), timeAgo(ticket.createdAt, now, t)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-ink/70">{label}</dt>
              <dd className="font-semibold wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs text-ink/70">
          {t(failed ? "Can't refresh. Trying again…" : "This updates on its own.")}
        </p>

        <AlertsButton ticketId={ticket.id} />

        {confirming ? (
          <div className="mt-6 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="btn btn-plain px-2"
            >
              {t("Keep my place")}
            </button>
            <button type="button" onClick={cancel} className="btn bg-status-new px-2 text-white">
              {t("Yes, cancel")}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-plain mt-6 w-full">
            {t("Cancel request")}
          </button>
        )}
      </>
    );
  }

  return (
    <section className="mx-auto max-w-md p-4 pt-8 text-center lg:pt-16">
      <div className="card p-6 lg:p-8">
        {content}
        {error && (
          <p role="alert" className="alert mt-3">
            {t(error)}
          </p>
        )}
      </div>
    </section>
  );
}
