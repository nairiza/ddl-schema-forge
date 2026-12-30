import assert from "node:assert/strict";
import { parseDDL } from "../src/core/parser.js";
import { validateSchema } from "../src/core/validator.js";

function runEdgeTest(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

runEdgeTest("Handles empty, null, and whitespace inputs without crashing", () => {
  for (const bad of ["", "   ", null, undefined, 12345]) {
    const parsed = parseDDL(bad);
    const validation = validateSchema(parsed);
    assert.equal(parsed.tables.length, 0);
    assert.ok(validation.summary.errors >= 1);
  }
});

runEdgeTest("Detects unclosed parenthesis in CREATE TABLE", () => {
  const parsed = parseDDL("CREATE TABLE rota ( id INT PRIMARY KEY, nombre VARCHAR(50)");
  assert.ok(parsed.parseErrors.some((e) => e.includes("Parentesis sin cerrar")));
});

runEdgeTest("Detects duplicate tables and duplicate columns", () => {
  const sql = `
    CREATE TABLE items (id INT PRIMARY KEY, id INT);
    CREATE TABLE items (id INT PRIMARY KEY);
  `;
  const parsed = parseDDL(sql);
  const validation = validateSchema(parsed);
  const codes = validation.diagnostics.map((d) => d.code);
  assert.ok(codes.includes("DUPLICATE_COLUMN"));
  assert.ok(codes.includes("DUPLICATE_TABLE"));
});

runEdgeTest("Strips SQL single-line and block comments safely", () => {
  const sql = `
    /* Tabla de prueba */
    CREATE TABLE notas (
      -- Clave primaria
      id INT PRIMARY KEY,
      titulo VARCHAR(80) NOT NULL
    );
  `;
  const parsed = parseDDL(sql);
  const validation = validateSchema(parsed);
  assert.equal(parsed.tables.length, 1);
  assert.equal(validation.summary.errors, 0);
});
