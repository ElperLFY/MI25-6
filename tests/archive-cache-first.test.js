import test from "node:test";
import assert from "node:assert/strict";
import { loadRegionalData } from "../JS/data/archive-loader.js";

test("a parsed cache hit does not fetch or open the ZIP", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalIDB = globalThis.indexedDB;
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalIDB === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = originalIDB;
  });
  const requests = [];
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    assert.match(String(url), /data\/manifest\.json/);
    return { ok: true, json: async () => ({ datasets: { general2025: { dataVersion: "test" } } }) };
  };
  const dataset = { id: "general2025", records: [{ id: "123" }] };
  const database = {
    transaction() {
      return { objectStore() { return { get(key) {
        const request = {};
        queueMicrotask(() => {
          request.result = key.includes("__archive_bundle_v1__")
            ? { cachedAt: Date.now(), dataset: { records: [dataset] } } : null;
          request.onsuccess();
        });
        return request;
      } }; } };
    }
  };
  globalThis.indexedDB = { open() {
    const request = {};
    queueMicrotask(() => { request.result = database; request.onsuccess(); });
    return request;
  } };
  const result = await loadRegionalData("Lazio", {
    loadPi1g: false, loadExtras: [], baseUrl: "https://example.test/"
  });
  assert.deepEqual(result.general, dataset.records);
  assert.equal(requests.length, 1);
});
