let seq = 0;

/**
 * Opaque id. Prefix is restricted to a short token so generated ids stay
 * legal in DOM attributes if a caller later uses them.
 * @param {string} prefix
 * @returns {string}
 */
export function uid(prefix) {
  seq += 1;
  const safe = /^[a-z]{1,8}$/.test(prefix) ? prefix : "id";
  const rand = Math.random().toString(36).slice(2, 8);
  return `${safe}_${Date.now().toString(36)}${rand}${seq.toString(36)}`;
}

/**
 * Deep copy via JSON. Used for history snapshots of plain schema objects.
 * @template T
 * @param {T} value
 * @returns {T}
 */
export function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
