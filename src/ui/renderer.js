// DOM and SVG renderer for schema diagram, metrics, and diagnostics

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

export function renderDiagram(graph, elements) {
  const { svgEl, layerEl, emptyEl, layoutInfoEl } = elements;
  svgEl.innerHTML = "";
  layerEl.innerHTML = "";

  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  if (nodes.length === 0) {
    emptyEl.style.display = "grid";
    layoutInfoEl.textContent = "0 nodos activos";
    return;
  }

  emptyEl.style.display = "none";
  layoutInfoEl.textContent = `${nodes.length} tabla(s) | ${edges.length} relacion(es)`;

  layerEl.style.width = `${graph.canvasWidth}px`;
  layerEl.style.height = `${graph.canvasHeight}px`;
  svgEl.setAttribute("width", String(graph.canvasWidth));
  svgEl.setAttribute("height", String(graph.canvasHeight));
  svgEl.setAttribute("viewBox", `0 0 ${graph.canvasWidth} ${graph.canvasHeight}`);

  const defs = createSvgElement("defs");
  const marker = createSvgElement("marker", {
    id: "arrow-head",
    viewBox: "0 0 10 10",
    refX: "8",
    refY: "5",
    markerWidth: "6",
    markerHeight: "6",
    orient: "auto-start-reverse"
  });
  marker.appendChild(
    createSvgElement("path", {
      d: "M 0 1 L 10 5 L 0 9 z",
      fill: "#b9a7f8"
    })
  );
  defs.appendChild(marker);
  svgEl.appendChild(defs);

  for (const edge of edges) {
    const midX = (edge.x1 + edge.x2) / 2;
    const pathData = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
    const path = createSvgElement("path", {
      d: pathData,
      fill: "none",
      stroke: "#9cb8e8",
      "stroke-width": "2",
      "stroke-opacity": "0.75",
      "marker-end": "url(#arrow-head)"
    });
    svgEl.appendChild(path);
  }

  for (const node of nodes) {
    const card = document.createElement("article");
    card.className = "table-card";
    card.style.left = `${node.x}px`;
    card.style.top = `${node.y}px`;

    const header = document.createElement("div");
    header.className = "table-card-header";
    header.textContent = node.table.name;

    const list = document.createElement("ul");
    list.className = "table-card-body";

    for (const col of node.table.columns) {
      const li = document.createElement("li");
      li.className = "col-row";

      const left = document.createElement("span");
      left.className = "col-name";

      if (col.isPrimaryKey) {
        const pkTag = document.createElement("span");
        pkTag.className = "col-tag tag-pk";
        pkTag.textContent = "PK";
        left.appendChild(pkTag);
      }
      if (col.isForeignKey) {
        const fkTag = document.createElement("span");
        fkTag.className = "col-tag tag-fk";
        fkTag.textContent = "FK";
        left.appendChild(fkTag);
      }
      left.appendChild(document.createTextNode(col.name));

      const right = document.createElement("span");
      right.className = "col-type";
      right.textContent = col.type;

      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    }

    card.appendChild(header);
    card.appendChild(list);
    layerEl.appendChild(card);
  }
}

export function renderDiagnostics(validation, elements) {
  const { listEl, summaryEl, statusBadgeEl, metrics } = elements;
  const summary = validation.summary;

  metrics.tables.textContent = String(summary.tables);
  metrics.relations.textContent = String(summary.relations);
  metrics.errors.textContent = String(summary.errors);
  metrics.warnings.textContent = String(summary.warnings);

  statusBadgeEl.className = "badge";
  if (summary.status === "error") {
    statusBadgeEl.classList.add("badge-err");
    statusBadgeEl.textContent = "Con errores";
  } else if (summary.status === "warning") {
    statusBadgeEl.classList.add("badge-warn");
    statusBadgeEl.textContent = "Con alertas";
  } else {
    statusBadgeEl.classList.add("badge-ok");
    statusBadgeEl.textContent = "Valido";
  }

  summaryEl.textContent = `${summary.errors} error(es), ${summary.warnings} alerta(s)`;
  listEl.innerHTML = "";

  if (validation.diagnostics.length === 0) {
    const okItem = document.createElement("li");
    okItem.className = "diag-item diag-ok";
    okItem.textContent = "Esquema valido: todas las tablas tienen clave primaria y relaciones consistentes.";
    listEl.appendChild(okItem);
    return;
  }

  for (const diag of validation.diagnostics) {
    const li = document.createElement("li");
    li.className = `diag-item ${diag.severity === "error" ? "diag-error" : "diag-warning"}`;
    li.textContent = `[${diag.code}] ${diag.message}`;
    listEl.appendChild(li);
  }
}
