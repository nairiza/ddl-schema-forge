// Main application controller wiring parser, validator, graph, renderer, and exporters

import { parseDDL } from "./core/parser.js";
import { validateSchema } from "./core/validator.js";
import { buildGraphLayout } from "./core/graph.js";
import { getPresetSql } from "./core/presets.js";
import { exportSchemaToMarkdown, exportSchemaToJson } from "./core/exporter.js";
import { saveDraft, loadDraft, clearDraft } from "./core/storage.js";
import { renderDiagram, renderDiagnostics } from "./ui/renderer.js";

const dom = {
  ddlInput: document.getElementById("ddl-input"),
  presetSelect: document.getElementById("preset-select"),
  btnAnalyze: document.getElementById("btn-analyze"),
  btnExportMd: document.getElementById("btn-export-md"),
  btnExportJson: document.getElementById("btn-export-json"),
  btnClear: document.getElementById("btn-clear"),
  svgEl: document.getElementById("relations-svg"),
  layerEl: document.getElementById("tables-layer"),
  emptyEl: document.getElementById("empty-state"),
  layoutInfoEl: document.getElementById("layout-info"),
  listEl: document.getElementById("diagnostics-list"),
  summaryEl: document.getElementById("diag-summary"),
  statusBadgeEl: document.getElementById("status-badge"),
  metrics: {
    tables: document.getElementById("metric-tables"),
    relations: document.getElementById("metric-relations"),
    errors: document.getElementById("metric-errors"),
    warnings: document.getElementById("metric-warnings")
  }
};

let lastResult = null;

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function runAnalysis() {
  const sql = dom.ddlInput.value;
  saveDraft(sql);

  const parsed = parseDDL(sql);
  const validation = validateSchema(parsed);
  const graph = buildGraphLayout(parsed.tables, validation.validRelations);

  lastResult = { parsed, validation, graph };

  renderDiagram(graph, {
    svgEl: dom.svgEl,
    layerEl: dom.layerEl,
    emptyEl: dom.emptyEl,
    layoutInfoEl: dom.layoutInfoEl
  });

  renderDiagnostics(validation, {
    listEl: dom.listEl,
    summaryEl: dom.summaryEl,
    statusBadgeEl: dom.statusBadgeEl,
    metrics: dom.metrics
  });
}

function resetWorkspace() {
  dom.ddlInput.value = "";
  dom.presetSelect.value = "";
  clearDraft();
  lastResult = null;

  renderDiagram({ nodes: [], edges: [], canvasWidth: 640, canvasHeight: 430 }, {
    svgEl: dom.svgEl,
    layerEl: dom.layerEl,
    emptyEl: dom.emptyEl,
    layoutInfoEl: dom.layoutInfoEl
  });

  dom.metrics.tables.textContent = "0";
  dom.metrics.relations.textContent = "0";
  dom.metrics.errors.textContent = "0";
  dom.metrics.warnings.textContent = "0";
  dom.statusBadgeEl.className = "badge badge-neutral";
  dom.statusBadgeEl.textContent = "En espera";
  dom.summaryEl.textContent = "Sin analisis ejecutado";
  dom.listEl.innerHTML = '<li class="diag-item diag-info">Listo para validar sintaxis, claves primarias, foraneas y tipos.</li>';
}

dom.btnAnalyze.addEventListener("click", runAnalysis);

dom.presetSelect.addEventListener("change", () => {
  const sql = getPresetSql(dom.presetSelect.value);
  if (sql) {
    dom.ddlInput.value = sql;
    runAnalysis();
  }
});

dom.btnExportMd.addEventListener("click", () => {
  if (!lastResult) runAnalysis();
  if (!lastResult) return;
  const md = exportSchemaToMarkdown(lastResult.parsed, lastResult.validation);
  downloadFile("schema-doc.md", md, "text/markdown;charset=utf-8");
});

dom.btnExportJson.addEventListener("click", () => {
  if (!lastResult) runAnalysis();
  if (!lastResult) return;
  const json = exportSchemaToJson(lastResult.parsed, lastResult.validation);
  downloadFile("schema-report.json", json, "application/json;charset=utf-8");
});

dom.btnClear.addEventListener("click", resetWorkspace);

const initialDraft = loadDraft();
if (initialDraft.trim()) {
  dom.ddlInput.value = initialDraft;
  runAnalysis();
}
