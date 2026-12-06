import test from "node:test";
import assert from "node:assert/strict";
import { parseDataset } from "../JS/data/csv-parser.js";

test("regional prefilter skips foreign-region records before record creation", () => {
  const csv = [
    "IDEGON;Regione;Provincia;Comune;Strada;Civico;Caratteristica",
    "10000001;Sicilia;Palermo;Palermo;Via Roma;12;A",
    "20000001;Calabria;Cosenza;Cosenza;Via Italia;4;B",
    "30000001;Sicilia;Catania;Catania;Via Etnea;8;C"
  ].join("\n");

  const parsed = parseDataset(csv, "regional-map.csv", "", {
    datasetKey: "general2025",
    regionFilter: "SICILIA"
  });

  assert.equal(parsed.records.length, 2);
  assert.deepEqual(parsed.records.map((record) => record.id), ["10000001", "30000001"]);
});
