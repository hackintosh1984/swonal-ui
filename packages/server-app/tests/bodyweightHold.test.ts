import { describe, expect, it } from 'vitest';
import { flattenTemplateBlocks } from '../src/client/src/hooks/useSwonalState';
import {
  formatHoldClock,
  holdDescription,
  holdDurationSeconds,
  loadForRoutineStep,
  motorLoadForStep,
  showsBodyweightHold,
} from '../src/client/src/utils/bodyweightHold';
import { WorkoutItemSchema } from '../src/server/mcp/mcpServer';

const ID = '11111111-1111-4111-8111-111111111111';

function item(extra: Record<string, unknown> = {}) {
  return {
    exerciseId: ID,
    sets: 2,
    targetReps: 10,
    mode: 'standard' as const,
    modifierPct: 0,
    targetWeightLb: 40,
    ...extra,
  };
}

describe('bodyweight holds', () => {
  it('keeps a hold duration on a routine item and caps junk', () => {
    expect(WorkoutItemSchema.parse(item({ durationSeconds: 45 })).durationSeconds).toBe(45);
    expect(WorkoutItemSchema.parse(item({ durationSeconds: 45.9 })).durationSeconds).toBe(45);
    expect(WorkoutItemSchema.parse(item({ durationSeconds: 9000 })).durationSeconds).toBe(3600);
    expect(WorkoutItemSchema.parse(item({ durationSeconds: 'nope' })).durationSeconds).toBeUndefined();
    expect(WorkoutItemSchema.parse(item()).durationSeconds).toBeUndefined();
  });

  it('copies the duration onto each flattened step', () => {
    const steps = flattenTemplateBlocks([
      {
        blockType: 'STRAIGHT_SET',
        restSeconds: 30,
        items: [item({ durationSeconds: 45 })],
      },
      {
        blockType: 'SUPERSET',
        restSeconds: 20,
        items: [item({ exerciseId: ID, sets: 1, durationSeconds: 20 }), item({ sets: 1 })],
      },
    ]);
    expect(steps.map((s) => s.durationSeconds)).toEqual([45, 45, 20, 0]);
  });

  it('shows a card only for a timed bodyweight-class move and loads 5 lb', () => {
    const plank = { accessory: 'BODYWEIGHT', place: 'off-tonal' as const, tracking: 'time' as const };
    expect(showsBodyweightHold(plank, 30)).toBe(true);
    expect(showsBodyweightHold(plank, 0)).toBe(false);
    expect(showsBodyweightHold({ accessory: 'HANDLES', place: 'tonal', tracking: 'reps' }, 30)).toBe(false);
    expect(showsBodyweightHold({ accessory: 'HANDLES', place: 'off-tonal', tracking: 'reps' }, 20)).toBe(true);
    expect(holdDescription('  Brace. ')).toBe('Brace.');
    expect(holdDescription('')).toContain('leave the weight off');
    expect(formatHoldClock(75)).toBe('1:15');
    expect(holdDurationSeconds(undefined)).toBe(0);
    const hold = motorLoadForStep(plank, {
      durationSeconds: 30,
      targetWeightLb: 80,
      mode: 'eccentric',
      modifierPct: 20,
    });
    expect(hold).toEqual({ weightLb: 5, mode: 'standard', modifierPct: 0 });
    const cable = motorLoadForStep(
      { accessory: 'HANDLES' },
      { durationSeconds: 30, targetWeightLb: 80, mode: 'chains', modifierPct: 25 }
    );
    expect(cable).toEqual({ weightLb: 80, mode: 'chains', modifierPct: 25 });
  });

  it('keeps an AUTO cable step and still loads a hold at 5 lb', () => {
    const auto = loadForRoutineStep(
      { accessory: 'HANDLES' },
      {
        durationSeconds: 0,
        targetWeightLb: 45,
        mode: 'chains',
        modifierPct: 25,
        autoWeight: true,
        exerciseId: 'ex-bench',
        targetReps: 8,
      },
      1
    );
    expect(auto).toEqual({
      weightLb: 45,
      mode: 'chains',
      modifierPct: 25,
      auto: { exerciseId: 'ex-bench', targetReps: 8, oneStepRoutine: true },
    });
    const hold = loadForRoutineStep(
      { accessory: 'BODYWEIGHT', place: 'off-tonal', tracking: 'time' },
      {
        durationSeconds: 30,
        targetWeightLb: 80,
        mode: 'eccentric',
        modifierPct: 20,
        autoWeight: true,
        exerciseId: 'ex-plank',
        targetReps: 1,
      },
      1
    );
    expect(hold).toEqual({ weightLb: 5, mode: 'standard', modifierPct: 0 });
  });
});
