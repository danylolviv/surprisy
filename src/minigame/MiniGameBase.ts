import { Container } from 'pixi.js';
import gsap from 'gsap';

/**
 * Abstract base class for all mini-games.
 * Each mini-game is a Container overlay on WorldScene.
 * Subclasses implement the game logic; the framework handles
 * dimmer, instruction text, photo reveal, and lifecycle.
 */
export abstract class MiniGameBase extends Container {
  /** The checkpoint this game belongs to */
  public readonly checkpointId: string;

  constructor(checkpointId: string) {
    super();
    this.checkpointId = checkpointId;
  }

  /** Initialize game visuals and state for the given screen size. */
  abstract setup(screenWidth: number, screenHeight: number): void;

  /** Per-frame update. Called by MiniGameManager while the game is active. */
  abstract onUpdate(delta: number): void;

  /** Reposition/resize game elements when the viewport changes. */
  abstract onResize(width: number, height: number): void;

  /** Return the instruction text shown briefly at game start. */
  abstract getInstructionText(): string;

  /** Call when the game is won/finished. Emits 'complete' for MiniGameManager. */
  public complete(): void {
    this.emit('complete');
  }

  /** Clean up GSAP tweens and children. */
  override destroy(): void {
    gsap.killTweensOf(this);
    super.destroy({ children: true });
  }
}
