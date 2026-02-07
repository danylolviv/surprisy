/**
 * Animation state machine for the chibi character.
 * Manages idle sway, anticipation squat, skip cycle, and arrival settle.
 *
 * States:
 * - idle: Gentle hair sway + body micro-breathing
 * - anticipation: Brief downward squash before skipping (~150ms)
 * - skipping: Distance-driven frame advancement with bounce
 * - arriving: Settle bounce/sway to zero, then transition to idle
 */

import { Graphics, GraphicsContext } from 'pixi.js';
import { legFrames } from './CharacterParts';

export type AnimationState = 'idle' | 'anticipation' | 'skipping' | 'arriving';

/** Pixels of travel per leg-frame advance */
const PX_PER_FRAME = 20;

/** Total leg animation frames */
const TOTAL_FRAMES = legFrames.length; // 8

/** Anticipation duration in normalized frames (~150ms at 60fps) */
const ANTICIPATION_FRAMES = 9;

/** Arrival settle duration in normalized frames (~200ms at 60fps) */
const ARRIVAL_FRAMES = 12;

interface BodyParts {
  head: Graphics;
  body: Graphics;
  hairBack: Graphics;
  hairFront: Graphics;
  leftLeg: Graphics;
  rightLeg: Graphics;
  leftArm: Graphics;
  rightArm: Graphics;
  headphones: Graphics;
}

export class CharacterAnimator {
  private _state: AnimationState = 'idle';
  private parts: BodyParts;

  // Idle accumulators
  private idleTime = 0;

  // Anticipation counter
  private anticipationTimer = 0;

  // Skip cycle
  private _distanceTraveled = 0;
  private frameIndex = 0;

  // Arrival settle
  private arrivalTimer = 0;
  private arrivalBounceAmp = 3;

  // Base positions (set once from initial part positions)
  private basePositions: Map<string, { x: number; y: number }> = new Map();

  constructor(parts: BodyParts) {
    this.parts = parts;
    // Store base positions for all animated parts
    for (const [key, part] of Object.entries(parts)) {
      this.basePositions.set(key, { x: part.x, y: part.y });
    }
  }

  get state(): AnimationState {
    return this._state;
  }

  get distanceTraveled(): number {
    return this._distanceTraveled;
  }

  set distanceTraveled(v: number) {
    this._distanceTraveled = v;
  }

  setState(newState: AnimationState): void {
    if (this._state === newState) return;
    this._state = newState;

    switch (newState) {
      case 'idle':
        this.idleTime = 0;
        this.resetToBase();
        break;
      case 'anticipation':
        this.anticipationTimer = 0;
        break;
      case 'skipping':
        this._distanceTraveled = 0;
        this.frameIndex = 0;
        break;
      case 'arriving':
        this.arrivalTimer = 0;
        this.arrivalBounceAmp = 3;
        break;
    }
  }

  /**
   * Update animation state each frame.
   * @param delta - Normalized frame delta (1.0 = 1/60s at 60fps)
   * @param distanceStep - Pixels moved this frame (for skip frame advancement)
   */
  update(delta: number, distanceStep: number): void {
    switch (this._state) {
      case 'idle':
        this.updateIdle(delta);
        break;
      case 'anticipation':
        this.updateAnticipation(delta);
        break;
      case 'skipping':
        this.updateSkipping(delta, distanceStep);
        break;
      case 'arriving':
        this.updateArriving(delta);
        break;
    }
  }

  // ---- State update methods ----

  private updateIdle(delta: number): void {
    this.idleTime += delta * 0.05;
    const { hairBack, hairFront, body, head, headphones } = this.parts;

    // Hair sway (gentle sine wave)
    const hairSway = Math.sin(this.idleTime * 2.5) * 0.06;
    hairBack.rotation = hairSway;
    hairFront.rotation = hairSway * 0.5;

    // Body micro-breathing (0.5px vertical oscillation)
    const breathe = Math.sin(this.idleTime * 3) * 0.5;
    const bodyBase = this.basePositions.get('body')!;
    body.y = bodyBase.y + breathe;

    // Head and headphones follow body
    const headBase = this.basePositions.get('head')!;
    const hpBase = this.basePositions.get('headphones')!;
    head.y = headBase.y + breathe;
    headphones.y = hpBase.y + breathe;

    // Reset arms
    this.parts.leftArm.rotation = 0;
    this.parts.rightArm.rotation = 0;
  }

