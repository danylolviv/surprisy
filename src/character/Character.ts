/**
 * Main chibi character Container.
 * Assembles all body parts from CharacterParts.ts as Graphics children,
 * ordered back-to-front for correct z-layering.
 * Drives movement toward a target X and delegates animation to CharacterAnimator.
 *
 * Public API:
 * - setTarget(worldX): Begin moving toward worldX
 * - update(delta, groundBaseY, terrainOffsetFn): Per-frame update
 * - isMoving: Whether character is currently moving
 * - targetX: Current movement target
 */

import { Container, Graphics } from 'pixi.js';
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

export class Character extends Container {
  private _targetX: number;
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

    // Initial position
    this.x = startX;
    this._targetX = startX;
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
   * Set movement target X in world coordinates.
   * Triggers anticipation -> skipping animation chain.
   */
  setTarget(worldX: number): void {
    this._targetX = Math.max(0, Math.min(worldX, WORLD_WIDTH));

    if (!this._isMoving) {
      // Start moving from idle
      this._isMoving = true;
      this.animator.setState('anticipation');
    }
    // If already moving, the new target is adopted; movement continues
  }

  /**
   * Per-frame update: move toward target, update animation, set ground position.
   * @param delta - Normalized frame delta (1.0 = 1/60s at 60fps)
   * @param groundBaseY - Base ground Y in screen coordinates
   * @param terrainOffsetFn - Function returning terrain height offset at given world X
   */
  update(delta: number, groundBaseY: number, terrainOffsetFn: (x: number) => number): void {
    let step = 0;

    if (this._isMoving) {
      const dx = this._targetX - this.x;
      const distance = Math.abs(dx);

      if (distance < ARRIVAL_THRESHOLD) {
        // Arrived
        this.x = this._targetX;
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

        // Apply direction
        const direction = Math.sign(dx);
        this.x += direction * step;

        // Flip character to face movement direction
        // scale.x positive = facing right (default), negative = facing left
        this.scale.x = direction >= 0 ? 1 : -1;
      }

      // Clamp to world bounds
      this.x = Math.max(0, Math.min(this.x, WORLD_WIDTH));
    }

    // Set Y position based on terrain
    this.y = groundBaseY + terrainOffsetFn(this.x);

    // Update animation
    this.animator.update(delta, step);
  }
}
