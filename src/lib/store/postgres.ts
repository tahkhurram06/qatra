import "server-only";
import { Pool } from "pg";
import type { Report, TankerRequest } from "../types";
import { buildReport, buildTanker, type Store } from "./store";

// Row level security is switched on with no policies, so hosts such as Supabase
// can't expose these tables through their public API. The app connects as the
// table owner, which is not affected.
const SCHEMA = `
  select pg_advisory_xact_lock(727001);

  create table if not exists reports (
    id text primary key,
    type text not null check (type in ('leak', 'flood')),
    status text not null check (status in ('new', 'in_progress', 'fixed')),
    lat double precision not null,
    lng double precision not null,
    note text not null,
    has_photo boolean not null,
    urgency smallint check (urgency between 1 and 5),
    urgency_reason text,
    created_at timestamptz not null,
    is_demo boolean not null default false
  );
  create index if not exists reports_created_at on reports (created_at desc);

  create table if not exists photos (
    report_id text primary key references reports (id) on delete cascade,
    photo text not null
  );

  create table if not exists tankers (
    id text primary key,
    name text not null,
    phone text not null,
    area text not null,
    address text not null,
    gallons integer not null,
    status text not null,
    created_at timestamptz not null,
    is_demo boolean not null default false
  );
  create index if not exists tankers_created_at on tankers (created_at);
  -- Replaced each time, so older databases learn the newer statuses.
  alter table tankers drop constraint if exists tankers_status_check;
  alter table tankers add constraint tankers_status_check
    check (status in ('waiting', 'on_the_way', 'delivered', 'cancelled', 'declined'));

  create table if not exists confirmations (
    report_id text not null references reports (id) on delete cascade,
    device text not null,
    primary key (report_id, device)
  );

  alter table reports add column if not exists urgency_reason_ur text;

  alter table confirmations enable row level security;
  alter table reports enable row level security;
  alter table photos enable row level security;
  alter table tankers enable row level security;
`;

// The app works in milliseconds; the database keeps proper timestamps.
const MILLIS = `(extract(epoch from created_at) * 1000)::float8 as "createdAt"`;

const REPORT = `id, type, status, lat, lng, note, has_photo as "hasPhoto", urgency,
  urgency_reason as "urgencyReason", urgency_reason_ur as "urgencyReasonUr", ${MILLIS}, is_demo as "isDemo",
  (select count(*)::int from confirmations where report_id = reports.id) as affected`;

const TANKER = `id, name, phone, area, address, gallons, status, ${MILLIS}, is_demo as "isDemo"`;

export function createPostgresStore(url: string): Store {
  const address = new URL(url);
  const local = ["localhost", "127.0.0.1"].includes(address.hostname);
  // The driver would let this override the SSL setting below.
  address.searchParams.delete("sslmode");
  const pool = new Pool({
    connectionString: address.toString(),
    // Encrypted. Supabase signs with its own authority, so it isn't verified here.
    ssl: local ? false : { rejectUnauthorized: false },
    max: 3,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
  });
  // A dropped idle connection must not stop the server; the next query reconnects.
  pool.on("error", (error) => console.error("Database connection lost:", error.message));

  // Creates or updates the tables, so no SQL has to be run by hand. It looks for
  // the newest change, so databases from an earlier version are brought up to date.
  let ready: Promise<void> | null = null;
  function prepare() {
    ready ??= (async () => {
      const found = await pool.query(
        `select to_regclass('confirmations') is not null and exists (
           select 1 from pg_constraint
           where conrelid = to_regclass('tankers') and conname = 'tankers_status_check'
             and pg_get_constraintdef(oid) like '%on_the_way%'
         ) and exists (
           select 1 from pg_attribute
           where attrelid = to_regclass('reports') and attname = 'urgency_reason_ur'
         ) as yes`,
      );
      if (!found.rows[0].yes) await pool.query(SCHEMA);
    })().catch((error) => {
      ready = null;
      throw error;
    });
    return ready;
  }

  async function query<T>(text: string, values: unknown[] = []): Promise<T[]> {
    await prepare();
    return (await pool.query(text, values)).rows as T[];
  }

  return {
    kind: "postgres",

    listReports: () => query<Report>(`select ${REPORT} from reports order by created_at desc`),

    async createReport(input, photo) {
      const r = buildReport(input, photo !== null);
      // One statement, so the report and its photo are saved together or not at all.
      await query(
        `with saved as (
           insert into reports (id, type, status, lat, lng, note, has_photo, created_at, is_demo)
           values ($1, $2, $3, $4, $5, $6, $7, to_timestamp($8::float8 / 1000), $9)
           returning id
         )
         insert into photos (report_id, photo)
         select id, $10::text from saved where $10::text is not null`,
        [r.id, r.type, r.status, r.lat, r.lng, r.note, r.hasPhoto, r.createdAt, r.isDemo, photo],
      );
      return r;
    },

    async getPhoto(reportId) {
      const rows = await query<{ photo: string }>("select photo from photos where report_id = $1", [
        reportId,
      ]);
      return rows[0]?.photo ?? null;
    },

    async updateReport(id, patch) {
      const columns = { status: "status", urgency: "urgency", urgencyReason: "urgency_reason", urgencyReasonUr: "urgency_reason_ur" };
      const changes = Object.entries(columns).filter(([key]) => key in patch);
      const rows = await query<Report>(
        changes.length
          ? `update reports set ${changes.map(([, column], i) => `${column} = $${i + 2}`).join(", ")}
             where id = $1 returning ${REPORT}`
          : `select ${REPORT} from reports where id = $1`,
        [id, ...changes.map(([key]) => patch[key as keyof typeof patch])],
      );
      return rows[0] ?? null;
    },

    async confirmReport(id, device) {
      await query(
        `insert into confirmations (report_id, device)
         select id, $2::text from reports where id = $1
         on conflict do nothing`,
        [id, device],
      );
      const rows = await query<Report>(`select ${REPORT} from reports where id = $1`, [id]);
      return rows[0]?.affected ?? null;
    },

    listTankers: () => query<TankerRequest>(`select ${TANKER} from tankers order by created_at`),

    async createTanker(input) {
      const t = buildTanker(input);
      await query(
        `insert into tankers (id, name, phone, area, address, gallons, status, created_at, is_demo)
         values ($1, $2, $3, $4, $5, $6, $7, to_timestamp($8::float8 / 1000), $9)`,
        [t.id, t.name, t.phone, t.area, t.address, t.gallons, t.status, t.createdAt, t.isDemo],
      );
      return t;
    },

    async updateTanker(id, status) {
      const rows = await query<TankerRequest>(
        `update tankers set status = $2 where id = $1 returning ${TANKER}`,
        [id, status],
      );
      return rows[0] ?? null;
    },
  };
}
