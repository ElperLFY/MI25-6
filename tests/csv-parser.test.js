import test from "node:test";
import assert from "node:assert/strict";
import { parseDataset } from "../JS/data/csv-parser.js";
import { normalise } from "../JS/data/normalization.js";

function makeCsv(rowCount = 130) {
  const rows = [
    "IDEGON;Regione;Provincia;Comune;Strada;Civico;Caratteristica;Nota"
  ];
  for (let index = 0; index < rowCount; index += 1) {
    const city = index % 2 === 0 ? "Palermo" : "Catania";
    rows.push([
      String(10_000_000 + index),
      "Sicilia",
      city === "Palermo" ? "Palermo" : "Catania",
      city,
      "Via Roma",
      String((index % 90) + 1),
      "A",
      "riga-" + index
    ].join(";"));
  }
  return rows.join("\n");
}

test("CSV parser keeps record contents and reports sampled parsing stages", () => {
  const timings = [];
  const parsed = parseDataset(makeCsv(), "mappatura-generale.csv", "", {
    datasetKey: "general2025",
    timings
  });

  assert.equal(parsed.id, "general2025");
  assert.equal(parsed.records.length, 130);
  assert.equal(parsed.records[0].id, "10000000");
  assert.equal(parsed.records[0].city, "Palermo");
  assert.equal(parsed.records[0].key, "EGON:10000000");
  assert.equal(parsed.records[0].extraFields[0].value, "riga-0");

  const stages = new Set(timings.map((item) => item.stage));
  for (const stage of [
    "CSV: scansione intestazione (;)",
    "CSV: scansione intestazione (\t)",
    "CSV: scansione intestazione (,)",
    "CSV: normalizzazione intestazioni",
    "CSV: mappatura colonne e dataset",
    "CSV: tokenizzazione + callback righe",
    "CSV: callback righe (stima)",
    "CSV: tokenizzazione (stima)",
    "CSV: estrazione campi + interning (stima campionata)",
    "CSV: estrazione campi extra (stima campionata)",
    "CSV: normalizzazione + chiave record (stima campionata)",
    "CSV: inserimento record (stima campionata)",
    "CSV: finalizzazione dataset",
    "CSV: parsing totale"
  ]) {
    assert.ok(stages.has(stage), "Missing timing stage: " + stage);
  }
  assert.ok(timings.some((item) => item.reason?.includes("campioni su")));
});

test("CSV parser reports sampled query filtering while preserving matching records", () => {
  const timings = [];
  const parsed = parseDataset(makeCsv(), "mappatura-generale.csv", "", {
    datasetKey: "general2025",
    query: { city: normalise("Catania") },
    timings
  });

  assert.equal(parsed.records.length, 65);
  assert.ok(timings.some((item) => item.stage === "CSV: filtro query (stima campionata)"));
  assert.ok(timings.some((item) => item.stage === "CSV: callback righe (stima)"));
});

test("CSV parser keeps address fallback keys when EGON is missing", () => {
  const csv = [
    "IDEGON;Regione;Provincia;Comune;Strada;Civico;Caratteristica;Nota",
    ";Sicilia;Palermo;Palermo;Via Roma;12;A;fallback"
  ].join("\n");
  const parsed = parseDataset(csv, "mappatura-generale.csv");
  assert.equal(parsed.records.length, 1);
  assert.equal(parsed.records[0].key, "ADDRESS: SICILIA|PALERMO|PALERMO|VIA ROMA||12|");
});

test("normalise returns an empty string unchanged", () => {
  assert.equal(normalise(""), "");
  assert.equal(normalise(null), "");
  assert.equal(normalise("  "), "");
});
