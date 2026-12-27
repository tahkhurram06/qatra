import type {
  NewReport,
  NewTankerRequest,
  Report,
  ReportPatch,
  TankerRequest,
  TankerStatus,
} from "../types";

/** Everything the app needs from a database. */
export interface Store {
  kind: "local" | "postgres";
  listReports(): Promise<Report[]>;
  /** `photo` is a compressed data URL, stored apart from the report. */
  createReport(input: NewReport, photo: string | null): Promise<Report>;
  getPhoto(reportId: string): Promise<string | null>;
  updateReport(id: string, patch: ReportPatch): Promise<Report | null>;
  /** Counts each device once. Returns the new total, or null if there is no such report. */
  confirmReport(id: string, device: string): Promise<number | null>;
  /** Oldest first, so list order is queue order. */
  listTankers(): Promise<TankerRequest[]>;
  createTanker(input: NewTankerRequest): Promise<TankerRequest>;
  updateTanker(id: string, status: TankerStatus): Promise<TankerRequest | null>;
}

export function buildReport(input: NewReport, hasPhoto: boolean): Report {
  return {
    id: input.id ?? crypto.randomUUID(),
    type: input.type,
    status: "new",
    lat: input.lat,
    lng: input.lng,
    note: input.note,
    hasPhoto,
    urgency: null,
    urgencyReason: null,
    urgencyReasonUr: null,
    affected: 0,
    createdAt: input.createdAt ?? Date.now(),
    isDemo: input.isDemo ?? false,
  };
}

export function buildTanker(input: NewTankerRequest): TankerRequest {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    phone: input.phone,
    area: input.area,
    address: input.address,
    gallons: input.gallons,
    status: "waiting",
    createdAt: Date.now(),
    isDemo: input.isDemo ?? false,
  };
}
