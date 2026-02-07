/**
 * Boot-print footprints that appear as the character skips across the snow.
 * Uses shared GraphicsContexts for left and right boot prints, capped at 200
 * with oldest-first removal. Footprints live in world space (worldContainer)
 * so they scroll with the camera naturally.
 */

import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { palette } from '../world/palette';

/** Maximum number of footprints before oldest are removed */
const MAX_FOOTPRINTS = 200;

/** Pixels the character must travel between footprints */
const STEP_DISTANCE = 22;

// ---- Shared boot print GraphicsContexts (created once) ----

/**
 * Left boot print: a rounded rectangle sole with a darker heel indent.
 * Oriented for a side-scrolling view (boot ~6px wide, ~10px tall).
 */
const leftBootCtx = new GraphicsContext()
  // Main sole print
  .roundRect(-3, -5, 6, 10, 1.5)
  .fill({ color: palette.snowShadow, alpha: 0.5 })
  // Heel indent (slightly darker, offset toward bottom)
  .roundRect(-2, 2, 4, 3, 1)
  .fill({ color: palette.snowShadow, alpha: 0.35 });

/**
 * Right boot print: mirrored version (heel on opposite side for variety).
 * In practice we shift the Y offset in placement to distinguish left/right.
 */
const rightBootCtx = new GraphicsContext()
  // Main sole print
  .roundRect(-3, -5, 6, 10, 1.5)
  .fill({ color: palette.snowShadow, alpha: 0.5 })
  // Heel indent (mirrored offset)
  .roundRect(-2, 2, 4, 3, 1)
  .fill({ color: palette.snowShadow, alpha: 0.35 });

export class FootprintTrail {
  private worldContainer: Container;
  private footprints: Graphics[] = [];
  private stepAccumulator = 0;
  private isLeftFoot = true;

  constructor(worldContainer: Container) {
    this.worldContainer = worldContainer;
  }

  /**
   * Call each frame with the character's current position and movement info.
   * Creates a new footprint when the character has traveled STEP_DISTANCE pixels.
   *
   * @param characterX - Character's world X position
   * @param characterY - Character's world Y position
   * @param stepDistance - Pixels moved this frame (absolute)
   * @param isMoving - Whether the character is currently moving
   */
  update(characterX: number, characterY: number, stepDistance: number, isMoving: boolean): void {
    if (!isMoving) {
      this.stepAccumulator = 0;
      return;
    }

    this.stepAccumulator += stepDistance;

    while (this.stepAccumulator >= STEP_DISTANCE) {
      this.stepAccumulator -= STEP_DISTANCE;

      // Create a new footprint with the appropriate boot context
      const ctx = this.isLeftFoot ? leftBootCtx : rightBootCtx;
      const print = new Graphics({ context: ctx });

      // Position with random horizontal offset for natural look
      print.x = characterX + (Math.random() - 0.5) * 6;
      // Slight lateral offset for left/right foot feel (Y in side-scrolling)
      print.y = characterY + (this.isLeftFoot ? -2 : 2);
      // Subtle indentation appearance
      print.alpha = 0.4;

      // Add to worldContainer BEFORE the character's z-index
      // Use addChildAt index 0 would be behind terrain too;
      // instead add at worldContainer.children.length - 1 (just before the character, who is last)
      const charIndex = this.worldContainer.children.length - 1;
      this.worldContainer.addChildAt(print, charIndex);

      this.footprints.push(print);
      this.isLeftFoot = !this.isLeftFoot;

      // Enforce cap: remove oldest footprints
      if (this.footprints.length > MAX_FOOTPRINTS) {
        const oldest = this.footprints.shift()!;
        oldest.destroy();
      }
    }
  }

  /** Clean up all footprints and reset state. */
  destroy(): void {
    for (const fp of this.footprints) {
      fp.destroy();
    }
    this.footprints = [];
    this.stepAccumulator = 0;
    this.isLeftFoot = true;
  }
}
