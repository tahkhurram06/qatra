"use client";

import { useState } from "react";
import { timeAgo } from "@/lib/labels";
import type { TankerRequest, TankerStatus } from "@/lib/types";

export default function StaffQueue(props: {
  tankers: TankerRequest[];
  now: number;
  busy: boolean;
  onChange: (id: string, status: TankerStatus) => void;
}) {
  // A second tap is needed to cancel someone's request.
  const [cancelling, setCancelling] = useState<string | null>(null);

  // The list arrives oldest first, which is the queue order.
  const waiting = props.tankers.filter((t) => t.status === "waiting");
  const closed = props.tankers.filter((t) => t.status !== "waiting").reverse().slice(0, 10);

  return (
    <>
      {waiting.length === 0 && <p className="p-4 text-center text-navy/60">No one is waiting.</p>}
      <ol className="space-y-3">
        {waiting.map((tanker, index) => (
          <li key={tanker.id} className="rounded-xl bg-white p-3 shadow-sm">
            <div className="flex gap-3">
              <span className="text-2xl font-bold">#{index + 1}</span>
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
                  <span className="text-navy/60"> · {timeAgo(tanker.createdAt, props.now)}</span>
                  {tanker.isDemo && <span className="text-navy/60"> · Demo data</span>}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={props.busy}
                onClick={() => props.onChange(tanker.id, "delivered")}
                className="rounded-full bg-status-fixed py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Delivered
              </button>
              <button
                type="button"
                disabled={props.busy}
                onClick={() => {
                  if (cancelling !== tanker.id) return setCancelling(tanker.id);
                  setCancelling(null);
                  props.onChange(tanker.id, "cancelled");
                }}
                onBlur={() => setCancelling(null)}
                className={`rounded-full py-2 text-sm font-semibold disabled:opacity-40 ${
                  cancelling === tanker.id ? "bg-status-new text-white" : "border border-navy/20"
                }`}
              >
                {cancelling === tanker.id ? "Tap again to cancel" : "Cancel"}
              </button>
            </div>
          </li>
        ))}
      </ol>

      {closed.length > 0 && (
        <>
          <h2 className="mb-2 mt-6 font-semibold">Recently closed</h2>
          <ul className="divide-y divide-navy/10 rounded-xl bg-white px-3">
            {closed.map((tanker) => (
              <li key={tanker.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 wrap-break-word">
                  {tanker.name} · {tanker.status === "delivered" ? "Delivered" : "Cancelled"}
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
