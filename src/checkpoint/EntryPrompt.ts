import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';

/**
 * Playful floating button that appears near unvisited checkpoints.
 * Evades the first 2 taps with spring animation, then gets "caught"
 * on the 3rd tap, emitting a 'caught' event to trigger checkpoint entry.
 */
export class EntryPrompt extends Container {
  private tapCount = 0;
  private readonly EVADE_COUNT = 1;
  private caught = false;
  private boundsMinX = 0;
  private boundsMaxX = 800;
  private boundsMinY = 40;
  private boundsMaxY = 560;
  private bobbingTween: gsap.core.Tween | null = null;

  constructor() {
    super();

    // Outer ring
    const ring = new Graphics();
    ring.circle(0, 0, 26);
    ring.stroke({ width: 2, color: palette.windowGlow, alpha: 0.4 });
    this.addChild(ring);

    // Glowing circle button
    const circle = new Graphics();
    circle.circle(0, 0, 22);
    circle.fill({ color: palette.windowGlow, alpha: 0.9 });
    this.addChild(circle);

    // "!" hint text in center
    const hint = new Text({
      text: '!',
      style: {
        fontSize: 20,
        fontWeight: 'bold',
        fill: palette.textShadow,
      },
    });
    hint.anchor.set(0.5);
    this.addChild(hint);

    // Interactive
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', this.onTap, this);

    // Subtle idle bobbing
    this.bobbingTween = gsap.to(this, {
      y: `+=4`,
      duration: 1.0,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });
  }

  /** Set world-space viewport bounds for evasion clamping. */
  setViewportBounds(minX: number, minY: number, maxX: number, maxY: number): void {
    this.boundsMinX = minX;
    this.boundsMaxX = maxX;
    this.boundsMinY = minY;
    this.boundsMaxY = maxY;
  }

  private onTap(): void {
    if (this.caught) return;

    this.tapCount++;

    if (this.tapCount <= this.EVADE_COUNT) {
      this.evade();
    } else {
      this.onCaught();
    }
  }

  private evade(): void {
    const angle = Math.random() * Math.PI * 2;
    const distance = 100 + Math.random() * 50;

    let newX = this.x + Math.cos(angle) * distance;
    let newY = this.y + Math.sin(angle) * distance;

    // Clamp to visible viewport bounds with padding
    newX = Math.max(this.boundsMinX + 40, Math.min(this.boundsMaxX - 40, newX));
    newY = Math.max(this.boundsMinY + 40, Math.min(this.boundsMaxY - 40, newY));

    gsap.to(this, {
      x: newX,
      y: newY,
      duration: 0.3,
      ease: 'back.out(2)',
    });
  }

  private onCaught(): void {
    this.caught = true;

    // Kill bobbing
    if (this.bobbingTween) {
      this.bobbingTween.kill();
      this.bobbingTween = null;
    }

    // Catch celebration: scale up then fade out
    const tl = gsap.timeline({
      onComplete: () => {
        this.emit('caught');
      },
    });

    tl.to(this, {
      pixi: { scaleX: 1.3, scaleY: 1.3 },
      duration: 0.15,
      ease: 'power2.out',
    });

    tl.to(this, {
      alpha: 0,
      pixi: { scaleX: 0.6, scaleY: 0.6 },
      duration: 0.25,
      ease: 'power2.in',
    });
  }

  /** Reset state for reuse. */
  reset(): void {
    this.tapCount = 0;
    this.caught = false;
  }

  override destroy(options?: boolean | { children?: boolean }): void {
    gsap.killTweensOf(this);
    super.destroy(typeof options === 'boolean' ? { children: options } : { children: true, ...options });
  }
}
