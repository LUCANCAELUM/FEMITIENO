import { daysBetween, dkey, longDate, parseKey, shortDate, today } from './dateUtil';
import { DailyLog } from './models';
import { computeCycleStats, Estimate, extractRuns, Phase } from './predictor';

export interface QualityReport {
  headline: string;
  details: string[];
}

export function dataQuality(logs: DailyLog[]): QualityReport {
  const t = today();
  const last90 = logs.filter((l) => {
    const diff = daysBetween(parseKey(l.date), t);
    return diff >= 0 && diff < 90;
  }).length;
  const runs = extractRuns(logs);
  const cycles = runs.length < 2 ? 0 : runs.length - 1;
  const lengths = computeCycleStats(runs.map((r) => r.start)).lengths;

  const details: string[] = [
    `You have entries on ${last90} of the last 90 days. Partial logs are fine; estimates only use what you enter.`,
    `${cycles} completed cycle${cycles === 1 ? '' : 's'} logged. Estimates generally steady with 6 or more.`,
  ];
  if (lengths.some((l) => l < 15 || l > 90)) {
    details.push(
      'One or more cycle lengths look unusually short or long. This can happen if a period day was missed or logged twice. You can correct past days from the calendar.'
    );
  }
  details.push('Not logging for a while does not hurt anything. Ranges simply get wider when there is less information.');

  const headline =
    cycles === 0
      ? 'Log two period starts to unlock a first estimate'
      : cycles < 3
      ? 'Early days: estimates are still wide'
      : 'Enough history for a reasonable range';

  return { headline, details };
}

export interface PatternFinding {
  symptom: string;
  dayFrom: number;
  dayTo: number;
  cycles: number;
  total: number;
}

export function findPatterns(logs: DailyLog[]): PatternFinding[] {
  const runs = extractRuns(logs);
  if (runs.length < 3) return [];
  const starts = runs.map((r) => r.start);
  const bySymptom = new Map<string, Map<number, Set<number>>>();

  for (const l of logs) {
    if (l.symptoms.length === 0) continue;
    const ld = parseKey(l.date);
    let ci = -1;
    for (let i = 0; i < starts.length; i++) {
      if (ld.getTime() >= starts[i].getTime()) ci = i;
    }
    if (ci < 0) continue;
    const day = daysBetween(starts[ci], ld) + 1;
    if (day > 45) continue;
    for (const s of l.symptoms) {
      if (!bySymptom.has(s)) bySymptom.set(s, new Map());
      const perCycle = bySymptom.get(s)!;
      if (!perCycle.has(ci)) perCycle.set(ci, new Set());
      perCycle.get(ci)!.add(day);
    }
  }

  const out: PatternFinding[] = [];
  bySymptom.forEach((perCycle, sym) => {
    let best: PatternFinding | null = null;
    for (let from = 1; from <= 42; from++) {
      const to = from + 3;
      let hit = 0;
      perCycle.forEach((daysSet) => {
        for (const d of daysSet) {
          if (d >= from && d <= to) {
            hit++;
            break;
          }
        }
      });

      const cyclesWithLogs = new Set<number>();
      for (const l of logs) {
        const ld = parseKey(l.date);
        if (daysBetween(starts[0], ld) < 0) continue;
        let ci = -1;
        for (let i = 0; i < starts.length; i++) {
          if (ld.getTime() >= starts[i].getTime()) ci = i;
        }
        if (ci < 0) continue;
        const d = daysBetween(starts[ci], ld) + 1;
        if (d >= from && d <= to) cyclesWithLogs.add(ci);
      }
      const total = cyclesWithLogs.size;
      if (hit >= 3 && total > 0 && hit / total >= 0.5 && (!best || hit > best.cycles)) {
        best = { symptom: sym, dayFrom: from, dayTo: to, cycles: hit, total };
      }
    }
    if (best) out.push(best);
  });

  out.sort((a, b) => b.cycles - a.cycles);
  return out;
}

// ---- Simulator --------------------------------------------------------------

