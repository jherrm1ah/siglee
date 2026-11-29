import assert from "node:assert/strict";
import { test } from "node:test";
import { categoryOf } from "../src/catalog.ts";
import { discover, sampleSignals } from "../src/collective.ts";

test("every kind of shop finds its goods: food, building, household, energy, farm", () => {
  assert.equal(categoryOf("tomato"), "food");
  assert.equal(categoryOf("Cement"), "building");
  assert.equal(categoryOf("floor tiles"), "building");
  assert.equal(categoryOf("emulsion paint"), "building");
  assert.equal(categoryOf("bar soap"), "household");
  assert.equal(categoryOf("cooking gas"), "energy");
  assert.equal(categoryOf("NPK fertilizer"), "farm");
  assert.equal(categoryOf("phone case"), "phones");
  assert.equal(categoryOf("ankara fabric"), "other");
  const d = discover(sampleSignals());
  const cement = d.find((x) => x.id === "cost:cement")!;
  assert.deepEqual([...cement.cities].sort(), ["Accra", "Dhaka", "Lagos"]);
  assert.ok(!d.some((x) => x.item === "tiles"), "steady prices are not discoveries");
  for (const c of ["food", "building", "household", "energy", "farm"]) assert.ok(d.some((x) => categoryOf(x.item) === c), `a discovery in ${c}`);
});
