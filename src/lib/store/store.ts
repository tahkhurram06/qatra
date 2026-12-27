import "server-only";
import type {
  Account,
  HistoryEntry,
  NewReport,
  NewTankerRequest,
  Report,
  ReportStatus,
  TankerRequest,
  TankerStatus,
} from "../types";
import type { Db } from "./db";
import { SCHEMA, VERSION } from "./schema";

/** This many people nearby must say "still not fixed" to open a report again. */
export const VOTES_TO_REOPEN = 2;

export interface PushSub {
  endpoint: string;
  p256dh: string;
  auth: string;
  lang: string;
  device: string | null;
  lat: number | null;
  lng: number | null;
  ticketId: string | null;
  lastFloodAt: number | null;
}

// The app works in milliseconds; the database keeps proper timestamps.
const millis = (column: string, name: string) => `(extract(epoch from ${column}) * 1000)::float8 as "${name}"`;

const REPORT = `id, type, status, lat, lng, note, has_photo as "hasPhoto", urgency,
  urgency_reason as "urgencyReason", urgency_reason_ur as "urgencyReasonUr",
  ${millis("created_at", "createdAt")}, is_demo as "isDemo", held,
  ${millis("fixed_at", "fixedAt")}, has_after as "hasAfter", fix_ok as "fixOk",
  fix_reason as "fixReason", fix_reason_ur as "fixReasonUr", reopened,
  (select count(*)::int from confirmations where report_id = reports.id) as affected,
  (select count(*)::int from not_fixed where report_id = reports.id) as "notFixed"`;

const TANKER = `id, name, phone, area, address, gallons, status, ${millis("created_at", "createdAt")},
  is_demo as "isDemo", lat, lng, price, driver_token as "driverToken",
  driver_lat as "driverLat", driver_lng as "driverLng", ${millis("driver_at", "driverAt")}`;

const SUB = `endpoint, p256dh, auth, lang, device, lat, lng, ticket_id as "ticketId",
  ${millis("last_flood_at", "lastFloodAt")}`;

