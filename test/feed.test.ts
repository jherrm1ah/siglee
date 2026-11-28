import assert from "node:assert/strict";
import { test } from "node:test";
import { feed } from "../src/feed.ts";
import { MIN_CROWD, sampleSignals, type StoredSignal } from "../src/collective.ts";

const NOW = Date.parse("2026-11-28T15:00:00Z");

test("just shared: anonymous, rounded, and only where the crowd is big enough", () => {
  const f = feed(sampleSignals(NOW), { now: NOW });
  assert.ok(f.length >= 4);
  for (const x of f) {
    assert.match(x.who, /^A (food seller|building materials seller|household goods shop|gas and fuel seller|farm supplier|shop) in /);
    assert.doesNotMatch(x.what, /[₦$]|\d{4,}/, "no amounts");
    assert.ok(["today", "yesterday", "this week", "earlier"].includes(x.when));
  }
  assert.equal(new Set(f.map((x) => x.item)).size, f.length, "one line per product");
  const base = { kind: "cost" as const, band: "+20–25%", mid: 22.5, period: "2 weeks", country: "Ghana", sample: false, at: NOW };
  const lonely: StoredSignal[] = Array.from({ length: MIN_CROWD - 1 }, () => ({ ...base, item: "yam", city: "Tamale" }));
  assert.equal(feed(lonely, { now: NOW }).length, 0, "a small town alone never appears");
  const cement = feed(sampleSignals(NOW), { now: NOW, category: "building" });
  assert.ok(cement.every((x) => x.who.startsWith("A building materials seller")));
  const mine = feed([], { now: NOW, mine: [{ ...base, item: "tomato", city: "Lagos", country: "Nigeria" }] });
  assert.equal(mine[0]!.who, "You shared");
});
