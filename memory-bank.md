# Schematic memory bank

Living progress log for the client-side schema designer. Update this file as features land. Future sessions should read this file before changing behavior, JSON shapes, or security rules.

## Constraints

- Plain JavaScript + pure CSS. Zero runtime libraries, frameworks, Node, npm, TypeScript, or CDN resources.
- No build step. `index.html` loads ES modules from `source/js/`. CSS stays in `source/style/`. Assets stay in `source/assets/`.
- Open by serving the folder: `python3 -m http.server 8753`, then `http://127.0.0.1:8753`. Module scripts do not run from `file://`.
- JSDoc on every function, class, and important variable. Prefer plain objects whose property names match the locked schema. No global pollution; modules only. Functions stay small and explicit about inputs and outputs.
- One schema open at a time. Undo/redo only. Autosave on blur/Enter. File System Access API for last-opened handle when the browser allows it.
- Visual language: dense terminal HUD. Monospace, square corners, thin borders, no shadows. Themes: light, dark, Blue Horizon (`horizon`), high-contrast terminal green / blue / orange (`hc-green`, `hc-blue`, `hc-orange`). Top bar and status bar wrap. Density comes from CSS custom properties in `source/style/app.css`.

## Security (locked)

All of the following are untrusted: loaded schema JSON, settings JSON, `languages.json`, and every user-typed field (entity names, column names, comments, defaults, enum values, constraint text, expressions, colors, file names).

- Do not use `innerHTML`, `insertAdjacentHTML`, `outerHTML`, or `document.write` with data. Prefer `textContent`, `setAttribute`, `createElement`, `createElementNS`, and SVG DOM methods.
- Escape is not a substitute for DOM methods. Dynamic canvas labels, menus, dialogs, toasts, and status text go through text nodes.
- File names, DOM ids, and data attributes reject path traversal, null bytes, control characters, and characters illegal in DOM ids. Helpers live in `source/js/sanitize.js`.
- `index.html` carries a Content-Security-Policy meta tag: `script-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'none'`. No inline scripts. No `eval`, `Function`, or string timers.
- Style attributes written by the app (menu, inline editor, panel, comment tip, `--fs`) need `style-src 'unsafe-hashes'` plus the empty-declaration hash Chromium reports for `cssText` (`sha256-ezdv1bOGcoOD7FKudKN0Y2Mb763O6qVtM8LT2mtanIU=`). Do not add `unsafe-inline` to `script-src`. Do not put event handlers in markup.
- `schemaToPrompt` serializes user text through `promptText` (nulls and non-newline controls stripped). The prompt is placed in a textarea value, never in HTML.
- File System Access API and downloads sanitize suggested names. Do not build paths from raw file text.
- IndexedDB stores only the File System Access handle under a fixed key. localStorage stores settings JSON and the view. Neither store is rendered as HTML.
- `loadLanguages` accepts only this origin and `languages.json`. A hostile pack is still rendered with `textContent`.

## Modules

| File | Role |
| --- | --- |
| `source/js/main.js` | Shell, canvas, menus, dialogs, keyboard, file commands |
| `source/js/geometry.js` | Node metrics, orthogonal / straight / curved routing, hit testing |
| `source/js/layout.js` | Custom, Hierarchical, Force-directed, Circular; per-layout positions |
| `source/js/history.js` | Undo/redo snapshots |
| `source/js/files.js` | File System Access API, download fallback, IndexedDB handle |
| `source/js/i18n.js` | Language pack, `t()`, fallback to English |
| `source/js/validate.js` | `parseSchema`, `parseSettings`, `FormatError` |
| `source/js/prompt.js` | `schemaToPrompt` |
| `source/js/defaults.js` | PostgreSQL catalog, empty schema, entity/field factories |
| `source/js/catalog.js` | Embedded copy of `languages.json` |
| `source/js/warnings.js` | Key-pair and nullable warnings |
| `source/js/ids.js` | `uid`, `clone` |
| `source/js/types.js` | Locked constants and JSDoc typedefs |
| `source/js/sanitize.js` | File names, DOM ids, path data, prompt text |

`source/components/` and `source/dist/` are gone. Do not reintroduce a compiler.

