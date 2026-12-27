export type ReportType = "leak" | "flood";
export type ReportStatus = "new" | "in_progress" | "fixed";
/** "cancelled" is by the resident, "declined" by staff. */
export type TankerStatus = "waiting" | "on_the_way" | "delivered" | "cancelled" | "declined";

export interface Report {
  id: string;
  type: ReportType;
  status: ReportStatus;
  lat: number;
  lng: number;
  note: string;
  hasPhoto: boolean;
  /** 1 (minor) to 5 (dangerous), set by Gemini. null until rated. */
  urgency: number | null;
  urgencyReason: string | null;
  /** The same reason in Urdu. */
  urgencyReasonUr: string | null;
  /** How many other people said it affects them too. */
  affected: number;
  createdAt: number;
  /** Sample data is always marked so it is never mistaken for a real report. */
  isDemo: boolean;
}

export interface TankerRequest {
  id: string;
  name: string;
  phone: string;
  area: string;
  address: string;
  gallons: number;
  status: TankerStatus;
  createdAt: number;
  isDemo: boolean;
}

export type NewReport = Pick<Report, "type" | "lat" | "lng" | "note"> &
  // id and createdAt are set by a phone that saved the report while offline.
  Partial<Pick<Report, "isDemo" | "id" | "createdAt">>;

export type ReportPatch = Partial<
  Pick<Report, "status" | "urgency" | "urgencyReason" | "urgencyReasonUr">
>;

export type NewTankerRequest = Pick<
  TankerRequest,
  "name" | "phone" | "area" | "address" | "gallons"
> &
  Partial<Pick<TankerRequest, "isDemo">>;

/** What the public may see of a tanker request: no name, phone or address. */
export type TankerTicket = Pick<
  TankerRequest,
  "id" | "status" | "area" | "gallons" | "createdAt"
> & {
  /** 1 is next in line. null when no longer waiting. */
  position: number | null;
};
