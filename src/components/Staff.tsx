"use client";

import { useState } from "react";
import { timeAgo } from "@/lib/labels";
import type { Account, HistoryEntry, Member, Report, TankerRequest } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";
import CountUp from "./CountUp";
import StaffLogin from "./StaffLogin";
import StaffPlan from "./StaffPlan";
import StaffQueue from "./StaffQueue";
import StaffReports from "./StaffReports";
import StaffTeam from "./StaffTeam";

export default function Staff() {
  const { data, now, failed, signedOut, refresh } = usePoll<{
    me: Member;
    reports: Report[];
    tankers: TankerRequest[];
    history: HistoryEntry[];
    team: Account[];
  }>("/api/staff");
  const [tab, setTab] = useState<"reports" | "tankers">("reports");
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function change(kind: "reports" | "tankers", id: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/staff/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const answer = await response.json().catch(() => ({}));
        setError(answer.error ?? "The change could not be saved.");
      }
      refresh();
    } catch {
      setError("No connection. The change was not saved.");
    }
    setBusy(false);
  }

  function openReport(id: string) {
    setTab("reports");
    setHighlight(id);
    // After the list is on screen: on phones it may have been hidden.
    requestAnimationFrame(() =>
      document.getElementById(`report-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  }

  async function signOut() {
    await fetch("/api/staff/session", { method: "DELETE" }).catch(() => {});
    refresh();
  }

  if (signedOut) return <StaffLogin onDone={refresh} />;
  if (!data) {
    return (
      <p className="p-4 text-center text-ink/60">
        {failed ? "Can't connect. Trying again…" : "Loading…"}
      </p>
    );
  }

  const open = data.reports.filter((r) => r.status !== "fixed" && !r.held);
  const waiting = data.tankers.filter((t) => t.status === "waiting");
  const totals = [
    { label: "New reports", value: open.filter((r) => r.status === "new").length },
    { label: "In progress", value: open.filter((r) => r.status === "in_progress").length },
    { label: "High urgency, not fixed", value: open.filter((r) => (r.urgency ?? 0) >= 4).length },
    { label: "Waiting for a tanker", value: waiting.length },
  ];
  const tabs = [
    { value: "reports", label: "Reports", count: open.length },
    { value: "tankers", label: "Tanker queue", count: waiting.length },
  ] as const;

  return (
    <div dir="ltr" lang="en" data-english className="mx-auto max-w-7xl p-4 pb-8 lg:p-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold lg:text-4xl">Staff dashboard</h1>
          <p className="text-sm text-ink/70">Signed in as {data.me.name}</p>
        </div>
        <button type="button" onClick={signOut} className="btn btn-plain px-4 py-2 text-sm">
          Sign out
        </button>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map((total) => (
          <div key={total.label} className="card flex flex-col-reverse p-4 lg:p-5">
            <dt className="mt-1 text-sm text-ink/75">{total.label}</dt>
            <dd className="font-display text-4xl font-bold leading-none"><CountUp value={total.value} /></dd>
          </div>
        ))}
      </dl>

      {open.length > 0 && <StaffPlan reports={data.reports} onOpen={openReport} />}

      {/* Phones show one list at a time; laptops show both. */}
      <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-ink/10 p-1 lg:hidden">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`rounded-lg py-2 text-sm font-semibold ${
              tab === item.value ? "bg-surface shadow-sm" : "text-ink/75"
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {(error || failed) && (
        <p role="alert" className="alert mt-4">
          {error || "Can't refresh. Trying again…"}
        </p>
      )}

      <div className="mt-5 items-start gap-6 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className={tab === "reports" ? "" : "hidden lg:block"}>
          <h2 className="mb-3 text-xl font-bold">Reports, most urgent first</h2>
          <StaffReports
            reports={data.reports}
            highlight={highlight}
            now={now}
            busy={busy}
            onChange={(id, body) => change("reports", id, body)}
          />
        </section>
        <section className={tab === "tankers" ? "" : "hidden lg:block"}>
          <h2 className="mb-3 text-xl font-bold">Tanker queue</h2>
          <StaffQueue
            tankers={data.tankers}
            now={now}
            busy={busy}
            onChange={(id, status, price) => change("tankers", id, { status, price })}
          />
        </section>
      </div>

      <details className="card mt-6 p-4">
        <summary className="cursor-pointer text-lg font-bold">History: who changed what</summary>
        {data.history.length === 0 && <p className="mt-3 text-sm text-ink/70">No changes recorded yet.</p>}
        <ul className="mt-2 divide-y divide-ink/10">
          {data.history.map((entry) => (
            <li key={entry.id} className="py-2 text-sm">
              <strong>{entry.who}</strong> · {entry.action}
              <span className="text-ink/60"> · {timeAgo(entry.at, now)}</span>
            </li>
          ))}
        </ul>
      </details>
      {data.me.admin && <StaffTeam team={data.team} onChanged={refresh} />}
    </div>
  );
}