When a UI string changes, update `source/assets/languages.json` and copy the same object into `source/js/catalog.js`. English (US) is the fallback. A missing English key shows the raw key. Shipped languages: English (US), English (UK), Español, Français, Deutsch, 简体中文, 日本語.

Status text is stored as a language key (`statusKey` / `statusVars`) and resolved in `renderChrome`. Do not assign an already-translated string to the status bar, or a later language switch will leave that item in the old language. The third bottom-left status item is `#stat-mode`.

## JSON schemas (locked)

### Schema file — `schematic.schema.json` (`kind: "schematic.schema"`, `version: 1`)

```json
{
  "kind": "schematic.schema",
  "version": 1,
  "meta": { "name": "untitled", "comment": "", "updatedAt": "" },
  "entities": [
    {
      "id": "ent_…",
      "typeId": "table",
      "name": "users",
      "position": { "x": 80, "y": 80 },
      "collapsed": false,
      "comment": "",
      "color": "",
      "columns": [
        {
          "id": "col_…",
          "name": "id",
          "dataTypeId": "pg_int8",
          "key": "P",
          "nullable": false,
          "comment": "",
          "defaultValue": "",
          "unique": false,
          "nested": null
        }
      ],
      "indexes": [
        { "id": "idx_…", "name": "users_email_idx", "unique": true, "columnIds": ["col_…"], "comment": "" }
      ],
      "constraints": [
        { "id": "cst_…", "name": "users_email_chk", "kind": "check", "expression": "", "columnIds": [], "comment": "" }
      ]
    }
  ],
  "relations": [
    {
      "id": "rel_…",
      "sourceEntityId": "ent_…",
      "sourceColumnId": "col_…",
      "targetEntityId": "ent_…",
      "targetColumnId": "col_…",
      "cardinality": "only-one",
      "onDelete": "",
      "onUpdate": "",
      "comment": "",
      "routing": { "points": [], "manual": false }
    }
  ],
  "enums": [
    { "id": "enm_…", "name": "status", "values": ["active", "disabled"], "comment": "" }
  ],
  "activeLayout": "Custom",
  "layouts": {
    "Custom": { "positions": { "ent_…": { "x": 80, "y": 80 } } },
    "Hierarchical": { "positions": {} },
    "ForceDirected": { "positions": {} },
    "Circular": { "positions": {} }
  }
}
```

`activeLayout` is `"Custom" | "Hierarchical" | "ForceDirected" | "Circular"`. Older files omit `layouts`; the loader fills four empty maps and copies live `entity.position` into Custom. Only entity x/y is stored per layout. Relation routing stays on the relation. The live `entity.position` always matches the active layout, so render, hit testing, and fit keep reading it.

Nested field (`nested`) is `null` for a scalar, or:

```json
{ "kind": "object", "fields": [ /* same shape as columns, recursive */ ] }
{ "kind": "array", "of": { /* nested node or null for scalar element */ }, "comment": "" }
```

`key` is `"P" | "F" | null`. Cardinality is `"zero-or-one" | "zero-or-many" | "only-one" | "one-or-many"`. Source side is the key/parent side; target side is the foreign-key side.

### Settings file — `schematic.settings.json` (`kind: "schematic.settings"`, `version: 1`)

```json
{
  "kind": "schematic.settings",
  "version": 1,
  "databases": [{ "id": "postgresql", "name": "PostgreSQL" }],
  "primitives": ["string", "number", "integer", "boolean", "binary", "datetime", "json", "uuid", "enum", "other"],
  "dataTypes": [
    { "id": "pg_int8", "name": "int8", "primitive": "integer", "maxByteSize": 8, "databaseId": "postgresql" }
  ],
  "entityTypes": [
    { "id": "table", "name": "Table", "plural": "Tables" }
  ],
  "ui": {
    "fontSize": 11,
    "theme": "dark",
    "zoomSensitivity": 1,
    "panSensitivity": 1,
    "edgeRouting": "orthogonal",
    "showMinimap": true,
    "showGrid": true,
    "snapToGrid": false
  }
}
```

