import "server-only";
import { localStore } from "./local";
import { createPostgresStore } from "./postgres";
import type { Store } from "./store";

let store: Store | null = null;

/** PostgreSQL when DATABASE_URL is set, otherwise the local file. */
export function getStore(): Store {
  if (store) return store;

  const url = process.env.DATABASE_URL;
  if (url) {
    store = createPostgresStore(url);
  } else if (process.env.VERCEL) {
    throw new Error("Add DATABASE_URL in Vercel. The local file database can't run there.");
  } else {
    store = localStore;
  }
  return store;
}
