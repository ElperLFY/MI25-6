// Avoid passing an entire upload as function arguments. Large datasets can
// exceed the engine's argument limit even inside a Web Worker.
export function appendRecordsInBatches(target, records, batchSize = 8192) {
  if (!Array.isArray(target) || !Array.isArray(records)) return target;
  const size = Number.isSafeInteger(batchSize) && batchSize > 0 ? batchSize : 8192;
  const count = records.length;
  for (let start = 0; start < count; start += size) {
    const end = Math.min(start + size, count);
    for (let index = start; index < end; index += 1) target.push(records[index]);
  }
  return target;
}
