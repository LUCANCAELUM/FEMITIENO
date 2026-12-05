import { addDays, daysBetween, dkey, parseKey, shortDate } from './dateUtil';
import { DailyLog } from './models';

export const ALGORITHM_VERSION = 'cycle-est-1.0.0';

export type Confidence = 'none' | 'low' | 'moderate' | 'higher';
export type Phase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | 'unknown';

export function confidenceLabel(c: Confidence): string {
  switch (c) {
    case 'none':
      return 'No estimate yet';
    case 'low':
      return 'Low confidence';
    case 'moderate':
      return 'Moderate confidence';
    case 'higher':
      return 'Higher confidence';
  }
}

export function phaseLabel(p: Phase): string {
  switch (p) {
    case 'menstrual':
      return 'Menstrual phase';
    case 'follicular':
      return 'Follicular phase';
    case 'ovulatory':
      return 'Estimated ovulatory window';
    case 'luteal':
      return 'Luteal phase';
    case 'unknown':
      return 'Phase unknown';
  }
}

export interface PeriodRun {
  start: Date;
  end: Date;
  length: number;
}

/**
 * Groups bleeding days (light or heavier; spotting alone does not start a period)
 * into periods. Days separated by <= 2 non-bleeding days, or starting < 10 days
 * after the previous period start, are merged into the same period.
 */
export function extractRuns(logs: DailyLog[]): PeriodRun[] {
  const days = logs
    .filter((l) => (l.bleeding ?? 0) >= 2)
    .map((l) => parseKey(l.date))
    .sort((a, b) => a.getTime() - b.getTime());

  const runs: { start: Date; end: Date }[] = [];
  for (const d of days) {
    if (runs.length > 0) {
      const last = runs[runs.length - 1];
      const gap = daysBetween(last.end, d) - 1;
      if (gap <= 2 || daysBetween(last.start, d) < 10) {
        runs[runs.length - 1] = { start: last.start, end: d };
        continue;
      }
    }
    runs.push({ start: d, end: d });
  }
  return runs.map((r) => ({
    start: r.start,
    end: r.end,
    length: daysBetween(r.start, r.end) + 1,
  }));
}

export interface CycleStats {
  lengths: number[];
  mean: number;
  min: number;
  max: number;
  sd: number;
  median: number;
}

export function computeCycleStats(starts: Date[]): CycleStats {
  const lengths: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    lengths.push(daysBetween(starts[i - 1], starts[i]));
  }
  if (lengths.length === 0) {
    return { lengths, mean: 0, min: 0, max: 0, sd: 0, median: 0 };
  }
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  const sd =
    lengths.length < 2
      ? 0
      : Math.sqrt(lengths.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / (lengths.length - 1));
  const sorted = [...lengths].sort((a, b) => a - b);
  const m = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
  return { lengths, mean, min, max, sd, median };
}

export interface Estimate {
  asOf: Date;
  cycleDay?: number;
  lastStart?: Date;
  phase: Phase;
  nextStartEarliest?: Date;
  nextStartLatest?: Date;
  nextStartExpected?: Date;
  ovulationEarliest?: Date;
  ovulationLatest?: Date;
  fertileStart?: Date;
  fertileEnd?: Date;
  confidence: Confidence;
  reasons: string[];
  missing: string[];
  stats?: CycleStats;
  ovulationSource: 'calendar' | 'lh' | 'bbt';
  pastExpectedRange: boolean;
  hasPrediction: boolean;
}

const LUTEAL_MIN = 12;
const LUTEAL_MAX = 16;

/**
 * Simplified "three over six" rule: first of three consecutive readings that
 * all exceed the highest of the previous six, the third at least 0.2 C above it.
 */
