import { Assets, Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';
import type { ProgressStore } from '../core/ProgressStore';

const FRAME_SIZE = 28;
const GAP = 6;
const TOTAL = 7;

/**
 * HUD showing 7 photo-frame icons in the top-right corner.
 * Empty frames = undiscovered checkpoints.
 * Completed frames show a tiny photo thumbnail with a border.
 */
export class ProgressHUD extends Container {
  private frames: Graphics[] = [];
  private completed: boolean[] = new Array(TOTAL).fill(false);
  /** Container per slot to hold the frame graphic + photo sprite */
  private slots: Container[] = [];

  constructor() {
    super();

    for (let i = 0; i < TOTAL; i++) {
      const slot = new Container();
      slot.x = i * (FRAME_SIZE + GAP);
      slot.y = 0;
      this.addChild(slot);
      this.slots.push(slot);

      const frame = new Graphics();
      this.drawEmptyFrame(frame);
      slot.addChild(frame);
      this.frames.push(frame);
    }
  }

  /** Mark a checkpoint frame as completed with a photo thumbnail. */
  markCompleted(index: number, cityId?: string): void {
    if (index < 0 || index >= TOTAL || this.completed[index]) return;

    this.completed[index] = true;
    const frame = this.frames[index];
    const slot = this.slots[index];

    // Redraw as filled frame (fallback if photo fails to load)
    frame.clear();
    this.drawFilledFrame(frame);

    // Load photo thumbnail
    if (cityId) {
      const photoUrl = `${import.meta.env.BASE_URL}photos/${cityId}.jpg`;
      Assets.load(photoUrl).then((texture) => {
        if (this.destroyed) return;

        const sprite = new Sprite(texture);
        // Scale to fit inside the frame with a small border
        const innerSize = FRAME_SIZE - 4;
        const scaleX = innerSize / texture.width;
        const scaleY = innerSize / texture.height;
        const scale = Math.max(scaleX, scaleY); // cover
        sprite.scale.set(scale);
        sprite.anchor.set(0.5);
        sprite.x = FRAME_SIZE / 2;
        sprite.y = FRAME_SIZE / 2;

        // Mask to rounded rect
        const mask = new Graphics();
        mask.roundRect(2, 2, innerSize, innerSize, 2);
        mask.fill(0xffffff);
        slot.addChild(mask);
        sprite.mask = mask;

        slot.addChild(sprite);

        // Redraw border on top of the photo
        const border = new Graphics();
        border.roundRect(0, 0, FRAME_SIZE, FRAME_SIZE, 3);
        border.stroke({ color: palette.textLight, width: 1.5 });
        slot.addChild(border);
      });
    }

    // Elastic celebration pop
    gsap.fromTo(
      slot,
      { pixi: { scale: 1.4 } },
      { pixi: { scale: 1.0 }, duration: 0.5, ease: 'elastic.out(1, 0.5)' },
    );
  }

  /** Sync HUD state from persistence store (gold fill only, no photo thumbnails). */
  refresh(progressStore: ProgressStore, cityIds: string[]): void {
    for (let i = 0; i < cityIds.length && i < TOTAL; i++) {
      if (progressStore.isCheckpointComplete(cityIds[i])) {
        this.markCompleted(i);
      }
    }
  }

  get completedCount(): number {
    return this.completed.filter(Boolean).length;
  }

  private drawEmptyFrame(g: Graphics): void {
    // Outer border
    g.roundRect(0, 0, FRAME_SIZE, FRAME_SIZE, 3);
    g.stroke({ color: palette.textLight, width: 1.5, alpha: 0.5 });

    // Inner subtle fill
    g.roundRect(3, 3, FRAME_SIZE - 6, FRAME_SIZE - 6, 2);
    g.fill({ color: palette.textLight, alpha: 0.1 });
  }

  private drawFilledFrame(g: Graphics): void {
    // Solid gold fill
    g.roundRect(0, 0, FRAME_SIZE, FRAME_SIZE, 3);
    g.fill({ color: palette.windowGlow, alpha: 0.8 });

    // Border on top
    g.roundRect(0, 0, FRAME_SIZE, FRAME_SIZE, 3);
    g.stroke({ color: palette.textLight, width: 1.5 });
  }
}
