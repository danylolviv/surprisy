import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { HINT_DELAY_SECONDS, CHECKPOINT_GLOW_COLOR } from '../world/config';

/**
 * Pure timer logic for hint arrow visibility.
 * Extracted for unit testing without PixiJS dependency.
 */
export interface HintTimerState {
  elapsed: number;
  prevCharX: number;
}

export interface HintTimerResult {
  elapsed: number;
  prevCharX: number;
  shouldShow: boolean;
  shouldHide: boolean;
  direction: 'left' | 'right';
}

/**
 * Evaluate whether the hint arrow should appear.
 * Accumulates wandering time when idle or moving away from checkpoint.
 * Resets when character moves toward the nearest checkpoint.
 */
export function evaluateHintTimer(
  state: HintTimerState,
  delta: number,
  characterX: number,
  nearestCheckpointX: number,
  isMoving: boolean,
  isShowing: boolean,
  threshold: number = HINT_DELAY_SECONDS,
): HintTimerResult {
  const dt = delta / 60;
  const direction: 'left' | 'right' = nearestCheckpointX > characterX ? 'right' : 'left';

  // Determine if character is moving toward the nearest checkpoint
  const movingToward =
    isMoving &&
    ((characterX < nearestCheckpointX && characterX > state.prevCharX) ||
      (characterX > nearestCheckpointX && characterX < state.prevCharX));

  const prevCharX = characterX;

  if (movingToward) {
    return {
      elapsed: 0,
      prevCharX,
      shouldShow: false,
      shouldHide: isShowing,
      direction,
    };
  }

  const elapsed = state.elapsed + dt;

  return {
    elapsed,
    prevCharX,
    shouldShow: elapsed >= threshold && !isShowing,
    shouldHide: false,
    direction,
  };
}

/**
 * Directional hint arrow at screen edge.
 * Appears after prolonged wandering to guide the player toward the nearest
 * unvisited checkpoint. Tapping emits a 'navigate' event for auto-walk.
 */
export class HintArrow extends Container {
  private arrow: Graphics;
  private glowShape: Graphics;
  private elapsed = 0;
  private isShowing = false;
  private paused = false;
  private prevCharX = 0;
  private screenWidth = 800;
  private screenHeight = 600;
  private currentDirection: 'left' | 'right' = 'right';

  constructor() {
    super();

    // Glow behind the arrow (pulsing)
    this.glowShape = new Graphics();
    this.addChild(this.glowShape);

    // The arrow itself
    this.arrow = new Graphics();
    this.addChild(this.arrow);

    this.alpha = 0;
    this.visible = false;

    // Interactive
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', this.onTap, this);

    // Subtle pulsing glow
    gsap.to(this.glowShape, {
      alpha: 0.7,
      duration: 1.0,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });
    this.glowShape.alpha = 0.3;
  }

  /** Draw the directional arrow pointing left or right. */
  private drawArrow(direction: 'left' | 'right'): void {
    this.currentDirection = direction;

    // Clear previous drawings
    this.arrow.clear();
    this.glowShape.clear();

    const h = 30; // arrow height
    const w = 20; // arrow width

    if (direction === 'right') {
      // Triangle pointing right
      this.arrow.moveTo(0, -h / 2);
      this.arrow.lineTo(w, 0);
      this.arrow.lineTo(0, h / 2);
      this.arrow.closePath();
      this.arrow.fill({ color: CHECKPOINT_GLOW_COLOR, alpha: 0.9 });

      // Small chevron accent
      this.arrow.moveTo(-6, -h / 2 + 6);
      this.arrow.lineTo(w - 10, 0);
      this.arrow.lineTo(-6, h / 2 - 6);
      this.arrow.stroke({ color: CHECKPOINT_GLOW_COLOR, width: 2, alpha: 0.5 });

      // Glow behind
      this.glowShape.circle(w / 2, 0, 24);
      this.glowShape.fill({ color: CHECKPOINT_GLOW_COLOR, alpha: 0.2 });
    } else {
      // Triangle pointing left
      this.arrow.moveTo(0, -h / 2);
      this.arrow.lineTo(-w, 0);
      this.arrow.lineTo(0, h / 2);
      this.arrow.closePath();
      this.arrow.fill({ color: CHECKPOINT_GLOW_COLOR, alpha: 0.9 });

      // Small chevron accent
      this.arrow.moveTo(6, -h / 2 + 6);
      this.arrow.lineTo(-w + 10, 0);
      this.arrow.lineTo(6, h / 2 - 6);
      this.arrow.stroke({ color: CHECKPOINT_GLOW_COLOR, width: 2, alpha: 0.5 });

      // Glow behind
      this.glowShape.circle(-w / 2, 0, 24);
      this.glowShape.fill({ color: CHECKPOINT_GLOW_COLOR, alpha: 0.2 });
    }
  }

  /**
   * Call every frame to drive the distance-aware wandering timer.
   * @param delta Frame delta (60 = 1 second at 60fps)
   * @param characterX Current character world X
   * @param nearestCheckpointX World X of nearest unvisited checkpoint, or null if none
   * @param isMoving Whether the character is currently walking
   */
  update(
    delta: number,
    characterX: number,
    nearestCheckpointX: number | null,
    isMoving: boolean,
  ): void {
    if (this.paused || nearestCheckpointX === null) return;

    const result = evaluateHintTimer(
      { elapsed: this.elapsed, prevCharX: this.prevCharX },
      delta,
      characterX,
      nearestCheckpointX,
      isMoving,
      this.isShowing,
    );

    this.elapsed = result.elapsed;
    this.prevCharX = result.prevCharX;

    if (result.shouldHide) {
      this.hide();
    } else if (result.shouldShow) {
      this.show(result.direction);
    }
  }

  /** Reveal the arrow at the appropriate screen edge. */
  private show(direction: 'left' | 'right'): void {
    this.drawArrow(direction);
    this.x = direction === 'right' ? this.screenWidth - 50 : 50;
    this.y = this.screenHeight * 0.5;
    this.visible = true;

    gsap.killTweensOf(this);
    gsap.to(this, { alpha: 1, duration: 0.5, ease: 'power2.out' });
    this.isShowing = true;
  }

  /** Fade out and hide the arrow. */
  private hide(): void {
    gsap.killTweensOf(this);
    gsap.to(this, {
      alpha: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        this.visible = false;
      },
    });
    this.isShowing = false;
  }

  /** Handle tap: emit navigate event, hide, and reset timer. */
  private onTap(): void {
    this.emit('navigate');
    this.hide();
    this.elapsed = 0;
  }

  /** Reset wandering timer (e.g. after checkpoint visit or manual dismissal). */
  resetTimer(): void {
    this.elapsed = 0;
    if (this.isShowing) {
      this.hide();
    }
  }

  /** Pause or unpause the timer (e.g. during mini-games). */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused && this.isShowing) {
      this.hide();
    }
  }

  /** Reposition on screen resize. */
  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;
    if (this.isShowing) {
      this.x = this.currentDirection === 'right' ? width - 50 : 50;
      this.y = height * 0.5;
    }
  }

  override destroy(options?: boolean | { children?: boolean }): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.glowShape);
    super.destroy(
      typeof options === 'boolean' ? { children: options } : { children: true, ...options },
    );
  }
}
