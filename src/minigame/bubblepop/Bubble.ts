import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/** Bubble size categories with distinct radii and point values. */
export type BubbleSize = 'small' | 'medium' | 'large';

interface SizeConfig {
  radius: number;
  progressValue: number;
}

const SIZE_CONFIGS: Record<BubbleSize, SizeConfig> = {
  small: { radius: 12, progressValue: 3 },
  medium: { radius: 20, progressValue: 2 },
  large: { radius: 30, progressValue: 1 },
};

/**
 * A single bubble in the Bubble Pop mini-game.
 * Floats upward with sine-wave horizontal drift.
 * Managed by BubblePool for zero-GC gameplay.
 */
export class Bubble extends Container {
  public active = false;
  public progressValue = 1;
  public floatSpeed = 1.2;

  /** Base X for sine-wave wobble (set on activate). */
  public baseX = 0;
  /** Phase offset so bubbles don't all wobble in sync. */
  public wobblePhase = 0;
  /** Horizontal wobble amplitude in pixels. */
  public wobbleAmplitude = 20;

  private gfx: Graphics;

  constructor() {
    super();
    this.gfx = new Graphics();
    this.addChild(this.gfx);
    this.visible = false;
    this.eventMode = 'none';
  }

  /** Activate this bubble at the given position with size and speed. */
  activate(size: BubbleSize, x: number, y: number, speed: number): void {
    const cfg = SIZE_CONFIGS[size];
    this.progressValue = cfg.progressValue;
    this.floatSpeed = speed;
    this.baseX = x;
    this.x = x;
    this.y = y;
    this.active = true;
    this.visible = true;
    this.alpha = 1;
    this.scale.set(1);
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleAmplitude = 15 + Math.random() * 15;
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.redraw(cfg.radius);
  }

  /** Per-frame update: float upward, sine-wave horizontal drift. */
  update(delta: number): void {
    if (!this.active) return;
    // Float upward (negative Y)
    this.y -= this.floatSpeed * (delta / 60);
    // Sine-wave horizontal drift
    this.wobblePhase += 0.03 * (delta / 60);
    this.x = this.baseX + Math.sin(this.wobblePhase) * this.wobbleAmplitude;
  }

  /** Deactivate and hide for return to pool. */
  deactivate(): void {
    this.active = false;
    this.visible = false;
    this.eventMode = 'none';
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
  }

  /** Play expand+fade pop animation. */
  playPop(): void {
    this.active = false; // stop updates immediately
    this.eventMode = 'none';
    gsap.to(this.scale, {
      x: 1.5,
      y: 1.5,
      duration: 0.2,
      ease: 'power2.out',
    });
    gsap.to(this, {
      alpha: 0,
      duration: 0.25,
      ease: 'power2.in',
      onComplete: () => this.deactivate(),
    });
  }

  /** Redraw the bubble graphic at the given radius. */
  private redraw(radius: number): void {
    this.gfx.clear();

    // Main bubble body
    this.gfx.circle(0, 0, radius);
    this.gfx.fill({ color: palette.iceBlue, alpha: 0.6 });
    this.gfx.circle(0, 0, radius);
    this.gfx.stroke({ color: palette.iceBlue, width: 2, alpha: 0.8 });

    // Highlight ellipse (specular reflection)
    this.gfx.ellipse(-radius * 0.25, -radius * 0.3, radius * 0.35, radius * 0.2);
    this.gfx.fill({ color: palette.snowHighlight, alpha: 0.7 });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}
