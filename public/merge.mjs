const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const trackedWords = (value, key) => key === "words" && Array.isArray(value)
  && value.every(word => object(word) && typeof word.target === "string");
const unionLists = new Set(["completedChapters", "badges"]);
const highest = new Set(["xp", "gems", "points", "starN"]);
const unsafeKeys = new Set(["__proto__", "constructor", "prototype"]);

// Compare both copies with the state this browser learned from. Unrelated
// updates survive even if a device studied while it was offline.
export function mergeProgress(base, local, remote, key = "") {
  if (equal(base, local) || equal(local, remote)) return remote;
  if (equal(base, remote) || remote === undefined) return local;
  if (local === undefined) return remote;
  if (object(local) && object(remote)) {
    const result = {};
    const keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
    for (const field of keys) {
      if (unsafeKeys.has(field)) continue;
      const value = mergeProgress(base?.[field], local[field], remote[field], field);
      if (value !== undefined) result[field] = value;
    }
    return result;
  }
  if (trackedWords(local, key) && trackedWords(remote, key)) {
    const toMap = words => new Map((words || []).map(word => [word.target, word]));
    const previous = toMap(Array.isArray(base) ? base : []);
    const left = toMap(local);
    const right = toMap(remote);
    return [...new Set([...right.keys(), ...left.keys()])].map(target =>
      mergeProgress(previous.get(target), left.get(target), right.get(target)));
  }
  if (unionLists.has(key) && Array.isArray(local) && Array.isArray(remote)) {
    return [...new Set([...remote, ...local])];
  }
  if ((highest.has(key) || key.startsWith("ch-")) && Number.isFinite(local) && Number.isFinite(remote)) {
    return Math.max(local, remote);
  }
  return local;
}
