import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { palette } from '../world/palette';
import type { ProgressStore } from '../core/ProgressStore';

const FRAME_SIZE = 28;
const GAP = 6;
const TOTAL = 7;

/**
 * HUD showing 7 photo-frame icons in the top-right corner.
 * Empty frames = undiscovered checkpoints.
 * Filled gold frames = completed checkpoints (with elastic celebration).
 */
export class ProgressHUD extends Container {
  private frames: Graphics[] = [];
  private completed: boolean[] = new Array(TOTAL).fill(false);

  constructor() {
    super();

    for (let i = 0; i < TOTAL; i++) {
      const frame = new Graphics();
      this.drawEmptyFrame(frame);
      frame.x = i * (FRAME_SIZE + GAP);
      frame.y = 0;
      this.addChild(frame);
      this.frames.push(frame);
    }
  }

  /** Mark a checkpoint frame as completed with celebration animation. */
  markCompleted(index: number): void {
    if (index < 0 || index >= TOTAL || this.completed[index]) return;

    this.completed[index] = true;
    const frame = this.frames[index];

    // Redraw as filled frame
    frame.clear();
    this.drawFilledFrame(frame);

    // Elastic celebration pop
    gsap.fromTo(
      frame,
      { pixi: { scale: 1.4 } },
      { pixi: { scale: 1.0 }, duration: 0.5, ease: 'elastic.out(1, 0.5)' },
    );
  }

  /** Sync HUD state from persistence store. */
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
