// The tables. Everything here is safe to run again on a database that already
// has data, so an older database is brought up to date on its first use.

/** Raise this whenever the tables below change. */
export const VERSION = "2";

export const SCHEMA = `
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
  alter table reports add column if not exists urgency_reason_ur text;
  alter table reports add column if not exists held boolean not null default false;
  alter table reports add column if not exists device text;
  alter table reports add column if not exists fixed_at timestamptz;
  alter table reports add column if not exists has_after boolean not null default false;
  alter table reports add column if not exists fix_ok boolean;
  alter table reports add column if not exists fix_reason text;
  alter table reports add column if not exists fix_reason_ur text;
  alter table reports add column if not exists reopened boolean not null default false;

  create table if not exists photos (
    report_id text primary key references reports (id) on delete cascade,
    photo text
  );
  -- A report without a first photo may still get an "after" one.
  alter table photos alter column photo drop not null;
  alter table photos add column if not exists after_photo text;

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
  alter table tankers add column if not exists lat double precision;
  alter table tankers add column if not exists lng double precision;
  alter table tankers add column if not exists price integer;
  alter table tankers add column if not exists driver_token text;
  alter table tankers add column if not exists driver_lat double precision;
  alter table tankers add column if not exists driver_lng double precision;
  alter table tankers add column if not exists driver_at timestamptz;

  create table if not exists confirmations (
    report_id text not null references reports (id) on delete cascade,
    device text not null,
    primary key (report_id, device)
  );

  create table if not exists not_fixed (
    report_id text not null references reports (id) on delete cascade,
    device text not null,
    primary key (report_id, device)
  );

  create table if not exists staff (
    username text primary key,
    name text not null,
    password text not null,
    active boolean not null default true,
    created_at timestamptz not null default now()
  );

  create table if not exists history (
    id text primary key,
    at timestamptz not null default now(),
    who text not null,
    action text not null
  );
  create index if not exists history_at on history (at desc);

  -- Phones that asked for alerts.
  create table if not exists push_subs (
    endpoint text primary key,
    p256dh text not null,
    auth text not null,
    lang text not null default 'en',
    device text,
    lat double precision,
    lng double precision,
    ticket_id text,
    last_flood_at timestamptz
  );

  -- Recent actions, for limiting how often one phone or address may repeat them.
  create table if not exists hits (
    key text not null,
    at timestamptz not null default now()
  );
  create index if not exists hits_key on hits (key, at);

  create table if not exists settings (
    key text primary key,
    value text not null
  );

  alter table reports enable row level security;
  alter table photos enable row level security;
  alter table tankers enable row level security;
  alter table confirmations enable row level security;
  alter table not_fixed enable row level security;
  alter table staff enable row level security;
  alter table history enable row level security;
  alter table push_subs enable row level security;
  alter table hits enable row level security;
  alter table settings enable row level security;

  insert into settings (key, value) values ('schema', '${VERSION}')
    on conflict (key) do update set value = excluded.value;
`;
