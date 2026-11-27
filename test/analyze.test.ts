import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { analyze, band } from "../src/analyze.ts";
import { parseCsv } from "../src/records.ts";

const load = (f: string) => parseCsv(readFileSync(new URL(`../public/samples/${f}`, import.meta.url), "utf8")).rows;

test("bands hide exact figures", () => {
  assert.deepEqual(band(22), { band: "+20–25%", mid: 22.5 });
  assert.deepEqual(band(-13), { band: "−10–15%", mid: -12.5 });
});

test("Ada's records: the findings a shop owner wouldn't have time to find", () => {
  const f = analyze(load("ada-lagos.csv"));
  const kinds = f.map((x) => x.id);
  console.log(f.map((x) => `${x.title} | ${x.detail}`).join("\n"));
  assert.ok(kinds.includes("cost:tomato"), "tomato cost rise");
  assert.ok(kinds.includes("margin:stew pack"), "stew pack margin");
  assert.ok(kinds.includes("credit:Mr. Bello"), "unpaid debt");
  assert.ok(!kinds.includes("credit:Mrs. Okafor"), "paid debts are not flagged");
  assert.ok(kinds.some((k) => k.startsWith("soldout:bread")), "bread sells out on Fridays");
  assert.ok(kinds.includes("dup:QR-88214"), "double charge");
  const tomato = f.find((x) => x.id === "cost:tomato")!;
  assert.equal(tomato.signal?.item, "tomato");
  assert.match(tomato.signal!.band, /^\+(15|20|25)–/);
  // A shared signal never carries names or amounts.
  assert.deepEqual(Object.keys(tomato.signal!).sort(), ["band", "item", "kind", "mid", "period"]);
});

test("Wanjiru and Rizky: different shops, different findings", () => {
  const w = analyze(load("wanjiru-nairobi.csv"), { currency: "KSh " }).map((x) => x.id);
  const r = analyze(load("rizky-jakarta.csv"), { currency: "Rp " }).map((x) => x.id);
  console.log(w, r);
  assert.ok(w.includes("cost:tomato") && w.some((k) => k.startsWith("weekday:")));
  assert.ok(r.includes("cost:tomato") && r.includes("cost:cooking oil") && r.includes("dup:AG-5521"));
});
