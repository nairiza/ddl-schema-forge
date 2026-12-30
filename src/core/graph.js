// Computes symmetric grid coordinates and SVG connector edges for parsed tables

export function buildGraphLayout(tables, validRelations) {
  const safeTables = Array.isArray(tables) ? tables : [];
  const safeRelations = Array.isArray(validRelations) ? validRelations : [];

  const cardWidth = 228;
  const colGap = 72;
  const rowGap = 56;
  const padX = 28;
  const padY = 28;
  const columnsPerRow = safeTables.length <= 2 ? Math.max(1, safeTables.length) : 3;

  const nodes = [];
  const nodeMap = new Map();
  const rowHeights = [];

  safeTables.forEach((table, index) => {
    const row = Math.floor(index / columnsPerRow);
    const estHeight = 46 + Math.max(1, table.columns.length) * 24 + 14;
    rowHeights[row] = Math.max(rowHeights[row] || 0, estHeight);
  });

  const rowYOffsets = [];
  let accY = padY;
  for (let r = 0; r < rowHeights.length; r += 1) {
    rowYOffsets[r] = accY;
    accY += rowHeights[r] + rowGap;
  }

  safeTables.forEach((table, index) => {
    const col = index % columnsPerRow;
    const row = Math.floor(index / columnsPerRow);
    const x = padX + col * (cardWidth + colGap);
    const y = rowYOffsets[row];
    const height = 46 + Math.max(1, table.columns.length) * 24 + 14;

    const node = {
      id: table.name,
      table,
      x,
      y,
      width: cardWidth,
      height
    };
    nodes.push(node);
    nodeMap.set(table.name.toLowerCase(), node);
  });

  const edges = [];
  for (const rel of safeRelations) {
    const fromNode = nodeMap.get(String(rel.fromTable || "").toLowerCase());
    const toNode = nodeMap.get(String(rel.toTable || "").toLowerCase());
    if (!fromNode || !toNode) continue;

    const x1 = fromNode.x + fromNode.width / 2;
    const y1 = fromNode.y + fromNode.height / 2;
    const x2 = toNode.x + toNode.width / 2;
    const y2 = toNode.y + toNode.height / 2;

    edges.push({
      from: fromNode.id,
      to: toNode.id,
      label: `${rel.fromColumn} -> ${rel.toColumn}`,
      x1,
      y1,
      x2,
      y2
    });
  }

  const maxRight = nodes.reduce((m, n) => Math.max(m, n.x + n.width + padX), 640);
  const maxBottom = nodes.reduce((m, n) => Math.max(m, n.y + n.height + padY), 430);

  return {
    nodes,
    edges,
    canvasWidth: maxRight,
    canvasHeight: maxBottom
  };
}
