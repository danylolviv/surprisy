import { Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { PuzzleTile } from './PuzzleTile';
import { solveBFS, shufflePuzzle } from './puzzleSolver';
import { palette } from '../../world/palette';

const COLS = 3;
const ROWS = 2;
const GOAL = [1, 2, 3, 4, 5, 0];
const GOAL_KEY = GOAL.join(',');

/** Fraction of cell size a tile must be dragged to snap into the empty space. */
const SNAP_THRESHOLD = 0.4;

/**
 * Sliding Puzzle mini-game for Checkpoint 6 (Roskilde).
 *
 * A deliberately easy 2x3 grid with tiles numbered 1-5 and one empty space.
 * The player drags tiles adjacent to the empty space to slide them.
 * A hint button triggers a BFS solver that highlights the next optimal move.
 *
 * Event-driven: onUpdate is a no-op.
 */
export class SlidingPuzzleGame extends MiniGameBase {
  /** Flat array representing current grid state. 0 = empty. */
  private state: number[] = [];
  /** Map from tile value to PuzzleTile instance. */
  private tileMap = new Map<number, PuzzleTile>();
  /** Slot positions (x,y) for each grid index. */
  private slots: { x: number; y: number }[] = [];

  private cellW = 0;
  private cellH = 0;
  private moveCount = 0;
  private moveText!: Text;
  private hintBtn!: Graphics;
  private hintLabel!: Text;
  private gameCompleted = false;

  /** Drag state: the tile currently being dragged and its constraints. */
  private dragTile: PuzzleTile | null = null;
  private dragAxis: 'x' | 'y' | null = null;
  private dragOriginX = 0;
  private dragOriginY = 0;
  private dragMinX = 0;
  private dragMaxX = 0;
  private dragMinY = 0;
  private dragMaxY = 0;

  setup(screenWidth: number, screenHeight: number): void {
    // Grid sizing: ~60% of the smaller screen dimension
    const gridSize = Math.min(screenWidth, screenHeight) * 0.6;
    this.cellW = gridSize / COLS;
    this.cellH = gridSize / ROWS;
    const gap = 4;
    const effectiveCellW = this.cellW - gap;
    const effectiveCellH = this.cellH - gap;

    const gridW = COLS * this.cellW;
    const gridH = ROWS * this.cellH;
    const originX = (screenWidth - gridW) / 2 + this.cellW / 2;
    const originY = (screenHeight - gridH) / 2 + this.cellH / 2;

    // Precompute slot positions
    for (let i = 0; i < ROWS * COLS; i++) {
      const row = Math.floor(i / COLS);
      const col = i % COLS;
      this.slots.push({
        x: originX + col * this.cellW,
        y: originY + row * this.cellH,
      });
    }

    // Draw subtle grid background showing target positions
    const gridBg = new Graphics();
    for (let i = 0; i < ROWS * COLS; i++) {
      const slot = this.slots[i];
      gridBg.roundRect(
        slot.x - effectiveCellW / 2,
        slot.y - effectiveCellH / 2,
        effectiveCellW,
        effectiveCellH,
        8,
      );
      gridBg.fill({ color: palette.snowShadow, alpha: 0.3 });
    }
    this.addChild(gridBg);

    // Generate solvable shuffled state
    this.state = shufflePuzzle();

    // Create tiles
    for (let i = 0; i < this.state.length; i++) {
      const val = this.state[i];
      if (val === 0) continue; // empty space

      const tile = new PuzzleTile(val, effectiveCellW, effectiveCellH);
      tile.gridIndex = i;
      tile.x = this.slots[i].x;
      tile.y = this.slots[i].y;

      tile.on('drag-start', (t: PuzzleTile) => this.onTileDragStart(t));
      tile.on('drag-move', (t: PuzzleTile, rawX: number, rawY: number) =>
        this.onTileDragMove(t, rawX, rawY),
      );
      tile.on('drag-end', (t: PuzzleTile) => this.onTileDragEnd(t));

      this.tileMap.set(val, tile);
      this.addChild(tile);
    }

    // Move counter
    this.moveText = new Text({
      text: 'Moves: 0',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 18,
        fill: palette.textLight,
      },
    });
    this.moveText.anchor.set(0.5);
    this.moveText.x = screenWidth / 2;
    this.moveText.y = originY - this.cellH / 2 - 30;
    this.addChild(this.moveText);

    // Hint button
    const btnW = 80;
    const btnH = 36;
    this.hintBtn = new Graphics();
    this.hintBtn.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 6);
    this.hintBtn.fill(palette.buildingWarm);
    this.hintBtn.stroke({ color: darken(palette.buildingWarm, 0.2), width: 2 });
    this.hintBtn.x = screenWidth / 2;
    this.hintBtn.y = originY + gridH / 2 + this.cellH / 2 + 10;
    this.hintBtn.eventMode = 'static';
    this.hintBtn.cursor = 'pointer';
    this.hintBtn.on('pointertap', () => this.onHintPressed());
    this.addChild(this.hintBtn);

    this.hintLabel = new Text({
      text: 'Hint',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 16,
        fill: palette.textShadow,
        fontWeight: 'bold',
      },
    });
    this.hintLabel.anchor.set(0.5);
    this.hintLabel.x = this.hintBtn.x;
    this.hintLabel.y = this.hintBtn.y;
    this.addChild(this.hintLabel);
  }

  // -- Drag handlers --

  private getEmptyIndex(): number {
    return this.state.indexOf(0);
  }

  private isAdjacentToEmpty(gridIdx: number): boolean {
    const emptyIdx = this.getEmptyIndex();
    const eRow = Math.floor(emptyIdx / COLS);
    const eCol = emptyIdx % COLS;
    const tRow = Math.floor(gridIdx / COLS);
    const tCol = gridIdx % COLS;

    return (
      (tRow === eRow && Math.abs(tCol - eCol) === 1) ||
      (tCol === eCol && Math.abs(tRow - eRow) === 1)
    );
  }

  private onTileDragStart(tile: PuzzleTile): void {
    if (this.gameCompleted) return;
    if (!this.isAdjacentToEmpty(tile.gridIndex)) return;

    this.dragTile = tile;
    this.dragOriginX = tile.x;
    this.dragOriginY = tile.y;

    const emptyIdx = this.getEmptyIndex();
    const emptySlot = this.slots[emptyIdx];
    const tileSlot = this.slots[tile.gridIndex];

    // Determine axis constraint
    const eRow = Math.floor(emptyIdx / COLS);
    const tRow = Math.floor(tile.gridIndex / COLS);

    if (tRow === eRow) {
      // Horizontal movement
      this.dragAxis = 'x';
      this.dragMinX = Math.min(emptySlot.x, tileSlot.x);
      this.dragMaxX = Math.max(emptySlot.x, tileSlot.x);
      this.dragMinY = tileSlot.y;
      this.dragMaxY = tileSlot.y;
    } else {
      // Vertical movement
      this.dragAxis = 'y';
      this.dragMinX = tileSlot.x;
      this.dragMaxX = tileSlot.x;
      this.dragMinY = Math.min(emptySlot.y, tileSlot.y);
      this.dragMaxY = Math.max(emptySlot.y, tileSlot.y);
    }

    // Bring tile to front
    if (tile.parent) {
      tile.parent.setChildIndex(tile, tile.parent.children.length - 1);
    }
  }

  private onTileDragMove(tile: PuzzleTile, rawX: number, rawY: number): void {
    if (this.dragTile !== tile) return;

    // Constrain to axis between tile slot and empty slot
    tile.x = Math.max(this.dragMinX, Math.min(this.dragMaxX, rawX));
    tile.y = Math.max(this.dragMinY, Math.min(this.dragMaxY, rawY));
  }

  private onTileDragEnd(tile: PuzzleTile): void {
    if (this.dragTile !== tile) return;
    this.dragTile = null;

    const emptyIdx = this.getEmptyIndex();
    const emptySlot = this.slots[emptyIdx];

    // Check if tile was dragged past the snap threshold
    const dx = Math.abs(tile.x - this.dragOriginX);
    const dy = Math.abs(tile.y - this.dragOriginY);
    const dragDist = this.dragAxis === 'x' ? dx : dy;
    const cellDist = this.dragAxis === 'x' ? this.cellW : this.cellH;

    if (dragDist >= cellDist * SNAP_THRESHOLD) {
      // Snap to empty slot
      this.performMove(tile, emptyIdx);
      tile.slideTo(emptySlot.x, emptySlot.y);
    } else {
      // Snap back to origin
      tile.slideTo(this.dragOriginX, this.dragOriginY);
    }

    this.dragAxis = null;
  }

  /** Execute a tile move: update state, counter, check win. */
  private performMove(tile: PuzzleTile, emptyIdx: number): void {
    const tileIdx = tile.gridIndex;

    // Swap in state array
    this.state[emptyIdx] = this.state[tileIdx];
    this.state[tileIdx] = 0;
    tile.gridIndex = emptyIdx;

    // Update move counter
    this.moveCount++;
    this.moveText.text = `Moves: ${this.moveCount}`;

    // Check win
    this.checkWin();
  }

  private checkWin(): void {
    if (this.state.join(',') !== GOAL_KEY) return;

    this.gameCompleted = true;

    // Disable interaction on all tiles
    for (const tile of this.tileMap.values()) {
      tile.eventMode = 'none';
    }
    this.hintBtn.eventMode = 'none';

    // Celebration: scale pop on each tile with stagger
    const tiles = Array.from(this.tileMap.values());
    tiles.sort((a, b) => a.gridIndex - b.gridIndex);
    tiles.forEach((tile, i) => {
      gsap.fromTo(
        tile.scale,
        { x: 1.2, y: 1.2 },
        {
          x: 1,
          y: 1,
          duration: 0.35,
          delay: i * 0.06,
          ease: 'elastic.out(1, 0.4)',
        },
      );
    });

    gsap.delayedCall(0.6, () => this.complete());
  }

  // -- Hint system --

  private onHintPressed(): void {
    if (this.gameCompleted) return;

    const solution = solveBFS(this.state);
    if (!solution || solution.length === 0) return;

    // solution[0] is the grid index of the tile to move next
    const tileValue = this.state[solution[0]];
    const tile = this.tileMap.get(tileValue);
    if (tile) {
      tile.setHintHighlight(true);
    }
  }

  getInstructionText(): string {
    return 'Slide the tiles into order';
  }

  onUpdate(_delta: number): void {
    // Event-driven; no per-frame logic needed
  }

  onResize(_w: number, _h: number): void {
    // Static layout set once in setup
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    for (const tile of this.tileMap.values()) {
      gsap.killTweensOf(tile);
      gsap.killTweensOf(tile.scale);
    }
    this.tileMap.clear();
    super.destroy();
  }
}

/** Darken a hex color by a factor (0-1). */
function darken(color: number, factor: number): number {
  const r = Math.max(0, ((color >> 16) & 0xff) * (1 - factor)) | 0;
  const g = Math.max(0, ((color >> 8) & 0xff) * (1 - factor)) | 0;
  const b = Math.max(0, (color & 0xff) * (1 - factor)) | 0;
  return (r << 16) | (g << 8) | b;
}
