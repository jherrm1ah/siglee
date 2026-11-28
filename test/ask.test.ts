import assert from "node:assert/strict";
import { test } from "node:test";
import { answerWithoutAI, facts, summary } from "../src/ask.ts";
import type { Row } from "../src/records.ts";

const rows: Row[] = [
  { date: "2026-11-01", type: "sale", item: "bread", qty: 10, unitPrice: 100, cost: 60 },
  { date: "2026-11-02", type: "sale", item: "tea", qty: 4, unitPrice: 50, cost: 20 },
  { date: "2026-11-02", type: "purchase", item: "flour", qty: 2, unitPrice: 300 },
  { date: "2026-11-03", type: "credit", item: "bread", qty: 1, unitPrice: 500, party: "Mama Tolu" },
  { date: "2026-11-04", type: "payment", item: "bread", qty: 1, unitPrice: 200, party: "Mama Tolu" },
];

test("facts and answers come from the records alone", () => {
  const f = facts(rows);
  assert.equal(f.sales, 1200);
  assert.equal(f.profit, 520);
  assert.deepEqual(f.owed, [{ party: "Mama Tolu", amount: 300 }]);
  assert.match(answerWithoutAI("Who owes me?", f, "₦"), /Mama Tolu owes ₦300/);
  assert.match(answerWithoutAI("What sells best?", f, "₦"), /^bread/);
  assert.match(summary(f, "₦"), /Records from 2026-11-01 to 2026-11-04/);
});
