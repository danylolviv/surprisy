import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';

interface Snowflake {
  graphic: Graphics;
  speed: number;
  drift: number;
  driftOffset: number;
}

/**
 * Themed loading screen with gentle snowfall, Ukrainian teaser text,
 * and a growing snowflake progress indicator.
 *
 * Built entirely with PixiJS primitives (Graphics + Text) -- no external
 * assets required, so it can display instantly before anything is loaded.
 */
export class LoadingScreen extends Container {
  private snowflakes: Snowflake[] = [];
  private teaserText!: Text;
  private progressIndicator!: Graphics;
  private screenWidth = 800;
  private screenHeight = 600;

  private static readonly SNOWFLAKE_COUNT = 20;
  private static readonly TEXT_Y_RATIO = 0.37;
  private static readonly INDICATOR_Y_RATIO = 0.65;

  // -- AppScreen lifecycle methods --

  prepare(): void {
    this.createSnowflakes();
    this.createTeaserText();
    this.createProgressIndicator();
  }

  async show(): Promise<void> {
    // Fade in entire screen
    this.alpha = 0;
    await gsap.to(this, { alpha: 1, duration: 0.5, ease: 'power2.out' });

    // Then fade in the teaser text
    gsap.to(this.teaserText, { alpha: 1, duration: 1.5, ease: 'power2.out' });

    // Start pulsing the progress indicator
    gsap.to(this.progressIndicator, {
      alpha: 0.8,
      duration: 1.2,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
  }

  async hide(): Promise<void> {
    gsap.killTweensOf(this.teaserText);
    gsap.killTweensOf(this.progressIndicator);
    await gsap.to(this, { alpha: 0, duration: 0.5, ease: 'power2.in' });
  }

  update(delta: number): void {
    for (const flake of this.snowflakes) {
      // Move down
      flake.graphic.y += flake.speed * delta;

      // Horizontal drift via sine wave
      flake.driftOffset += 0.02 * delta;
      flake.graphic.x += Math.sin(flake.driftOffset) * flake.drift * delta;

      // Wrap around when exiting bottom
      if (flake.graphic.y > this.screenHeight + 10) {
        flake.graphic.y = -10;
        flake.graphic.x = Math.random() * this.screenWidth;
      }

      // Wrap horizontal bounds
      if (flake.graphic.x < -10) {
        flake.graphic.x = this.screenWidth + 10;
      } else if (flake.graphic.x > this.screenWidth + 10) {
        flake.graphic.x = -10;
      }
    }
  }

  resize(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;

    // Reposition text
    if (this.teaserText) {
      this.teaserText.x = width / 2;
      this.teaserText.y = height * LoadingScreen.TEXT_Y_RATIO;

      // Responsive font size
      const fontSize = Math.max(20, Math.min(36, width * 0.045));
      this.teaserText.style.fontSize = fontSize;
    }

    // Reposition progress indicator
    if (this.progressIndicator) {
      this.progressIndicator.x = width / 2;
      this.progressIndicator.y = height * LoadingScreen.INDICATOR_Y_RATIO;
    }

    // Redistribute snowflakes within new bounds
    for (const flake of this.snowflakes) {
      if (flake.graphic.x > width) {
        flake.graphic.x = Math.random() * width;
      }
      if (flake.graphic.y > height) {
        flake.graphic.y = Math.random() * height;
      }
    }
  }

  // -- Public API --

  /**
   * Update the progress indicator. Progress is 0-1.
   * Scales the central snowflake from 0.2 to 1.0.
   */
  updateProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    const scale = 0.2 + clamped * 0.8;
    if (this.progressIndicator) {
      this.progressIndicator.scale.set(scale);
    }
  }

  // -- Private construction methods --

  private createSnowflakes(): void {
    for (let i = 0; i < LoadingScreen.SNOWFLAKE_COUNT; i++) {
      const radius = 2 + Math.random() * 4; // 2-6px
      const alpha = 0.3 + Math.random() * 0.5; // 0.3-0.8

      const graphic = new Graphics();
      graphic.circle(0, 0, radius);
      graphic.fill({ color: 0xffffff, alpha });

      // Random starting position across the screen
      graphic.x = Math.random() * this.screenWidth;
      graphic.y = Math.random() * this.screenHeight;

      const flake: Snowflake = {
        graphic,
        speed: 0.3 + Math.random() * 0.9, // 0.3-1.2 px/frame
        drift: 0.2 + Math.random() * 0.4, // horizontal drift strength
        driftOffset: Math.random() * Math.PI * 2, // random phase
      };

      this.snowflakes.push(flake);
      this.addChild(graphic);
    }
  }

  private createTeaserText(): void {
    this.teaserText = new Text({
      text: 'Валентінка радості краплінка',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 32,
        fill: 0xffffff,
        align: 'center',
      },
    });

    this.teaserText.anchor.set(0.5);
    this.teaserText.x = this.screenWidth / 2;
    this.teaserText.y = this.screenHeight * LoadingScreen.TEXT_Y_RATIO;
    this.teaserText.alpha = 0; // starts invisible, fades in during show()

    this.addChild(this.teaserText);
  }

  private createProgressIndicator(): void {
    this.progressIndicator = new Graphics();

    // Draw a 6-pointed star snowflake shape
    this.drawSnowflakeStar(this.progressIndicator, 20);

    this.progressIndicator.x = this.screenWidth / 2;
    this.progressIndicator.y = this.screenHeight * LoadingScreen.INDICATOR_Y_RATIO;
    this.progressIndicator.alpha = 0.4; // pulsing between 0.4-0.8 in show()
    this.progressIndicator.scale.set(0.2); // starts small, grows via updateProgress()

    this.addChild(this.progressIndicator);
  }

  /**
   * Draw a 6-pointed star (snowflake) centered at (0,0).
   * Two overlapping triangles with soft white fill.
   */
  private drawSnowflakeStar(g: Graphics, size: number): void {
    const points = 6;
    const outerR = size;
    const innerR = size * 0.45;

    // Build star polygon vertices
    const vertices: number[] = [];
    for (let i = 0; i < points * 2; i++) {
      const angle = (Math.PI / points) * i - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      vertices.push(Math.cos(angle) * r, Math.sin(angle) * r);
    }

    g.poly(vertices);
    g.fill({ color: 0xffffff, alpha: 0.9 });

    // Add small lines radiating from center for detail
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const x2 = Math.cos(angle) * outerR * 0.85;
      const y2 = Math.sin(angle) * outerR * 0.85;
      g.moveTo(0, 0);
      g.lineTo(x2, y2);
      g.stroke({ color: 0xffffff, alpha: 0.5, width: 1 });
    }
  }
}
