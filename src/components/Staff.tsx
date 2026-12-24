"use client";

import { useState } from "react";
import type { Report, TankerRequest } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import StaffLogin from "./StaffLogin";
import StaffQueue from "./StaffQueue";
import StaffReports from "./StaffReports";

export default function Staff() {
  const { data, now, failed, signedOut, refresh } = usePoll<{
    reports: Report[];
    tankers: TankerRequest[];
  }>("/api/staff");
  const [tab, setTab] = useState<"reports" | "tankers">("reports");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change(kind: "reports" | "tankers", id: string, status: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/staff/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        setError(body.error ?? "The change could not be saved.");
      }
      refresh();
    } catch {
      setError("No connection. The change was not saved.");
    }
    setBusy(false);
  }

  async function signOut() {
    await fetch("/api/staff/session", { method: "DELETE" }).catch(() => {});
    refresh();
  }

  if (signedOut) return <StaffLogin onDone={refresh} />;
  if (!data) {
    return (
      <p className="p-4 text-center text-navy/60">
        {failed ? "Can't connect. Trying again…" : "Loading…"}
      </p>
    );
  }

  const tabs = [
    {
      value: "reports",
      label: "Reports",
      count: data.reports.filter((r) => r.status !== "fixed").length,
    },
    {
      value: "tankers",
      label: "Tanker queue",
      count: data.tankers.filter((t) => t.status === "waiting").length,
    },
  ] as const;

  return (
    <section className="mx-auto max-w-md p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Staff</h1>
        <button type="button" onClick={signOut} className="text-sm underline">
          Sign out
        </button>
      </div>

      <div className="my-3 grid grid-cols-2 gap-1 rounded-full bg-white p-1">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`rounded-full py-2 text-sm font-semibold ${
              tab === item.value ? "bg-navy text-white" : ""
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {(error || failed) && (
        <p role="alert" className="mb-3 rounded-xl bg-status-new/10 p-3 text-sm text-status-new">
          {error || "Can't refresh. Trying again…"}
        </p>
      )}

      {tab === "reports" ? (
        <StaffReports
          reports={data.reports}
          now={now}
          busy={busy}
          onChange={(id, status) => change("reports", id, status)}
        />
      ) : (
        <StaffQueue
          tankers={data.tankers}
          now={now}
          busy={busy}
          onChange={(id, status) => change("tankers", id, status)}
        />
      )}
    </section>
  );
}
