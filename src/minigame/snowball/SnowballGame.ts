import { Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { MiniGameBase } from '../MiniGameBase';
import { ItemPool } from './ItemPool';
import { Basket } from './Basket';
import { FallingItemType } from './FallingItem';
import { palette } from '../../world/palette';

/** Number of items the player must catch to win. */
const ITEMS_TO_WIN = 20;
/** Size of the object pool (max simultaneous items). */
const POOL_SIZE = 15;
/** Starting fall speed (pixels per frame at 60fps). */
const INITIAL_FALL_SPEED = 1.5;
/** Maximum fall speed at full difficulty ramp. */
const MAX_FALL_SPEED = 2.5;
/** Starting spawn interval (frames between spawns). */
const INITIAL_SPAWN_INTERVAL = 50;
/** Minimum spawn interval at full difficulty ramp. */
const MIN_SPAWN_INTERVAL = 30;

/** Available item types for random selection. */
const ITEM_TYPES: FallingItemType[] = ['snowball', 'snowflake', 'star', 'candycane'];

/**
 * Snowball Catch mini-game for the Aarhus checkpoint.
 * Winter items fall from above; drag a basket to catch them.
 * No fail state -- missed items harmlessly splat.
 * Catches 20 items to fill the progress meter and win.
 */
export class SnowballGame extends MiniGameBase {
  private pool!: ItemPool;
  private basket!: Basket;
  private meterBg!: Graphics;
  private meterFill!: Graphics;
  private groundLine!: Graphics;
  private scoreText!: Text;

  private screenW = 0;
  private screenH = 0;
  private caught = 0;
  private spawnTimer = 0;
  private completed = false;

  setup(screenWidth: number, screenHeight: number): void {
    this.screenW = screenWidth;
    this.screenH = screenHeight;
    this.caught = 0;
    this.spawnTimer = 0;
    this.completed = false;

    // Ground line (visual reference for miss zone)
    this.groundLine = new Graphics();
    this.groundLine.moveTo(0, screenHeight - 30);
    this.groundLine.lineTo(screenWidth, screenHeight - 30);
    this.groundLine.stroke({ color: palette.snowShadow, width: 1, alpha: 0.4 });
    this.addChild(this.groundLine);

    // Object pool
    this.pool = new ItemPool(POOL_SIZE, this);

    // Basket
    this.basket = new Basket();
    this.basket.init(screenWidth, screenHeight);
    this.addChild(this.basket);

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
    return 'Catch the falling goodies!';
  }

  onUpdate(delta: number): void {
    if (this.completed) return;

    // Difficulty ramp: lerp based on progress
    const progress = this.caught / ITEMS_TO_WIN;
    const currentFallSpeed = INITIAL_FALL_SPEED + (MAX_FALL_SPEED - INITIAL_FALL_SPEED) * progress;
    const currentSpawnInterval = INITIAL_SPAWN_INTERVAL + (MIN_SPAWN_INTERVAL - INITIAL_SPAWN_INTERVAL) * progress;

    // Spawn logic
    this.spawnTimer += delta;
    if (this.spawnTimer >= currentSpawnInterval) {
      this.spawnTimer -= currentSpawnInterval;
      this.spawnItem(currentFallSpeed);
    }

    // Update active items
    const bounds = this.basket.getOpeningBounds();
    const missY = this.screenH - 20;

    for (const item of this.pool.getActive()) {
      item.update(delta);

      // Collision: item center inside basket opening
      if (
        item.y >= bounds.top &&
        item.y <= bounds.top + 30 &&
        item.x >= bounds.left &&
        item.x <= bounds.right
      ) {
        this.onCatch(item.x, bounds.top);
        this.pool.release(item);
        continue;
      }

      // Miss: fell past ground
      if (item.y >= missY) {
        item.playSplat();
      }
    }
  }

  onResize(width: number, height: number): void {
    this.screenW = width;
    this.screenH = height;
    this.basket.setScreenWidth(width);
  }

  // -- Internal ---------------------------------------------------------

  /** Spawn a random item at a random x near the top. */
  private spawnItem(fallSpeed: number): void {
    const type = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    const margin = 40;
    const x = margin + Math.random() * (this.screenW - margin * 2);
    this.pool.acquire(type, x, -20, fallSpeed);
  }

  /** Handle catching an item: increment score, update meter, show +1 text. */
  private onCatch(itemX: number, itemY: number): void {
    this.caught++;
    this.updateMeter();
    this.showPlusOne(itemX, itemY);

    if (this.caught >= ITEMS_TO_WIN) {
      this.completed = true;
      // Brief celebration delay before completing
      gsap.delayedCall(0.6, () => this.complete());
    }
  }

  /** Animate the progress meter fill height. */
  private updateMeter(): void {
    const meterH = this.screenH * 0.4;
    const meterW = 14;
    const fillH = (this.caught / ITEMS_TO_WIN) * meterH;

    this.meterFill.clear();
    if (fillH > 0) {
      this.meterFill.roundRect(-meterW / 2, -fillH, meterW, fillH, 3);
      this.meterFill.fill(palette.windowGlow);
    }

    this.scoreText.text = `${this.caught}`;

    // Pulse the meter on fill
    if (this.caught > 0) {
      gsap.fromTo(
        this.meterFill.scale,
        { x: 1.2, y: 1.05 },
        { x: 1, y: 1, duration: 0.2, ease: 'power2.out' },
      );
    }
  }

  /** Show a floating "+1" text at the catch position. */
  private showPlusOne(x: number, y: number): void {
    const txt = new Text({
      text: '+1',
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
