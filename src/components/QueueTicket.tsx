"use client";

import { useState } from "react";
import { timeAgo } from "@/lib/labels";
import type { TankerTicket } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import { saveTicket } from "@/lib/use-ticket";
import AlertsButton from "./AlertsButton";
import Icon from "./Icon";

export default function QueueTicket({ id }: { id: string }) {
  const { data: ticket, now, failed, missing, refresh } = usePoll<TankerTicket>(
    `/api/tankers/${encodeURIComponent(id)}`,
  );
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
        <h1 className="text-3xl font-bold">Request not found</h1>
        <p className="mt-2 text-ink/75">We could not find your earlier request.</p>
        {startOver("Request a tanker")}
      </>
    );
  } else if (!ticket) {
    content = <p className="text-ink/75">{failed ? "Can't connect. Trying again…" : "Loading…"}</p>;
  } else if (ticket.status === "on_the_way") {
    content = (
      <>
        <div className="-mx-6 -mt-6 rounded-t-2xl bg-sea px-6 pb-8 pt-7 text-white lg:-mx-8 lg:-mt-8">
          <h1 className="animate-pop text-3xl font-bold" aria-live="assertive">
            Your tanker is on the way
          </h1>
          <p className="mt-2">Please be home. Staff may call you.</p>
          <div className="relative mt-6 h-12" aria-hidden="true">
            <span className="absolute inset-x-0 bottom-1 h-0.5 animate-road bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.6)_0_14px,transparent_14px_24px)]" />
            <Icon name="home" className="absolute bottom-1.5 right-0 size-9" />
            <span className="absolute bottom-1 animate-approach" style={{ left: "70%" }}>
              <Icon name="truck" className="size-10 animate-drive" />
            </span>
          </div>
        </div>
        <p className="mt-5 font-semibold">
          {ticket.gallons.toLocaleString("en-US")} gallons to {ticket.area}
        </p>
        <p className="mt-2 text-xs text-ink/70">
          {failed ? "Can't refresh. Trying again…" : "This updates on its own."}
        </p>
      </>
    );
  } else if (ticket.status === "declined") {
    content = (
      <>
        <h1 className="text-3xl font-bold text-danger">Cancelled by staff</h1>
        <p className="mt-2 text-ink/75">
          Your tanker request was cancelled by the team. You can send a new one.
        </p>
        {startOver("Request again")}
      </>
    );
  } else if (ticket.status === "delivered") {
    content = (
      <>
        <h1 className="text-3xl font-bold">Tanker delivered</h1>
        <p className="mt-2 text-ink/75">Your request is complete.</p>
        {startOver("Request another")}
      </>
    );
  } else if (ticket.status === "cancelled") {
    content = (
      <>
        <h1 className="text-3xl font-bold">Request cancelled</h1>
        <p className="mt-2 text-ink/75">You cancelled it and left the queue.</p>
        {startOver("Request a tanker")}
      </>
    );
  } else {
    const ahead = (ticket.position ?? 1) - 1;
    content = (
      <>
        <div className="-mx-6 -mt-6 rounded-t-2xl bg-navy px-6 pb-8 pt-7 text-white lg:-mx-8 lg:-mt-8">
          <h1 className="text-xl font-semibold">Your place in the queue</h1>
          <p className="mt-3 font-display text-8xl font-bold leading-none text-water" aria-live="polite">
            {/* The key replays the animation when the place changes. */}
            <span key={ticket.position} className="inline-block animate-pop">
              #{ticket.position}
            </span>
          </p>
          <p className="mt-4 text-lg">
            {ahead === 0 ? "You're next." : `${ahead} ${ahead === 1 ? "request" : "requests"} ahead of you.`}
          </p>
          {/* The tanker drives closer as the queue moves. */}
          <div className="relative mt-6 h-12" aria-hidden="true">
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
            ["Water", `${ticket.gallons.toLocaleString("en-US")} gal`],
            ["Area", ticket.area],
            ["Requested", timeAgo(ticket.createdAt, now)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-ink/70">{label}</dt>
              <dd className="font-semibold wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs text-ink/70">
          {failed ? "Can't refresh. Trying again…" : "This updates on its own."}
        </p>

        <AlertsButton />

        {confirming ? (
          <div className="mt-6 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="btn btn-plain px-2"
            >
              Keep my place
            </button>
            <button type="button" onClick={cancel} className="btn bg-status-new px-2 text-white">
              Yes, cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-plain mt-6 w-full">
            Cancel request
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
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
