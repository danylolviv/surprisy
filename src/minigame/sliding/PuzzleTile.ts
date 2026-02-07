import { Container, Graphics, Text, FederatedPointerEvent } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/**
 * A single numbered tile for the 2x3 sliding puzzle.
 *
 * Renders a rounded rectangle with a large centered number.
 * Supports pointer-based dragging (constrained to axis toward empty space)
 * and a gold hint highlight.
 */
export class PuzzleTile extends Container {
  /** The tile value (1-5). */
  public readonly value: number;
  /** Current position in the grid (0-5). */
  public gridIndex: number = 0;

  private body: Graphics;
  private hintBorder: Graphics;
  private dragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  constructor(value: number, cellW: number, cellH: number) {
    super();
    this.value = value;

    // Tile body (rounded rectangle centered at origin)
    this.body = new Graphics();
    this.body.roundRect(-cellW / 2, -cellH / 2, cellW, cellH, 8);
    this.body.fill(palette.buildingCool);
    this.body.stroke({ color: darken(palette.buildingCool, 0.25), width: 2 });
    this.addChild(this.body);

    // Hint highlight border (hidden by default)
    this.hintBorder = new Graphics();
    this.hintBorder.roundRect(-cellW / 2, -cellH / 2, cellW, cellH, 8);
    this.hintBorder.stroke({ color: palette.windowGlow, width: 4 });
    this.hintBorder.alpha = 0;
    this.addChild(this.hintBorder);

    // Number label
    const label = new Text({
      text: String(value),
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: Math.min(cellW, cellH) * 0.5,
        fontWeight: 'bold',
        fill: palette.textLight,
      },
    });
    label.anchor.set(0.5);
    this.addChild(label);

    // Enable pointer interaction
    this.eventMode = 'static';
    this.cursor = 'grab';

    this.on('pointerdown', this.onPointerDown, this);
    this.on('globalpointermove', this.onPointerMove, this);
    this.on('pointerup', this.onPointerUp, this);
    this.on('pointerupoutside', this.onPointerUp, this);
  }

  /** Flash the gold hint border. */
  setHintHighlight(on: boolean): void {
    gsap.killTweensOf(this.hintBorder);
    if (on) {
      gsap.fromTo(
        this.hintBorder,
        { alpha: 1 },
        { alpha: 0, duration: 0.8, repeat: 2, yoyo: true, ease: 'power1.inOut' },
      );
    } else {
      this.hintBorder.alpha = 0;
    }
  }

  /** Animate the tile to a new position. */
  slideTo(x: number, y: number, onComplete?: () => void): void {
    gsap.to(this, {
      x,
      y,
      duration: 0.15,
      ease: 'power2.out',
      onComplete,
    });
  }

  // -- Drag support (emits 'drag-start', 'drag-move', 'drag-end') --

  private onPointerDown(e: FederatedPointerEvent): void {
    this.dragging = true;
    this.cursor = 'grabbing';

    if (!this.parent) return;
    const local = this.parent.toLocal(e.global);
    this.dragOffsetX = this.x - local.x;
    this.dragOffsetY = this.y - local.y;

    this.emit('drag-start', this);
  }

  private onPointerMove(e: FederatedPointerEvent): void {
    if (!this.dragging || !this.parent) return;

    const local = this.parent.toLocal(e.global);
    const rawX = local.x + this.dragOffsetX;
    const rawY = local.y + this.dragOffsetY;

    // Emit raw drag data for the game to constrain
    this.emit('drag-move', this, rawX, rawY);
  }

  private onPointerUp(): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.cursor = 'grab';
    this.emit('drag-end', this);
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.hintBorder);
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