`theme` is `"light" | "dark" | "horizon" | "hc-green" | "hc-blue" | "hc-orange"`. Older files may still say `"hc"`; that loads as `hc-green`. `edgeRouting` is `"straight" | "orthogonal" | "curved"`. `ui.language` is a language id, default `en-US`. `showGrid` defaults to true. `snapToGrid` defaults to false. Missing booleans load from the built-in defaults, so older settings files keep the grid visible and snap off.

Do not rename fields, cardinality values, layout ids, or export kinds.

## Feature checklist

- [x] Lock schema + settings JSON shapes
- [x] Default settings catalog (PostgreSQL types, databases, entity types)
- [x] Document store + undo/redo
- [x] File new / load / save / autosave / last handle
- [x] Themes, density, status bar
- [x] Canvas pan / zoom / drag entities / minimap / fit
- [x] Entity nodes (inline edit, key cycle, nullable, type dropdown, collapse, add column)
- [x] Key-pair and nullable warnings
- [x] Detail dialog (comments, indexes, constraints, enums, nested structures, delete columns)
- [x] Columns panel drag-reorder handle and comment hover bubble
- [x] Desktop Ctrl/Cmd-click multi-select with group drag (snap keeps each item on its own grid)
- [x] Crow’s-foot SVG marks + create-relation gesture
- [x] Orthogonal / straight / curved routing to column rows
- [x] Context menus (canvas, entity, column, relation)
- [x] Settings page
- [x] Export JSON + export as prompt
- [x] Keyboard shortcuts
- [x] Browser verification (headless Chromium: load sample, rename, relate, menu, detail, undo, themes)
- [x] Plain JavaScript rewrite: no TypeScript, no build, no Node/npm, no third-party code
- [x] CSP meta tag, DOM-only rendering, sanitized file names and ids, safe prompt serialization
- [x] Sample schemas still load (`samples/orders.schematic.json`, `samples/empty.schematic.json`)

## Verification notes (2026-11-25)

- Served at `http://127.0.0.1:8753/` and driven with headless Chromium DevTools.
- Sample `samples/orders.schematic.json` loads two tables, two relations, nested jsonb, an index, a check, and an enum.
- Warnings: invalid key pair paints both key cells; nullable `F` paints the `n` cell.
- Click-to-rename commits on Enter. Cardinality button then two column clicks creates a relation and sets P/F.
- Canvas context menu lists entity types. Detail dialog columns tab edits keys, types, and nested kind.
- Undo removed a table added from the menu and restored the previous entity count.
- Light, dark, and high-contrast themes render. Fit, minimap, and status zoom update.
- The top menu and status bar stay on one row when the items fit. They wrap only when the row is too narrow. The left cluster stays first; the right cluster stays right-aligned and can wrap underneath. No horizontal scrollbar.
- 2026-11-26: Grid and Snap sit immediately left of Select. Grid defaults on and hides the background lines. Snap defaults off. While Snap is on, a dragged entity follows the 32px grid during the drag. Turning Snap on does not move entities already on the canvas. Both preferences persist in `ui.showGrid` and `ui.snapToGrid`.
- The top-menu right cluster uses `flex: 0 0 auto`, so it stays on the first row until the row cannot hold it, then wraps as a group. The status bar cluster still uses `flex: 0 1 auto`.
- 2026-11-26: Layout dropdown and Reset sit immediately before Undo and Redo, inside the left cluster. Order is Layout, Reset, Undo, Redo. Custom is the default and disables Reset. Hierarchical, Force-directed, and Circular generate positions the first time they are selected and keep those positions across switches. Drag and the detail x/y fields write only the active layout. Reset re-runs that algorithm and is one undo entry. Switches made after a reset, before any other edit, are not separate history entries, so Undo returns to the layout that was reset and restores the pre-reset positions. Redo puts the reset back. Selected relations use `--rel-select` for the line and the crow’s-foot marks; unselected relations use `--rel`. Those two tokens differ in every theme.
- The top bar is two clusters. The left cluster grows and wraps its own buttons when the row is short. The right cluster stays `flex: 0 0 auto` and drops to the next row as a group. At 1400px the bar is one row. At 720px and 480px it is two rows and the page does not scroll sideways.
- 2026-11-26: The SCHEMATIC label uses `flex: 0 0 max-content` so it stays the width of the word and sits on the same row as New. `flex-basis: auto` was resolving against the wrapping cluster and claiming the whole row.
- 2026-12-01: Columns panel reorder writes the live `columns` array and is one detail-dialog undo entry. The comment bubble is not stored. Multi-select is view state only; a group move is one canvas history entry, same as a single drag.
- 2026-12-22: Pure JavaScript rewrite verified in headless Chromium at `http://127.0.0.1:8753/`. Sample orders schema loads 2 entities, 2 relations, 3 warnings. Adding a table, renaming it to a string containing `<script>`, undo, and redo keep the document. Hierarchical layout writes `activeLayout`. Canvas context menu opens with 10 items and a positioned `left`. Settings dialog opens and Escape closes it. Detail dialog columns tab shows 3 rows and reorder handles. Prompt export opens a textarea. Theme `hc-orange` and language `ja` apply. CSP blocks inline scripts; style attribute writes used by pan, zoom, menus, and the detail panel are allowed only through the empty-declaration hash. No `innerHTML` remains in `source/js/`.

