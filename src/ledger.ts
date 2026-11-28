/**
 * What left this device: a plain record of every message that went out
 * (signals to the network, statistics to Gemini in the cloud) with its exact
 * contents and size, and every Gemini Nano task, which sends nothing.
 * Kept on this device only.
 */
export type LedgerTo = "network" | "cloud" | "device";
export interface LedgerEntry {
  at: number;
  to: LedgerTo;
  what: string;
  /** Exactly what was sent (empty for on-device work). */
  payload: string;
  bytes: number;
}

const KEY = "siglee.ledger.v1";
export const LEDGER_EVENT = "siglee-ledger";

export function ledger(): LedgerEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as LedgerEntry[];
  } catch {
    return [];
  }
}

export function record(to: LedgerTo, what: string, payload = ""): void {
  const last = ledger()[0];
  if (last && last.to === to && last.what === what && last.payload === (to === "device" ? "" : payload) && Date.now() - last.at < 5000) return;
  const bytes = to === "device" ? 0 : new TextEncoder().encode(payload).length;
  const next = [{ at: Date.now(), to, what, payload: to === "device" ? "" : payload, bytes }, ...ledger()].slice(0, 200);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private window */
  }
  try {
    dispatchEvent(new Event(LEDGER_EVENT));
  } catch {
    /* not in a browser */
  }
}

export function totals(entries: LedgerEntry[]) {
  const out = entries.filter((e) => e.to !== "device");
  return {
    sent: out.length,
    bytes: out.reduce((s, e) => s + e.bytes, 0),
    onDevice: entries.filter((e) => e.to === "device").length,
    recordsShared: 0,
  };
}
