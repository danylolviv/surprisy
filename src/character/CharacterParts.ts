/**
 * Pre-built GraphicsContext objects for every body part of the chibi character.
 * Contexts are created once and shared by Graphics instances in Character.ts.
 *
 * Character specs:
 * - Total height ~40px, origin at feet (y=0), negative y = up
 * - Chibi proportions: big head (~40%), small body, short limbs
 * - Brunette hair, cream fur top, mini skirt, sky-blue headphones, dark boots
 */

import { GraphicsContext } from 'pixi.js';
import { palette } from '../world/palette';

// ---- Character-specific colors (not in world palette) ----
const SKIN = 0xf5d0b0;
const HAIR_BROWN = 0x5a3828;
const BOOT_BROWN = 0x4a3020;
const FUR_CREAM = 0xf0e8e0;
const SKIRT_PURPLE = 0x4a3a60;
const HEADPHONE_BLUE = 0x6bb8e8;
const BLUSH_PINK = 0xf0a0a0;
const EYE_COLOR = 0x2a2020;

// ---- Static body part contexts ----

/**
 * Head: Rounded face with dot eyes, blush marks, and small smile.
 * Positioned so center is at (0,0); Character places it at correct y offset.
 */
export const headContext = new GraphicsContext()
  // Face circle (chibi big head, ~14px diameter)
  .ellipse(0, 0, 7, 8)
  .fill(SKIN)
  // Left eye (2px dot)
  .circle(-3, -1, 1)
  .fill(EYE_COLOR)
  // Right eye (2px dot)
  .circle(3, -1, 1)
  .fill(EYE_COLOR)
  // Left blush mark (1px pink)
  .circle(-5, 1, 1.5)
  .fill({ color: BLUSH_PINK, alpha: 0.5 })
  // Right blush mark (1px pink)
  .circle(5, 1, 1.5)
  .fill({ color: BLUSH_PINK, alpha: 0.5 })
  // Small smile arc
  .moveTo(-2, 2)
  .quadraticCurveTo(0, 4, 2, 2)
  .stroke({ width: 0.8, color: EYE_COLOR });

/**
 * Body: Cream fur top (upper) + mini skirt (lower).
 * Origin at top center of body.
 */
export const bodyContext = new GraphicsContext()
  // Fur top (cream/white rounded shape)
  .roundRect(-6, 0, 12, 8, 2)
  .fill(FUR_CREAM)
  // Fur highlight
  .roundRect(-4, 1, 8, 3, 1)
  .fill({ color: palette.snowHighlight, alpha: 0.4 })
  // Mini skirt (dark purple)
  .roundRect(-7, 8, 14, 4, 1)
  .fill(SKIRT_PURPLE);

/**
 * Hair back: Long flowing hair extending down the back.
 * Drawn as a shape trailing from head down past shoulders.
 */
export const hairBackContext = new GraphicsContext()
  .moveTo(-6, -8)
  .quadraticCurveTo(-9, 2, -7, 14)
  .lineTo(-3, 16)
  .quadraticCurveTo(-2, 8, 0, -4)
  .lineTo(0, -8)
  .closePath()
  .fill(HAIR_BROWN)
  // Second strand for volume
  .moveTo(0, -8)
  .quadraticCurveTo(2, 4, 1, 16)
  .lineTo(4, 14)
  .quadraticCurveTo(6, 4, 4, -6)
  .lineTo(0, -8)
  .closePath()
  .fill({ color: HAIR_BROWN, alpha: 0.85 });

/**
 * Hair front: Bangs/fringe across the forehead.
 */
export const hairFrontContext = new GraphicsContext()
  // Main bangs shape
  .moveTo(-7, -2)
  .quadraticCurveTo(-4, 2, -1, 0)
  .quadraticCurveTo(2, 2, 4, 0)
  .quadraticCurveTo(6, 2, 7, -2)
  .lineTo(7, -6)
  .quadraticCurveTo(3, -8, 0, -7)
  .quadraticCurveTo(-3, -8, -7, -6)
  .closePath()
  .fill(HAIR_BROWN);

/**
 * Arm: Short chibi arm (skin colored rectangle).
 * Origin at shoulder pivot.
 */
