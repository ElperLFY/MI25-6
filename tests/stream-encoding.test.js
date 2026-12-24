import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { parseDatasetStream } from "../JS/data/csv-parser.js";

test("UTF-8 character split at the initial sample boundary is preserved", async () => {
  const prefix = "id_egon;regione;provincia;comune;strada;civico;caratteristica\n123;Lazio;Roma;Roma;";
  const street = "A".repeat(524287 - Buffer.byteLength(prefix)) + "à";
  const bytes = Buffer.from(prefix + street + ";1;A\n");
  const stream = new EventEmitter();
  stream.resume = () => queueMicrotask(() => {
    stream.emit("data", bytes.subarray(0, 524288));
    stream.emit("data", bytes.subarray(524288));
    stream.emit("end");
  });
  const parsed = await parseDatasetStream(stream, "test.csv", "general2025");
  assert.equal(parsed.records[0].street, street);
});
