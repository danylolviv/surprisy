import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';

const WHITE_COLORS = [0xffffff, 0xfff0f5, 0xfff5ee];
const PURPLE_COLORS = [0xc080d0, 0x9a60b0, 0xb070c0];
const CENTER_COLOR = 0xffe0f0;

/**
 * Procedural peony renderer using PixiJS Graphics bezier curves.
 * Each peony consists of 8-12 overlapping petals and a center cluster,
 * with an elastic bloom animation.
 */
export class PeonyRenderer extends Container {
  private peonyGraphics: Graphics[] = [];
  private tweens: gsap.core.Tween[] = [];

  constructor() {
    super();
  }

  /**
   * Spawn a peony at the given position with bloom animation.
   * @param x - Center X position on the card
   * @param y - Center Y position on the card
   * @param radius - Base radius (15-35 range for variety)
   * @param colorType - 'white' | 'purple' for palette selection
   */
  bloom(x: number, y: number, radius: number, colorType: 'white' | 'purple'): void {
    const g = new Graphics();
    const colors = colorType === 'white' ? WHITE_COLORS : PURPLE_COLORS;
    const petalCount = 8 + Math.floor(Math.random() * 5); // 8-12

    // Draw petals radially with bezier curves
    for (let i = 0; i < petalCount; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const alpha = 0.6 + Math.random() * 0.3;

      const angle = (i / petalCount) * Math.PI * 2 + Math.random() * 0.3;
      const petalLen = radius * (0.7 + Math.random() * 0.3);
      const petalWidth = radius * 0.35;

      const tipX = x + Math.cos(angle) * petalLen;
      const tipY = y + Math.sin(angle) * petalLen;
      const perpX = -Math.sin(angle) * petalWidth;
      const perpY = Math.cos(angle) * petalWidth;

      g.moveTo(x, y);
      g.bezierCurveTo(
        x + perpX, y + perpY,
        tipX + perpX * 0.3, tipY + perpY * 0.3,
        tipX, tipY,
      );
      g.bezierCurveTo(
        tipX - perpX * 0.3, tipY - perpY * 0.3,
        x - perpX, y - perpY,
        x, y,
      );
      g.fill({ color, alpha });
    }

    // Draw center cluster: 4-6 small circles
    const centerCount = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < centerCount; i++) {
      const cr = 1.5 + Math.random() * 1.5;
      const offsetR = Math.random() * radius * 0.25;
      const offsetAngle = Math.random() * Math.PI * 2;
      const cx = x + Math.cos(offsetAngle) * offsetR;
      const cy = y + Math.sin(offsetAngle) * offsetR;
      g.circle(cx, cy, cr);
      g.fill({ color: CENTER_COLOR, alpha: 0.8 });
    }

    // Initial state: invisible
    g.scale.set(0);
    g.rotation = (Math.random() - 0.5) * 0.4;
    this.addChild(g);
    this.peonyGraphics.push(g);

    // Bloom animation: elastic scale-in
    const bloomDuration = 1.2 + Math.random() * 0.6;
    const bloomTween = gsap.to(g, {
      pixi: { scale: 1 },
      duration: bloomDuration,
      ease: 'elastic.out(1, 0.6)',
    });
    this.tweens.push(bloomTween);

    // Gentle sway rotation
    const swayDirection = Math.random() > 0.5 ? 0.1 : -0.1;
    const swayTween = gsap.to(g, {
      rotation: g.rotation + swayDirection,
      duration: 3,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });
    this.tweens.push(swayTween);
  }

  override destroy(): void {
    // Kill all stored tweens
    for (const g of this.peonyGraphics) {
      gsap.killTweensOf(g);
    }
    for (const tween of this.tweens) {
      tween.kill();
    }
    this.tweens = [];
    this.peonyGraphics = [];

    super.destroy({ children: true });
  }
}
