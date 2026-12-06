import test from "node:test";
import assert from "node:assert/strict";
import {
  addCityIndexRecords,
  buildCityIndex,
  searchRecords
} from "../JS/data/search.js";

function makeRecord(id, street = "Via Roma", number = "12") {
  return {
    id,
    key: "EGON:" + id,
    normalisedRegion: "SICILIA",
    normalisedProvince: "PALERMO",
    normalisedCity: "PALERMO",
    normalisedStreet: street.toUpperCase(),
    normalisedFullAddress: street.toUpperCase() + " " + number,
    normalisedNumber: number,
    normalisedFullNumber: number
  };
}

test("incrementally indexed optional datasets appear in address search results", () => {
  const general = makeRecord("100");
  const proximity = makeRecord("100");
  const privateProximity = makeRecord("200");

  const cityIndex = buildCityIndex([general], [], {});
  addCityIndexRecords(cityIndex, [proximity], "proximity2025");
  addCityIndexRecords(cityIndex, [privateProximity], "privateProximity2025");

  const results = searchRecords(
    [general],
    [],
    {
      proximity2025: [proximity],
      privateProximity2025: [privateProximity]
    },
    {
      region: "SICILIA",
      province: "PALERMO",
      city: "PALERMO",
      street: "VIA ROMA",
      number: "12"
    },
    cityIndex
  );

  const merged = results.find((result) => result.id === "100");
  assert.ok(merged);
  assert.equal(merged.general, general);
  assert.equal(merged.datasets.proximity2025[0], proximity);

  const privateResult = results.find((result) => result.id === "200");
  assert.ok(privateResult);
  assert.equal(privateResult.datasets.privateProximity2025[0], privateProximity);
});