export interface SimHormones {
  fsh: number;
  lh: number;
  estrogen: number;
  progesterone: number;
  lining: number;
  follicle: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const gauss = (x: number, mu: number, sd: number) => Math.exp(-Math.pow((x - mu) / sd, 2) / 2);

export function simulateHormones(day: number, length = 28, luteal = 14): SimHormones {
  const ov = length - luteal;
  const fsh = 0.25 + 0.35 * gauss(day, 3, 2.5) + 0.25 * gauss(day, ov, 1.2);
  const lh = 0.1 + 0.9 * gauss(day, ov, 0.9);
  const estrogen = 0.1 + 0.8 * gauss(day, ov - 1, 2.5) + 0.35 * gauss(day, ov + luteal / 2, 3.5);
  const prog = day < ov ? 0.05 : 0.05 + 0.9 * gauss(day, ov + luteal / 2, 3.5);
  const lining =
    day <= 4
      ? 0.15 + 0.05 * (4 - day)
      : day < ov
      ? 0.2 + 0.5 * ((day - 4) / (ov - 4))
      : day < length - 1
      ? 0.75
      : 0.5;
  const follicle =
    day < 2
      ? 0.1
      : day < ov
      ? 0.1 + 0.9 * ((day - 2) / (ov - 2))
      : day < ov + 1
      ? 1.0
      : 0.25;
  return {
    fsh: clamp01(fsh),
    lh: clamp01(lh),
    estrogen: clamp01(estrogen),
    progesterone: clamp01(prog),
    lining: clamp01(lining),
    follicle: clamp01(follicle),
  };
}

export function simText(day: number, length: number, luteal: number): string {
  const ov = length - luteal;
  const phase =
    day <= 5
      ? 'Menstrual: the lining is being shed.'
      : day < ov - 1
      ? 'Follicular: follicles grow and estrogen rises, rebuilding the lining.'
      : day <= ov + 1
      ? 'Around ovulation: an LH surge triggers release of an egg.'
      : 'Luteal: progesterone is high and keeps the lining ready.';
  return `Day ${day} of ${length} (model). ${phase}`;
}

// ---- Exporters --------------------------------------------------------------

export function cycleCsv(logs: DailyLog[], includeSexual = false): string {
  const headers = [
    'date',
    'bleeding',
    'cramps',
    'mood',
    'energy',
    'sleep_hours',
    'mucus',
    'libido',
    ...(includeSexual ? ['intercourse', 'contraception'] : []),
    'symptoms',
    'medications',
    'bbt_c',
    'lh',
    'notes',
  ];
  const esc = (v: string | number | boolean | null | undefined) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const real = logs.filter((l) => l.source !== 'demo').sort((a, b) => a.date.localeCompare(b.date));
  const lines = [headers.join(',')];
  for (const l of real) {
    lines.push(
      [
        l.date,
        l.bleeding,
        l.cramps,
        l.mood,
        l.energy,
        l.sleepHours,
        l.mucus,
        l.libido,
        ...(includeSexual ? [l.intercourse === null ? '' : l.intercourse ? 'yes' : 'no', l.contraception] : []),
        l.symptoms.join('; '),
        l.medications,
        l.bbt,
        l.lh,
        l.notes,
      ]
        .map(esc)
        .join(',')
    );
  }
  return lines.join('\n');
}

export interface ReportOptions {
  from: Date;
  to: Date;
  cycles?: boolean;
  symptoms?: boolean;
  medications?: boolean;
  bbtLh?: boolean;
  notes?: boolean;
  sexual?: boolean;
  questions?: string[];
  redactedDates?: Set<string>;
}

export function reportText(allLogs: DailyLog[], o: ReportOptions, title = 'Reproductive Health Passport'): string {
  const fromKey = dkey(o.from);
  const toKey = dkey(o.to);
  const redacted = o.redactedDates ?? new Set<string>();
  const logs = allLogs.filter(
    (l) => l.source !== 'demo' && l.date >= fromKey && l.date <= toKey && !redacted.has(l.date)
  );

  const lines: string[] = [];
  lines.push(`FEMITIENO – ${title}`);
  lines.push(`Range: ${longDate(o.from)} to ${longDate(o.to)} · Generated on this device`);
  lines.push('Self-tracked observations. Not a medical diagnosis.');
  lines.push('');

  if (o.cycles) {
    const runs = extractRuns(allLogs.filter((l) => l.source !== 'demo' && l.date <= toKey)).filter(
      (r) => dkey(r.start) >= fromKey
    );
    const stats = computeCycleStats(
      extractRuns(allLogs.filter((l) => l.source !== 'demo')).map((r) => r.start)
    );
    lines.push('CYCLES');
    if (runs.length === 0) lines.push('No periods logged in this range.');
    for (const r of runs) {
      lines.push(`- Period ${shortDate(r.start)} (${r.length} day${r.length === 1 ? '' : 's'} with bleeding logged)`);
    }
    if (stats.lengths.length > 0) {
      lines.push(
        `Logged cycle lengths: ${stats.lengths.join(', ')} days; mean ${stats.mean.toFixed(1)}, range ${stats.min}-${stats.max}.`
      );
    }
    lines.push('');
  }

  if (o.symptoms) {
    const counts = new Map<string, number>();
    for (const l of logs) {
      for (const s of l.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    lines.push('SYMPTOMS (days logged)');
    if (counts.size === 0) lines.push('None logged.');
    Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => lines.push(`- ${k}: ${v}`));
    lines.push('');
  }

  if (o.medications) {
    const m = Array.from(new Set(logs.filter((l) => l.medications).map((l) => l.medications!)));
    lines.push('MEDICATIONS / SUPPLEMENTS (as typed)');
    if (m.length === 0) lines.push('None logged.');
    m.forEach((x) => lines.push(`- ${x}`));
    lines.push('');
  }

  if (o.bbtLh) {
    lines.push('TEMPERATURE / LH TESTS');
    const items = logs.filter((l) => l.bbt !== null || l.lh !== null);
    if (items.length === 0) lines.push('None logged.');
    for (const l of items) {
      lines.push(
        `- ${shortDate(parseKey(l.date))}: ${l.bbt !== null ? `${l.bbt} °C` : ''} ${l.lh ? `LH ${l.lh}` : ''}`.trim()
      );
    }
    lines.push('');
  }

  if (o.sexual) {
    lines.push('CONTRACEPTION (as logged)');
    const c = Array.from(new Set(logs.filter((l) => l.contraception).map((l) => l.contraception!)));
    lines.push(c.length === 0 ? 'None logged.' : c.join(', '));
    lines.push('');
  }

  if (o.notes) {
    lines.push('NOTES');
    const items = logs.filter((l) => l.notes);
    if (items.length === 0) lines.push('None logged.');
    for (const l of items) {
      lines.push(`- ${shortDate(parseKey(l.date))}: ${l.notes}`);
    }
    lines.push('');
  }

  if (o.questions && o.questions.length > 0) {
    lines.push('QUESTIONS FOR MY CLINICIAN');
    for (const q of o.questions) lines.push(`- ${q}`);
  }

  return lines.join('\n');
}

export interface PartnerOptions {
  phase: boolean;
  nextPeriod: boolean;
  fertileWindow: boolean;
  note: string;
  fromName: string;
}

function phaseWords(p: Phase): string {
  switch (p) {
    case 'menstrual':
      return 'currently on my period';
    case 'follicular':
      return 'in the follicular phase (between period and ovulation)';
    case 'ovulatory':
      return 'around my estimated ovulation window';
    case 'luteal':
      return 'in the luteal phase (after estimated ovulation)';
    case 'unknown':
      return 'uncertain right now';
  }
}

export function partnerSummary(e: Estimate, o: PartnerOptions): string | null {
  const lines: string[] = [];
  if (o.phase && e.cycleDay !== undefined) {
    lines.push(`Where I am in my cycle: ${phaseWords(e.phase)}.`);
  }
  if (o.nextPeriod && e.nextStartEarliest && e.nextStartLatest) {
    lines.push(`My next period is expected between ${shortDate(e.nextStartEarliest)} and ${shortDate(e.nextStartLatest)}.`);
  }
  if (o.fertileWindow && e.fertileStart && e.fertileEnd) {
    lines.push(`My estimated fertile window is about ${shortDate(e.fertileStart)} to ${shortDate(e.fertileEnd)}.`);
  }
  const note = o.note.trim();
  if (note) lines.push(note.length > 300 ? note.slice(0, 300) : note);
  if (lines.length === 0) return null;
  const head = o.fromName.trim() ? `Cycle update from ${o.fromName.trim()}` : 'Cycle update';
  return `${head}\n\n${lines.join('\n')}\n\nThese dates are estimates from self-tracking, not guarantees, and they are not contraception advice.`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function canNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function nativeShareText(title: string, text: string): Promise<boolean> {
  if (!canNativeShare()) return false;
  try {
    await navigator.share({ title, text });
    return true;
  } catch {
    return false;
  }
}
