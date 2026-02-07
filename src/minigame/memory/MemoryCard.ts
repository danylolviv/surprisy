import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/**
 * A single card in the Memory Match mini-game.
 * Has a decorative snowflake back and a winter-themed icon front.
 * Supports flip animation via GSAP scaleX.
 */
export class MemoryCard extends Container {
  public readonly iconId: number;
  public isFlipped = false;
  public isMatched = false;
  public isAnimating = false;

  private readonly backFace: Graphics;
  private readonly frontFace: Graphics;
  private readonly cardWidth: number;
  private readonly cardHeight: number;

  constructor(iconId: number, cardWidth: number, cardHeight: number) {
    super();
    this.iconId = iconId;
    this.cardWidth = cardWidth;
    this.cardHeight = cardHeight;

    // Build faces
    this.backFace = this.buildBackFace();
    this.frontFace = this.buildFrontFace();

    // Initially show back, hide front
    this.frontFace.visible = false;
    this.addChild(this.backFace);
    this.addChild(this.frontFace);

    // Make interactive
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', () => {
      if (!this.isFlipped && !this.isMatched && !this.isAnimating) {
        this.emit('card-tap', this);
      }
    });
  }

  /** Build the card back: cool-toned rounded rect with decorative snowflake. */
  private buildBackFace(): Graphics {
    const g = new Graphics();
    const w = this.cardWidth;
    const h = this.cardHeight;
    const r = Math.min(w, h) * 0.1;

    // Card background
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.fill(palette.buildingCool);
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.stroke({ color: palette.snowShadow, width: 2 });

    // Decorative snowflake pattern (centered)
    this.drawSnowflakeDecoration(g, 0, 0, Math.min(w, h) * 0.3);

    return g;
  }

  /** Draw a 6-pointed decorative snowflake on the card back. */
  private drawSnowflakeDecoration(g: Graphics, cx: number, cy: number, size: number): void {
    const color = palette.snowShadow;
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const ex = cx + Math.cos(angle) * size;
      const ey = cy + Math.sin(angle) * size;
      g.moveTo(cx, cy);
      g.lineTo(ex, ey);

      // Small branches at 60% length
      const bx = cx + Math.cos(angle) * size * 0.6;
      const by = cy + Math.sin(angle) * size * 0.6;
      const branchLen = size * 0.25;
      for (const dir of [-1, 1]) {
        const ba = angle + dir * (Math.PI / 4);
        g.moveTo(bx, by);
        g.lineTo(bx + Math.cos(ba) * branchLen, by + Math.sin(ba) * branchLen);
      }
    }
    g.stroke({ color, width: 1.5, alpha: 0.5 });
  }

  /** Build the card front: white rounded rect with winter icon. */
  private buildFrontFace(): Graphics {
    const g = new Graphics();
    const w = this.cardWidth;
    const h = this.cardHeight;
    const r = Math.min(w, h) * 0.1;

    // Card background
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.fill(palette.snowWhite);
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.stroke({ color: palette.snowShadow, width: 2 });

    // Draw the winter icon
    const iconSize = Math.min(w, h) * 0.3;
    this.drawWinterIcon(g, this.iconId, 0, 0, iconSize);

    return g;
  }

  /** Draw one of 6 winter-themed icons. */
  private drawWinterIcon(g: Graphics, id: number, cx: number, cy: number, size: number): void {
    switch (id) {
      case 0: this.drawIconSnowflake(g, cx, cy, size); break;
      case 1: this.drawIconMittens(g, cx, cy, size); break;
      case 2: this.drawIconHotCocoa(g, cx, cy, size); break;
      case 3: this.drawIconStar(g, cx, cy, size); break;
      case 4: this.drawIconHeart(g, cx, cy, size); break;
      case 5: this.drawIconPineTree(g, cx, cy, size); break;
    }
  }

  /** Icon 0: 6-pointed snowflake in ice blue. */
  private drawIconSnowflake(g: Graphics, cx: number, cy: number, size: number): void {
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const ex = cx + Math.cos(angle) * size;
      const ey = cy + Math.sin(angle) * size;
      g.moveTo(cx, cy);
      g.lineTo(ex, ey);

      // Diamond tips
      const tipLen = size * 0.2;
      for (const dir of [-1, 1]) {
        const ta = angle + dir * (Math.PI / 6);
        g.moveTo(ex, ey);
        g.lineTo(ex - Math.cos(ta) * tipLen, ey - Math.sin(ta) * tipLen);
      }
    }
    g.stroke({ color: palette.iceBlue, width: 2.5 });
  }

  /** Icon 1: Pair of mittens in warm red. */
  private drawIconMittens(g: Graphics, cx: number, cy: number, size: number): void {
    for (const dir of [-1, 1]) {
      const mx = cx + dir * size * 0.45;
      // Mitten body (rounded rect)
      g.roundRect(mx - size * 0.3, cy - size * 0.5, size * 0.6, size * 0.9, size * 0.2);
      g.fill(palette.roofWarm);
      // Thumb
      const thumbX = mx + dir * size * 0.25;
      g.circle(thumbX, cy - size * 0.05, size * 0.15);
      g.fill(palette.roofWarm);
      // Cuff
      g.roundRect(mx - size * 0.32, cy + size * 0.3, size * 0.64, size * 0.2, size * 0.08);
      g.fill(palette.snowShadow);
    }
  }

  /** Icon 2: Hot cocoa mug with steam. */
  private drawIconHotCocoa(g: Graphics, cx: number, cy: number, size: number): void {
    // Mug body
    g.roundRect(cx - size * 0.5, cy - size * 0.3, size, size * 0.8, size * 0.1);
    g.fill(palette.trunk);
    // Liquid surface
    g.roundRect(cx - size * 0.4, cy - size * 0.2, size * 0.8, size * 0.3, size * 0.05);
    g.fill(palette.buildingWarm);
    // Handle
    g.moveTo(cx + size * 0.5, cy - size * 0.1);
    g.bezierCurveTo(
      cx + size * 0.8, cy - size * 0.1,
      cx + size * 0.8, cy + size * 0.3,
      cx + size * 0.5, cy + size * 0.3,
    );
    g.stroke({ color: palette.trunk, width: 3 });
    // Steam wisps
    for (let i = -1; i <= 1; i++) {
      const sx = cx + i * size * 0.2;
      g.moveTo(sx, cy - size * 0.35);
      g.bezierCurveTo(
        sx + size * 0.1, cy - size * 0.55,
        sx - size * 0.1, cy - size * 0.7,
        sx, cy - size * 0.85,
      );
    }
    g.stroke({ color: palette.snowShadow, width: 1.5, alpha: 0.6 });
  }

  /** Icon 3: 5-pointed star in golden glow. */
  private drawIconStar(g: Graphics, cx: number, cy: number, size: number): void {
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? size : size * 0.4;
      points.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i].x, points[i].y);
    }
    g.closePath();
    g.fill(palette.windowGlow);
    g.stroke({ color: palette.lampGlow, width: 1.5 });
  }

  /** Icon 4: Heart shape in warm red. */
  private drawIconHeart(g: Graphics, cx: number, cy: number, size: number): void {
    const r = size * 0.45;
    // Two overlapping circles for top bumps
    g.circle(cx - r * 0.52, cy - r * 0.2, r * 0.55);
    g.circle(cx + r * 0.52, cy - r * 0.2, r * 0.55);
    g.fill(palette.roofWarm);
    // Triangle for bottom point
    g.moveTo(cx - size * 0.72, cy);
    g.lineTo(cx, cy + size * 0.8);
    g.lineTo(cx + size * 0.72, cy);
    g.closePath();
    g.fill(palette.roofWarm);
  }

  /** Icon 5: Pine tree with 3 stacked triangles. */
  private drawIconPineTree(g: Graphics, cx: number, cy: number, size: number): void {
    const tiers = [
      { top: -size * 0.9, base: -size * 0.3, halfW: size * 0.35 },
      { top: -size * 0.5, base: size * 0.15, halfW: size * 0.5 },
      { top: -size * 0.1, base: size * 0.6, halfW: size * 0.65 },
    ];
    for (const t of tiers) {
      g.moveTo(cx, cy + t.top);
      g.lineTo(cx - t.halfW, cy + t.base);
      g.lineTo(cx + t.halfW, cy + t.base);
      g.closePath();
      g.fill(palette.treeMid);
    }
    // Trunk
    g.rect(cx - size * 0.1, cy + size * 0.6, size * 0.2, size * 0.25);
    g.fill(palette.trunk);
  }

  /** Animate card flip to front (reveal icon). */
  public flipToFront(): Promise<void> {
    if (this.isFlipped || this.isAnimating) return Promise.resolve();
    this.isAnimating = true;
    this.isFlipped = true;

    return new Promise<void>((resolve) => {
      gsap.to(this.scale, {
        x: 0,
        duration: 0.15,
        ease: 'power1.in',
        onComplete: () => {
          this.backFace.visible = false;
          this.frontFace.visible = true;
          gsap.to(this.scale, {
            x: 1,
            duration: 0.15,
            ease: 'power1.out',
            onComplete: () => {
              this.isAnimating = false;
              resolve();
            },
          });
        },
      });
    });
  }

  /** Animate card flip back to hidden. */
  public flipToBack(): Promise<void> {
    if (!this.isFlipped || this.isAnimating) return Promise.resolve();
    this.isAnimating = true;
    this.isFlipped = false;

    return new Promise<void>((resolve) => {
      gsap.to(this.scale, {
        x: 0,
        duration: 0.15,
        ease: 'power1.in',
        onComplete: () => {
          this.frontFace.visible = true;
          this.backFace.visible = true;
          this.frontFace.visible = false;
          gsap.to(this.scale, {
            x: 1,
            duration: 0.15,
            ease: 'power1.out',
            onComplete: () => {
              this.isAnimating = false;
              resolve();
            },
          });
        },
      });
    });
  }

  /** Mark card as matched with a subtle visual cue. */
  public setMatched(): void {
    this.isMatched = true;
    this.eventMode = 'none';
    this.alpha = 0.85;
  }

  override destroy(): void {
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}
