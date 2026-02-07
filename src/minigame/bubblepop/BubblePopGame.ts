import { Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { BubblePool } from './BubblePool';
import { BubbleSize } from './Bubble';
import { palette } from '../../world/palette';

/** Size of the object pool (max simultaneous bubbles). */
const POOL_SIZE = 20;
/** Total progress points needed to win. */
const TARGET_PROGRESS = 35;
/** Frames between spawns. */
const SPAWN_INTERVAL = 45;
/** Base float speed (pixels per frame at 60fps). */
const BASE_FLOAT_SPEED = 1.2;

/**
 * Weighted size distribution for spawning:
 * 40% large (1pt), 35% medium (2pts), 25% small (3pts).
 */
function pickBubbleSize(): BubbleSize {
  const r = Math.random();
  if (r < 0.4) return 'large';
  if (r < 0.75) return 'medium';
  return 'small';
}

/**
 * Bubble Pop mini-game for the Esbjerg checkpoint.
 * Bubbles continuously float up from the bottom; tap to pop them.
 * Smaller bubbles award more progress. No penalty for misses.
 * Fill the progress meter (~35 points) to win.
 */
export class BubblePopGame extends MiniGameBase {
  private pool!: BubblePool;
  private meterBg!: Graphics;
  private meterFill!: Graphics;
  private scoreText!: Text;

  private screenW = 0;
  private screenH = 0;
  private progress = 0;
  private spawnTimer = 0;
  private completed = false;

  setup(screenWidth: number, screenHeight: number): void {
    this.screenW = screenWidth;
    this.screenH = screenHeight;
    this.progress = 0;
    this.spawnTimer = 0;
    this.completed = false;

    // Object pool
    this.pool = new BubblePool(POOL_SIZE, this);

    // Progress meter (right side)
    const meterX = screenWidth - 30;
    const meterTop = 60;
    const meterH = screenHeight * 0.4;
    const meterW = 14;

    this.meterBg = new Graphics();
    this.meterBg.roundRect(meterX - meterW / 2, meterTop, meterW, meterH, 4);
    this.meterBg.fill({ color: palette.textShadow, alpha: 0.4 });
    this.meterBg.stroke({ color: palette.snowShadow, width: 1 });
    this.addChild(this.meterBg);

    this.meterFill = new Graphics();
    this.meterFill.x = meterX;
    this.meterFill.y = meterTop + meterH;
    this.addChild(this.meterFill);

    // Score text above meter
    this.scoreText = new Text({
      text: '0',
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 16,
        fill: palette.textLight,
        align: 'center',
      },
    });
    this.scoreText.anchor.set(0.5);
    this.scoreText.x = meterX;
    this.scoreText.y = meterTop - 16;
    this.addChild(this.scoreText);

    this.updateMeter();
  }

  getInstructionText(): string {
    return 'Pop the bubbles!';
  }

  onUpdate(delta: number): void {
    if (this.completed) return;

    // Spawn logic
    this.spawnTimer += delta;
    if (this.spawnTimer >= SPAWN_INTERVAL) {
      this.spawnTimer -= SPAWN_INTERVAL;
      this.spawnBubble();
    }

    // Update active bubbles and release those that float off the top
    for (const bubble of this.pool.getActive()) {
      bubble.update(delta);

      // Off the top of the screen: release harmlessly
      if (bubble.y < -40) {
        this.pool.release(bubble);
      }
    }
  }

  onResize(width: number, height: number): void {
    this.screenW = width;
    this.screenH = height;
  }

  // -- Internal ---------------------------------------------------------------

  /** Spawn a bubble at a random x near the bottom. */
  private spawnBubble(): void {
    const size = pickBubbleSize();
    const margin = 50;
    const x = margin + Math.random() * (this.screenW - margin * 2);
    const y = this.screenH + 20; // start below visible area
    const speed = BASE_FLOAT_SPEED + Math.random() * 0.6;

    const bubble = this.pool.acquire(size, x, y, speed);
    if (bubble) {
      // Wire individual tap handler for this bubble
      bubble.off('pointertap');
      bubble.on('pointertap', () => this.onBubblePop(bubble));
    }
  }

  /** Handle popping a bubble: add progress, animate, check completion. */
  private onBubblePop(bubble: { x: number; y: number; progressValue: number; playPop: () => void; active: boolean }): void {
    if (!bubble.active || this.completed) return;

    const pts = bubble.progressValue;
    const popX = bubble.x;
    const popY = bubble.y;

    bubble.playPop();

    this.progress += pts;
    this.updateMeter();
    this.showPlusN(popX, popY, pts);

    if (this.progress >= TARGET_PROGRESS) {
      this.completed = true;
      gsap.delayedCall(0.6, () => this.complete());
    }
  }

  /** Animate the progress meter fill height. */
  private updateMeter(): void {
    const meterH = this.screenH * 0.4;
    const meterW = 14;
    const fillH = Math.min(this.progress / TARGET_PROGRESS, 1) * meterH;

    this.meterFill.clear();
    if (fillH > 0) {
      this.meterFill.roundRect(-meterW / 2, -fillH, meterW, fillH, 3);
      this.meterFill.fill(palette.windowGlow);
    }

    this.scoreText.text = `${this.progress}`;

    // Pulse the meter on fill
    if (this.progress > 0) {
      gsap.fromTo(
        this.meterFill.scale,
        { x: 1.2, y: 1.05 },
        { x: 1, y: 1, duration: 0.2, ease: 'power2.out' },
      );
    }
  }

  /** Show a floating "+N" text at the pop position. */
  private showPlusN(x: number, y: number, pts: number): void {
    const txt = new Text({
      text: `+${pts}`,
      style: {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: 18,
        fill: palette.windowGlow,
        fontWeight: 'bold',
      },
    });
    txt.anchor.set(0.5);
    txt.x = x;
    txt.y = y;
    this.addChild(txt);

    gsap.to(txt, {
      y: y - 40,
      alpha: 0,
      duration: 0.6,
      ease: 'power2.out',
      onComplete: () => {
        this.removeChild(txt);
        txt.destroy();
      },
    });
  }

  override destroy(): void {
    gsap.killTweensOf(this);
    this.pool.destroy();
    super.destroy();
  }
}
