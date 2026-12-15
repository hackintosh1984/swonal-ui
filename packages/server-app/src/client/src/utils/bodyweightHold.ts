import type { DynamicMode } from '../types';
import { routineStepLoad, type WeightLoad } from './motorCommands';

/** One hour. Longer values are capped so a bad routine cannot run a timer forever. */
export const BODYWEIGHT_HOLD_MAX_SECONDS = 3600;

/** Lightest cable load. A hold asks for this so an accidental engage is the minimum. */
export const BODYWEIGHT_HOLD_MIN_LB = 5;

export function holdDurationSeconds(raw: number | null | undefined): number {
  if (raw == null || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(BODYWEIGHT_HOLD_MAX_SECONDS, Math.floor(raw)));
}

/** Bodyweight, off the machine, or tracked by time. */
export function isBodyweightMove(
  exercise: { accessory?: string | null; place?: string | null; tracking?: string | null } | null | undefined
): boolean {
  if (!exercise) return false;
  const accessory = (exercise.accessory ?? '').trim().toUpperCase();
  return accessory === 'BODYWEIGHT' || exercise.place === 'off-tonal' || exercise.tracking === 'time';
}

/** The description card and countdown. A cable move never qualifies, even with a duration set. */
export function showsBodyweightHold(
  exercise: { accessory?: string | null; place?: string | null; tracking?: string | null } | null | undefined,
  durationSeconds: number | null | undefined
): boolean {
  return isBodyweightMove(exercise) && holdDurationSeconds(durationSeconds) > 0;
}

export function holdDescription(notes: string | null | undefined): string {
  const text = notes?.trim() ?? '';
  return text.length > 0 ? text : 'Bodyweight. Step away from the cables and leave the weight off.';
}

export function formatHoldClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Load to ask the motor for. A hold is 5 lb, standard, modifier 0. The caller still sends it
 * through the existing step path, which refuses a change while the weight is on.
 */
export function motorLoadForStep(
  exercise: { accessory?: string | null; place?: string | null; tracking?: string | null } | null | undefined,
  step: { durationSeconds?: number | null; targetWeightLb: number; mode: DynamicMode; modifierPct: number }
): WeightLoad {
  if (showsBodyweightHold(exercise, step.durationSeconds)) {
    return { weightLb: BODYWEIGHT_HOLD_MIN_LB, mode: 'standard', modifierPct: 0 };
  }
  return { weightLb: step.targetWeightLb, mode: step.mode, modifierPct: step.modifierPct };
}

/**
 * The load a routine step asks for. A hold is 5 lb standard. Any other step keeps the AUTO
 * fields [routineStepLoad] sends so a kiosk can load that lifter's remembered weight.
 */
export function loadForRoutineStep(
  exercise: { accessory?: string | null; place?: string | null; tracking?: string | null } | null | undefined,
  step: {
    durationSeconds?: number | null;
    targetWeightLb: number;
    mode: DynamicMode;
    modifierPct: number;
    autoWeight?: boolean;
    exerciseId: string;
    targetReps: number;
  },
  routineStepCount?: number
): WeightLoad {
  if (showsBodyweightHold(exercise, step.durationSeconds)) {
    return { weightLb: BODYWEIGHT_HOLD_MIN_LB, mode: 'standard', modifierPct: 0 };
  }
  return routineStepLoad(step, routineStepCount);
}
