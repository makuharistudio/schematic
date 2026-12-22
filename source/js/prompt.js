import { t } from "./i18n.js";
import { promptText } from "./sanitize.js";

/**
 * @typedef {import("./types.js").Field} Field
 * @typedef {import("./types.js").NestedNode} NestedNode
 * @typedef {import("./types.js").SchemaDoc} SchemaDoc
 * @typedef {import("./types.js").SettingsDoc} SettingsDoc
 */

/**
 * @param {SettingsDoc} settings
 * @param {string} id
 * @returns {string}
 */
function typeName(settings, id) {
  return settings.dataTypes.find((item) => item.id === id)?.name ?? (id || "untyped");
}

/**
 * @param {Field} field
 * @returns {string}
 */
function keyLabel(field) {
  if (field.key === "P") return t("prompt.primaryKey");
  if (field.key === "F") return t("prompt.foreignKey");
  return t("prompt.notKey");
}

/**
 * @param {Field} field
 * @returns {string}
 */
function nullLabel(field) {
  return field.nullable ? t("prompt.nullable") : t("prompt.notNull");
}

/**
 * @param {number} level
 * @returns {string}
 */
function indent(level) {
  return "  ".repeat(level);
}

/**
 * @param {NestedNode} node
 * @param {SettingsDoc} settings
 * @param {number} level
 * @param {string[]} lines
 * @returns {void}
 */
function writeNested(node, settings, level, lines) {
  if (node.kind === "array") {
    const comment = promptText(node.comment);
    lines.push(`${indent(level)}- ${t("prompt.array")}${comment ? ` — ${comment}` : ""}`);
    if (node.of) writeNested(node.of, settings, level + 1, lines);
    else lines.push(`${indent(level + 1)}- ${t("prompt.scalarElement")}`);
    return;
  }
  lines.push(`${indent(level)}- ${t("prompt.object")}`);
  if (node.fields.length === 0) {
    lines.push(`${indent(level + 1)}- ${t("prompt.noFields")}`);
    return;
  }
  for (const field of node.fields) writeField(field, settings, level + 1, lines);
}

/**
 * @param {Field} field
 * @param {SettingsDoc} settings
 * @param {number} level
 * @param {string[]} lines
 * @returns {void}
 */
function writeField(field, settings, level, lines) {
  const flags = [keyLabel(field), nullLabel(field)];
  if (field.unique) flags.push(t("prompt.unique"));
  const defaultValue = promptText(field.defaultValue);
  if (defaultValue) flags.push(t("prompt.default", { value: defaultValue }));
  const comment = promptText(field.comment);
  lines.push(
    `${indent(level)}- ${promptText(field.name)}: ${promptText(typeName(settings, field.dataTypeId))} (${flags.join(", ")})${comment ? ` — ${comment}` : ""}`,
  );
  if (field.nested) writeNested(field.nested, settings, level + 1, lines);
}

/**
 * Natural-language export. Every user-controlled token is serialized through
 * promptText so names, comments, defaults, and expressions cannot inject
 * control characters into the prompt body.
 * @param {SchemaDoc} doc
 * @param {SettingsDoc} settings
 * @returns {string}
 */
export function schemaToPrompt(doc, settings) {
  /** @type {string[]} */
  const lines = [];
  lines.push(`# ${t("prompt.schemaTitle", { name: promptText(doc.meta.name) || t("file.untitledName") })}`);
  const metaComment = promptText(doc.meta.comment);
  if (metaComment) lines.push("", metaComment);
  lines.push("", t("prompt.intro"));

  /**
   * @param {string} id
   * @returns {string}
   */
  const typeNameOf = (id) => {
    const stored = settings.entityTypes.find((item) => item.id === id)?.name ?? id;
    const label = t(`entity.${id}`);
    return label === `entity.${id}` ? promptText(stored) : label;
  };

  lines.push("", `## ${t("prompt.entities")}`);
  if (doc.entities.length === 0) lines.push("", t("prompt.none"));
  for (const entity of doc.entities) {
    lines.push("", `### ${promptText(entity.name)} (${typeNameOf(entity.typeId)})`);
    const entityComment = promptText(entity.comment);
    if (entityComment) lines.push(entityComment);
    lines.push("", t("prompt.columns"));
    if (entity.columns.length === 0) lines.push(`- ${t("prompt.none")}`);
    for (const column of entity.columns) writeField(column, settings, 0, lines);
    if (entity.indexes.length) {
      lines.push("", t("prompt.indexes"));
      for (const index of entity.indexes) {
        const cols = index.columnIds
          .map((id) => entity.columns.find((c) => c.id === id)?.name ?? id)
          .map((name) => promptText(name))
          .join(", ");
        const comment = promptText(index.comment);
        lines.push(`- ${promptText(index.name)}${index.unique ? " UNIQUE" : ""} (${cols || t("prompt.noColumns")})${comment ? ` — ${comment}` : ""}`);
      }
    }
    if (entity.constraints.length) {
      lines.push("", t("prompt.constraints"));
      for (const constraint of entity.constraints) {
        const cols = constraint.columnIds
          .map((id) => entity.columns.find((c) => c.id === id)?.name ?? id)
          .filter(Boolean)
          .map((name) => promptText(name))
          .join(", ");
        const expression = promptText(constraint.expression);
        const comment = promptText(constraint.comment);
        lines.push(
          `- ${promptText(constraint.name)} [${t(`kind.${constraint.kind}`)}]${cols ? ` (${cols})` : ""}${expression ? `: ${expression}` : ""}${comment ? ` — ${comment}` : ""}`,
        );
      }
    }
  }

  lines.push("", `## ${t("prompt.relations")}`);
  if (doc.relations.length === 0) lines.push("", t("prompt.none"));
  for (const relation of doc.relations) {
    const source = doc.entities.find((e) => e.id === relation.sourceEntityId);
    const target = doc.entities.find((e) => e.id === relation.targetEntityId);
    const sCol = source?.columns.find((c) => c.id === relation.sourceColumnId);
    const tCol = target?.columns.find((c) => c.id === relation.targetColumnId);
    lines.push(
      "",
      `- ${promptText(source?.name ?? relation.sourceEntityId)}.${promptText(sCol?.name ?? relation.sourceColumnId)} → ${promptText(target?.name ?? relation.targetEntityId)}.${promptText(tCol?.name ?? relation.targetColumnId)}`,
    );
    lines.push(`  ${t("prompt.cardinality", { value: t(`card.${relation.cardinality}`) })}`);
    lines.push(`  ${t("prompt.sides")}`);
    const onDelete = promptText(relation.onDelete);
    const onUpdate = promptText(relation.onUpdate);
    const comment = promptText(relation.comment);
    if (onDelete) lines.push(`  ${t("prompt.onDelete", { value: onDelete })}`);
    if (onUpdate) lines.push(`  ${t("prompt.onUpdate", { value: onUpdate })}`);
    if (comment) lines.push(`  ${t("prompt.note", { value: comment })}`);
  }

  lines.push("", `## ${t("prompt.enums")}`);
  if (doc.enums.length === 0) lines.push("", t("prompt.none"));
  for (const item of doc.enums) {
    const values = item.values.map((value) => promptText(value)).join(", ");
    const comment = promptText(item.comment);
    lines.push("", `- ${promptText(item.name)}: ${values || t("prompt.noValues")}${comment ? ` — ${comment}` : ""}`);
  }

  lines.push("");
  return lines.join("\n");
}