export function createStore(db: Db) {
  // Creates or updates the tables, so no SQL has to be run by hand.
  let ready: Promise<void> | null = null;
  function prepare() {
    ready ??= (async () => {
      const [table] = await db.query<{ yes: boolean }>(`select to_regclass('settings') is not null as yes`);
      const saved = table.yes
        ? await db.query<{ value: string }>("select value from settings where key = 'schema'")
        : [];
      if (saved[0]?.value !== VERSION) await db.run(SCHEMA);
    })().catch((error) => {
      ready = null;
      throw error;
    });
    return ready;
  }

  async function query<T>(text: string, values: unknown[] = []): Promise<T[]> {
    await prepare();
    return db.query<T>(text, values);
  }

  const getReport = async (id: string) =>
    (await query<Report>(`select ${REPORT} from reports where id = $1`, [id]))[0] ?? null;

  return {
    kind: db.kind,

    /** Every report, held ones included: callers for the public leave those out. */
    listReports: () => query<Report>(`select ${REPORT} from reports order by created_at desc`),
    getReport,

    async createReport(input: NewReport, photo: string, device: string) {
      const id = input.id ?? crypto.randomUUID();
      // One statement, so the report and its photo are saved together or not at all.
      await query(
        `with saved as (
           insert into reports (id, type, status, lat, lng, note, has_photo, created_at, device)
           values ($1, $2, 'new', $3, $4, $5, true, to_timestamp($6::float8 / 1000), $7)
           returning id
         )
         insert into photos (report_id, photo) select id, $8::text from saved`,
        [id, input.type, input.lat, input.lng, input.note, input.createdAt ?? Date.now(), device, photo],
      );
      return (await getReport(id))!;
    },

    async getPhoto(reportId: string, after = false) {
      const rows = await query<{ photo: string | null }>(
        `select ${after ? "after_photo" : "photo"} as photo from photos where report_id = $1`,
        [reportId],
      );
      return rows[0]?.photo ?? null;
    },

    async rate(id: string, r: { urgency: number; reason: string; reasonUr: string | null; held: boolean }) {
      await query(
        `update reports set urgency = $2, urgency_reason = $3, urgency_reason_ur = $4, held = $5
         where id = $1`,
        [id, r.urgency, r.reason, r.reasonUr, r.held],
      );
    },

    /** New or in progress: anything said about an earlier fix no longer applies. */
    async setStatus(id: string, status: Exclude<ReportStatus, "fixed">) {
      const rows = await query(
        `update reports set status = $2, fixed_at = null, has_after = false,
           fix_ok = null, fix_reason = null, fix_reason_ur = null
         where id = $1 returning id`,
        [id, status],
      );
      if (rows.length === 0) return null;
      await query("delete from not_fixed where report_id = $1", [id]);
      return getReport(id);
    },

    async markFixed(id: string, afterPhoto: string) {
      const rows = await query(
        `with changed as (
           update reports set status = 'fixed', fixed_at = now(), has_after = true,
             fix_ok = null, fix_reason = null, fix_reason_ur = null, reopened = false
           where id = $1 returning id
         )
         insert into photos (report_id, after_photo) select id, $2::text from changed
         on conflict (report_id) do update set after_photo = excluded.after_photo
         returning report_id`,
        [id, afterPhoto],
      );
      if (rows.length === 0) return null;
      await query("delete from not_fixed where report_id = $1", [id]);
      return getReport(id);
    },

    /** `fixedAt` names the fix that was judged: a late answer must not land on a newer photo. */
    async judgeFix(id: string, fixedAt: number, v: { ok: boolean; reason: string; reasonUr: string | null }) {
      await query(
        `update reports set fix_ok = $2, fix_reason = $3, fix_reason_ur = $4
         where id = $1 and status = 'fixed' and (extract(epoch from fixed_at) * 1000)::float8 = $5::float8`,
        [id, v.ok, v.reason, v.reasonUr, fixedAt],
      );
    },

    /** Counts each device once. Enough of them open the report again. */
    async notFixed(id: string, device: string) {
      await query(
        `insert into not_fixed (report_id, device)
         select id, $2::text from reports where id = $1 and status = 'fixed'
         on conflict do nothing`,
        [id, device],
      );
      const report = await getReport(id);
      if (!report || report.status !== "fixed") return null;
      if (report.notFixed < VOTES_TO_REOPEN) return { votes: report.notFixed, reopened: false };
      await this.setStatus(id, "new");
      await query("update reports set reopened = true where id = $1", [id]);
      return { votes: report.notFixed, reopened: true };
    },

    async publish(id: string) {
      await query("update reports set held = false where id = $1", [id]);
      return getReport(id);
    },

    /** "This affects me too". Returns the new total, or null if there is no such report. */
    async confirmReport(id: string, device: string) {
      await query(
        `insert into confirmations (report_id, device)
         select id, $2::text from reports where id = $1 and not held
         on conflict do nothing`,
        [id, device],
      );
      return (await getReport(id))?.affected ?? null;
    },

    /** Oldest first, so list order is queue order. */
    listTankers: () => query<TankerRequest>(`select ${TANKER} from tankers order by created_at`),

    async createTanker(input: NewTankerRequest) {
      const id = crypto.randomUUID();
      await query(
        `insert into tankers (id, name, phone, area, address, gallons, status, created_at, lat, lng)
         values ($1, $2, $3, $4, $5, $6, 'waiting', now(), $7, $8)`,
        [id, input.name, input.phone, input.area, input.address, input.gallons, input.lat, input.lng],
      );
      return { id };
    },

    /** Sending a tanker gives it a price and a driver link; other changes end the link. */
    async updateTanker(id: string, status: TankerStatus, sending?: { price: number; token: string }) {
      const change = sending
        ? `status = $2, price = $3, driver_token = $4, driver_lat = null, driver_lng = null, driver_at = null`
        : status === "waiting"
          ? `status = $2, price = null, driver_token = null, driver_lat = null, driver_lng = null, driver_at = null`
          : `status = $2, driver_token = null`;
      const rows = await query<TankerRequest>(
        `update tankers set ${change} where id = $1 returning ${TANKER}`,
        sending ? [id, status, sending.price, sending.token] : [id, status],
      );
      return rows[0] ?? null;
    },

    async tankerByToken(token: string) {
      const rows = await query<TankerRequest>(
        `select ${TANKER} from tankers where driver_token = $1 and status = 'on_the_way'`,
        [token],
      );
      return rows[0] ?? null;
    },

    async setDriverPlace(token: string, lat: number, lng: number) {
      const rows = await query(
        `update tankers set driver_lat = $2, driver_lng = $3, driver_at = now()
         where driver_token = $1 and status = 'on_the_way' returning id`,
        [token, lat, lng],
      );
      return rows.length > 0;
    },

    /** Records one use of `key`. False if it has been used `limit` times in the window. */
    async hit(key: string, windowMs: number, limit: number) {
      await query("delete from hits where at < now() - interval '1 day'");
      const rows = await query<{ n: number }>(
        `select count(*)::int as n from hits
         where key = $1 and at > now() - ($2::float8 * interval '1 millisecond')`,
        [key, windowMs],
      );
      if (rows[0].n >= limit) return false;
      await query("insert into hits (key) values ($1)", [key]);
      return true;
    },

    async findStaff(username: string) {
      const rows = await query<Account & { password: string }>(
        "select username, name, password, active from staff where username = $1",
        [username],
      );
      return rows[0] ?? null;
    },

    listStaff: () => query<Account>("select username, name, active from staff order by created_at"),

    async addStaff(username: string, name: string, password: string) {
      const rows = await query(
        `insert into staff (username, name, password) values ($1, $2, $3)
         on conflict do nothing returning username`,
        [username, name, password],
      );
      return rows.length > 0;
    },

    async setStaffActive(username: string, active: boolean) {
      const rows = await query("update staff set active = $2 where username = $1 returning username", [
        username,
        active,
      ]);
      return rows.length > 0;
    },

    async record(who: string, action: string) {
      await query("insert into history (id, who, action) values ($1, $2, $3)", [crypto.randomUUID(), who, action]);
    },

    history: (limit: number) =>
      query<HistoryEntry>(
        `select id, ${millis("at", "at")}, who, action from history order by history.at desc limit $1`,
        [limit],
      ),

    async setting(key: string) {
      return (await query<{ value: string }>("select value from settings where key = $1", [key]))[0]?.value ?? null;
    },

    /** Keeps the first value saved, even if two servers try at once. */
    async saveSettingOnce(key: string, value: string) {
      await query("insert into settings (key, value) values ($1, $2) on conflict do nothing", [key, value]);
    },

    /** Adds to what is already known about this phone; only given fields change. */
    async saveSub(
      sub: Pick<PushSub, "endpoint" | "p256dh" | "auth" | "lang" | "device">,
      extra: { home?: { lat: number; lng: number } | null; ticketId?: string },
    ) {
      await query(
        `insert into push_subs (endpoint, p256dh, auth, lang, device) values ($1, $2, $3, $4, $5)
         on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth,
           lang = excluded.lang, device = excluded.device`,
        [sub.endpoint, sub.p256dh, sub.auth, sub.lang, sub.device],
      );
      if (extra.home !== undefined) {
        await query("update push_subs set lat = $2, lng = $3 where endpoint = $1", [
          sub.endpoint,
          extra.home?.lat ?? null,
          extra.home?.lng ?? null,
        ]);
      }
      if (extra.ticketId) {
        await query("update push_subs set ticket_id = $2 where endpoint = $1", [sub.endpoint, extra.ticketId]);
      }
    },

    subsForTicket: (ticketId: string) => query<PushSub>(`select ${SUB} from push_subs where ticket_id = $1`, [ticketId]),
    subsWithHome: () => query<PushSub>(`select ${SUB} from push_subs where lat is not null`),

    async floodSent(endpoint: string) {
      await query("update push_subs set last_flood_at = now() where endpoint = $1", [endpoint]);
    },

    async deleteSub(endpoint: string) {
      await query("delete from push_subs where endpoint = $1", [endpoint]);
    },
  };
}

export type Store = ReturnType<typeof createStore>;
