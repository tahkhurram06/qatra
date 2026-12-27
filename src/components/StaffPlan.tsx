"use client";

import { useState } from "react";
import { TYPE_LABEL } from "@/lib/labels";
import type { Report } from "@/lib/types";
import Icon from "./Icon";

interface Plan {
  summary: string;
  steps: { reportId: string; action: string; why: string }[];
}

/** Gemini reads the open reports and suggests what to attend first. */
export default function StaffPlan(props: { reports: Report[]; onOpen: (id: string) => void }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/staff/plan", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (response.ok) setPlan(data);
      else setError(data.error ?? "Gemini could not make a plan right now.");
    } catch {
      setError("No connection. Check your internet and try again.");
    }
    setBusy(false);
  }

  return (
    <section className="mt-5 rounded-2xl bg-navy p-5 text-white lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">What should we fix first?</h2>
          <p className="text-sm text-white/80">
            Gemini compares urgency, people affected and waiting time. You decide.
          </p>
        </div>
        <button
          type="button"
          onClick={ask}
          disabled={busy}
          className="btn bg-white px-4 py-2.5 text-sm text-navy hover:bg-foam disabled:opacity-70"
        >
          <Icon name="plan" className={`size-4.5 ${busy ? "animate-spin" : ""}`} />
          {busy ? "Reading the reports…" : plan ? "Update the plan" : "Ask Gemini"}
        </button>
      </div>

      <div aria-live="polite">
        {error && <p className="mt-4 rounded-xl bg-white p-3 text-sm text-status-new">{error}</p>}
        {plan && !busy && (
          <>
            <p className="mt-4 animate-rise border-t border-white/20 pt-4">{plan.summary}</p>
            <ol className="mt-3 grid gap-3 lg:grid-cols-3">
              {plan.steps.map((step, index) => {
                const report = props.reports.find((r) => r.id === step.reportId);
                if (!report) return null;
                return (
                  <li
                    key={step.reportId}
                    className="flex animate-rise flex-col rounded-xl bg-white/10 p-4"
                    style={{ animationDelay: `${(index + 1) * 120}ms` }}
                  >
                    <p className="flex items-center gap-2 text-sm text-white/80">
                      <span className="font-display text-2xl font-bold leading-none text-water">
                        {index + 1}
                      </span>
                      {TYPE_LABEL[report.type]}
                      {report.isDemo && " (demo data)"}
                    </p>
                    <p className="mt-2 font-semibold">{step.action}</p>
                    <p className="mt-1 flex-1 text-sm text-white/85">{step.why}</p>
                    <button
                      type="button"
                      onClick={() => props.onOpen(report.id)}
                      className="mt-3 self-start text-sm font-semibold text-water underline"
                    >
                      Go to report
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
