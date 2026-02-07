import { Container, Graphics, FederatedPointerEvent } from 'pixi.js';
import gsap from 'gsap';
import { drawPiecePath, EdgeSet } from './jigsawShapes';

/**
 * A single draggable jigsaw puzzle piece.
 * Uses PixiJS v8 pointer events for drag-and-drop.
 */
export class JigsawPiece extends Container {
  public readonly row: number;
  public readonly col: number;
  public isPlaced = false;

  private dragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private shape: Graphics;

  constructor(
    row: number,
    col: number,
    cellW: number,
    cellH: number,
    edges: EdgeSet,
    color: number,
  ) {
    super();
    this.row = row;
    this.col = col;

    // Draw the piece shape centered at (0,0)
    this.shape = new Graphics();
    this.shape.x = -cellW / 2;
    this.shape.y = -cellH / 2;

    drawPiecePath(this.shape, cellW, cellH, edges);
    this.shape.fill({ color });
    this.shape.stroke({ color: darken(color, 0.3), width: 2 });

    this.addChild(this.shape);

    // Enable interaction
    this.eventMode = 'static';
    this.cursor = 'grab';

    // Drag handlers
    this.on('pointerdown', this.onPointerDown, this);
    this.on('globalpointermove', this.onPointerMove, this);
    this.on('pointerup', this.onPointerUp, this);
    this.on('pointerupoutside', this.onPointerUp, this);
  }

  private onPointerDown(e: FederatedPointerEvent): void {
    if (this.isPlaced) return;

    this.dragging = true;
    this.cursor = 'grabbing';

    if (!this.parent) return;

    // Compute offset so piece doesn't jump to pointer center
    const local = this.parent.toLocal(e.global);
    this.dragOffsetX = this.x - local.x;
    this.dragOffsetY = this.y - local.y;

    // Bring to front
    this.parent.setChildIndex(this, this.parent.children.length - 1);
  }

  private onPointerMove(e: FederatedPointerEvent): void {
    if (!this.dragging || !this.parent) return;

    const local = this.parent.toLocal(e.global);
    this.x = local.x + this.dragOffsetX;
    this.y = local.y + this.dragOffsetY;
  }

  private onPointerUp(_e: FederatedPointerEvent): void {
    if (!this.dragging) return;

    this.dragging = false;
    this.cursor = 'grab';
    this.emit('dropped', this);
  }

  /** Mark piece as correctly placed. Disable interaction and play feedback. */
  setPlaced(): void {
    this.isPlaced = true;
    this.eventMode = 'none';
    this.cursor = 'default';

    // Elastic scale pop
    gsap.fromTo(
      this.scale,
      { x: 1.15, y: 1.15 },
      { x: 1, y: 1, duration: 0.3, ease: 'elastic.out(1, 0.4)' },
    );

    // Brief glow effect via alpha flash
    gsap.fromTo(
      this,
      { alpha: 0.7 },
      { alpha: 1, duration: 0.25, ease: 'power2.out' },
    );
  }

  /** Animate piece to the given position. */
  snapTo(x: number, y: number): void {
    gsap.to(this, {
      x,
      y,
      duration: 0.2,
      ease: 'power2.out',
    });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}

/** Darken a hex color by a factor (0-1). */
function darken(color: number, factor: number): number {
  const r = Math.max(0, ((color >> 16) & 0xff) * (1 - factor)) | 0;
  const g = Math.max(0, ((color >> 8) & 0xff) * (1 - factor)) | 0;
  const b = Math.max(0, (color & 0xff) * (1 - factor)) | 0;
  return (r << 16) | (g << 8) | b;
}
