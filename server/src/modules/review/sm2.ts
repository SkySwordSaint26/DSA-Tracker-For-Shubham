/**
 * SM-2 spaced repetition algorithm — pure function, zero imports.
 *
 * Invariant: this file MUST have zero imports. It is the only module that
 * implements the SM-2 algorithm and must remain unit-testable in isolation
 * with no I/O, no framework, no ORM.
 */

export type SM2State = {
  ef: number;
  repetitionCount: number;
  interval: number;
};

/**
 * Calculate the next SM-2 state after a recall rating.
 *
 * @param state  Current SM-2 state of the problem
 * @param rating Recall quality: 1 (blackout) – 5 (perfect)
 * @returns      New SM-2 state to persist
 */
export function calculateSM2(state: SM2State, rating: number): SM2State {
  // EF update applies on every review, pass or fail
  const newEf = Math.max(
    1.3,
    state.ef + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02)),
  );

  if (rating < 3) {
    // Failed recall: reset repetition counter and interval, EF still updated
    return { ef: newEf, repetitionCount: 0, interval: 1 };
  }

  // Passed recall: advance repetition count and compute next interval
  const newRepetitionCount = state.repetitionCount + 1;

  let newInterval: number;
  if (state.repetitionCount === 0) {
    newInterval = 1;
  } else if (state.repetitionCount === 1) {
    newInterval = 6;
  } else {
    // Use the *current* (pre-update) EF for interval scaling, matching SM-2 spec
    newInterval = Math.round(state.interval * state.ef);
  }

  return { ef: newEf, repetitionCount: newRepetitionCount, interval: newInterval };
}
