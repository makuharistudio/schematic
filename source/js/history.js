/**
 * Present is the live document held by the caller.
 * undoStack stores previous presents; redoStack stores presents replaced by undo.
 */
const LIMIT = 100;

export class History {
  constructor() {
    /** @type {string[]} */
    this.undoStack = [];
    /** @type {string[]} */
    this.redoStack = [];
  }

  /** @returns {void} */
  reset() {
    this.undoStack = [];
    this.redoStack = [];
  }

  /**
   * Call with a snapshot taken immediately before the mutation.
   * @param {import("./types.js").SchemaDoc} before
   * @returns {void}
   */
  pushBefore(before) {
    this.undoStack.push(JSON.stringify(before));
    if (this.undoStack.length > LIMIT) this.undoStack.shift();
    this.redoStack = [];
  }

  /** @returns {boolean} */
  canUndo() {
    return this.undoStack.length > 0;
  }

  /** @returns {boolean} */
  canRedo() {
    return this.redoStack.length > 0;
  }

  /**
   * @param {import("./types.js").SchemaDoc} live
   * @returns {import("./types.js").SchemaDoc | null}
   */
  undo(live) {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(JSON.stringify(live));
    return JSON.parse(prev);
  }

  /**
   * @param {import("./types.js").SchemaDoc} live
   * @returns {import("./types.js").SchemaDoc | null}
   */
  redo(live) {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(JSON.stringify(live));
    return JSON.parse(next);
  }
}
