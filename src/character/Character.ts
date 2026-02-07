/**
 * Main chibi character Container.
 * Assembles all body parts from CharacterParts.ts as Graphics children,
 * ordered back-to-front for correct z-layering.
 * Drives 2D movement toward a target (X, Y) on the snow surface
 * and delegates animation to CharacterAnimator.
 *
 * Public API:
 * - setTarget(worldX, worldY): Begin moving toward (worldX, worldY)
 * - update(delta, groundBaseY, terrainOffsetFn, walkableMaxY): Per-frame update
 * - isMoving: Whether character is currently moving
 * - targetX: Current movement target X
 */

import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import {
  headContext,
  bodyContext,
  hairBackContext,
  hairFrontContext,
  armContext,
  headphonesContext,
  legFrames,
} from './CharacterParts';
import { CharacterAnimator } from './CharacterAnimator';
import { WORLD_WIDTH } from '../world/config';

/** Movement speed in px per normalized frame at 60fps */
const SKIP_SPEED = 3.0;

/** Distance at which deceleration begins (px) */
const DECEL_DISTANCE = 50;

/** Snap-to-target threshold (px) */
const ARRIVAL_THRESHOLD = 2;

/** Visual scale multiplier for the character sprite */
const CHARACTER_SCALE = 2.5;

export class Character extends Container {
  private _targetX: number;
  private _targetY: number;
  private _isMoving = false;

  // Body part Graphics
  private hairBackGfx: Graphics;
  private leftLegGfx: Graphics;
  private rightLegGfx: Graphics;
  private bodyGfx: Graphics;
  private leftArmGfx: Graphics;
  private rightArmGfx: Graphics;
  private headGfx: Graphics;
  private hairFrontGfx: Graphics;
  private headphonesGfx: Graphics;

  private animator: CharacterAnimator;

  // Reaction state
  private isReacting = false;
  private reactionCooldown = 0;

  /** Minimum frames between reactions (~3 seconds at 60fps) */
  readonly REACTION_COOLDOWN = 180;

  constructor(startX = 0) {
    super();

    // ---- Create Graphics for each body part ----

    // Hair back: y = -42 to -20 (trails behind head)
    this.hairBackGfx = new Graphics({ context: hairBackContext });
    this.hairBackGfx.y = -32; // Center of hair back range
    this.hairBackGfx.x = 0;

    // Left leg: y = -12 to -2 (hip pivot)
    this.leftLegGfx = new Graphics({ context: legFrames[0] });
    this.leftLegGfx.y = -12;
    this.leftLegGfx.x = -3;

    // Right leg: y = -12 to -2
    this.rightLegGfx = new Graphics({ context: legFrames[4] }); // half-cycle offset
    this.rightLegGfx.y = -12;
    this.rightLegGfx.x = 3;

    // Body: y = -24 to -12
    this.bodyGfx = new Graphics({ context: bodyContext });
    this.bodyGfx.y = -24;
    this.bodyGfx.x = 0;

    // Left arm: y = -22 (shoulder)
    this.leftArmGfx = new Graphics({ context: armContext });
    this.leftArmGfx.y = -22;
    this.leftArmGfx.x = -7;

    // Right arm: y = -22
    this.rightArmGfx = new Graphics({ context: armContext });
    this.rightArmGfx.y = -22;
    this.rightArmGfx.x = 7;

    // Head: y = -40 to -24 (center at -32)
    this.headGfx = new Graphics({ context: headContext });
    this.headGfx.y = -32;
    this.headGfx.x = 0;

    // Hair front (bangs): y = -38 to -28 (center at -33)
    this.hairFrontGfx = new Graphics({ context: hairFrontContext });
    this.hairFrontGfx.y = -33;
    this.hairFrontGfx.x = 0;

    // Headphones: y = -42 to -36 (center at -38)
    this.headphonesGfx = new Graphics({ context: headphonesContext });
    this.headphonesGfx.y = -38;
    this.headphonesGfx.x = 0;

    // ---- Add children in z-order (back to front) ----
    this.addChild(
      this.hairBackGfx,
      this.leftLegGfx,
      this.rightLegGfx,
      this.bodyGfx,
      this.leftArmGfx,
      this.rightArmGfx,
      this.headGfx,
      this.hairFrontGfx,
      this.headphonesGfx,
    );

    // ---- Create animator ----
    this.animator = new CharacterAnimator({
      head: this.headGfx,
      body: this.bodyGfx,
      hairBack: this.hairBackGfx,
      hairFront: this.hairFrontGfx,
      leftLeg: this.leftLegGfx,
      rightLeg: this.rightLegGfx,
      leftArm: this.leftArmGfx,
      rightArm: this.rightArmGfx,
      headphones: this.headphonesGfx,
    });

    // Initial scale and position
    this.scale.set(CHARACTER_SCALE);
    this.x = startX;
    this._targetX = startX;
    this._targetY = 0; // Set properly on first update via Y clamping
  }

  /** Whether the character is currently moving toward a target. */
  get isMoving(): boolean {
    return this._isMoving;
  }

  /** Current movement target X in world coordinates. */
  get targetX(): number {
    return this._targetX;
  }

