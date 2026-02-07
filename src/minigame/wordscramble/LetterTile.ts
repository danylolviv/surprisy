import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../../world/palette';

/**
 * A single letter tile for the Word Scramble mini-game.
 * Displays a letter on a rounded rectangle background.
 * Supports highlight state, hint flash, swap animation, and celebration.
 */
export class LetterTile extends Container {
  private readonly bg: Graphics;
  private readonly letterText: Text;
  private readonly tileSize: number;
  private highlighted = false;

  constructor(letter: string, size: number) {
    super();
    this.tileSize = size;

    // Rounded rectangle background
    this.bg = new Graphics();
    this.drawBackground(false);
    this.addChild(this.bg);

    // Centered letter text
    this.letterText = new Text({
      text: letter,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: Math.round(size * 0.55),
        fill: palette.textLight,
        align: 'center',
      },
    });
    this.letterText.anchor.set(0.5);
    this.addChild(this.letterText);

    // Make interactive
    this.eventMode = 'static';
    this.cursor = 'pointer';
  }

  /** Update the displayed letter. */
  setLetter(letter: string): void {
    this.letterText.text = letter;
  }

  /** Toggle golden highlight border (selection state). */
  setHighlighted(on: boolean): void {
    if (this.highlighted === on) return;
    this.highlighted = on;
    this.drawBackground(on);
  }

  /** Draw tile background with optional highlight stroke. */
  private drawBackground(highlight: boolean): void {
    const s = this.tileSize;
    const half = s / 2;
    this.bg.clear();
    this.bg.roundRect(-half, -half, s, s, 8);
    this.bg.fill(palette.buildingCool);
    if (highlight) {
      this.bg.roundRect(-half, -half, s, s, 8);
      this.bg.stroke({ color: palette.windowGlow, width: 3 });
    }
  }

  /** Flash the tile border gold briefly (hint effect). */
  setHintFlash(): void {
    // Pulse highlight on/off twice over 0.8s
    const timeline = gsap.timeline();
    timeline.call(() => this.drawBackground(true));
    timeline.to(this, { duration: 0.2 });
    timeline.call(() => this.drawBackground(false));
    timeline.to(this, { duration: 0.2 });
    timeline.call(() => this.drawBackground(true));
    timeline.to(this, { duration: 0.2 });
    timeline.call(() => this.drawBackground(false));
  }

  /** Animate x position to targetX (swap animation). */
  playSwapTo(targetX: number): void {
    gsap.to(this, {
      x: targetX,
      duration: 0.25,
      ease: 'back.out(1.2)',
    });
  }

  /** Celebration scale pulse. */
  playCelebrate(): void {
    gsap.fromTo(
      this.scale,
      { x: 1, y: 1 },
      { x: 1.2, y: 1.2, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 1 },
    );
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.scale);
    super.destroy({ children: true });
  }
}
