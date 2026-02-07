import { Graphics } from 'pixi.js';
import gsap from 'gsap';
import { CHECKPOINT_GLOW_COLOR, CHECKPOINT_COMPLETE_COLOR } from '../world/config';

/**
 * Glowing ellipse overlay placed behind a city landmark.
 * Unvisited: warm gold with GSAP breathing pulse.
 * Completed: cool ice-blue static glow (no pulse).
 */
export class CheckpointGlow {
  public readonly graphic: Graphics;
  private _completed = false;
  private radiusX: number;
  private radiusY: number;

  constructor(width: number, height: number) {
    this.radiusX = width * 0.8;
    this.radiusY = height * 0.7;

    this.graphic = new Graphics();
    this.drawEllipse(CHECKPOINT_GLOW_COLOR, 0.25);
    this.graphic.alpha = 0.4;
  }

  /** Start the breathing pulse animation (gold glow). */
  startPulse(): void {
    gsap.to(this.graphic, {
      alpha: 0.6,
      pixi: { scaleX: 1.1, scaleY: 1.1 },
      duration: 2.0,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
  }

  /** Switch to completed state: static cool ice-blue glow, no pulse. */
  setCompleted(): void {
    if (this._completed) return;
    this._completed = true;

    gsap.killTweensOf(this.graphic);
    this.graphic.clear();
    this.drawEllipse(CHECKPOINT_COMPLETE_COLOR, 0.15);
    this.graphic.alpha = 0.4;
    this.graphic.scale.set(1);
  }

  get isCompleted(): boolean {
    return this._completed;
  }

  destroy(): void {
    gsap.killTweensOf(this.graphic);
    this.graphic.destroy();
  }

  private drawEllipse(color: number, alpha: number): void {
    this.graphic.ellipse(0, 0, this.radiusX, this.radiusY);
    this.graphic.fill({ color, alpha });
  }
}
