/** What a reading means: against the maker's limits, in days, and between positions. */
export interface Limits { fast: number; slow: number }

export function verdict(rate: number, margin: number, limits: Limits | undefined) {
  if (!limits) return null;
  if (rate - margin >= limits.slow && rate + margin <= limits.fast) return 'inside' as const;
  return rate - margin > limits.fast || rate + margin < limits.slow ? ('outside' as const) : ('borderline' as const);
}

export function inWords(rate: number, margin: number) {
  if (Math.abs(rate) <= margin) return 'Too close to on time to say which way it drifts.';
  const days = 60 / Math.abs(rate);
  const after = days < 1 ? 'under a day' : `${Math.round(days)} ${Math.round(days) === 1 ? 'day' : 'days'}`;
  return `At this rate it will be a minute ${rate > 0 ? 'fast' : 'slow'} in ${after}.`;
}

export function spread(readings: { position: string; rate: number }[]) {
  if (readings.length < 2) return null;
  const sorted = [...readings].sort((a, b) => a.rate - b.rate);
  const from = sorted[0]!, to = sorted.at(-1)!;
  return { from: from.position, to: to.position, difference: to.rate - from.rate };
}

const UNCHECKED = 5; // s/day a sound clock may be out
const CHECKED = 1; // what the quartz watch itself may be out

/** `clock` is what a quartz watch read on this computer, so it is what the computer adds. */
export function corrected({ rate, margin }: { rate: number; margin: number }, clock: number | undefined) {
  return clock === undefined ? { rate, margin: margin + UNCHECKED } : { rate: rate - clock, margin: margin + CHECKED };
}
