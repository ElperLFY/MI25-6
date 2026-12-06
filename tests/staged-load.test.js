import test from "node:test";
import assert from "node:assert/strict";
import { createSearchController } from "../JS/controllers/search.js";

function fakeElement(value = "") {
  return { value, textContent: "", disabled: false, hidden: false };
}

test("address search waits for automatically loading regional extras", async () => {
  const elements = {
    region: fakeElement("Sicilia"),
    province: fakeElement("Palermo"),
    city: fakeElement("Palermo"),
    street: fakeElement("Via Roma"),
    "street-number": fakeElement("12"),
    "results-list": fakeElement(),
    "search-error": fakeElement(),
    "search-button": fakeElement(),
    "data-status": fakeElement()
  };
  const state = {
    loadedRegion: "Sicilia",
    generalCount: 100,
    pi1gCount: 0,
    extraCounts: {},
    manualGeneral: false,
    manualPi1g: false,
    manualExtras: new Set(),
    searchToken: 0,
    extraAvailability: {}
  };

  let releaseBackground;
  const backgroundPromise = new Promise((resolve) => { releaseBackground = resolve; });
  let searched = false;
  let rendered = false;
  const controller = createSearchController({
    $: (id) => elements[id],
    state,
    searchRecords: async () => {
      searched = true;
      return [];
    },
    cityIsKnown: async () => true,
    parseUploadedFiles: async () => ({ counts: {}, summary: {} }),
    clearManualDatasets: async () => ({}),
    renderResults: () => { rendered = true; },
    setAutomaticStatus: () => {},
    setFileMessages: () => {},
    scheduleSuggestions: () => {},
    suggestionValues: {},
    loadSelectedRegion: async () => {},
    loadCsvReaderDataset: async () => {},
    waitForRegionalExtras: () => backgroundPromise
  });

  const pendingSearch = controller.runSearch({ preventDefault() {} });
  await Promise.resolve();
  assert.equal(searched, false);
  assert.match(elements["data-status"].textContent, /Completo il caricamento/i);

  releaseBackground(true);
  await pendingSearch;
  assert.equal(searched, true);
  assert.equal(rendered, true);
});
