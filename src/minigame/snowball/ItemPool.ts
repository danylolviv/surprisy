import { Container } from 'pixi.js';
import { FallingItem, FallingItemType } from './FallingItem';

/**
 * Object pool for FallingItems.
 * Pre-creates a fixed number of items. acquire() reuses deactivated items
 * instead of allocating new ones to reduce GC pressure during gameplay.
 */
export class ItemPool {
  private items: FallingItem[] = [];

  constructor(poolSize: number, parent: Container) {
    for (let i = 0; i < poolSize; i++) {
      const item = new FallingItem();
      parent.addChild(item);
      this.items.push(item);
    }
  }

  /** Find the first inactive item, activate it, and return it. Returns null if pool exhausted. */
  acquire(type: FallingItemType, x: number, y: number, fallSpeed: number): FallingItem | null {
    for (const item of this.items) {
      if (!item.active && !item.visible) {
        item.activate(type, x, y, fallSpeed);
        return item;
      }
    }
    return null;
  }

  /** Deactivate an item, returning it to the pool. */
  release(item: FallingItem): void {
    item.deactivate();
  }

  /** Return all currently active items. */
  getActive(): FallingItem[] {
    return this.items.filter((i) => i.active);
  }

  /** Destroy all pooled items. */
  destroy(): void {
    for (const item of this.items) {
      item.destroy();
    }
    this.items.length = 0;
  }
}
