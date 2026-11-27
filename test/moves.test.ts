import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { analyze } from "../src/analyze.ts";
import { discover, sampleSignals } from "../src/collective.ts";
import { movesWithoutAI } from "../src/moves.ts";
import { parseCsv } from "../src/records.ts";

test("today's moves join private findings with the collective", () => {
  const rows = parseCsv(readFileSync(new URL("../public/samples/ada-lagos.csv", import.meta.url), "utf8")).rows;
  const f = analyze(rows);
  const d = discover(sampleSignals()).filter((x) => f.some((y) => y.facts.item === x.item));
  const m = movesWithoutAI(f, d, "Lagos");
  console.log(m);
  assert.ok(m.length >= 3 && m.length <= 4);
  assert.ok(m.some((x) => x.source === "collective" && /supplier/i.test(x.title)), "the collective explains it isn't the supplier");
  assert.ok(m.some((x) => x.source === "records" && /₦/.test(x.title)), "money in the shop's currency");
});