## Decisions

- 2026-11-25: Ship compiled JS next to sources so opening `index.html` works without a bundler. No runtime dependency. Superseded 2026-12-22: sources are the JavaScript the page loads. No compiler output.
- 2026-11-25: Crow’s-foot marks are original SVGs modelled on the public geometry of erd-editor’s MIT-licensed notation icons (circle + bars + fork). No lucide assets copied.
- 2026-11-25: IndexedDB stores the File System Access handle. Settings live in localStorage and can also be exported as the settings JSON file.
- 2026-11-25: Relation cardinality is the notation drawn at the target (FK) end. The source (PK) end is drawn as a single bar.
- 2026-11-26: Grid and snap share the canvas grid step of 32. Snap is applied while dragging, from each entity's position at pointer-down, so an entity that was off-grid stays there until the user moves it.
- 2026-11-26: Four layouts. Custom is free placement. Hierarchical is a left-to-right layered tree (roots have no incoming relation; cycles get a leftover pass). Force-directed is repulsion plus attraction for a fixed 90 steps, with an extra push when boxes overlap. Circular places each connected component on a ring sized so the chord clears the tallest box. After each algorithmic layout, a separation pass enforces a 28px gap. Layered mode keeps column x. Radial mode pushes along the ring. Free mode is the fallback. Custom is not separated. Algorithms live in `source/js/layout.js`. No runtime library.
- 2026-11-26: Relation selection color is `--rel-select`, never `--ink` and never equal to `--rel`. Light uses burnt orange on a pale canvas; dark and Blue Horizon use amber; high-contrast green and blue use yellow; high-contrast orange uses white.
- 2026-12-01: Column order in DETAIL is changed by dragging the `⇵` handle between nested and delete. The handle uses `--handle`, a yellow-orange token that follows the same theme split as `--rel-select` (burnt orange in light, amber in dark and Blue Horizon, yellow in high-contrast green and blue, white in high-contrast orange). Comment cells show a square HUD bubble (`--menu` / `--line-strong`) on hover and hide it as soon as the pointer leaves. Desktop mouse Ctrl/Cmd-click toggles entity selection. A later press on one selected entity keeps the group so the drag can move every selected box; a press that does not move narrows the selection to that entity. Snap stays per entity from each pointer-down origin, so relative offsets survive and each box lands on the nearest grid point. Snap off keeps the raw delta. A still click on empty canvas clears the selection. A drag on empty canvas still pans and keeps the selection. Touch and pen do not additive-select. Escape clears the selection.
- 2026-12-22: Rewrite is plain ES modules with JSDoc. `window.__schematic` remains a same-page probe used by browser checks; it is assigned from the module, not from an inline script. Clip-path ids are generated by `clipPathId` so a hostile entity id cannot break out of the SVG url(). Downloads and Save As suggested names pass through `sanitizeFileName`.

## Session notes

- Workspace started as TypeScript compiled to `source/dist/`. That tree and `tsconfig.json` were removed in the 2026-12-22 rewrite.
- Chromium is available for verification. Node is not required and is not part of the workflow.
