"use client";

import { useCallback, useEffect, useState } from "react";

interface State<T> {
  /** null until the first successful load. */
  data: T | null;
  /** When it was last loaded, used for "5 min ago". */
  now: number;
  failed: boolean;
  /** The server says it does not exist. */
  missing: boolean;
  /** The server wants a sign-in first. */
  signedOut: boolean;
}

/**
 * Loads JSON and refreshes it every few seconds while the page is visible,
 * or also while it is hidden if `whileHidden` is set.
 */
export function usePoll<T>(url: string, everyMs = 5000, whileHidden = false) {
  const [state, setState] = useState<State<T>>({
    data: null,
    now: 0,
    failed: false,
    missing: false,
    signedOut: false,
  });
  const [round, setRound] = useState(0);
  const refresh = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout>;

    async function load() {
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (response.status === 404 || response.status === 401) {
          const missing = response.status === 404;
          if (!stopped) {
            setState({ data: null, now: Date.now(), failed: false, missing, signedOut: !missing });
          }
        } else {
          if (!response.ok) throw new Error(`Status ${response.status}`);
          const data: T = await response.json();
          if (!stopped) {
            // An old copy kept for offline use counts as a failed refresh.
            const failed = response.headers.has("x-saved-copy");
            setState({ data, now: Date.now(), failed, missing: false, signedOut: false });
          }
        }
      } catch {
        // Keep showing the last answer and try again.
        if (!stopped) setState((old) => ({ ...old, failed: true }));
      }
      busy = false;
      if (!stopped) schedule();
    }

    function schedule() {
      timer = setTimeout(() => (document.hidden && !whileHidden ? schedule() : load()), everyMs);
    }

    const onVisible = () => {
      if (!document.hidden) load();
    };

    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url, everyMs, whileHidden, round]);

  return { ...state, refresh };
}
