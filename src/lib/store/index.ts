import "server-only";
import { embedded, postgres } from "./db";
import { createStore, type Store } from "./store";

let store: Store | null = null;

/** The database at DATABASE_URL, otherwise a small one in the .data folder. */
export function getStore(): Store {
  if (store) return store;

  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) {
    throw new Error("Add DATABASE_URL in Vercel. The local database can't run there.");
  }
  store = createStore(url ? postgres(url) : embedded());
  return store;
}
