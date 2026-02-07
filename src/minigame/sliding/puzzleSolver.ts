/**
 * Pure utility functions for the 3x3 sliding puzzle.
 * No PixiJS imports -- this module is framework-agnostic.
 *
 * Grid layout (3 rows x 3 cols):
 *   index: [0, 1, 2, 3, 4, 5, 6, 7, 8]
 *   goal:  [1, 2, 3, 4, 5, 6, 7, 8, 0]   (0 = empty space at bottom-right)
 */

const COLS = 3;
const ROWS = 3;
const GOAL = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const GOAL_KEY = GOAL.join(',');

/**
 * Check whether a 3x3 sliding puzzle state is solvable.
 *
 * For an odd-width grid: solvable iff the number of inversions is even.
 */
export function isSolvable(tiles: number[]): boolean {
  const filtered = tiles.filter((t) => t !== 0);
  let inversions = 0;
  for (let i = 0; i < filtered.length; i++) {
    for (let j = i + 1; j < filtered.length; j++) {
      if (filtered[i] > filtered[j]) inversions++;
    }
  }
  return inversions % 2 === 0;
}

/**
 * BFS solver: find the shortest sequence of tile indices to move.
 *
 * The returned array contains the grid index of the tile to slide
 * at each step.
 *
 * Returns empty array if already solved, or null if unsolvable.
 */
export function solveBFS(state: number[]): number[] | null {
  const startKey = state.join(',');
  if (startKey === GOAL_KEY) return [];

  const queue: { state: number[]; moves: number[] }[] = [
    { state: [...state], moves: [] },
  ];
  const visited = new Set<string>();
  visited.add(startKey);

  while (queue.length > 0) {
    const { state: current, moves } = queue.shift()!;
    const blank = current.indexOf(0);
    const row = Math.floor(blank / COLS);
    const col = blank % COLS;

    const neighbors: number[] = [];
    if (row > 0) neighbors.push(blank - COLS);
    if (row < ROWS - 1) neighbors.push(blank + COLS);
    if (col > 0) neighbors.push(blank - 1);
    if (col < COLS - 1) neighbors.push(blank + 1);

    for (const ni of neighbors) {
      const next = [...current];
      [next[blank], next[ni]] = [next[ni], next[blank]];
      const key = next.join(',');
      if (key === GOAL_KEY) return [...moves, ni];
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ state: next, moves: [...moves, ni] });
      }
    }
  }

  return null;
}

/**
 * Generate a random solvable permutation for the 3x3 puzzle.
 * Uses Fisher-Yates shuffle, then fixes parity if needed.
 * Ensures the result differs from the goal state.
 */
export function shufflePuzzle(): number[] {
  const tiles = [...GOAL];

  // Fisher-Yates shuffle
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  // Fix solvability by swapping two non-blank tiles
  if (!isSolvable(tiles)) {
    const nonBlank = tiles
      .map((v, idx) => ({ v, idx }))
      .filter((e) => e.v !== 0);
    const a = nonBlank[0].idx;
    const b = nonBlank[1].idx;
    [tiles[a], tiles[b]] = [tiles[b], tiles[a]];
  }

  // Ensure it's not already solved
  if (tiles.join(',') === GOAL_KEY) {
    const nonBlank = tiles
      .map((v, idx) => ({ v, idx }))
      .filter((e) => e.v !== 0);
    const a = nonBlank[0].idx;
    const b = nonBlank[1].idx;
    [tiles[a], tiles[b]] = [tiles[b], tiles[a]];
    if (!isSolvable(tiles)) {
      const c = nonBlank[2].idx;
      const d = nonBlank[3].idx;
      [tiles[c], tiles[d]] = [tiles[d], tiles[c]];
    }
  }

  return tiles;
}
