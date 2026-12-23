import { getSettings } from "./settings";
import { RETURNING_KEY } from "./settings-script";

export type InputSource = "keyboard" | "touch" | "mouse" | "pen" | "mixed";

export interface SessionRecord {
  id: string;
  /** Shape of this record. Raise it when `result` or the fields around it change. */
  version: 1;
  activity: string;
  /** Wall-clock start, for ordering and dates only. Never used for timing. */
  startedAt: number;
  durationMs: number;
  input: InputSource;
  config: unknown;
  /** The one number this activity is tracked by. */
  measure: number | null;
  result: unknown;
}

const DB_NAME = "modulo";
const STORE = "sessions";
const BY_ACTIVITY = "byActivity";

/**
 * migrations[n] takes the database from version n to n + 1. Append only: people
 * have older versions on their devices and pass through each step in turn.
 */
const migrations: ((db: IDBDatabase, tx: IDBTransaction) => void)[] = [
  (db) => {
    const store = db.createObjectStore(STORE, { keyPath: "id" });
    store.createIndex(BY_ACTIVITY, ["activity", "startedAt"]);
  },
];

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, migrations.length);
    request.onupgradeneeded = (event) => {
      for (let v = event.oldVersion; v < migrations.length; v += 1) {
        migrations[v]!(request.result, request.transaction!);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      const forget = () => {
        opening = null;
      };
      // Let another tab upgrade or delete the database.
      db.onversionchange = () => {
        db.close();
        forget();
      };
      db.onclose = forget;
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}

/** Resolves when the transaction commits, not merely when the request succeeds. */
async function run<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    // A failed request aborts its transaction, and only then is tx.error set.
    tx.onabort = () => reject(tx.error);
  });
}

/** Tells the head script, which can't wait for IndexedDB, that there is a history. */
function setReturning(yes: boolean) {
  try {
    if (yes) localStorage.setItem(RETURNING_KEY, "1");
    else localStorage.removeItem(RETURNING_KEY);
  } catch {
    // Storage is blocked. Only the daily session on the home page needs this.
  }
}

/** False on a first visit, which can then skip reading the database. */
export const isReturning = () => "returning" in document.documentElement.dataset;

const untracked = () => getSettings().tracking === "off";

/** False if nothing was stored because "Don't track" is on. */
export async function addSession(record: SessionRecord): Promise<boolean> {
  if (untracked()) return false;
  await run("readwrite", (store) => store.add(record));
  setReturning(true);
  return true;
}

/** Adds sessions from a file. Those already here, by id, are left alone. */
export async function importSessions(records: readonly SessionRecord[]): Promise<number> {
  const known = new Set(await run<IDBValidKey[]>("readonly", (store) => store.getAllKeys()));
  const fresh = [...new Map(records.filter((r) => !known.has(r.id)).map((r) => [r.id, r])).values()];
  if (fresh.length === 0) return 0;
  await run("readwrite", (store) => fresh.map((record) => store.add(record)).at(-1)!);
  setReturning(true);
  return fresh.length;
}

export function allSessions(): Promise<SessionRecord[]> {
  return run<SessionRecord[]>("readonly", (store) => store.getAll());
}

/** Replaces a session saved earlier, matched by id. False if "Don't track" is on. */
export async function replaceSession(record: SessionRecord): Promise<boolean> {
  if (untracked()) return false;
  await run("readwrite", (store) => store.put(record));
  return true;
}

/** Oldest first. */
export function listSessions(activity: string): Promise<SessionRecord[]> {
  return run<SessionRecord[]>("readonly", (store) =>
    store.index(BY_ACTIVITY).getAll(IDBKeyRange.bound([activity], [activity, []])),
  );
}

export async function clearSessions(): Promise<void> {
  await run("readwrite", (store) => store.clear());
  setReturning(false);
}

/** The measures of sessions that have one, oldest first. */
export function measuresOf(sessions: readonly SessionRecord[]): number[] {
  return sessions.map((s) => s.measure).filter((m): m is number => m !== null);
}
