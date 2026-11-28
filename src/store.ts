/**
 * The shared signal store (Cloud Firestore, collection "signals").
 * It only ever holds anonymous signals: item, rounded band, period, city.
 * Firestore keeps retrying a write in the background if it can't confirm it
 * straight away (offline, slow network), so Siglee never waits long.
 */
import { addDoc, collection, getDocs, getFirestore, limit, onSnapshot, orderBy, query, serverTimestamp, where, type QueryDocumentSnapshot, type Timestamp } from "firebase/firestore";
import { firebaseApp } from "./ai";
import { record } from "./ledger";
import type { StoredSignal } from "./collective";
import type { Signal } from "./analyze";
import { sharedRecently, type MySignal } from "./limits";
export { sharedRecently, SHARE_EVERY_DAYS, type MySignal } from "./limits";

const MINE = "siglee.my-signals.v1";

function db() {
  const a = firebaseApp();
  return a ? getFirestore(a) : null;
}

const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const writeLocal = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private window */
  }
};

const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);


/** Signals this device has shared (kept here so the owner can see exactly what left). */
export function mySignals(): MySignal[] {
  return read<MySignal[]>(MINE, []);
}

/** Shares one anonymous signal: only these seven fields ever leave the device. */
export async function shareSignal(s: Signal & { country: string }): Promise<"sent" | "queued" | "limited"> {
  if (sharedRecently(mySignals(), s.item)) return "limited";
  const entry = { item: s.item, kind: s.kind, band: s.band, mid: s.mid, period: s.period, city: s.city, country: s.country };
  const d = db();
  let ok = false;
  if (d) {
    const write = addDoc(collection(d, "signals"), { ...entry, at: serverTimestamp() });
    write.catch(() => undefined);
    ok = await within(write, 4000).then(
      () => true,
      () => false,
    );
  }
  writeLocal(MINE, [...mySignals(), { ...entry, at: Date.now(), sent: ok }]);
  record("network", `A ${entry.item} signal to the network`, JSON.stringify(entry));
  return ok ? "sent" : "queued";
}

/** Kept for callers: Firestore itself resends pending signals while the app is open. */
export async function flushQueue(): Promise<number> {
  return 0;
}

const recentQuery = (d: ReturnType<typeof getFirestore>) =>
  query(collection(d, "signals"), where("at", ">=", new Date(Date.now() - 30 * 86_400_000)), orderBy("at", "desc"), limit(1000));

function toSignal(doc: QueryDocumentSnapshot): StoredSignal {
  const v = doc.data({ serverTimestamps: "estimate" }) as Signal & { country: string; at?: Timestamp };
  return {
    item: String(v.item),
    kind: v.kind === "demand" ? "demand" : "cost",
    band: String(v.band),
    mid: Number(v.mid),
    period: String(v.period),
    city: String(v.city),
    country: String(v.country),
    sample: false,
    at: v.at?.toMillis?.() ?? Date.now(),
  };
}

/** Real signals from the last 30 days. */
export async function liveSignals(): Promise<StoredSignal[]> {
  const d = db();
  if (!d) return [];
  const snap = await within(getDocs(recentQuery(d)), 8000);
  return snap.docs.map(toSignal);
}

/**
 * Live: calls back every time any shop shares a signal (within about a second),
 * including this device's own pending shares. Returns a function that stops it.
 */
export function watchSignals(onSignals: (s: StoredSignal[]) => void, onError: () => void): () => void {
  const d = db();
  if (!d) return () => undefined;
  try {
    return onSnapshot(recentQuery(d), { includeMetadataChanges: false }, (snap) => onSignals(snap.docs.map(toSignal)), onError);
  } catch {
    onError();
    return () => undefined;
  }
}
