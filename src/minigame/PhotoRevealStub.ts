import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';

/**
 * Placeholder photo reveal overlay shown after a mini-game completes.
 * Displays a star icon, "Photo revealed!" text, and "Tap to continue".
 * Tapping anywhere emits 'dismiss' for MiniGameManager to return to world.
 */
export class PhotoRevealStub extends Container {
  private card: Container;

  constructor() {
    super();

    this.card = new Container();
    this.addChild(this.card);

    // Rounded rectangle card
    const cardBg = new Graphics();
    cardBg.roundRect(-100, -100, 200, 200, 16);
    cardBg.fill({ color: palette.windowGlow, alpha: 0.3 });
    cardBg.stroke({ color: palette.textLight, width: 2, alpha: 0.6 });
    this.card.addChild(cardBg);

    // 5-pointed star icon in center
    const star = new Graphics();
    const cx = 0;
    const cy = -20;
    const outerR = 30;
    const innerR = 14;
    const points = 5;
    star.moveTo(
      cx + outerR * Math.sin(0),
      cy - outerR * Math.cos(0),
    );
    for (let i = 1; i <= points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points;
      star.lineTo(
        cx + r * Math.sin(angle),
        cy - r * Math.cos(angle),
      );
    }
    star.closePath();
    star.fill({ color: palette.windowGlow, alpha: 0.9 });
    this.card.addChild(star);

    // "Photo revealed!" text
    const revealText = new Text({
      text: 'Photo revealed!',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 20,
        fill: palette.textLight,
        align: 'center',
      },
    });
    revealText.anchor.set(0.5);
    revealText.y = 40;
    this.card.addChild(revealText);

    // "Tap to continue" text
    const tapText = new Text({
      text: 'Tap to continue',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 14,
        fill: palette.textLight,
        align: 'center',
      },
    });
    tapText.anchor.set(0.5);
    tapText.alpha = 0.7;
    tapText.y = 70;
    this.card.addChild(tapText);

    // Interactive -- full-screen hit area
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = { contains: () => true };
    this.on('pointertap', () => this.emit('dismiss'));

    // Start hidden
    this.alpha = 0;
    this.visible = false;
  }

  /** Animate in with scale + fade. */
  public show(): void {
    this.visible = true;
    this.card.scale.set(0.5);
    gsap.to(this, { alpha: 1, duration: 0.5, ease: 'back.out(1.7)' });
    gsap.to(this.card.scale, { x: 1, y: 1, duration: 0.5, ease: 'back.out(1.7)' });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.card.scale);
    super.destroy({ children: true });
  }
}
