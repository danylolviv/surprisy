import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { JigsawBoard } from './JigsawBoard';
import { JigsawPiece } from './JigsawPiece';
import { generateEdgeMap } from './jigsawShapes';

/** Warm color palette for puzzle pieces. */
const PIECE_COLORS = [
  0xe8927c, 0xf5b87a, 0xd4a0c0, 0xb878b0,
  0xc86050, 0x7a9a78, 0xffe4a0, 0xa0c8d8,
  0xe8c8a8, 0xb0a0c0, 0x7070a0, 0x6a5a99,
];

const ROWS = 3;
const COLS = 4;

/**
 * Jigsaw Lite mini-game for Checkpoint 1 (Melitopol).
 * 12 interlocking puzzle pieces (3x4 grid) that the player drags into place.
 */
export class JigsawGame extends MiniGameBase {
  private board: JigsawBoard | null = null;
  private pieces: JigsawPiece[] = [];
  private boardContainer: Container | null = null;
  private placedCount = 0;

  setup(screenWidth: number, screenHeight: number): void {
    // Board dimensions: ~60% of the smaller screen dimension
    const minDim = Math.min(screenWidth, screenHeight);
    const boardSize = minDim * 0.6;
    const boardWidth = boardSize * (COLS / ROWS); // maintain aspect ratio
    const boardHeight = boardSize;

    // Clamp board to fit screen with padding
    const maxW = screenWidth * 0.85;
    const maxH = screenHeight * 0.7;
    const scale = Math.min(1, maxW / boardWidth, maxH / boardHeight);
    const finalW = boardWidth * scale;
    const finalH = boardHeight * scale;

    this.board = new JigsawBoard(ROWS, COLS, finalW, finalH);

    // Container for the board, centered on screen
    this.boardContainer = new Container();
    this.boardContainer.x = (screenWidth - finalW) / 2;
    this.boardContainer.y = (screenHeight - finalH) / 2;
    this.addChild(this.boardContainer);

    // Draw ghost grid (target outlines)
    this.drawGhostGrid(finalW, finalH);

    // Generate edge map
    const edgeMap = generateEdgeMap(ROWS, COLS);

    // Create pieces
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const colorIndex = r * COLS + c;
        const piece = new JigsawPiece(
          r, c,
          this.board.cellW, this.board.cellH,
          edgeMap[r][c],
          PIECE_COLORS[colorIndex % PIECE_COLORS.length],
        );

        // Position pieces in a scattered layout around the board
        const target = this.board.getTargetPosition(r, c);
        piece.x = this.scatterPosition(target.x, finalW, screenWidth);
        piece.y = this.scatterPosition(target.y, finalH, screenHeight);

        piece.on('dropped', this.onPieceDropped, this);
        this.boardContainer.addChild(piece);
        this.pieces.push(piece);
      }
    }

    // Shuffle piece rendering order so they overlap randomly
    this.shufflePieceOrder();
  }

  /** Draw faint grid outlines showing where pieces should go. */
  private drawGhostGrid(boardW: number, boardH: number): void {
    if (!this.board || !this.boardContainer) return;

    const ghost = new Graphics();
    ghost.setStrokeStyle({ width: 1, color: 0xffffff, alpha: 0.2 });

    // Board outline
    ghost.rect(0, 0, boardW, boardH);
    ghost.stroke();

    // Row lines
    for (let r = 1; r < ROWS; r++) {
      ghost.moveTo(0, r * this.board.cellH);
      ghost.lineTo(boardW, r * this.board.cellH);
      ghost.stroke();
    }

    // Column lines
    for (let c = 1; c < COLS; c++) {
      ghost.moveTo(c * this.board.cellW, 0);
      ghost.lineTo(c * this.board.cellW, boardH);
      ghost.stroke();
    }

    this.boardContainer.addChildAt(ghost, 0);
  }

  /** Scatter a piece position outside the board area. */
  private scatterPosition(coord: number, boardDim: number, _screenDim: number): number {
    // Convert board-relative coord to screen-relative, add random offset
    const offset = (Math.random() - 0.5) * boardDim * 0.8;
    return coord + offset;
  }

  /** Randomize the rendering order of pieces so they overlap unpredictably. */
  private shufflePieceOrder(): void {
    if (!this.boardContainer) return;

    // Fisher-Yates shuffle on piece indices (skip index 0 which is the ghost grid)
    const start = 1; // ghost grid is at index 0
    const count = this.pieces.length;
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      if (i + start < this.boardContainer.children.length && j + start < this.boardContainer.children.length) {
        this.boardContainer.swapChildren(
          this.boardContainer.children[i + start],
          this.boardContainer.children[j + start],
        );
      }
    }
  }

  /** Handle piece drop: check proximity to target and snap if close. */
  private onPieceDropped(piece: JigsawPiece): void {
    if (!this.board || piece.isPlaced) return;

    if (this.board.isNearTarget(piece.x, piece.y, piece.row, piece.col)) {
      const target = this.board.getTargetPosition(piece.row, piece.col);
      piece.snapTo(target.x, target.y);
      piece.setPlaced();
      this.placedCount++;

      if (this.placedCount >= ROWS * COLS) {
        // All pieces placed -- brief delay then complete
        gsap.delayedCall(0.5, () => this.complete());
      }
    }
  }

  getInstructionText(): string {
    return 'Drag pieces into place';
  }

  onUpdate(_delta: number): void {
    // No per-frame logic needed
  }

  onResize(_width: number, _height: number): void {
    // Static layout; no resize handling for simplicity
  }

  override destroy(): void {
    for (const piece of this.pieces) {
      gsap.killTweensOf(piece);
      gsap.killTweensOf(piece.scale);
    }
    this.pieces = [];
    this.board = null;
    this.boardContainer = null;
    super.destroy();
  }
}
