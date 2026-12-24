import test from "node:test";
import assert from "node:assert/strict";
import { buildCityIndex, replaceCityIndexRecords, searchRecords } from "../JS/data/search.js";

function record(id, city = "ROMA") {
  return {
    id, key: "EGON:" + id, normalisedCity: city, normalisedRegion: "LAZIO",
    normalisedProvince: "ROMA", normalisedStreet: "VIA ROMA",
    normalisedFullAddress: "VIA ROMA", normalisedNumber: "1"
  };
}

test("reloading an extra replaces its entries without disturbing other datasets", () => {
  const general = record("1");
  const old = record("2", "VITERBO");
  const updated = record("3");
  const other = record("4");
  const index = buildCityIndex([general], [], { proximity2025: [old], privateProximity2025: [other] });
  replaceCityIndexRecords(index, [updated], "proximity2025");
  replaceCityIndexRecords(index, [updated], "proximity2025");
  assert.equal(index.has("VITERBO"), false);
  assert.deepEqual(index.get("ROMA").extra.proximity2025, [updated]);
  assert.deepEqual(index.get("ROMA").extra.privateProximity2025, [other]);
  assert.equal(index.get("ROMA").general[0], general);
  const results = searchRecords([general], [], { proximity2025: [updated], privateProximity2025: [other] },
    { city: "ROMA", street: "VIA ROMA" }, index);
  assert.equal(results.length, 3);
  replaceCityIndexRecords(index, [], "proximity2025");
  assert.equal(index.get("ROMA").extra.proximity2025, undefined);
  assert.equal(index.get("ROMA").general[0], general);
});
