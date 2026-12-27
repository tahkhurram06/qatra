"use client";

import { useState } from "react";
import { timeAgo } from "@/lib/labels";
import type { TankerRequest, TankerStatus } from "@/lib/types";
import { DemoTag } from "./Tags";
import { MAX_PRICE } from "@/lib/tanker-rules";

const CLOSED: Partial<Record<TankerStatus, string>> = {
  delivered: "Delivered",
  cancelled: "Cancelled by resident",
  declined: "Cancelled by staff",
};

export default function StaffQueue(props: {
  tankers: TankerRequest[];
  now: number;
  busy: boolean;
  onChange: (id: string, status: TankerStatus, price?: number) => void;
}) {
  /** The request whose price is being entered. */
  const [pricing, setPricing] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const driverLink = (tanker: TankerRequest) => `${window.location.origin}/driver/${tanker.driverToken}`;
  // A second tap is needed to cancel someone's request.
  const [cancelling, setCancelling] = useState<string | null>(null);

  // The list arrives oldest first, which is the queue order.
  const waiting = props.tankers.filter((t) => t.status === "waiting");
  const coming = props.tankers.filter((t) => t.status === "on_the_way");
  const closed = props.tankers.filter((t) => t.status in CLOSED).reverse().slice(0, 10);

  function card(tanker: TankerRequest, place: number | null) {
    const sent = tanker.status === "on_the_way";
    return (
      <li key={tanker.id} className={`card p-4 ${sent ? "outline-2 outline-water" : ""}`}>
        <div className="flex gap-3">
          {place !== null && (
            <span className="font-display text-3xl font-bold leading-none text-accent">#{place}</span>
          )}
          <div className="min-w-0 flex-1 wrap-break-word">
            <h3 className="font-semibold">
              {tanker.name} · {tanker.gallons.toLocaleString("en-US")} gallons
            </h3>
            <p className="text-sm">
              {tanker.address}, {tanker.area}
            </p>
            <p className="text-sm">
              <a href={`tel:${tanker.phone}`} className="underline">
                {tanker.phone}
              </a>
              <span className="text-ink/70"> · {timeAgo(tanker.createdAt, props.now)} </span>
              {tanker.isDemo && <DemoTag />}
            </p>
            {tanker.lat !== null && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${tanker.lat}&mlon=${tanker.lng}#map=17/${tanker.lat}/${tanker.lng}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-accent underline"
              >
                Open location
              </a>
            )}
          </div>
        </div>
        {sent && tanker.price !== null && (
          <p className="mt-2 text-sm font-semibold">Agreed price: Rs {tanker.price.toLocaleString("en-US")}</p>
        )}
        {sent && tanker.driverToken && (
          <div className="mt-2 rounded-xl bg-mist p-3 text-sm">
            <p className="font-semibold">Driver&apos;s link</p>
            <p className="text-ink/70">
              {tanker.driverAt ? `Driver last seen ${timeAgo(tanker.driverAt, props.now)}` : "Not sharing location yet"}
            </p>
            <div className="mt-2 flex gap-4 font-semibold">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(driverLink(tanker));
                  setCopied(tanker.id);
                }}
                className="underline"
              >
                {copied === tanker.id ? "Copied" : "Copy"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Qatra delivery. Open for the address, then tap "Share my location": ${driverLink(tanker)}`)}`}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Send on WhatsApp
              </a>
              <a href={driverLink(tanker)} target="_blank" rel="noreferrer" className="underline">
                Open
              </a>
            </div>
          </div>
        )}
        {pricing === tanker.id && !sent && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const price = Number(new FormData(event.currentTarget).get("price"));
              setPricing(null);
              props.onChange(tanker.id, "on_the_way", price);
            }}
            className="mt-3 flex items-end gap-2"
          >
            <label className="min-w-0 flex-1 text-sm font-semibold">
              Agreed price (Rs)
              <input name="price" type="number" min={0} max={MAX_PRICE} step={1} required autoFocus className="field" />
            </label>
            <button type="submit" disabled={props.busy} className="btn btn-main px-4 py-2.5 text-sm">
              Send tanker
            </button>
          </form>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={props.busy}
            onClick={() =>
              sent ? props.onChange(tanker.id, "delivered") : setPricing(pricing === tanker.id ? null : tanker.id)
            }
            className={`rounded-lg py-2 text-sm font-semibold text-white disabled:opacity-40 ${
              sent ? "bg-status-fixed" : "bg-sea"
            }`}
          >
            {sent ? "Delivered" : "Send"}
          </button>
          <button
            type="button"
            disabled={props.busy}
            onClick={() => {
              if (cancelling !== tanker.id) return setCancelling(tanker.id);
              setCancelling(null);
              props.onChange(tanker.id, "declined");
            }}
            onBlur={() => setCancelling(null)}
            className={`rounded-lg py-2 text-sm font-semibold disabled:opacity-40 ${
              cancelling === tanker.id ? "bg-status-new text-white" : "border border-ink/20 hover:border-ink/50"
            }`}
          >
            {cancelling === tanker.id ? "Tap again to cancel" : "Cancel"}
          </button>
        </div>
        {sent && (
          <button
            type="button"
            disabled={props.busy}
            onClick={() => props.onChange(tanker.id, "waiting")}
            className="mt-2 text-sm underline disabled:opacity-40"
          >
            Not sent yet, back to the queue
          </button>
        )}
      </li>
    );
  }

  return (
    <>
      {coming.length > 0 && (
        <>
          <h3 className="mb-2 font-sans text-sm font-semibold tracking-normal">On the way</h3>
          <ul className="mb-4 space-y-3">{coming.map((tanker) => card(tanker, null))}</ul>
        </>
      )}
      {waiting.length === 0 && <p className="card p-6 text-center text-ink/75">No one is waiting.</p>}
      <ol className="space-y-3">{waiting.map((tanker, index) => card(tanker, index + 1))}</ol>

      {closed.length > 0 && (
        <>
          <h2 className="mb-3 mt-6 text-xl font-bold">Recently closed</h2>
          <ul className="card divide-y divide-ink/10 px-4">
            {closed.map((tanker) => (
              <li key={tanker.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0 wrap-break-word">
                  {tanker.name} · {CLOSED[tanker.status]}
                </span>
                <button
                  type="button"
                  disabled={props.busy}
                  onClick={() => props.onChange(tanker.id, "waiting")}
                  className="shrink-0 underline disabled:opacity-40"
                >
                  Undo
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
