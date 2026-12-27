"use client";

import { useState } from "react";
import { confirmReport, useConfirmed } from "@/lib/use-confirmed";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

export default function ConfirmButton({ id, onDone }: { id: string; onDone: () => void }) {
  const t = useT();
  const confirmed = useConfirmed(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    const problem = await confirmReport(id);
    setError(problem ?? "");
    if (!problem) onDone();
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={confirm}
        disabled={busy || confirmed}
        className={`btn w-full px-3 text-sm ${
          confirmed ? "animate-pop bg-foam text-accent disabled:opacity-100" : "btn-main"
        }`}
      >
        <Icon name={confirmed ? "check" : "people"} className="size-4.5" />
        {t(confirmed ? "You're counted" : "Affects me too")}
      </button>
      {error && (
        <p role="alert" className="alert col-span-full">
          {t(error)}
        </p>
      )}
    </>
  );
}
