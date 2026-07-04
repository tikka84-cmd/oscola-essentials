// Loads content JSON. All citation content lives in /data, never in code.

const cache = new Map();

export async function loadJSON(path) {
  if (cache.has(path)) return cache.get(path);
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path} (${response.status})`);
  }
  const json = await response.json();
  cache.set(path, json);
  return json;
}

export function loadRegistry() {
  return loadJSON('data/modules.json');
}

export function loadModule(moduleEntry) {
  return loadJSON(moduleEntry.dataFile);
}
