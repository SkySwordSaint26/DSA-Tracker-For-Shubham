import { describe, it, expect } from 'vitest';
import { calculateSM2, type SM2State } from './sm2';

// Default initial state for a brand-new problem
const INITIAL: SM2State = { ef: 2.5, repetitionCount: 0, interval: 0 };

// Precision helper — SM-2 EF values involve floating-point arithmetic
function approx(a: number, b: number, tolerance = 0.0001): boolean {
  return Math.abs(a - b) < tolerance;
}

describe('calculateSM2', () => {
  // ── First-ever review ────────────────────────────────────────────────────────

  it('first review — perfect rating (5): interval=1, rep=1, EF increases', () => {
    const result = calculateSM2(INITIAL, 5);
    expect(result.repetitionCount).toBe(1);
    expect(result.interval).toBe(1);
    // EF = 2.5 + (0.1 - 0*(0.08 + 0*0.02)) = 2.5 + 0.1 = 2.6
    expect(approx(result.ef, 2.6)).toBe(true);
  });

  it('first review — boundary pass rating (3): interval=1, rep=1, EF decreases slightly', () => {
    const result = calculateSM2(INITIAL, 3);
    expect(result.repetitionCount).toBe(1);
    expect(result.interval).toBe(1);
    // EF = 2.5 + (0.1 - 2*(0.08 + 2*0.02)) = 2.5 + (0.1 - 2*0.12) = 2.5 - 0.14 = 2.36
    expect(approx(result.ef, 2.36)).toBe(true);
  });

  it('first review — fail rating (2): rep resets to 0, interval=1, EF decreases', () => {
    const result = calculateSM2(INITIAL, 2);
    expect(result.repetitionCount).toBe(0);
    expect(result.interval).toBe(1);
    // EF = 2.5 + (0.1 - 3*(0.08 + 3*0.02)) = 2.5 + (0.1 - 3*0.14) = 2.5 + (0.1 - 0.42) = 2.18
    expect(approx(result.ef, 2.18)).toBe(true);
  });

  it('first review — blackout rating (1): rep resets to 0, interval=1, EF decreases most', () => {
    const result = calculateSM2(INITIAL, 1);
    expect(result.repetitionCount).toBe(0);
    expect(result.interval).toBe(1);
    // EF = 2.5 + (0.1 - 4*(0.08 + 4*0.02)) = 2.5 + (0.1 - 4*0.16) = 2.5 + (0.1 - 0.64) = 1.96
    expect(approx(result.ef, 1.96)).toBe(true);
  });

  // ── Pass path — interval progression ────────────────────────────────────────

  it('second pass (rep=1 → 2): interval jumps to 6', () => {
    const afterFirst = calculateSM2(INITIAL, 5); // rep=1, interval=1, ef=2.6
    const result = calculateSM2(afterFirst, 5);
    expect(result.repetitionCount).toBe(2);
    expect(result.interval).toBe(6);
  });

  it('third pass (rep=2+): interval = round(prevInterval × currentEF)', () => {
    const s1 = calculateSM2(INITIAL, 5);     // rep=1, interval=1,  ef=2.6
    const s2 = calculateSM2(s1, 5);          // rep=2, interval=6,  ef=2.7
    const result = calculateSM2(s2, 5);      // rep=3, interval=round(6×2.6)=16 (uses EF before update)
    expect(result.repetitionCount).toBe(3);
    // interval = round(6 * 2.6) = round(15.6) = 16
    expect(result.interval).toBe(16);
  });

  it('consecutive perfect recalls: EF grows, intervals expand multiplicatively', () => {
    let state = INITIAL;
    for (let i = 0; i < 5; i++) {
      state = calculateSM2(state, 5);
    }
    // After 5 perfect reviews EF should be well above 2.5 and interval > 1
    expect(state.ef).toBeGreaterThan(2.5);
    expect(state.interval).toBeGreaterThan(6);
    expect(state.repetitionCount).toBe(5);
  });

  // ── Fail path ────────────────────────────────────────────────────────────────

  it('fail (rating=2) resets rep to 0 and interval to 1 regardless of prior state', () => {
    // Build up some state first
    let state = calculateSM2(INITIAL, 5); // rep=1
    state = calculateSM2(state, 5);       // rep=2, interval=6
    state = calculateSM2(state, 5);       // rep=3, interval=16

    const result = calculateSM2(state, 2);
    expect(result.repetitionCount).toBe(0);
    expect(result.interval).toBe(1);
    // EF decreases from ~2.7 but does not floor yet
    expect(result.ef).toBeLessThan(state.ef);
  });

  it('fail after long streak: EF decreases but interval/rep reset correctly', () => {
    // 6 perfect reviews then fail
    let state = INITIAL;
    for (let i = 0; i < 6; i++) state = calculateSM2(state, 5);
    const efBeforeFail = state.ef;

    const result = calculateSM2(state, 1);
    expect(result.repetitionCount).toBe(0);
    expect(result.interval).toBe(1);
    expect(result.ef).toBeLessThan(efBeforeFail);
  });

  // ── EF floor ─────────────────────────────────────────────────────────────────

  it('EF never drops below 1.3 after repeated failures', () => {
    let state = INITIAL;
    for (let i = 0; i < 20; i++) {
      state = calculateSM2(state, 1); // worst possible rating every time
    }
    expect(state.ef).toBeGreaterThanOrEqual(1.3);
  });

  it('EF floor exactly at 1.3 — repeated rating=1 on already-floored state', () => {
    // Start from near-floor EF
    const nearFloor: SM2State = { ef: 1.31, repetitionCount: 0, interval: 1 };
    const result = calculateSM2(nearFloor, 1);
    // EF = max(1.3, 1.31 + (0.1 - 4*(0.08 + 4*0.02))) = max(1.3, 1.31 - 0.54) = max(1.3, 0.77) = 1.3
    expect(approx(result.ef, 1.3)).toBe(true);
  });

  // ── rating = 3 boundary ──────────────────────────────────────────────────────

  it('rating = 3 is a pass: rep advances, EF decreases slightly (not a fail)', () => {
    const result = calculateSM2(INITIAL, 3);
    // It's a PASS (>= 3), so rep advances and interval moves to 1
    expect(result.repetitionCount).toBe(1);
    expect(result.interval).toBe(1);
    // EF = 2.5 + (0.1 - 2*(0.08 + 0.04)) = 2.5 - 0.14 = 2.36 — still a pass, EF just decreases
    expect(approx(result.ef, 2.36)).toBe(true);
    // Must be strictly above 1.3
    expect(result.ef).toBeGreaterThan(1.3);
  });

  it('rating = 2 is a fail: rep resets, interval resets (boundary below pass)', () => {
    // Build some state first so the reset is visible
    const withState: SM2State = { ef: 2.5, repetitionCount: 3, interval: 15 };
    const result = calculateSM2(withState, 2);
    expect(result.repetitionCount).toBe(0);
    expect(result.interval).toBe(1);
  });
});
