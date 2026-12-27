import "server-only";
import path from "node:path";
import { Pool } from "pg";

/** The two things the app asks of a database. */
export interface Db {
  kind: "local" | "postgres";
  query<T>(text: string, values?: unknown[]): Promise<T[]>;
  /** Several statements at once, without values. */
  run(sql: string): Promise<void>;
}

export function postgres(url: string): Db {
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

  return {
    kind: "postgres",
    query: async <T>(text: string, values: unknown[] = []) => (await pool.query(text, values)).rows as T[],
    run: async (sql) => void (await pool.query(sql)),
  };
}

/** A small PostgreSQL inside the app, for your own computer without DATABASE_URL. */
export function embedded(): Db {
  const open = (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    return PGlite.create(path.join(process.cwd(), ".data", "postgres"));
  })();

  return {
    kind: "local",
    query: async <T>(text: string, values: unknown[] = []) =>
      (await (await open).query(text, values)).rows as T[],
    run: async (sql) => void (await (await open).exec(sql)),
  };
}
