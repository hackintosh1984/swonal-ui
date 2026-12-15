import { useEffect, useState } from 'react';
import { formatHoldClock, holdDescription, holdDurationSeconds } from '../utils/bodyweightHold';

/**
 * Inline description and countdown for a bodyweight hold. It is not a dialog: the weight dial
 * stays reachable. Reaching zero does not advance the routine.
 */
export function BodyweightHoldCard({
  name,
  notes,
  durationSeconds,
  stepKey,
}: {
  name: string;
  notes?: string | null;
  durationSeconds: number;
  stepKey: string;
}) {
  const seconds = holdDurationSeconds(durationSeconds);
  const [remain, setRemain] = useState(seconds);

  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const tick = () => setRemain(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [stepKey, seconds]);

  const done = remain <= 0;

  return (
    <section
      className="surface-card rounded-2xl px-5 py-4 mt-3"
      style={{ border: '2px solid var(--accent-primary)' }}
      aria-label={`${name}. Bodyweight hold, ${formatHoldClock(seconds)}.`}
    >
      <p
        className="text-[11px] font-extrabold uppercase tracking-widest"
        style={{ color: 'var(--accent-ink)' }}
      >
        Bodyweight
      </p>
      <h2 className="text-2xl font-black leading-tight mt-1">{name}</h2>
      <p className="text-sm font-semibold mt-2 leading-snug">{holdDescription(notes)}</p>
      <p
        className="font-mono text-5xl font-black tabular-nums mt-3"
        style={{ color: 'var(--accent-ink)' }}
      >
        {done ? 'Time' : formatHoldClock(remain)}
      </p>
      <p className="text-xs font-semibold opacity-70 mt-2 leading-snug">
        Leave the weight off. The dial is at 5 lb, the lightest load, in case it gets engaged. Tap
        Next when you are done. This timer does not advance the routine.
      </p>
    </section>
  );
}
