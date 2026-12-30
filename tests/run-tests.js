import assert from "node:assert/strict";
import { parseDDL } from "../src/core/parser.js";
import { validateSchema } from "../src/core/validator.js";
import { buildGraphLayout } from "../src/core/graph.js";
import { getPresetSql } from "../src/core/presets.js";
import { sha256Hex } from "../src/core/integrity.js";
import { exportSchemaToMarkdown, exportSchemaToJson } from "../src/core/exporter.js";

function runTest(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

runTest("SHA-256 matches FIPS 180-4 known vector", () => {
  const hash = sha256Hex("abc");
  assert.equal(hash, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

runTest("Parses clinic preset tables and foreign keys", () => {
  const parsed = parseDDL(getPresetSql("clinic"));
  assert.equal(parsed.parseErrors.length, 0);
  assert.equal(parsed.tables.length, 3);
  assert.equal(parsed.relations.length, 2);
});

runTest("Validates clean ecommerce preset with zero errors", () => {
  const parsed = parseDDL(getPresetSql("ecommerce"));
  const validation = validateSchema(parsed);
  assert.equal(validation.summary.errors, 0);
  assert.equal(validation.summary.warnings, 0);
  assert.equal(validation.summary.status, "ok");
});

runTest("Detects missing PK, orphan FK, and type mismatch in broken preset", () => {
  const parsed = parseDDL(getPresetSql("broken"));
  const validation = validateSchema(parsed);
  const codes = validation.diagnostics.map((d) => d.code);
  assert.ok(codes.includes("MISSING_PK"));
  assert.ok(codes.includes("ORPHAN_FK_TABLE"));
  assert.ok(codes.includes("TYPE_MISMATCH"));
});

runTest("Builds graph layout with valid coordinates and edges", () => {
  const parsed = parseDDL(getPresetSql("clinic"));
  const validation = validateSchema(parsed);
  const graph = buildGraphLayout(parsed.tables, validation.validRelations);
  assert.equal(graph.nodes.length, 3);
  assert.equal(graph.edges.length, 2);
  assert.ok(graph.canvasWidth >= 640);
});

runTest("Exports Markdown and JSON with internal SHA-256 metadata", () => {
  const parsed = parseDDL(getPresetSql("clinic"));
  const validation = validateSchema(parsed);
  const md = exportSchemaToMarkdown(parsed, validation);
  const json = JSON.parse(exportSchemaToJson(parsed, validation));

  assert.ok(md.includes("## Tabla: pacientes"));
  assert.equal(json.meta.integrity.algorithm, "SHA-256");
  assert.equal(json.meta.integrity.digest.length, 64);
});