export function detectBbtShift(cycleLogs: DailyLog[]): Date | null {
  const t = cycleLogs
    .filter((l) => l.bbt !== null)
    .map((l) => ({ date: parseKey(l.date), bbt: l.bbt as number }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  for (let i = 6; i + 2 < t.length; i++) {
    const prior = t.slice(i - 6, i);
    if (daysBetween(prior[0].date, prior[prior.length - 1].date) > 10) continue;
    const base = Math.max(...prior.map((e) => e.bbt));
    const a = t[i].bbt;
    const b = t[i + 1].bbt;
    const c = t[i + 2].bbt;
    if (a > base && b > base && c >= base + 0.2 && daysBetween(t[i].date, t[i + 2].date) <= 3) {
      return t[i].date;
    }
  }
  return null;
}

export function estimateCycle(allLogs: DailyLog[], asOf: Date): Estimate {
  const asOfKey = dkey(asOf);
  const logs = allLogs.filter((l) => l.date <= asOfKey);
  const runs = extractRuns(logs);

  if (runs.length === 0) {
    return {
      asOf,
      phase: 'unknown',
      confidence: 'none',
      reasons: [],
      missing: [
        'Log the first day of a period to begin. FEMITIENO does not assume a default cycle length.',
      ],
      ovulationSource: 'calendar',
      pastExpectedRange: false,
      hasPrediction: false,
    };
  }

  const starts = runs.map((r) => r.start);
  const stats = computeCycleStats(starts);
  const last = runs[runs.length - 1];
  const cycleDay = daysBetween(last.start, asOf) + 1;
  const lastStartKey = dkey(last.start);
  const cycleLogs = logs.filter((l) => l.date >= lastStartKey);

  if (stats.lengths.length === 0) {
    return {
      asOf,
      cycleDay,
      lastStart: last.start,
      phase: asOf.getTime() > last.end.getTime() ? 'unknown' : 'menstrual',
      confidence: 'none',
      stats,
      reasons: ['Only one period start is logged, so your cycle length cannot be estimated yet.'],
      missing: ['A second period start date (one completed cycle) is needed for a first estimate.'],
      ovulationSource: 'calendar',
      pastExpectedRange: false,
      hasPrediction: false,
    };
  }

  const n = stats.lengths.length;
  const hw = n === 1 ? 7 : Math.max(2, Math.ceil(1.28 * stats.sd * Math.sqrt(1 + 1 / n)));
  const expectedLen = Math.round(stats.mean);
  const expected = addDays(last.start, expectedLen);
  const nextE = addDays(expected, -hw);
  const nextL = addDays(expected, hw);

  let ovE = addDays(nextE, -LUTEAL_MAX);
  let ovL = addDays(nextL, -LUTEAL_MIN);
  let ovSource: 'calendar' | 'lh' | 'bbt' = 'calendar';

  const reasons: string[] = [
    `Based on ${n} completed cycle${n === 1 ? '' : 's'} you logged (lengths: ${stats.lengths.join(', ')} days).`,
    `Average ${stats.mean.toFixed(1)} days${n >= 2 ? `, variation about ±${stats.sd.toFixed(1)} days` : ''}.`,
    'The next-period range covers roughly 8 in 10 outcomes if your past pattern continues; it can still be wrong.',
  ];
  const missing: string[] = [];

  const bbtShift = detectBbtShift(cycleLogs);
  const lhPos = cycleLogs
    .filter((l) => l.lh === 'positive')
    .sort((a, b) => a.date.localeCompare(b.date));

  if (bbtShift) {
    ovE = addDays(bbtShift, -3);
    ovL = addDays(bbtShift, -1);
    ovSource = 'bbt';
    reasons.push(
      `A sustained temperature rise started on ${shortDate(bbtShift)}. This usually follows ovulation, so ovulation likely happened a few days before. It is a pattern, not proof.`
    );
  } else if (lhPos.length > 0) {
    const firstLh = parseKey(lhPos[0].date);
    ovE = firstLh;
    ovL = addDays(firstLh, 2);
    ovSource = 'lh';
    reasons.push(
      `A positive LH test on ${shortDate(firstLh)} often precedes ovulation by about 1-2 days. It does not confirm that ovulation occurred.`
    );
  } else {
    reasons.push(
      `Ovulation is estimated from the next-period range assuming a luteal phase of ${LUTEAL_MIN}-${LUTEAL_MAX} days. This is a population assumption, not your measurement.`
    );
    missing.push('No LH tests or temperatures logged this cycle to narrow the ovulation range.');
  }

  if (cycleLogs.every((l) => l.mucus === null)) {
    missing.push('No cervical mucus observations logged this cycle.');
  }
  if (n < 6) {
    missing.push('Fewer than 6 completed cycles logged; estimates improve with more history.');
  }

  const fertS = addDays(ovE, -5);
  const fertE = addDays(ovL, 1);

  let conf: Confidence;
  if (n >= 6 && stats.sd <= 3) {
    conf = 'higher';
  } else if (n >= 3 && stats.sd <= 4) {
    conf = 'moderate';
  } else {
    conf = 'low';
  }

  if (stats.max - stats.min > 10) {
    reasons.push('Your cycle lengths vary a lot, so ranges are wide. This is common and not a diagnosis.');
    if (conf === 'higher') conf = 'moderate';
  }

  const past = asOf.getTime() > nextL.getTime();
  if (past) {
    reasons.push(
      'Today is later than your usual range. Cycles can run late for many reasons; this does not indicate pregnancy or any condition.'
    );
  }

  let phase: Phase;
  if (asOf.getTime() <= last.end.getTime()) {
    phase = 'menstrual';
  } else if (past) {
    phase = 'unknown';
  } else if (asOf.getTime() < ovE.getTime()) {
    phase = 'follicular';
  } else if (asOf.getTime() <= ovL.getTime()) {
    phase = 'ovulatory';
  } else {
    phase = 'luteal';
  }

  return {
    asOf,
    cycleDay,
    lastStart: last.start,
    phase,
    nextStartEarliest: nextE,
    nextStartLatest: nextL,
    nextStartExpected: expected,
    ovulationEarliest: ovE,
    ovulationLatest: ovL,
    fertileStart: fertS,
    fertileEnd: fertE,
    confidence: conf,
    reasons,
    missing,
    stats,
    ovulationSource: ovSource,
    pastExpectedRange: past,
    hasPrediction: true,
  };
}
