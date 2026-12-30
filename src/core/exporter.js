// Markdown and JSON schema documentation exporters with internal SHA-256 metadata

import { createIntegrityStamp } from "./integrity.js";

export function exportSchemaToMarkdown(parsed, validation) {
  const tables = Array.isArray(parsed?.tables) ? parsed.tables : [];
  const relations = Array.isArray(validation?.validRelations) ? validation.validRelations : [];
  const diagnostics = Array.isArray(validation?.diagnostics) ? validation.diagnostics : [];

  const lines = [];
  lines.push("# Documentacion de Esquema SQL");
  lines.push("");
  lines.push(`- Tablas: ${tables.length}`);
  lines.push(`- Relaciones validas: ${relations.length}`);
  lines.push(`- Errores: ${validation?.summary?.errors ?? 0}`);
  lines.push(`- Alertas: ${validation?.summary?.warnings ?? 0}`);
  lines.push("");

  for (const table of tables) {
    lines.push(`## Tabla: ${table.name}`);
    lines.push("");
    lines.push("| Columna | Tipo | PK | FK | NOT NULL | UNIQUE |");
    lines.push("|---|---|---|---|---|---|");
    for (const col of table.columns) {
      lines.push(
        `| ${col.name} | ${col.type} | ${col.isPrimaryKey ? "Si" : "-"} | ${col.isForeignKey ? "Si" : "-"} | ${col.isNotNull ? "Si" : "-"} | ${col.isUnique ? "Si" : "-"} |`
      );
    }
    lines.push("");
  }

  if (relations.length > 0) {
    lines.push("## Relaciones");
    lines.push("");
    for (const rel of relations) {
      lines.push(`- ${rel.fromTable}.${rel.fromColumn} -> ${rel.toTable}.${rel.toColumn}`);
    }
    lines.push("");
  }

  if (diagnostics.length > 0) {
    lines.push("## Diagnostico");
    lines.push("");
    for (const d of diagnostics) {
      lines.push(`- [${d.severity.toUpperCase()}] (${d.code}) ${d.message}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function exportSchemaToJson(parsed, validation) {
  const payload = {
    schema: {
      tables: Array.isArray(parsed?.tables) ? parsed.tables : [],
      relations: Array.isArray(validation?.validRelations) ? validation.validRelations : []
    },
    diagnostics: Array.isArray(validation?.diagnostics) ? validation.diagnostics : [],
    summary: validation?.summary ?? {
      tables: 0,
      relations: 0,
      errors: 0,
      warnings: 0,
      status: "ok"
    }
  };

  const integrity = createIntegrityStamp(payload);

  return JSON.stringify(
    {
      ...payload,
      meta: {
        generator: "ddl-schema-forge",
        version: "1.0.0",
        integrity
      }
    },
    null,
    2
  );
}
