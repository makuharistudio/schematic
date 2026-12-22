/**
 * Client-side guards for untrusted file and user text.
 * Schema JSON, settings JSON, languages.json, and every typed field are untrusted.
 * DOM writes go through textContent / setAttribute. These helpers cover the
 * remaining surfaces: ids, file names, SVG path data, and prompt serialization.
 */

const CONTROL_RE = /[\u0000-\u001F\u007F]/g;
const PATH_TRAVERSAL_RE = /(?:^|[\\/])\.\.(?:[\\/]|$)|^\.\.$/;

/**
 * Strip nulls, controls, and surrounding space. Does not HTML-escape;
 * callers that build markup must still use textContent.
 * @param {unknown} value
 * @param {number} [maxLen]
 * @returns {string}
 */
export function cleanText(value, maxLen = 8000) {
  if (typeof value !== "string") return "";
  const stripped = value.replace(/\0/g, "").replace(CONTROL_RE, "").trim();
  return stripped.length > maxLen ? stripped.slice(0, maxLen) : stripped;
}

/**
 * Keep a string safe to place in a download name or suggested file name.
 * Rejects traversal, separators, and characters illegal in common file names.
 * @param {unknown} name
 * @param {string} [fallback]
 * @returns {string}
 */
export function sanitizeFileName(name, fallback = "untitled") {
  const raw = typeof name === "string" ? name : "";
  const base = raw.split(/[\\/]/).pop() ?? "";
  let cleaned = base.replace(/\0/g, "").replace(CONTROL_RE, "");
  cleaned = cleaned.replace(/[<>:"|?*]/g, "_").replace(/^\.+/, "").trim();
  cleaned = cleaned.replace(/\s+/g, " ");
  if (!cleaned || cleaned === "." || cleaned === ".." || PATH_TRAVERSAL_RE.test(cleaned)) {
    return fallback;
  }
  return cleaned.slice(0, 180);
}

/**
 * DOM ids and data attributes: reject controls, traversal, and characters
 * that are illegal or surprising in an id. Returns "" when nothing safe remains.
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeDomId(value) {
  if (typeof value !== "string") return "";
  if (value.includes("\0") || CONTROL_RE.test(value) || PATH_TRAVERSAL_RE.test(value)) {
    return "";
  }
  const cleaned = value.replace(/[^A-Za-z0-9_.:-]/g, "_").replace(/^[^A-Za-z_]+/, "");
  return cleaned.slice(0, 120);
}

/**
 * Build a unique SVG clipPath id from an entity id. Never uses the raw id.
 * @param {string} entityId
 * @param {number} index
 * @returns {string}
 */
export function clipPathId(entityId, index) {
  const safe = sanitizeDomId(entityId) || "ent";
  return `clip-${safe}-${index}`;
}

/**
 * Quote a user string for a natural-language prompt so control characters
 * and delimiter tricks cannot break the surrounding lines.
 * @param {unknown} value
 * @returns {string}
 */
export function promptText(value) {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return text
    .replace(/\0/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/**
 * SVG path `d` attribute. Only generated geometry should reach this.
 * Rejects anything that is not a number, command letter, or separator.
 * @param {string} d
 * @returns {string}
 */
export function sanitizePathD(d) {
  if (typeof d !== "string") return "";
  if (!/^[MmLlCcHhVvZz0-9eE+.,\s-]*$/.test(d)) return "";
  return d;
}

/**
 * Transform attribute built from our own numbers. Rejects unexpected tokens.
 * @param {string} value
 * @returns {string}
 */
export function sanitizeTransform(value) {
  if (typeof value !== "string") return "";
  if (!/^[translatecale()\d\s.,+-]*$/.test(value)) return "";
  return value;
}

/**
 * CSS length we generate ourselves (`12px`).
 * @param {number} value
 * @param {string} unit
 * @returns {string}
 */
export function cssPx(value) {
  const n = Number.isFinite(value) ? value : 0;
  return `${Math.round(n * 100) / 100}px`;
}

/**
 * True when a fetched URL stays inside this origin and a known asset path.
 * @param {string} url
 * @param {string[]} allowedPaths
 * @returns {boolean}
 */
export function isAllowedAssetUrl(url, allowedPaths) {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.origin !== window.location.origin) return false;
    return allowedPaths.some((path) => parsed.pathname.endsWith(path));
  } catch {
    return false;
  }
}
