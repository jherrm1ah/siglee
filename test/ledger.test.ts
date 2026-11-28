import assert from "node:assert/strict";
import { test } from "node:test";

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Pick<Storage, "getItem" | "setItem"> }).localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => void mem.set(k, v),
};

test("what left this device: exact payloads and sizes; on-device work sends nothing", async () => {
  const { record, ledger, totals } = await import("../src/ledger.ts");
  const sig = JSON.stringify({ item: "tomato", kind: "cost", band: "+20–25%", mid: 22.5, period: "2 weeks", city: "Lagos", country: "Nigeria" });
  record("network", "A tomato signal to the network", sig);
  record("device", "Gemini Nano answered a question about your records", "secret records summary");
  record("device", "Gemini Nano answered a question about your records", "secret records summary");
  const e = ledger();
  assert.equal(e.length, 2, "an identical message within seconds is recorded once");
  assert.equal(e[0]!.payload, "", "on-device work keeps nothing in the record");
  assert.equal(e[1]!.bytes, new TextEncoder().encode(sig).length);
  assert.deepEqual(totals(e), { sent: 1, bytes: e[1]!.bytes, onDevice: 1, recordsShared: 0 });
});
