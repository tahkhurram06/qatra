"use client";

import type { Report } from "./types";
import { usePoll } from "./use-poll";

/** The report list, refreshed every few seconds. */
export function useReports() {
  const { data, now, failed, refresh } = usePoll<Report[]>("/api/reports");
  return { reports: data, now, failed, refresh };
}
