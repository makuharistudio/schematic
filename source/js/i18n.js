import { isAllowedAssetUrl } from "./sanitize.js";

/**
 * @typedef {import("./types.js").LanguagePack} LanguagePack
 * @typedef {import("./types.js").LanguageChoice} LanguageChoice
 */

/** @type {LanguagePack} */
const pack = {
  default: "en-US",
  languages: [{ id: "en-US", label: "English (US)", short: "En" }],
  strings: { "en-US": {} },
};

let active = "en-US";
/** @type {Set<() => void>} */
const listeners = new Set();

/**
 * Install a language pack. Strings are stored as data and rendered with
 * textContent, so a hostile languages.json cannot inject markup.
 * @param {LanguagePack} next
 * @returns {void}
 */
export function installLanguages(next) {
  pack.default = typeof next.default === "string" && next.default ? next.default : "en-US";
  pack.languages = Array.isArray(next.languages) && next.languages.length
    ? next.languages.map(normalizeChoice)
    : pack.languages;
  pack.strings = next.strings && typeof next.strings === "object" ? next.strings : { "en-US": {} };
  if (!pack.strings[pack.default]) pack.strings[pack.default] = {};
}

/**
 * @param {unknown} item
 * @returns {LanguageChoice}
 */
function normalizeChoice(item) {
  const raw = item && typeof item === "object" ? /** @type {Record<string, unknown>} */ (item) : {};
  const id = typeof raw.id === "string" ? raw.id : "en-US";
  return {
    id,
    label: typeof raw.label === "string" && raw.label ? raw.label : id,
    short: typeof raw.short === "string" && raw.short ? raw.short : id,
  };
}

/**
 * @param {string} id
 * @returns {void}
 */
export function setLanguage(id) {
  const known = pack.languages.some((item) => item.id === id) || Boolean(pack.strings[id]);
  const next = known ? id : pack.default;
  if (next === active) return;
  active = next;
  for (const listener of listeners) listener();
}

/** Apply a language even when it is already active, so the first paint refreshes. */
/**
 * @param {string} id
 * @returns {void}
 */
export function applyLanguage(id) {
  const known = pack.languages.some((item) => item.id === id) || Boolean(pack.strings[id]);
  active = known ? id : pack.default;
  for (const listener of listeners) listener();
}

/**
 * @param {() => void} listener
 * @returns {void}
 */
export function onLanguageChange(listener) {
  listeners.add(listener);
}

/** @returns {string} */
export function currentLanguage() {
  return active;
}

/** @returns {LanguageChoice[]} */
export function languageChoices() {
  return pack.languages.map((item) => ({
    id: item.id,
    label: item.label || item.id,
    short: item.short || item.id,
  }));
}

/**
 * Look up a UI string. A missing or blank key falls back to English, then to the key.
 * Interpolation uses split/join, never a dynamic function.
 * @param {string} key
 * @param {Record<string, string | number>} [vars]
 * @returns {string}
 */
export function t(key, vars) {
  const table = pack.strings[active] ?? {};
  const english = pack.strings[pack.default] ?? pack.strings["en-US"] ?? {};
  const fromTable = table[key];
  const fromEnglish = english[key];
  let text = (typeof fromTable === "string" && fromTable) || (typeof fromEnglish === "string" && fromEnglish) || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}

/**
 * Refresh the embedded catalog from languages.json when the page is served.
 * The URL is fixed; a caller cannot point this at an arbitrary host.
 * @param {string} url
 * @returns {Promise<void>}
 */
export async function loadLanguages(url) {
  if (!isAllowedAssetUrl(url, ["/source/assets/languages.json"])) {
    throw new Error("language file rejected");
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`language file ${response.status}`);
  const body = await response.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("language file is not an object");
  }
  installLanguages(/** @type {LanguagePack} */ (body));
}
