import { Container } from 'pixi.js';
import { Bubble, BubbleSize } from './Bubble';

/**
 * Object pool for Bubbles.
 * Pre-creates a fixed number of bubbles. acquire() reuses deactivated bubbles
 * instead of allocating new ones to reduce GC pressure during gameplay.
 */
export class BubblePool {
  private items: Bubble[] = [];

  constructor(poolSize: number, parent: Container) {
    for (let i = 0; i < poolSize; i++) {
      const bubble = new Bubble();
      parent.addChild(bubble);
      this.items.push(bubble);
    }
  }

  /** Find the first inactive bubble, activate it, and return it. Returns null if pool exhausted. */
  acquire(size: BubbleSize, x: number, y: number, speed: number): Bubble | null {
    for (const bubble of this.items) {
      if (!bubble.active && !bubble.visible) {
        bubble.activate(size, x, y, speed);
        return bubble;
      }
    }
    return null;
  }

  /** Deactivate a bubble, returning it to the pool. */
  release(bubble: Bubble): void {
    bubble.deactivate();
  }

  /** Return all currently active bubbles. */
  getActive(): Bubble[] {
    return this.items.filter((b) => b.active);
  }

  /** Destroy all pooled bubbles. */
  destroy(): void {
    for (const bubble of this.items) {
      bubble.destroy();
    }
    this.items.length = 0;
  }
}
