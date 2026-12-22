import { sanitizeFileName } from "./sanitize.js";

/**
 * @typedef {import("./types.js").SchemaDoc} SchemaDoc
 * @typedef {import("./types.js").SettingsDoc} SettingsDoc
 */

const DB_NAME = "schematic";
const STORE = "handles";
const HANDLE_KEY = "schema";

/**
 * @typedef {Object} FileBinding
 * @property {FileSystemFileHandle | null} handle
 * @property {string} name
 */

/** @returns {boolean} */
function supportsHandles() {
  return typeof window !== "undefined" && "showOpenFilePicker" in window && "indexedDB" in window;
}

/** @returns {Promise<IDBDatabase>} */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * IndexedDB stores the handle object only. The key is a fixed token, never
 * a user-controlled string, so a loaded file cannot plant a script.
 * @param {FileSystemFileHandle | null} handle
 * @returns {Promise<void>}
 */
export async function rememberHandle(handle) {
  if (!supportsHandles()) return;
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      if (handle) store.put(handle, HANDLE_KEY);
      else store.delete(HANDLE_KEY);
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* private mode or blocked storage — the session still works */
  }
}

/** @returns {Promise<FileSystemFileHandle | null>} */
export async function recallHandle() {
  if (!supportsHandles()) return null;
  try {
    const db = await openDb();
    const handle = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(HANDLE_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!handle || typeof handle.getFile !== "function") return null;
    const perm = await handle.queryPermission({ mode: "readwrite" });
    if (perm === "granted") return handle;
    return handle;
  } catch {
    return null;
  }
}

/**
 * @param {FileSystemFileHandle} handle
 * @returns {Promise<string>}
 */
export async function readHandle(handle) {
  const file = await handle.getFile();
  return file.text();
}

/**
 * @param {FileSystemFileHandle} handle
 * @param {string} text
 * @returns {Promise<void>}
 */
export async function writeHandle(handle, text) {
  const writable = await handle.createWritable();
  try {
    await writable.write(text);
    await writable.close();
  } catch (err) {
    await writable.abort().catch(() => undefined);
    throw err;
  }
}

/**
 * Download a generated text file. The name is sanitized; the body is a Blob,
 * never injected into the document.
 * @param {string} filename
 * @param {string} text
 * @param {string} mime
 * @returns {void}
 */
export function downloadText(filename, text, mime) {
  const safeName = sanitizeFileName(filename, "schematic.json");
  const safeMime = mime === "text/markdown" ? "text/markdown" : "application/json";
  const blob = new Blob([text], { type: safeMime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  link.rel = "noopener";
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * @returns {Promise<{ handle: FileSystemFileHandle | null, text: string, name: string } | null>}
 */
export async function pickOpen() {
  if ("showOpenFilePicker" in window) {
    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: "Schematic JSON",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      const text = await readHandle(handle);
      return { handle, text, name: sanitizeFileName(handle.name, "schema.json") };
    } catch (err) {
      if (isAbort(err)) return null;
      throw err;
    }
  }
  return pickViaInput();
}

/**
 * @returns {Promise<{ handle: null, text: string, name: string } | null>}
 */
function pickViaInput() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({
        handle: null,
        text: String(reader.result ?? ""),
        name: sanitizeFileName(file.name, "schema.json"),
      });
      reader.onerror = () => resolve(null);
      reader.readAsText(file);
    };
    input.click();
  });
}

/**
 * @param {string} suggested
 * @param {string} text
 * @returns {Promise<FileSystemFileHandle | null>}
 */
export async function pickSave(suggested, text) {
  const suggestedName = sanitizeFileName(suggested, "untitled.schematic.json");
  if ("showSaveFilePicker" in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [{ description: "Schematic JSON", accept: { "application/json": [".json"] } }],
      });
      await writeHandle(handle, text);
      return handle;
    } catch (err) {
      if (isAbort(err)) return null;
      throw err;
    }
  }
  downloadText(suggestedName, text, "application/json");
  return null;
}

/**
 * @param {SchemaDoc} doc
 * @returns {string}
 */
export function schemaFileName(doc) {
  const base = sanitizeFileName(doc.meta.name || "untitled", "untitled").replace(/[^\w.-]+/g, "_");
  const stem = base.replace(/\.schematic\.json$/i, "").replace(/\.json$/i, "") || "untitled";
  return `${stem}.schematic.json`;
}

/** @returns {string} */
export function settingsFileName() {
  return "schematic.settings.json";
}

/**
 * @param {SchemaDoc | SettingsDoc} doc
 * @returns {string}
 */
export function serialize(doc) {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/**
 * @param {unknown} err
 * @returns {boolean}
 */
function isAbort(err) {
  return err instanceof DOMException && err.name === "AbortError";
}

/**
 * @param {FileSystemFileHandle} handle
 * @param {"read" | "readwrite"} mode
 * @returns {Promise<boolean>}
 */
export async function ensurePermission(handle, mode) {
  const query = await handle.queryPermission({ mode });
  if (query === "granted") return true;
  const asked = await handle.requestPermission({ mode });
  return asked === "granted";
}
