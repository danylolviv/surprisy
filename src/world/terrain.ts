import { Graphics } from 'pixi.js';
import { palette } from './palette';

/** Spacing between sampled terrain points (pixels) */
const SAMPLE_STEP = 25;

/** Height of the subtle shadow band below the terrain line */
const SHADOW_OFFSET = 10;

/**
 * Compute the terrain Y offset at a given world X coordinate.
 * Uses layered sine waves for gentle rolling hills.
 */
export function terrainOffset(x: number): number {
  return Math.sin(x * 0.003) * 30 + Math.sin(x * 0.007) * 15 + Math.sin(x * 0.001) * 40;
}

/**
 * Create the snowy ground terrain as a PixiJS Graphics object.
 * Draws a rolling-hills ground line across the full world width,
 * filled with warm-white snow and a subtle shadow band.
 *
 * @param worldWidth - Total world width in pixels
 * @param groundBaseY - Base Y position of the ground line (before hills offset)
 * @param screenHeight - Current screen height (for filling below terrain)
 * @returns A Graphics object containing the terrain, with cullable enabled
 */
export function createTerrain(
  worldWidth: number,
  groundBaseY: number,
  screenHeight: number,
): Graphics {
  const g = new Graphics();

  // Collect terrain points
  const points: { x: number; y: number }[] = [];
  for (let x = 0; x <= worldWidth; x += SAMPLE_STEP) {
    points.push({ x, y: groundBaseY + terrainOffset(x) });
  }
  // Ensure the last point is exactly at worldWidth
  if (points[points.length - 1].x < worldWidth) {
    points.push({ x: worldWidth, y: groundBaseY + terrainOffset(worldWidth) });
  }

  // Bottom Y extends well below screen (account for possible scroll/resize)
  const bottomY = screenHeight + 200;

  // Draw shadow band first (slightly below terrain line)
  g.moveTo(points[0].x, points[0].y + SHADOW_OFFSET);
  for (let i = 1; i < points.length; i++) {
    g.lineTo(points[i].x, points[i].y + SHADOW_OFFSET);
  }
  g.lineTo(worldWidth, bottomY);
  g.lineTo(0, bottomY);
  g.closePath();
  g.fill(palette.snowShadow);

  // Draw main snow surface on top
  g.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    g.lineTo(points[i].x, points[i].y);
  }
  g.lineTo(worldWidth, bottomY);
  g.lineTo(0, bottomY);
  g.closePath();
  g.fill(palette.snowWhite);

  // Enable culling (single wide object, but PixiJS can skip if entirely off-screen)
  g.cullable = true;

  return g;
}
