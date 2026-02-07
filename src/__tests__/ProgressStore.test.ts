import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProgressStore } from '../core/ProgressStore';

const STORAGE_KEY = 'surprisy-progress';

beforeEach(() => {
  localStorage.clear();
});

describe('ProgressStore', () => {
  // 1. New store with empty localStorage -> completedCount is 0
  it('starts with completedCount of 0 when localStorage is empty', () => {
    const store = new ProgressStore();
    expect(store.completedCount).toBe(0);
  });

  // 2. completeCheckpoint('cp1') -> isCheckpointComplete('cp1') is true
  it('marks a checkpoint as complete', () => {
    const store = new ProgressStore();
    store.completeCheckpoint('cp1');
    expect(store.isCheckpointComplete('cp1')).toBe(true);
  });

  // 3. completeCheckpoint('cp1') -> completedCount is 1
  it('increments completedCount after completing a checkpoint', () => {
    const store = new ProgressStore();
    store.completeCheckpoint('cp1');
    expect(store.completedCount).toBe(1);
  });

  // 4. Multiple checkpoints -> completedCount reflects all
  it('tracks multiple completed checkpoints', () => {
    const store = new ProgressStore();
    store.completeCheckpoint('cp1');
    store.completeCheckpoint('cp2');
    store.completeCheckpoint('cp3');
    expect(store.completedCount).toBe(3);
  });

  // 5. New store instance loads previously saved state (persistence)
  it('persists state across instances via localStorage', () => {
    const store1 = new ProgressStore();
    store1.completeCheckpoint('cp1');
    store1.completeCheckpoint('cp2');

    const store2 = new ProgressStore();
    expect(store2.isCheckpointComplete('cp1')).toBe(true);
    expect(store2.isCheckpointComplete('cp2')).toBe(true);
    expect(store2.completedCount).toBe(2);
  });

  // 6. Corrupted JSON in localStorage -> falls back to defaults
  it('falls back to defaults when localStorage contains corrupted JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json!!!');
    const store = new ProgressStore();
    expect(store.completedCount).toBe(0);
  });

  // 7. Wrong version number -> resets to defaults
  it('resets to defaults when stored version does not match current version', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 999, checkpoints: { cp1: true } }),
    );
    const store = new ProgressStore();
    expect(store.completedCount).toBe(0);
    expect(store.isCheckpointComplete('cp1')).toBe(false);
  });

  // 8. localStorage.setItem throws -> no crash, operates in-memory
  it('operates in-memory without crashing when localStorage.setItem throws', () => {
    const store = new ProgressStore();

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    expect(() => store.completeCheckpoint('cp1')).not.toThrow();
    expect(store.isCheckpointComplete('cp1')).toBe(true);
    expect(store.completedCount).toBe(1);

    vi.restoreAllMocks();
  });

  // 9. reset() clears all checkpoints
  it('clears all checkpoints on reset', () => {
    const store = new ProgressStore();
    store.completeCheckpoint('cp1');
    store.completeCheckpoint('cp2');
    expect(store.completedCount).toBe(2);

    store.reset();
    expect(store.completedCount).toBe(0);
    expect(store.isCheckpointComplete('cp1')).toBe(false);

    // Verify persistence of reset
    const store2 = new ProgressStore();
    expect(store2.completedCount).toBe(0);
  });

  // 10. allComplete(7) returns false when 3 done, true when 7 done
  it('reports allComplete correctly based on total', () => {
    const store = new ProgressStore();
    for (let i = 1; i <= 3; i++) {
      store.completeCheckpoint(`cp${i}`);
    }
    expect(store.allComplete(7)).toBe(false);

    for (let i = 4; i <= 7; i++) {
      store.completeCheckpoint(`cp${i}`);
    }
    expect(store.allComplete(7)).toBe(true);
  });

  // 11. Completing same checkpoint twice -> completedCount stays 1 (idempotent)
  it('is idempotent -- completing the same checkpoint twice does not double-count', () => {
    const store = new ProgressStore();
    store.completeCheckpoint('cp1');
    store.completeCheckpoint('cp1');
    expect(store.completedCount).toBe(1);
  });
});
