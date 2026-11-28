import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { impact } from "../src/impact.ts";
import { discover, sampleSignals } from "../src/collective.ts";
import { parseCsv } from "../src/records.ts";

test("money at stake: a discovery, priced for one shop from its own records", () => {
  const { rows } = parseCsv(readFileSync("public/samples/ada-lagos.csv", "utf8"));
  const tomato = discover(sampleSignals()).find((d) => d.id === "cost:tomato")!;
  const i = impact(rows, tomato, "2026-11-27")!;
  console.log(i);
  assert.ok(i.monthlyUnits > 0 && i.unitNow > 4000 && i.rise >= 15);
  assert.equal(i.extraMonth, Math.round((i.monthlySpend * i.rise) / 100));
  assert.equal(i.perishable, true);
  assert.equal(i.ahead.weeks, 1, "perishables: buy one week ahead, not a month");
  assert.ok(i.ahead.saves > 0 && i.ahead.saves < i.extraMonth);
  const cement = discover(sampleSignals()).find((d) => d.id === "cost:cement")!;
  assert.equal(impact(rows, cement, "2026-11-27"), null, "a food stall doesn't buy cement");
});