  private updateAnticipation(delta: number): void {
    this.anticipationTimer += delta;
    const { body } = this.parts;

    // Squash effect: scale.y goes to 0.9 then back to 1.0
    const t = this.anticipationTimer / ANTICIPATION_FRAMES;
    // Quick down then up: parabolic curve peaking at t=0.4
    const squash = 1 - 0.1 * Math.sin(t * Math.PI);
    body.scale.y = squash;

    if (this.anticipationTimer >= ANTICIPATION_FRAMES) {
      body.scale.y = 1;
      this.setState('skipping');
    }
  }

  private updateSkipping(delta: number, distanceStep: number): void {
    this._distanceTraveled += Math.abs(distanceStep);

    // Advance frame based on distance
    this.frameIndex = Math.floor(this._distanceTraveled / PX_PER_FRAME) % TOTAL_FRAMES;

    const { leftLeg, rightLeg, leftArm, rightArm, hairBack, hairFront, body, head, headphones } = this.parts;

    // Swap leg contexts to current frame (legs are half-cycle offset)
    const rightFrame = this.frameIndex;
    const leftFrame = (this.frameIndex + TOTAL_FRAMES / 2) % TOTAL_FRAMES;
    leftLeg.context = legFrames[leftFrame] as GraphicsContext;
    rightLeg.context = legFrames[rightFrame] as GraphicsContext;

    // Vertical bounce
    const bouncePhase = (this._distanceTraveled / PX_PER_FRAME) / TOTAL_FRAMES * Math.PI * 2;
    const bounce = Math.abs(Math.sin(bouncePhase)) * 3;

    // Apply bounce to upper body parts
    const bodyBase = this.basePositions.get('body')!;
    const headBase = this.basePositions.get('head')!;
    const hpBase = this.basePositions.get('headphones')!;
    const hairBackBase = this.basePositions.get('hairBack')!;
    const hairFrontBase = this.basePositions.get('hairFront')!;

    body.y = bodyBase.y - bounce;
    head.y = headBase.y - bounce;
    headphones.y = hpBase.y - bounce;
    hairBack.y = hairBackBase.y - bounce;
    hairFront.y = hairFrontBase.y - bounce;

    // Arm swing (oscillation synced with legs)
    const armSwing = Math.sin(bouncePhase) * 0.3;
    leftArm.rotation = armSwing;
    rightArm.rotation = -armSwing;

    // Hair rotation offset in movement direction (delta adds time-based lag)
    const hairLag = Math.sin(bouncePhase * 0.5) * 0.08 * Math.min(delta, 2);
    hairBack.rotation = hairLag;
    hairFront.rotation = hairLag * 0.5;
  }

  private updateArriving(delta: number): void {
    this.arrivalTimer += delta;
    const t = Math.min(this.arrivalTimer / ARRIVAL_FRAMES, 1);

    // Gradually reduce bounce amplitude
    this.arrivalBounceAmp = 3 * (1 - t);

    const { body, head, headphones, hairBack, hairFront, leftArm, rightArm } = this.parts;

    // Settling bounce
    const settlePhase = this.arrivalTimer * 0.3;
    const bounce = Math.sin(settlePhase) * this.arrivalBounceAmp;

    const bodyBase = this.basePositions.get('body')!;
    const headBase = this.basePositions.get('head')!;
    const hpBase = this.basePositions.get('headphones')!;
    const hairBackBase = this.basePositions.get('hairBack')!;
    const hairFrontBase = this.basePositions.get('hairFront')!;

    body.y = bodyBase.y - bounce;
    head.y = headBase.y - bounce;
    headphones.y = hpBase.y - bounce;
    hairBack.y = hairBackBase.y - bounce;
    hairFront.y = hairFrontBase.y - bounce;

    // Settle arms and hair to idle
    const armDecay = (1 - t);
    leftArm.rotation *= armDecay;
    rightArm.rotation *= armDecay;
    hairBack.rotation *= armDecay;
    hairFront.rotation *= armDecay;

    if (t >= 1) {
      this.setState('idle');
    }
  }

  private resetToBase(): void {
    for (const [key, part] of Object.entries(this.parts)) {
      const base = this.basePositions.get(key);
      if (base) {
        part.x = base.x;
        part.y = base.y;
      }
      (part as Graphics).rotation = 0;
      (part as Graphics).scale.set(1, 1);
    }
  }
}
