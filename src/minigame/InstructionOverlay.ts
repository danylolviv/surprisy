import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';

/**
 * Shared instruction text overlay that appears briefly at mini-game start.
 * Fades in, holds for 2.5 seconds, then fades out.
 */
export class InstructionOverlay extends Container {
  private bg: Graphics;
  private textLabel: Text;

  constructor(text: string) {
    super();

    // Instruction label
    this.textLabel = new Text({
      text,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 22,
        fill: palette.textLight,
        align: 'center',
        dropShadow: {
          color: palette.textShadow,
          blur: 4,
          distance: 2,
          angle: Math.PI / 4,
        },
      },
    });
    this.textLabel.anchor.set(0.5);

    // Semi-transparent background pill
    const padX = 20;
    const padY = 10;
    const bgW = this.textLabel.width + padX * 2;
    const bgH = this.textLabel.height + padY * 2;

    this.bg = new Graphics();
    this.bg.roundRect(-bgW / 2, -bgH / 2, bgW, bgH, 12);
    this.bg.fill({ color: palette.textShadow, alpha: 0.5 });

    this.addChild(this.bg);
    this.addChild(this.textLabel);

    this.alpha = 0;
    this.visible = false;
  }

  /** Fade in, hold 2.5s, then fade out. */
  public show(): void {
    this.visible = true;
    gsap.to(this, {
      alpha: 1,
      duration: 0.4,
      ease: 'power2.out',
      onComplete: () => {
        gsap.to(this, {
          alpha: 0,
          duration: 0.5,
          delay: 2.5,
          ease: 'power2.in',
          onComplete: () => {
            this.visible = false;
          },
        });
      },
    });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.textLabel);
    gsap.killTweensOf(this.bg);
    super.destroy({ children: true });
  }
}
