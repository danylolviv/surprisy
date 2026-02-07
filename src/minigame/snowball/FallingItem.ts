import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/** Visual types of falling items in the snowball catch game. */
export type FallingItemType = 'snowball' | 'snowflake' | 'star' | 'candycane';

/**
 * A single falling item in the Snowball Catch mini-game.
 * Drawn procedurally via Graphics. Managed by ItemPool.
 */
export class FallingItem extends Container {
  public itemType: FallingItemType = 'snowball';
  public active = false;
  public fallSpeed = 1.5;

  private gfx: Graphics;

  constructor() {
    super();
    this.gfx = new Graphics();
    this.addChild(this.gfx);
    this.visible = false;
  }

  /** Activate this item at the given position with the given type and speed. */
  activate(type: FallingItemType, x: number, y: number, fallSpeed: number): void {
    this.itemType = type;
    this.fallSpeed = fallSpeed;
    this.x = x;
    this.y = y;
    this.active = true;
    this.visible = true;
    this.alpha = 1;
    this.scale.set(1);
    this.redraw();
  }

  /** Per-frame update: move downward. */
  update(delta: number): void {
    if (!this.active) return;
    this.y += this.fallSpeed * (delta / 60);
  }

  /** Deactivate and hide for return to pool. */
  deactivate(): void {
    this.active = false;
    this.visible = false;
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
  }

  /** Play a squash+fade splat animation, then deactivate. */
  playSplat(): void {
    this.active = false; // stop updates immediately
    gsap.to(this.scale, {
      x: 1.6,
      y: 0.3,
      duration: 0.2,
      ease: 'power2.out',
    });
    gsap.to(this, {
      alpha: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => this.deactivate(),
    });
  }

  /** Redraw the graphic for the current itemType. */
  private redraw(): void {
    this.gfx.clear();

    switch (this.itemType) {
      case 'snowball':
        this.drawSnowball();
        break;
      case 'snowflake':
        this.drawSnowflake();
        break;
      case 'star':
        this.drawStar();
        break;
      case 'candycane':
        this.drawCandycane();
        break;
    }
  }

  /** White circle with subtle shadow stroke. */
  private drawSnowball(): void {
    this.gfx.circle(0, 0, 12);
    this.gfx.fill(palette.snowWhite);
    this.gfx.circle(0, 0, 12);
    this.gfx.stroke({ color: palette.snowShadow, width: 2 });
  }

  /** 6-pointed star shape in icy blue. */
  private drawSnowflake(): void {
    const outerR = 14;
    const innerR = 6;
    const points = 6;

    this.gfx.moveTo(0, -outerR);
    for (let i = 0; i < points; i++) {
      const outerAngle = (Math.PI * 2 * i) / points - Math.PI / 2;
      const innerAngle = outerAngle + Math.PI / points;
      this.gfx.lineTo(
        Math.cos(outerAngle) * outerR,
        Math.sin(outerAngle) * outerR,
      );
      this.gfx.lineTo(
        Math.cos(innerAngle) * innerR,
        Math.sin(innerAngle) * innerR,
      );
    }
    this.gfx.closePath();
    this.gfx.fill(palette.iceBlue);
  }

  /** 5-pointed star in warm window glow color. */
  private drawStar(): void {
    const outerR = 13;
    const innerR = 5;
    const points = 5;

    this.gfx.moveTo(0, -outerR);
    for (let i = 0; i < points; i++) {
      const outerAngle = (Math.PI * 2 * i) / points - Math.PI / 2;
      const innerAngle = outerAngle + Math.PI / points;
      this.gfx.lineTo(
        Math.cos(outerAngle) * outerR,
        Math.sin(outerAngle) * outerR,
      );
      this.gfx.lineTo(
        Math.cos(innerAngle) * innerR,
        Math.sin(innerAngle) * innerR,
      );
    }
    this.gfx.closePath();
    this.gfx.fill(palette.windowGlow);
  }

  /** Candy cane hook shape with red and white stripes. */
  private drawCandycane(): void {
    const red = 0xcc3333;

    // Main stick (vertical)
    this.gfx.roundRect(-3, -6, 6, 24, 2);
    this.gfx.fill(palette.snowWhite);

    // Red stripes on stick
    for (let i = 0; i < 4; i++) {
      const sy = -4 + i * 6;
      this.gfx.rect(-3, sy, 6, 3);
      this.gfx.fill(red);
    }

    // Hook curve at top
    this.gfx.arc(5, -6, 8, Math.PI, 0, false);
    this.gfx.stroke({ color: palette.snowWhite, width: 5 });
    this.gfx.arc(5, -6, 8, Math.PI, 0, false);
    this.gfx.stroke({ color: red, width: 2 });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}
