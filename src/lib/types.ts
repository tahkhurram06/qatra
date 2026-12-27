export type ReportType = "leak" | "flood";
export type ReportStatus = "new" | "in_progress" | "fixed";
/** "cancelled" is by the resident, "declined" by staff. */
export type TankerStatus = "waiting" | "on_the_way" | "delivered" | "cancelled" | "declined";

export interface Point {
  lat: number;
  lng: number;
}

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
  /** Gemini saw no water problem in the photo: hidden until staff publish it. */
  held: boolean;
  fixedAt: number | null;
  /** Staff added a photo of the finished work. */
  hasAfter: boolean;
  /** Gemini's opinion after comparing the two photos. null until compared. */
  fixOk: boolean | null;
  fixReason: string | null;
  fixReasonUr: string | null;
  /** People nearby who say it is still not fixed. */
  notFixed: number;
  /** It was marked fixed, and residents opened it again. */
  reopened: boolean;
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
  /** Where to deliver, if the resident shared it. */
  lat: number | null;
  lng: number | null;
  /** Agreed price in rupees, set when the tanker is sent. */
  price: number | null;
  /** The secret in the driver's link. */
  driverToken: string | null;
  driverLat: number | null;
  driverLng: number | null;
  /** When the driver's phone last said where it was. */
  driverAt: number | null;
}

export type NewReport = Pick<Report, "type" | "lat" | "lng" | "note"> &
  // id and createdAt are set by a phone that saved the report while offline.
  Partial<Pick<Report, "isDemo" | "id" | "createdAt">>;

export type NewTankerRequest = Pick<
  TankerRequest,
  "name" | "phone" | "area" | "address" | "gallons" | "lat" | "lng"
>;

/** What the public may see of a tanker request: no name, phone or address. */
export type TankerTicket = Pick<
  TankerRequest,
  "id" | "status" | "area" | "gallons" | "createdAt" | "price"
> & {
  /** 1 is next in line. null when no longer waiting. */
  position: number | null;
  home: Point | null;
  truck: (Point & { at: number }) | null;
};

/** A signed-in member of staff. */
export interface Member {
  username: string;
  name: string;
  /** Signed in with the main password: may add and remove accounts. */
  admin: boolean;
}

export interface Account {
  username: string;
  name: string;
  active: boolean;
}

export interface HistoryEntry {
  id: string;
  at: number;
  who: string;
  action: string;
}
