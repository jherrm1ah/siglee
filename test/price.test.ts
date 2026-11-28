import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { analyze } from "../src/analyze.ts";
import { sampleSignals } from "../src/collective.ts";
import { parseCsv } from "../src/records.ts";
import { fairCheck } from "../src/price.ts";

test("fair price check: your supplier's rise against the market's, without sharing prices", () => {
  const { rows } = parseCsv(readFileSync("public/samples/ada-lagos.csv", "utf8"));
  const findings = analyze(rows, { currency: "₦" });
  const sig = sampleSignals();
  const tomato = fairCheck(findings.find((f) => f.id === "cost:tomato")!, sig, "Lagos", "Nigeria")!;
  const flour = fairCheck(findings.find((f) => f.id === "cost:flour")!, sig, "Lagos", "Nigeria")!;
  console.log(tomato, flour);
  assert.equal(tomato.verdict, "in line", "tomato is rising for everyone in Lagos");
  assert.equal(tomato.market.where, "Lagos");
  assert.ok(tomato.next.lo > tomato.unitNow, "the estimate continues the market's pace");
  assert.equal(flour.verdict, "above", "Bola Flour raised more than the market");
  assert.equal(flour.supplier, "Bola Flour");
  assert.ok(flour.extraPerUnit > 0 && flour.extraMonth >= flour.extraPerUnit);
});
