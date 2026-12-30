// Schema diagnostics engine for primary keys, foreign keys, duplicates, and types

function normalizeType(typeStr) {
  const base = String(typeStr || "").toUpperCase().replace(/\([^)]*\)/g, "").trim();
  if (["INT", "INTEGER", "BIGINT", "SMALLINT", "TINYINT"].includes(base)) return "INT";
  if (["VARCHAR", "NVARCHAR", "CHAR", "TEXT", "NTEXT"].includes(base)) return "TEXT";
  if (["DECIMAL", "NUMERIC", "FLOAT", "REAL", "DOUBLE"].includes(base)) return "NUMBER";
  if (["DATE", "DATETIME", "TIMESTAMP"].includes(base)) return "DATE";
  if (["BOOL", "BOOLEAN", "BIT"].includes(base)) return "BOOL";
  return base || "UNKNOWN";
}

export function validateSchema(parsed) {
  const diagnostics = [];
  const tables = Array.isArray(parsed?.tables) ? parsed.tables : [];
  const relations = Array.isArray(parsed?.relations) ? parsed.relations : [];
  const parseErrors = Array.isArray(parsed?.parseErrors) ? parsed.parseErrors : [];

  for (const err of parseErrors) {
    diagnostics.push({ severity: "error", code: "PARSE_ERROR", message: err });
  }

  const tableMap = new Map();

  for (const table of tables) {
    const key = table.name.toLowerCase();
    if (tableMap.has(key)) {
      diagnostics.push({
        severity: "error",
        code: "DUPLICATE_TABLE",
        message: `Tabla duplicada detectada: '${table.name}'.`
      });
    } else {
      tableMap.set(key, table);
    }

    if (!Array.isArray(table.columns) || table.columns.length === 0) {
      diagnostics.push({
        severity: "error",
        code: "EMPTY_TABLE",
        message: `La tabla '${table.name}' no tiene columnas validas.`
      });
      continue;
    }

    const colSet = new Set();
    let hasPk = false;

    for (const col of table.columns) {
      const colKey = col.name.toLowerCase();
      if (colSet.has(colKey)) {
        diagnostics.push({
          severity: "error",
          code: "DUPLICATE_COLUMN",
          message: `Columna duplicada '${col.name}' en la tabla '${table.name}'.`
        });
      }
      colSet.add(colKey);
      if (col.isPrimaryKey) hasPk = true;
    }

    if (!hasPk) {
      diagnostics.push({
        severity: "warning",
        code: "MISSING_PK",
        message: `La tabla '${table.name}' no define una clave primaria (PRIMARY KEY).`
      });
    }
  }

  const validRelations = [];

  for (const rel of relations) {
    const fromTable = tableMap.get(String(rel.fromTable || "").toLowerCase());
    const toTable = tableMap.get(String(rel.toTable || "").toLowerCase());

    if (!toTable) {
      diagnostics.push({
        severity: "error",
        code: "ORPHAN_FK_TABLE",
        message: `Clave foranea huerfana en '${rel.fromTable}.${rel.fromColumn}': la tabla destino '${rel.toTable}' no existe.`
      });
      continue;
    }

    const fromCol = fromTable?.columns.find(
      (c) => c.name.toLowerCase() === String(rel.fromColumn || "").toLowerCase()
    );
    const toCol = toTable.columns.find(
      (c) => c.name.toLowerCase() === String(rel.toColumn || "").toLowerCase()
    );

    if (!fromCol) {
      diagnostics.push({
        severity: "error",
        code: "MISSING_FK_SOURCE_COL",
        message: `La columna origen '${rel.fromColumn}' de la FK no existe en '${rel.fromTable}'.`
      });
      continue;
    }

    if (!toCol) {
      diagnostics.push({
        severity: "error",
        code: "MISSING_FK_TARGET_COL",
        message: `La columna destino '${rel.toColumn}' no existe en la tabla '${rel.toTable}'.`
      });
      continue;
    }

    if (normalizeType(fromCol.type) !== normalizeType(toCol.type)) {
      diagnostics.push({
        severity: "warning",
        code: "TYPE_MISMATCH",
        message: `Tipos potencialmente incompatibles en FK '${rel.fromTable}.${fromCol.name}' (${fromCol.type}) -> '${rel.toTable}.${toCol.name}' (${toCol.type}).`
      });
    }

    validRelations.push(rel);
  }

  const errorCount = diagnostics.filter((d) => d.severity === "error").length;
  const warningCount = diagnostics.filter((d) => d.severity === "warning").length;

  return {
    diagnostics,
    validRelations,
    summary: {
      tables: tables.length,
      relations: validRelations.length,
      errors: errorCount,
      warnings: warningCount,
      status: errorCount > 0 ? "error" : warningCount > 0 ? "warning" : "ok"
    }
  };
}
