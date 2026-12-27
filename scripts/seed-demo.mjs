// Fills the database with sample data, every row marked as demo data.
// Running it again replaces the old demo rows. Real entries are never touched.
// Open the app once after an update first, so the tables are up to date.
//
//   node scripts/seed-demo.mjs           add or refresh the demo data
//   node scripts/seed-demo.mjs --remove  delete the demo data
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import pg from "pg";

const env = parseEnv(readFileSync(new URL("../.env.local", import.meta.url), "utf8"));
if (!env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first.");
const address = new URL(env.DATABASE_URL);
address.searchParams.delete("sslmode");

// type, status, latitude, longitude, hours ago, note, hours to fix (if fixed)
const REPORTS = [
  // Three open floods close together, which sets off the flood warning.
  ["flood", "new", 24.9204, 67.0921, 0.5, "Water above ankle height near the main road."],
  ["flood", "new", 24.9229, 67.0948, 1, "Drain overflowing, motorbikes are stuck."],
  ["flood", "in_progress", 24.9188, 67.0956, 2, "Street still under water after the rain."],
  ["leak", "new", 24.8138, 67.0299, 3, "Pipe leaking onto the footpath."],
  ["leak", "in_progress", 24.9425, 67.0478, 8, "Clean water running from a broken line."],
  ["leak", "fixed", 24.8712, 67.0587, 26, "Valve was leaking at the corner.", 9],
  ["flood", "fixed", 24.8934, 67.1801, 30, "Underpass had standing water.", 5],
  ["leak", "new", 24.8844, 66.9922, 5, "Leak near the shops, road getting damaged."],
];

// area, address, gallons, status, hours ago
const TANKERS = [
  ["Gulshan-e-Iqbal", "Demo address, Block 5", 2000, "delivered", 6],
  ["North Nazimabad", "Demo address, Block H", 1000, "waiting", 3],
  ["Korangi", "Demo address, Sector 31", 3000, "waiting", 2],
];

const db = new pg.Client({
  connectionString: address.toString(),
  ssl: { rejectUnauthorized: false },
});
await db.connect();
try {
  await db.query("begin");
  await db.query("delete from reports where is_demo");
  await db.query("delete from tankers where is_demo");
  if (!process.argv.includes("--remove")) {
    const ago = (hours) => new Date(Date.now() - hours * 3_600_000);
    for (const [type, status, lat, lng, hours, note, fixHours] of REPORTS) {
      await db.query(
        `insert into reports (id, type, status, lat, lng, note, has_photo, created_at, is_demo, fixed_at)
         values ($1, $2, $3, $4, $5, $6, false, $7, true, $8)`,
        [crypto.randomUUID(), type, status, lat, lng, note, ago(hours), fixHours ? ago(hours - fixHours) : null],
      );
    }
    for (const [i, [area, street, gallons, status, hours]] of TANKERS.entries()) {
      await db.query(
        `insert into tankers (id, name, phone, area, address, gallons, status, created_at, is_demo)
         values ($1, $2, $3, $4, $5, $6, $7, $8, true)`,
        [crypto.randomUUID(), `Demo resident ${i + 1}`, `0300000000${i}`, area, street, gallons, status, ago(hours)],
      );
    }
  }
  await db.query("commit");
  const { rows } = await db.query(
    `select (select count(*) from reports where is_demo)::int as "demoReports",
            (select count(*) from reports where not is_demo)::int as "realReports",
            (select count(*) from tankers where is_demo)::int as "demoTankers",
            (select count(*) from tankers where not is_demo)::int as "realTankers"`,
  );
  console.log(JSON.stringify(rows[0]));
} finally {
  await db.end();
}
