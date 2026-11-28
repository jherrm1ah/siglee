import assert from "node:assert/strict";
import { test } from "node:test";
import { sharedRecently, SHARE_EVERY_DAYS, type MySignal } from "../src/limits.ts";

test("one signal per item per week from a device", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  const mine: MySignal[] = [{ item: "tomato", kind: "cost", band: "+20–25%", mid: 22.5, period: "2 weeks", city: "Lagos", country: "Nigeria", at: now - 2 * 86_400_000, sent: true }];
  assert.equal(sharedRecently(mine, "tomato", now), true);
  assert.equal(sharedRecently(mine, "flour", now), false);
  assert.equal(sharedRecently(mine, "tomato", now + SHARE_EVERY_DAYS * 86_400_000), false);
});
