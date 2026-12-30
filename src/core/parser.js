// Defensive SQL DDL parser for CREATE TABLE statements

function stripComments(sql) {
  const withoutBlock = sql.replace(/\/\*[\s\S]*?\*\//g, " ");
  return withoutBlock.replace(/--[^\r\n]*/g, "");
}

function cleanIdentifier(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .replace(/^["`\[]|["`\]]$/g, "")
    .replace(/^dbo\./i, "")
    .trim();
}

function splitTopLevelCommas(body) {
  const parts = [];
  let current = "";
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === "(") depth += 1;
      else if (ch === ")" && depth > 0) depth -= 1;
      else if (ch === "," && depth === 0) {
        if (current.trim()) parts.push(current.trim());
        current = "";
        continue;
      }
    }
    current += ch;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

function findMatchingParen(text, openIndex) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === "(") depth += 1;
      else if (ch === ")") {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
  }
  return -1;
}

function parseTableBody(tableName, body) {
  const entries = splitTopLevelCommas(body);
  const columns = [];
  const foreignKeys = [];
  const tablePrimaryKeys = [];
  const parseErrors = [];

  for (const entry of entries) {
    const normalized = entry.replace(/\s+/g, " ").trim();
    if (!normalized) continue;

    // Table-level PRIMARY KEY
    const pkMatch = normalized.match(/^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i);
    if (pkMatch) {
      const cols = pkMatch[1].split(",").map((c) => cleanIdentifier(c)).filter(Boolean);
      tablePrimaryKeys.push(...cols);
      continue;
    }

    // Table-level FOREIGN KEY
    const fkMatch = normalized.match(
      /^(?:CONSTRAINT\s+\S+\s+)?FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+([^\s(]+)\s*\(([^)]+)\)/i
    );
    if (fkMatch) {
      const fromCol = cleanIdentifier(fkMatch[1].split(",")[0]);
      const toTable = cleanIdentifier(fkMatch[2]);
      const toCol = cleanIdentifier(fkMatch[3].split(",")[0]);
      foreignKeys.push({ fromTable: tableName, fromColumn: fromCol, toTable, toColumn: toCol });
      continue;
    }

    // Skip standalone UNIQUE / CHECK constraints
    if (/^(?:CONSTRAINT\s+\S+\s+)?(?:UNIQUE|CHECK)\b/i.test(normalized)) {
      continue;
    }

    // Column definition
    const colMatch = normalized.match(/^([^\s,]+)\s+([A-Za-z][A-Za-z0-9_]*(?:\s*\([^)]*\))?)(.*)$/);
    if (!colMatch) {
      parseErrors.push(`Definicion invalida en tabla '${tableName}': "${normalized.slice(0, 60)}"`);
      continue;
    }

    const colName = cleanIdentifier(colMatch[1]);
    const colType = colMatch[2].trim().toUpperCase();
    const rest = colMatch[3] || "";

    const isPrimaryKey = /\bPRIMARY\s+KEY\b/i.test(rest);
    const isNotNull = /\bNOT\s+NULL\b/i.test(rest) || isPrimaryKey;
    const isUnique = /\bUNIQUE\b/i.test(rest);

    const inlineRef = rest.match(/\bREFERENCES\s+([^\s(]+)\s*\(([^)]+)\)/i);
    let isForeignKey = false;
    if (inlineRef) {
      isForeignKey = true;
      foreignKeys.push({
        fromTable: tableName,
        fromColumn: colName,
        toTable: cleanIdentifier(inlineRef[1]),
        toColumn: cleanIdentifier(inlineRef[2])
      });
    }

    columns.push({
      name: colName,
      type: colType,
      isPrimaryKey,
      isForeignKey,
      isNotNull,
      isUnique
    });
  }

  for (const pkCol of tablePrimaryKeys) {
    const found = columns.find((c) => c.name.toLowerCase() === pkCol.toLowerCase());
    if (found) found.isPrimaryKey = true;
  }

  for (const fk of foreignKeys) {
    const found = columns.find((c) => c.name.toLowerCase() === fk.fromColumn.toLowerCase());
    if (found) found.isForeignKey = true;
  }

  return { columns, foreignKeys, parseErrors };
}

export function parseDDL(rawSql) {
  if (typeof rawSql !== "string" || !rawSql.trim()) {
    return {
      tables: [],
      relations: [],
      parseErrors: ["La entrada SQL esta vacia. Ingresa al menos una sentencia CREATE TABLE."]
    };
  }

  const cleaned = stripComments(rawSql);
  const regex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(/gi;
  const tables = [];
  const relations = [];
  const parseErrors = [];

  let match;
  while ((match = regex.exec(cleaned)) !== null) {
    const tableName = cleanIdentifier(match[1]);
    const openParenIndex = regex.lastIndex - 1;
    const closeParenIndex = findMatchingParen(cleaned, openParenIndex);

    if (closeParenIndex === -1) {
      parseErrors.push(`Parentesis sin cerrar en la tabla '${tableName || "desconocida"}'.`);
      break;
    }

    const body = cleaned.slice(openParenIndex + 1, closeParenIndex);
    const parsed = parseTableBody(tableName, body);

    tables.push({
      name: tableName,
      columns: parsed.columns
    });
    relations.push(...parsed.foreignKeys);
    parseErrors.push(...parsed.parseErrors);

    regex.lastIndex = closeParenIndex + 1;
  }

  if (tables.length === 0 && parseErrors.length === 0) {
    parseErrors.push("No se encontraron sentencias CREATE TABLE validas.");
  }

  return { tables, relations, parseErrors };
}
