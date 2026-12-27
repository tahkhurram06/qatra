"use client";

import Link from "next/link";
import { useEffect } from "react";
import { dismissNotice, flushOutbox, useOutbox } from "@/lib/outbox";
import { useOnline } from "@/lib/use-online";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

/** Says when there is no internet, and sends saved reports when it returns. */
export default function OfflineBar() {
  const t = useT();
  const online = useOnline();
  const { waiting, sentId, error } = useOutbox();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Keeps the app's files on the phone, so it can open without internet.
    navigator.serviceWorker.register("/sw.js").catch((problem) => console.error(problem));
  }, []);

  useEffect(() => {
    const tryNow = () => {
      if (!document.hidden) flushOutbox();
    };
    tryNow();
    window.addEventListener("online", tryNow);
    document.addEventListener("visibilitychange", tryNow);
    // The browser can think it is online when the signal is too weak to use.
    const timer = setInterval(tryNow, 15_000);
    return () => {
      window.removeEventListener("online", tryNow);
      document.removeEventListener("visibilitychange", tryNow);
      clearInterval(timer);
    };
  }, []);

  return (
    <div aria-live="polite">
      {(!online || waiting > 0) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-status-progress px-4 py-2 text-sm font-medium text-navy">
          <span className="min-w-0 flex-1">
            {!online && t("You're offline.") + " "}
            {waiting > 0
              ? t(
                  waiting === 1
                    ? "1 report saved on this phone, waiting to send."
                    : "{n} reports saved on this phone, waiting to send.",
                  { n: waiting },
                )
              : t("You can still report a problem. It sends when you're back.")}
          </span>
          {online && waiting > 0 && (
            <button type="button" onClick={() => flushOutbox()} className="font-bold underline">
              {t("Send now")}
            </button>
          )}
        </p>
      )}
      {(sentId || error) && (
        <p
          className={`flex animate-rise items-center gap-3 px-4 py-2 text-sm font-medium text-white ${
            error ? "bg-status-new" : "bg-status-fixed"
          }`}
        >
          {!error && <Icon name="check" className="size-4.5" />}
          <span className="min-w-0 flex-1">
            {error ? `${t("A saved report could not be sent.")} ${t(error)}` : t("Your saved report has been sent.")}
          </span>
          {!error && (
            <Link href={`/?report=${sentId}`} onClick={dismissNotice} className="font-bold underline">
              {t("See it")}
            </Link>
          )}
          <button type="button" onClick={dismissNotice} className="font-bold underline">
            {t("Close")}
          </button>
        </p>
      )}
    </div>
  );
}