  /**
   * Set movement target in world coordinates.
   * The character moves in 2D on the snow surface.
   * Triggers anticipation -> skipping animation chain.
   */
  setTarget(worldX: number, worldY: number): void {
    this._targetX = Math.max(0, Math.min(worldX, WORLD_WIDTH));
    this._targetY = worldY; // Y clamping happens in update()

    if (!this._isMoving) {
      // Start moving from idle
      this._isMoving = true;
      this.animator.setState('anticipation');
    }
    // If already moving, the new target is adopted; movement continues
  }

  /**
   * Per-frame update: move toward target in 2D on the snow surface,
   * update animation, clamp Y to walkable snow area.
   * @param delta - Normalized frame delta (1.0 = 1/60s at 60fps)
   * @param groundBaseY - Base ground Y in screen coordinates
   * @param terrainOffsetFn - Function returning terrain height offset at given world X
   * @param walkableMaxY - Maximum Y the character can walk to (bottom of snow area)
   */
  update(
    delta: number,
    groundBaseY: number,
    terrainOffsetFn: (x: number) => number,
    walkableMaxY: number,
  ): void {
    let step = 0;

    if (this._isMoving) {
      const dx = this._targetX - this.x;
      const dy = this._targetY - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < ARRIVAL_THRESHOLD) {
        // Arrived
        this.x = this._targetX;
        this.y = this._targetY;
        this._isMoving = false;
        if (this.animator.state === 'skipping') {
          this.animator.setState('arriving');
        }
        step = 0;
      } else {
        // Deceleration near target
        const speedMult = Math.min(1, distance / DECEL_DISTANCE);
        step = SKIP_SPEED * speedMult * delta;

        // Don't overshoot
        step = Math.min(step, distance);

        // Normalize direction and apply movement
        const nx = dx / distance;
        const ny = dy / distance;
        this.x += nx * step;
        this.y += ny * step;

        // Flip character based on horizontal direction only
        if (Math.abs(dx) > 0.5) {
          this.scale.x = dx >= 0 ? CHARACTER_SCALE : -CHARACTER_SCALE;
        }
      }

      // Clamp X to world bounds
      this.x = Math.max(0, Math.min(this.x, WORLD_WIDTH));
    }

    // Clamp Y to walkable snow area: allow some range above terrain line too
    const terrainY = groundBaseY + terrainOffsetFn(this.x);
    const walkableMinY = terrainY - 60;
    this.y = Math.max(walkableMinY, Math.min(this.y, walkableMaxY));

    // Sync target Y when idle so next movement starts from current position
    if (!this._isMoving) {
      this._targetY = this.y;
    }

    // Update animation
    this.animator.update(delta, step);

    // Decrement reaction cooldown
    if (this.reactionCooldown > 0) this.reactionCooldown -= delta;
  }

  // ---- Reaction animations ----

  /**
   * Jump reaction: character hops up 20px with yoyo bounce.
   * Triggered near landmarks.
   */
  playJumpReaction(): void {
    if (this.isReacting || this.reactionCooldown > 0) return;
    this.isReacting = true;
    this.reactionCooldown = this.REACTION_COOLDOWN;

    const baseY = this.y;
    gsap.to(this, {
      y: baseY - 20,
      duration: 0.25,
      ease: 'power2.out',
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        this.y = baseY;
        this.isReacting = false;
      },
    });
  }

  /**
   * Heart reaction: a small pink heart floats up from the character and fades.
   * Triggered near checkpoints/photos (placeholder for Phase 4).
   */
  playHeartReaction(): void {
    if (this.isReacting || this.reactionCooldown > 0) return;
    this.isReacting = true;
    this.reactionCooldown = this.REACTION_COOLDOWN;

    // Draw a simple heart shape (~10px)
    const heart = new Graphics();
    // Two arcs + bottom point
    heart.moveTo(0, -3);
    heart.bezierCurveTo(-5, -8, -10, -2, 0, 5);
    heart.moveTo(0, -3);
    heart.bezierCurveTo(5, -8, 10, -2, 0, 5);
    heart.fill(0xff6b8a);

    // Position at character's head in world space
    heart.x = this.x;
    heart.y = this.y - 45 * CHARACTER_SCALE;

    // Add to parent (worldContainer)
    if (this.parent) {
      this.parent.addChild(heart);
    }

    gsap.to(heart, {
      y: heart.y - 40,
      alpha: 0,
      duration: 1.2,
      ease: 'power2.out',
      onComplete: () => {
        heart.destroy();
        this.isReacting = false;
      },
    });
  }

  /**
   * Wave reaction: right arm oscillates back and forth.
   * Triggered at world edges.
   */
  playWaveReaction(): void {
    if (this.isReacting || this.reactionCooldown > 0) return;
    this.isReacting = true;
    this.reactionCooldown = this.REACTION_COOLDOWN;

    gsap.to(this.rightArmGfx, {
      rotation: 0.5,
      duration: 0.133,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: 5, // 3 full oscillations (6 half-cycles)
      onComplete: () => {
        this.rightArmGfx.rotation = 0;
        this.isReacting = false;
      },
    });
  }
}
