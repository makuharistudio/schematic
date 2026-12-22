/**
 * Locked document shapes. See memory-bank.md.
 *
 * These constants and JSDoc typedefs are the runtime contract. Field names,
 * cardinality values, layout ids, and export kinds must not drift.
 */

export const SCHEMA_KIND = "schematic.schema";
export const SETTINGS_KIND = "schematic.settings";
export const FORMAT_VERSION = 1;

/** @typedef {"P" | "F" | null} KeyMark */
/** @typedef {"zero-or-one" | "zero-or-many" | "only-one" | "one-or-many"} Cardinality */
/** @typedef {"light" | "dark" | "horizon" | "hc-green" | "hc-blue" | "hc-orange"} ThemeId */
/** @typedef {"straight" | "orthogonal" | "curved"} EdgeRouting */
/** @typedef {"check" | "unique" | "primary" | "foreign" | "exclude" | "other"} ConstraintKind */
/** @typedef {"Custom" | "Hierarchical" | "ForceDirected" | "Circular"} LayoutId */

/**
 * @typedef {Object} Point
 * @property {number} x
 * @property {number} y
 */

/**
 * @typedef {Object} NestedArray
 * @property {"array"} kind
 * @property {NestedNode | null} of
 * @property {string} comment
 */

/**
 * @typedef {Object} NestedObject
 * @property {"object"} kind
 * @property {Field[]} fields
 */

/** @typedef {NestedObject | NestedArray} NestedNode */

/**
 * @typedef {Object} Field
 * @property {string} id
 * @property {string} name
 * @property {string} dataTypeId
 * @property {KeyMark} key
 * @property {boolean} nullable
 * @property {string} comment
 * @property {string} defaultValue
 * @property {boolean} unique
 * @property {NestedNode | null} nested
 */

/**
 * @typedef {Object} IndexDef
 * @property {string} id
 * @property {string} name
 * @property {boolean} unique
 * @property {string[]} columnIds
 * @property {string} comment
 */

/**
 * @typedef {Object} ConstraintDef
 * @property {string} id
 * @property {string} name
 * @property {ConstraintKind} kind
 * @property {string} expression
 * @property {string[]} columnIds
 * @property {string} comment
 */

/**
 * @typedef {Object} Entity
 * @property {string} id
 * @property {string} typeId
 * @property {string} name
 * @property {Point} position
 * @property {boolean} collapsed
 * @property {string} comment
 * @property {string} color
 * @property {Field[]} columns
 * @property {IndexDef[]} indexes
 * @property {ConstraintDef[]} constraints
 */

/**
 * @typedef {Object} RelationRouting
 * @property {Point[]} points
 * @property {boolean} manual
 */

/**
 * @typedef {Object} Relation
 * @property {string} id
 * @property {string} sourceEntityId
 * @property {string} sourceColumnId
 * @property {string} targetEntityId
 * @property {string} targetColumnId
 * @property {Cardinality} cardinality
 * @property {string} onDelete
 * @property {string} onUpdate
 * @property {string} comment
 * @property {RelationRouting} routing
 */

/**
 * @typedef {Object} EnumDef
 * @property {string} id
 * @property {string} name
 * @property {string[]} values
 * @property {string} comment
 */

/**
 * @typedef {Object} SchemaMeta
 * @property {string} name
 * @property {string} comment
 * @property {string} updatedAt
 */

/**
 * One layout's entity positions. Edge routing stays on each relation, not here.
 * @typedef {Object} LayoutPositions
 * @property {Record<string, Point>} positions
 */

/**
 * @typedef {Object} SchemaDoc
 * @property {typeof SCHEMA_KIND} kind
 * @property {number} version
 * @property {SchemaMeta} meta
 * @property {Entity[]} entities
 * @property {Relation[]} relations
 * @property {EnumDef[]} enums
 * @property {LayoutId} [activeLayout] Active layout. Missing on older files; treated as Custom.
 * @property {Record<LayoutId, LayoutPositions>} [layouts] Per-layout entity positions. Missing on older files; filled from entity.position.
 */

/** @type {LayoutId[]} */
export const LAYOUT_IDS = ["Custom", "Hierarchical", "ForceDirected", "Circular"];

/**
 * @typedef {Object} DatabaseDef
 * @property {string} id
 * @property {string} name
 */

/**
 * @typedef {Object} DataTypeDef
 * @property {string} id
 * @property {string} name
 * @property {string} primitive
 * @property {number | null} maxByteSize
 * @property {string} databaseId
 */

/**
 * @typedef {Object} EntityTypeDef
 * @property {string} id
 * @property {string} name
 * @property {string} plural
 */

/**
 * @typedef {Object} UiPrefs
 * @property {number} fontSize
 * @property {ThemeId} theme
 * @property {string} language
 * @property {number} zoomSensitivity
 * @property {number} panSensitivity
 * @property {EdgeRouting} edgeRouting
 * @property {boolean} showMinimap
 * @property {boolean} showGrid
 * @property {boolean} snapToGrid
 */

/**
 * @typedef {Object} SettingsDoc
 * @property {typeof SETTINGS_KIND} kind
 * @property {number} version
 * @property {DatabaseDef[]} databases
 * @property {string[]} primitives
 * @property {DataTypeDef[]} dataTypes
 * @property {EntityTypeDef[]} entityTypes
 * @property {UiPrefs} ui
 */

/**
 * @typedef {Object} LanguageChoice
 * @property {string} id
 * @property {string} label
 * @property {string} short
 */

/**
 * @typedef {Object} LanguagePack
 * @property {string} default
 * @property {LanguageChoice[]} languages
 * @property {Record<string, Record<string, string>>} strings
 */

/** @type {Cardinality[]} */
export const CARDINALITIES = [
  "zero-or-one",
  "zero-or-many",
  "only-one",
  "one-or-many",
];

/** @type {Record<Cardinality, string>} */
export const CARDINALITY_LABEL = {
  "zero-or-one": "zero or one",
  "zero-or-many": "zero or many",
  "only-one": "only one",
  "one-or-many": "one or many",
};

/** @type {ConstraintKind[]} */
export const CONSTRAINT_KINDS = [
  "check",
  "unique",
  "primary",
  "foreign",
  "exclude",
  "other",
];
