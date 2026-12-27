import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Report, TankerRequest } from "../types";
import { buildReport, buildTanker, type Store } from "./store";

// Temporary database in a JSON file, used until DATABASE_URL is set.
// Works on your own computer only.

interface Data {
  reports: Report[];
  photos: Record<string, string>;
  /** Report id to the devices that confirmed it. */
  confirmations?: Record<string, string[]>;
  tankers: TankerRequest[];
}

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "db.json");

async function read(): Promise<Data> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { reports: [], photos: {}, tankers: [] };
  }
}

// Run changes one at a time so two requests can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

function change<T>(apply: (data: Data) => T): Promise<T> {
  const result = queue.then(async () => {
    const data = await read();
    const value = apply(data);
    await mkdir(DIR, { recursive: true });
    await writeFile(FILE, JSON.stringify(data, null, 2));
    return value;
  });
  queue = result.catch(() => {});
  return result;
}

// Reads wait for pending writes so they never see a half-written file.
const snapshot = () => queue.then(read);

export const localStore: Store = {
  kind: "local",

  async listReports() {
    const data = await snapshot();
    const reports = data.reports.map((r) => ({
      ...r,
      affected: data.confirmations?.[r.id]?.length ?? 0,
    }));
    return reports.sort((a, b) => b.createdAt - a.createdAt);
  },

  createReport(input, photo) {
    return change((data) => {
      const report = buildReport(input, photo !== null);
      data.reports.push(report);
      if (photo) data.photos[report.id] = photo;
      return report;
    });
  },

  async getPhoto(reportId) {
    return (await snapshot()).photos[reportId] ?? null;
  },

  updateReport(id, patch) {
    return change((data) => {
      const report = data.reports.find((r) => r.id === id);
      if (!report) return null;
      Object.assign(report, patch);
      return report;
    });
  },

  confirmReport(id, device) {
    return change((data) => {
      if (!data.reports.some((r) => r.id === id)) return null;
      data.confirmations ??= {};
      const devices = (data.confirmations[id] ??= []);
      if (!devices.includes(device)) devices.push(device);
      return devices.length;
    });
  },

  async listTankers() {
    return (await snapshot()).tankers.sort((a, b) => a.createdAt - b.createdAt);
  },

  createTanker(input) {
    return change((data) => {
      const tanker = buildTanker(input);
      data.tankers.push(tanker);
      return tanker;
    });
  },

  updateTanker(id, status) {
    return change((data) => {
      const tanker = data.tankers.find((t) => t.id === id);
      if (!tanker) return null;
      tanker.status = status;
      return tanker;
    });
  },
};