export const armContext = new GraphicsContext()
  .roundRect(-1.5, 0, 3, 8, 1)
  .fill(SKIN);

/**
 * Boot: Small dark brown rounded rectangle.
 * Origin at top of boot.
 */
export const bootContext = new GraphicsContext()
  .roundRect(-2.5, 0, 5, 4, 1)
  .fill(BOOT_BROWN);

/**
 * Headphones: Sky blue band across top of head + ear cups on sides.
 * Origin at center of headband.
 */
export const headphonesContext = new GraphicsContext()
  // Headband arc across top
  .moveTo(-8, 2)
  .quadraticCurveTo(-6, -6, 0, -7)
  .quadraticCurveTo(6, -6, 8, 2)
  .stroke({ width: 2, color: HEADPHONE_BLUE })
  // Left ear cup
  .roundRect(-10, -1, 4, 6, 2)
  .fill(HEADPHONE_BLUE)
  // Right ear cup
  .roundRect(6, -1, 4, 6, 2)
  .fill(HEADPHONE_BLUE)
  // Ear cup inner highlights
  .roundRect(-9, 0, 2, 4, 1)
  .fill({ color: 0x8fd0f0, alpha: 0.5 })
  .roundRect(7, 0, 2, 4, 1)
  .fill({ color: 0x8fd0f0, alpha: 0.5 });

/**
 * Skirt context (standalone for animation -- sway separate from body).
 */
export const skirtContext = new GraphicsContext()
  .roundRect(-7, 0, 14, 4, 1)
  .fill(SKIRT_PURPLE);

// ---- Leg animation frames (8 phases of skip cycle) ----

/**
 * 8 GraphicsContext objects for leg animation frames.
 * Each frame shows the leg at a different angle of the skip cycle.
 * Frame index maps to phase: 0, 45, 90, 135, 180, 225, 270, 315 degrees.
 *
 * For each frame: draw a skin-colored leg + dark-brown boot at bottom,
 * with a rotation-based transform applied via the shape geometry itself
 * (pre-rotated positions computed from sin/cos of the frame angle).
 */
export const legFrames: GraphicsContext[] = Array.from({ length: 8 }, (_, i) => {
  const angle = Math.sin((i / 8) * Math.PI * 2) * 0.4; // radians
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  // Leg dimensions: 3px wide, 10px tall; boot: 5px wide, 4px tall
  // Pivot at hip (0,0), leg extends downward

  // Pre-rotate the leg rectangle corners around (0,0)
  const legW = 1.5; // half-width
  const legH = 10;

  // Leg top-left and bottom-right in rotated space
  const lx1 = -legW * cos;
  const ly1 = -legW * sin;
  const lx2 = legW * cos;
  const ly2 = legW * sin;
  const lx3 = legW * cos - legH * sin;
  const ly3 = legW * sin + legH * cos;
  const lx4 = -legW * cos - legH * sin;
  const ly4 = -legW * sin + legH * cos;

  // Boot position: at end of leg
  const bootCenterX = -legH * sin;
  const bootCenterY = legH * cos;
  const bootW = 2.5;
  const bootH = 4;

  // Boot corners (rotated)
  const bx1 = bootCenterX - bootW * cos;
  const by1 = bootCenterY - bootW * sin;
  const bx2 = bootCenterX + bootW * cos;
  const by2 = bootCenterY + bootW * sin;
  const bx3 = bootCenterX + bootW * cos - bootH * sin;
  const by3 = bootCenterY + bootW * sin + bootH * cos;
  const bx4 = bootCenterX - bootW * cos - bootH * sin;
  const by4 = bootCenterY - bootW * sin + bootH * cos;

  const ctx = new GraphicsContext();

  // Leg shape (skin colored)
  ctx.moveTo(lx1, ly1);
  ctx.lineTo(lx2, ly2);
  ctx.lineTo(lx3, ly3);
  ctx.lineTo(lx4, ly4);
  ctx.closePath();
  ctx.fill(SKIN);

  // Boot shape (dark brown)
  ctx.moveTo(bx1, by1);
  ctx.lineTo(bx2, by2);
  ctx.lineTo(bx3, by3);
  ctx.lineTo(bx4, by4);
  ctx.closePath();
  ctx.fill(BOOT_BROWN);

  return ctx;
});
