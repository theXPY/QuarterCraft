export const WORLD_REGISTRY_KEY = "qc:worlds:v1";

export function createWorldRecord({ id, name, mode, seed }) {
  return {
    id,
    name: String(name || "Untitled world").slice(0, 32),
    mode,
    seed,
    updatedAt: Date.now(),
  };
}

export function sanitizeWorldRecords(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((record) =>
      record
      && typeof record.id === "string"
      && typeof record.name === "string"
      && ["survival", "creative", "story"].includes(record.mode)
      && Number.isInteger(record.seed),
    )
    .slice(0, 100)
    .map((record) => ({
      id: record.id.slice(0, 100),
      name: record.name.slice(0, 32),
      mode: record.mode,
      seed: record.seed,
      updatedAt: Number.isFinite(record.updatedAt) ? record.updatedAt : 0,
    }));
}

export function readWorldRecords(storage = globalThis.localStorage) {
  try {
    return sanitizeWorldRecords(JSON.parse(storage.getItem(WORLD_REGISTRY_KEY) || "[]"));
  } catch {
    return [];
  }
}

export function writeWorldRecords(records, storage = globalThis.localStorage) {
  try {
    storage.setItem(WORLD_REGISTRY_KEY, JSON.stringify(sanitizeWorldRecords(records)));
    return true;
  } catch {
    return false;
  }
}
