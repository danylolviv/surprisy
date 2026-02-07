/**
 * Calculates and stores the grid layout for a jigsaw puzzle.
 * Provides target positions and snap-distance checks.
 */
export class JigsawBoard {
  public readonly rows: number;
  public readonly cols: number;
  public readonly cellW: number;
  public readonly cellH: number;
  public readonly boardWidth: number;
  public readonly boardHeight: number;

  private readonly snapThreshold: number;

  constructor(rows: number, cols: number, boardWidth: number, boardHeight: number) {
    this.rows = rows;
    this.cols = cols;
    this.boardWidth = boardWidth;
    this.boardHeight = boardHeight;
    this.cellW = boardWidth / cols;
    this.cellH = boardHeight / rows;
    this.snapThreshold = this.cellW * 0.35;
  }

  /**
   * Get the center position where a piece at (row, col) should snap to.
   * Positions are relative to the board's top-left corner.
   */
  getTargetPosition(row: number, col: number): { x: number; y: number } {
    return {
      x: col * this.cellW + this.cellW / 2,
      y: row * this.cellH + this.cellH / 2,
    };
  }

  /**
   * Check if a piece center is close enough to its target to snap.
   */
  isNearTarget(pieceX: number, pieceY: number, row: number, col: number): boolean {
    const target = this.getTargetPosition(row, col);
    const dx = pieceX - target.x;
    const dy = pieceY - target.y;
    return Math.sqrt(dx * dx + dy * dy) <= this.snapThreshold;
  }
}
