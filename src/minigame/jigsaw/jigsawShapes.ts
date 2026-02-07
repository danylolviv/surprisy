import { Graphics } from 'pixi.js';

/** Edge profile for a single side of a jigsaw piece. */
export type EdgeProfile = 'tab' | 'blank' | 'flat';

/** Edge set describing all four sides of one piece. */
export interface EdgeSet {
  top: EdgeProfile;
  right: EdgeProfile;
  bottom: EdgeProfile;
  left: EdgeProfile;
}

/**
 * Draw a closed jigsaw piece path on the given Graphics context.
 * Path is drawn clockwise from top-left corner.
 * Tab bulges outward, blank bulges inward, flat is a straight line.
 * Tab/blank size is ~20% of edge length.
 */
export function drawPiecePath(
  g: Graphics,
  cellW: number,
  cellH: number,
  edges: EdgeSet,
): void {
  const tabFractionW = 0.2 * cellH; // tab depth for horizontal edges
  const tabFractionH = 0.2 * cellW; // tab depth for vertical edges

  g.moveTo(0, 0);

  // Top edge: left-to-right
  drawEdge(g, 0, 0, cellW, 0, edges.top, tabFractionW, 'horizontal');

  // Right edge: top-to-bottom
  drawEdge(g, cellW, 0, cellW, cellH, edges.right, tabFractionH, 'vertical');

  // Bottom edge: right-to-left
  drawEdge(g, cellW, cellH, 0, cellH, edges.bottom, tabFractionW, 'horizontal');

  // Left edge: bottom-to-top
  drawEdge(g, 0, cellH, 0, 0, edges.left, tabFractionH, 'vertical');

  g.closePath();
}

/**
 * Draw a single edge as a straight line with an optional bezier bulge.
 * For 'tab': bulge outward (perpendicular to edge direction).
 * For 'blank': bulge inward.
 * For 'flat': straight line.
 */
function drawEdge(
  g: Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  profile: EdgeProfile,
  bulgeSize: number,
  orientation: 'horizontal' | 'vertical',
): void {
  if (profile === 'flat') {
    g.lineTo(x2, y2);
    return;
  }

  // Direction sign: tab bulges outward, blank inward
  // For top edge (horizontal, y=0): outward is negative Y (tab), positive Y (blank)
  // For right edge (vertical, x=cellW): outward is positive X (tab), negative X (blank)
  // For bottom edge (horizontal, y=cellH): outward is positive Y (tab), negative Y (blank)
  // For left edge (vertical, x=0): outward is negative X (tab), positive X (blank)
  // The sign is handled by the direction from start to end + perpendicular calculation

  // Perpendicular offset direction
  const sign = profile === 'tab' ? -1 : 1;

  let px: number, py: number;
  if (orientation === 'horizontal') {
    // Edge goes along X axis; perpendicular is Y
    // For top edge (left-to-right): tab goes up (negative Y)
    // For bottom edge (right-to-left): tab goes down (but we reverse via direction)
    const dir = x2 > x1 ? 1 : -1;
    px = 0;
    py = sign * dir * bulgeSize;
  } else {
    // Edge goes along Y axis; perpendicular is X
    // For right edge (top-to-bottom): tab goes right (positive X)
    // For left edge (bottom-to-top): tab goes left (negative X)
    const dir = y2 > y1 ? 1 : -1;
    px = -sign * dir * bulgeSize;
    py = 0;
  }

  // First quarter point
  const q1x = x1 + (x2 - x1) * 0.25;
  const q1y = y1 + (y2 - y1) * 0.25;

  // Third quarter point
  const q3x = x1 + (x2 - x1) * 0.75;
  const q3y = y1 + (y2 - y1) * 0.75;

  // Line to start of bulge
  g.lineTo(q1x, q1y);

  // Bezier curve through the bulge
  g.bezierCurveTo(
    q1x + px, q1y + py,   // control point 1
    q3x + px, q3y + py,   // control point 2
    q3x, q3y,             // end point
  );

  // Line to edge end
  g.lineTo(x2, y2);
}

/**
 * Generate a 2D edge map for a grid of jigsaw pieces.
 * Adjacent cells share complementary edges (tab <-> blank).
 * Border edges are 'flat'. Internal edges randomly assigned 50/50.
 */
export function generateEdgeMap(rows: number, cols: number): EdgeSet[][] {
  const map: EdgeSet[][] = [];

  for (let r = 0; r < rows; r++) {
    map[r] = [];
    for (let c = 0; c < cols; c++) {
      map[r][c] = {
        top: 'flat',
        right: 'flat',
        bottom: 'flat',
        left: 'flat',
      };
    }
  }

  // Assign horizontal internal edges (between rows)
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const profile: EdgeProfile = Math.random() < 0.5 ? 'tab' : 'blank';
      const complement: EdgeProfile = profile === 'tab' ? 'blank' : 'tab';
      map[r][c].bottom = profile;
      map[r + 1][c].top = complement;
    }
  }

  // Assign vertical internal edges (between columns)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const profile: EdgeProfile = Math.random() < 0.5 ? 'tab' : 'blank';
      const complement: EdgeProfile = profile === 'tab' ? 'blank' : 'tab';
      map[r][c].right = profile;
      map[r][c + 1].left = complement;
    }
  }

  return map;
}
