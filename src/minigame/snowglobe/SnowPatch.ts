import { Graphics } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/**
 * Individual snow patch overlaid on the snow globe play area.
 * Each patch is a white-ish circle with slight random alpha variation.
 * On removal, fades out with a scale-up animation.
 */
export class SnowPatch extends Graphics {
  /** Optional callback invoked after the removal animation completes. */
  public onRemove: (() => void) | null = null;

  constructor(x: number, y: number, radius: number) {
    super();

    // Slight random alpha variation for organic feel
    const alpha = 0.85 + Math.random() * 0.1;

    this.circle(0, 0, radius);
    this.fill({ color: palette.snowWhite, alpha });

    this.x = x;
    this.y = y;
  }

  /** Animate removal: fade out + scale up, then invoke onRemove callback. */
  remove(): void {
    gsap.to(this, {
      alpha: 0,
      duration: 0.25,
      ease: 'power2.out',
    });
    gsap.to(this.scale, {
      x: 1.3,
      y: 1.3,
      duration: 0.25,
      ease: 'power2.out',
      onComplete: () => {
        this.onRemove?.();
      },
    });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}
