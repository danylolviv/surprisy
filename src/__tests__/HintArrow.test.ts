import { describe, it, expect } from 'vitest';
import {
  evaluateHintTimer,
  type HintTimerState,
  type HintTimerResult,
} from '../ui/HintArrow';

const THRESHOLD = 20; // 20 seconds, matching HINT_DELAY_SECONDS

/** Helper: simulate N seconds of updates at 60fps (delta=60 per call). */
function simulate(
  state: HintTimerState,
  seconds: number,
  characterX: number,
  nearestCheckpointX: number,
  isMoving: boolean,
  isShowing = false,
) {
  let current = { ...state };
  let lastResult: HintTimerResult = {
    elapsed: current.elapsed,
    prevCharX: current.prevCharX,
    shouldShow: false,
    shouldHide: false,
    direction: 'right',
  };

  for (let i = 0; i < seconds; i++) {
    lastResult = evaluateHintTimer(
      current,
      60, // delta=60 means 1 second
      characterX,
      nearestCheckpointX,
      isMoving,
      isShowing,
      THRESHOLD,
    );
    current = { elapsed: lastResult.elapsed, prevCharX: lastResult.prevCharX };
    // If it triggered show, mark isShowing for subsequent frames
    if (lastResult.shouldShow) {
      isShowing = true;
    }
    if (lastResult.shouldHide) {
      isShowing = false;
    }
  }

  return { state: current, result: lastResult, isShowing };
}

describe('HintArrow timer logic', () => {
  it('timer accumulates when character is idle', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 100 };
    const { result } = simulate(initial, 20, 100, 5000, false);

    expect(result.shouldShow).toBe(true);
    expect(result.direction).toBe('right');
  });

  it('timer does not trigger before threshold', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 100 };
    const { result } = simulate(initial, 19, 100, 5000, false);

    expect(result.shouldShow).toBe(false);
    expect(result.elapsed).toBe(19);
  });

  it('timer resets when character walks toward checkpoint', () => {
    // Accumulate 15 seconds idle
    const initial: HintTimerState = { elapsed: 0, prevCharX: 100 };
    const after15 = simulate(initial, 15, 100, 5000, false);
    expect(after15.state.elapsed).toBe(15);

    // Now move toward checkpoint (checkpoint at 5000, moving right from 100 to 200)
    const moveResult = evaluateHintTimer(
      after15.state,
      60,
      200, // moved right (toward checkpoint at 5000)
      5000,
      true,
      false,
      THRESHOLD,
    );

    // Timer should reset
    expect(moveResult.elapsed).toBe(0);
    expect(moveResult.shouldShow).toBe(false);

    // After only 5 more idle seconds, should NOT show (need 20 total)
    const state5: HintTimerState = { elapsed: moveResult.elapsed, prevCharX: moveResult.prevCharX };
    const after5 = simulate(state5, 5, 200, 5000, false);
    expect(after5.result.shouldShow).toBe(false);
    expect(after5.state.elapsed).toBe(5);
  });

  it('timer accumulates when moving away from checkpoint', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 200 };

    // Moving left (away from checkpoint at 5000)
    const result = evaluateHintTimer(
      initial,
      60,
      100, // moved left, away from checkpoint at 5000
      5000,
      true,
      false,
      THRESHOLD,
    );

    expect(result.elapsed).toBe(1);
    expect(result.shouldShow).toBe(false);
  });

  it('resetTimer clears accumulated time', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 100 };
    // Accumulate 18 seconds
    const after18 = simulate(initial, 18, 100, 5000, false);
    expect(after18.state.elapsed).toBe(18);

    // Reset timer (simulated by zeroing elapsed)
    const resetState: HintTimerState = { elapsed: 0, prevCharX: after18.state.prevCharX };

    // Need 20 more seconds before arrow shows
    const after19 = simulate(resetState, 19, 100, 5000, false);
    expect(after19.result.shouldShow).toBe(false);

    const after20 = simulate(resetState, 20, 100, 5000, false);
    expect(after20.result.shouldShow).toBe(true);
  });

  it('direction is left when checkpoint is to the left', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 5000 };
    const { result } = simulate(initial, 20, 5000, 100, false);

    expect(result.shouldShow).toBe(true);
    expect(result.direction).toBe('left');
  });

  it('shouldHide is true when moving toward checkpoint while showing', () => {
    const state: HintTimerState = { elapsed: 25, prevCharX: 100 };
    const result = evaluateHintTimer(
      state,
      60,
      200, // moved toward checkpoint
      5000,
      true,
      true, // isShowing
      THRESHOLD,
    );

    expect(result.shouldHide).toBe(true);
    expect(result.elapsed).toBe(0);
  });

  it('does not re-trigger shouldShow if already showing', () => {
    const initial: HintTimerState = { elapsed: 0, prevCharX: 100 };
    // Accumulate past threshold
    const after25 = simulate(initial, 25, 100, 5000, false);
    // It triggered on second 20, now isShowing is true
    expect(after25.isShowing).toBe(true);

    // Further updates should not re-trigger shouldShow
    const result = evaluateHintTimer(
      after25.state,
      60,
      100,
      5000,
      false,
      true, // already showing
      THRESHOLD,
    );

    expect(result.shouldShow).toBe(false);
    expect(result.shouldHide).toBe(false);
  });
});
