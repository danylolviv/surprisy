import { Container, FederatedPointerEvent, Graphics } from 'pixi.js';
import { palette } from '../../world/palette';

/**
 * Draggable basket for catching falling items.
 * Trapezoidal woven-basket shape. Horizontal drag only, clamped to screen bounds.
 */
export class Basket extends Container {
  /** Half-width of the basket opening (top edge). Used for collision. */
  private static readonly HALF_TOP_W = 30;
  /** Half-width of the basket bottom. */
  private static readonly HALF_BOT_W = 40;
  /** Height of the basket. */
  private static readonly HEIGHT = 50;

  private gfx: Graphics;
  private dragging = false;
  private dragOffsetX = 0;
  private screenWidth = 0;

  constructor() {
    super();
    this.gfx = new Graphics();
    this.addChild(this.gfx);

    this.drawBasket();
    this.setupDrag();
  }

  /** Initialise screen bounds and position. */
  init(screenWidth: number, screenHeight: number): void {
    this.screenWidth = screenWidth;
    this.x = screenWidth / 2;
    this.y = screenHeight - 60;
  }

  /**
   * Return the bounding box of the basket opening (top edge).
   * Used by SnowballGame for collision detection against falling items.
   */
  getOpeningBounds(): { left: number; right: number; top: number } {
    return {
      left: this.x - Basket.HALF_TOP_W,
      right: this.x + Basket.HALF_TOP_W,
      top: this.y - Basket.HEIGHT,
    };
  }

  /** Update the screen width for clamping (called on resize). */
  setScreenWidth(w: number): void {
    this.screenWidth = w;
  }

  // -- Drawing ----------------------------------------------------------

  private drawBasket(): void {
    const topW = Basket.HALF_TOP_W;
    const botW = Basket.HALF_BOT_W;
    const h = Basket.HEIGHT;

    // Trapezoid body (wider bottom, narrower top, origin at center-bottom)
    this.gfx.moveTo(-topW, -h);
    this.gfx.lineTo(topW, -h);
    this.gfx.lineTo(botW, 0);
    this.gfx.lineTo(-botW, 0);
    this.gfx.closePath();
    this.gfx.fill(palette.trunk);

    // Horizontal weave lines
    const lines = 4;
    for (let i = 1; i <= lines; i++) {
      const t = i / (lines + 1);
      const lx = this.lerpX(topW, botW, t);
      const ly = -h + h * t;
      this.gfx.moveTo(-lx, ly);
      this.gfx.lineTo(lx, ly);
    }
    this.gfx.stroke({ color: palette.benchBrown, width: 1.5 });

    // Rim at top
    this.gfx.roundRect(-topW - 3, -h - 4, topW * 2 + 6, 6, 3);
    this.gfx.fill(palette.benchBrown);
  }

  /** Linearly interpolate between top-half-width and bottom-half-width at fraction t. */
  private lerpX(topHalf: number, botHalf: number, t: number): number {
    return topHalf + (botHalf - topHalf) * t;
  }

  // -- Drag interaction -------------------------------------------------

  private setupDrag(): void {
    this.eventMode = 'static';
    this.cursor = 'grab';

    // Make the hit area a bit larger than the graphic for easy touch
    const hitPad = 20;
    const halfBot = Basket.HALF_BOT_W + hitPad;
    const h = Basket.HEIGHT + hitPad;
    this.hitArea = {
      contains: (px: number, py: number) =>
        px >= -halfBot && px <= halfBot && py >= -h && py <= hitPad,
    };

    this.on('pointerdown', this.onDragStart, this);
    this.on('globalpointermove', this.onDragMove, this);
    this.on('pointerup', this.onDragEnd, this);
    this.on('pointerupoutside', this.onDragEnd, this);
  }

  private onDragStart(e: FederatedPointerEvent): void {
    this.dragging = true;
    this.cursor = 'grabbing';
    this.dragOffsetX = e.global.x - this.x;
  }

  private onDragMove(e: FederatedPointerEvent): void {
    if (!this.dragging) return;
    const halfBot = Basket.HALF_BOT_W;
    const newX = e.global.x - this.dragOffsetX;
    this.x = Math.max(halfBot, Math.min(this.screenWidth - halfBot, newX));
  }

  private onDragEnd(): void {
    this.dragging = false;
    this.cursor = 'grab';
  }

  override destroy(): void {
    this.off('pointerdown', this.onDragStart, this);
    this.off('globalpointermove', this.onDragMove, this);
    this.off('pointerup', this.onDragEnd, this);
    this.off('pointerupoutside', this.onDragEnd, this);
    super.destroy({ children: true });
  }
}
