import test from "node:test";
import assert from "node:assert/strict";
import { appendRecordsInBatches } from "../JS/data/record-batches.js";

test("large manual uploads retain every record in order", () => {
  const records = Array.from({ length: 350_000 }, (_, i) => ({ id: i }));
  const target = ["existing"];
  assert.equal(appendRecordsInBatches(target, records), target);
  assert.equal(target.length, records.length + 1);
  assert.equal(target[0], "existing");
  for (let i = 0; i < records.length; i += 1) assert.equal(target[i + 1], records[i]);
});

test("batch boundaries and invalid batch sizes are handled", () => {
  assert.deepEqual(appendRecordsInBatches([], [1, 2, 3, 4, 5], 2), [1, 2, 3, 4, 5]);
  assert.deepEqual(appendRecordsInBatches([], [1, 2], 0), [1, 2]);
  assert.deepEqual(appendRecordsInBatches([1], []), [1]);
});
