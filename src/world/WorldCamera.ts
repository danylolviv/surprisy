import { Container } from 'pixi.js';

/**
 * Camera system for the horizontal scrolling world.
 * Manages viewport positioning by shifting the world container's x offset.
 * Clamps to world bounds and detects edge proximity.
 */
export class WorldCamera {
  private worldContainer: Container;
  private worldWidth: number;
  private screenWidth: number;
  private _centerX = 0;

  /** Pixels from world boundary at which isNearEdge triggers */
  private static readonly EDGE_THRESHOLD = 100;

  constructor(worldContainer: Container, worldWidth: number, screenWidth: number) {
    this.worldContainer = worldContainer;
    this.worldWidth = worldWidth;
    this.screenWidth = screenWidth;
  }

  /**
   * Move camera to center on a given world X coordinate.
   * Clamps to [halfScreen, worldWidth - halfScreen] so the viewport
   * never shows empty space beyond the world edges.
   */
  setCameraX(worldX: number): void {
    const halfScreen = this.screenWidth / 2;
    const clamped = Math.max(halfScreen, Math.min(this.worldWidth - halfScreen, worldX));
    this._centerX = clamped;
    this.worldContainer.x = -clamped + halfScreen;
  }

  /** The current world X coordinate the camera is centered on */
  get centerX(): number {
    return this._centerX;
  }

  /**
   * Check if camera is near a world edge.
   * Returns 'left' or 'right' when within EDGE_THRESHOLD of the boundary, null otherwise.
   */
  isNearEdge(): 'left' | 'right' | null {
    const halfScreen = this.screenWidth / 2;
    if (this._centerX <= halfScreen + WorldCamera.EDGE_THRESHOLD) return 'left';
    if (this._centerX >= this.worldWidth - halfScreen - WorldCamera.EDGE_THRESHOLD) return 'right';
    return null;
  }

  /**
   * Update stored screen width on viewport resize.
   * Recalculates position to maintain the current center point within new bounds.
   */
  resize(screenWidth: number): void {
    this.screenWidth = screenWidth;
    // Re-apply current position to re-clamp and update container offset
    this.setCameraX(this._centerX);
  }
}
