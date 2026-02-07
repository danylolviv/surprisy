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

  /** Exponential damping rate for elastic follow (higher = snappier) */
  private static readonly FOLLOW_RATE = 5.0;

  /** Accumulated time for idle breathing oscillation */
  private breatheTime = 0;

  constructor(worldContainer: Container, worldWidth: number, screenWidth: number) {
    this.worldContainer = worldContainer;
    this.worldWidth = worldWidth;
    this.screenWidth = screenWidth;
  }

  /**
   * Smoothly follow a target X position using exponential damping.
   * Frame-rate independent: identical behavior at 60Hz and 120Hz.
   * @param targetX - World X position to follow (e.g. character.x + breatheOffset)
   * @param delta - PixiJS ticker delta (1.0 = one frame at 60fps)
   */
  followTarget(targetX: number, delta: number): void {
    const dt = delta / 60; // convert PixiJS delta to seconds
    const alpha = 1 - Math.exp(-WorldCamera.FOLLOW_RATE * dt);
    const newX = this._centerX + (targetX - this._centerX) * alpha;
    this.setCameraX(newX);
  }

  /**
   * Compute a subtle breathing sway offset for idle state.
   * Accumulates time when idle; returns 0 when moving (smooth transition).
   * @param delta - PixiJS ticker delta
   * @param isIdle - true when character is stationary
   * @returns Pixel offset to add to follow target (0 when moving)
   */
  updateBreathing(delta: number, isIdle: boolean): number {
    if (isIdle) {
      this.breatheTime += delta * 0.02;
      return Math.sin(this.breatheTime) * 1.5;
    }
    // When moving, don't reset breatheTime (smooth re-entry), but return no offset
    return 0;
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
