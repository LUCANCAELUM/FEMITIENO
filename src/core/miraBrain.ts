import { shortDate } from './dateUtil';
import { DailyLog } from './models';
import { ALGORITHM_VERSION, confidenceLabel, Estimate, extractRuns } from './predictor';
import { LESSONS, Lesson } from './content';

export interface MiraReply {
  text: string;
  lessonId?: string;
  urgent?: boolean;
}

const RED_FLAGS = [
  'faint',
  'passing out',
  'passed out',
  'soaking',
  'soaked through',
  'severe pain',
  'sudden pain',
  "can't breathe",
  'cannot breathe',
  'heavy bleeding',
  'bleeding a lot',
  'fever',
  'suicid',
  'kill myself',
  'ectopic',
  'hemorrhage',
  'haemorrhage',
];

export function miraAnswer(input: string): MiraReply {
  const q = input.toLowerCase().trim();
  if (!q) {
    return {
      text: 'You can ask me about cycles, ovulation, fertile windows, pregnancy dating, contraception basics or when to seek care.',
    };
  }
  if (RED_FLAGS.some((f) => q.includes(f))) {
    return {
      text: 'That sounds like it could be serious. I can\'t assess emergencies or diagnose. Please contact your local emergency number or go to the nearest health facility now. If you are thinking about harming yourself, please reach out to a crisis service or someone you trust right away. You can open Emergency guidance from the Today tab.',
      urgent: true,
    };
  }
  if (q.includes('diagnos') || q.includes('do i have') || q.includes('am i pregnant') || q.includes('is it normal')) {
    return {
      text: 'I can\'t diagnose conditions or confirm pregnancy, and an app can\'t tell from symptoms. A pregnancy test and a clinician can. I can explain how things usually work, and your logs can help you describe what you\'ve noticed to a clinician. Would you like the "When to seek care" lesson?',
      lessonId: 'seek-care',
    };
  }

  let best: Lesson | null = null;
  let bestScore = 0;
  for (const l of LESSONS) {
    let s = 0;
    for (const k of l.keywords) {
      if (q.includes(k)) s += k.length;
    }
    if (s > bestScore) {
      bestScore = s;
      best = l;
    }
  }

  if (best) {
    return {
      text: `${best.paragraphs[0]}\n\nThis is general education from the "${best.title}" lesson${best.reviewedOn ? '' : ' (not yet clinician-reviewed)'}. For anything personal, a clinician is the right person to ask.`,
      lessonId: best.id,
    };
  }

  return {
    text: "I don't know enough to answer that reliably. I'd rather say so than guess. Try one of the topics below, or ask a clinician about anything personal.",
  };
}

export interface ChartNarration {
  text: string;
  dataUsed: string[];
}

export function narrateChart(logs: DailyLog[], e: Estimate): ChartNarration {
  const used: string[] = [];
  const parts: string[] = [];
  const runs = extractRuns(logs);
  if (runs.length === 0) {
    return {
      text: 'There are no period starts in your log yet, so there is no chart to explain. Once you log a period start, I can describe it.',
      dataUsed: ['No data'],
    };
  }
  used.push(`${runs.length} logged period start${runs.length === 1 ? '' : 's'}`);
  const st = e.stats;
  if (st && st.lengths.length > 0) {
    used.push(`Cycle lengths: ${st.lengths.join(', ')} days`);
    parts.push(
      `Your logged cycles lasted ${st.lengths.join(', ')} days. The average is about ${Math.round(st.mean)} days, and they vary by around ${st.sd.toFixed(1)} days.`
    );
  } else {
    parts.push("You have one period start logged, so I can't describe a pattern yet.");
  }
  if (e.cycleDay !== undefined) {
    used.push(`Current cycle day ${e.cycleDay}`);
    parts.push(`Today is day ${e.cycleDay} of your current cycle.`);
  }
  if (e.hasPrediction && e.nextStartEarliest && e.nextStartLatest && e.ovulationEarliest && e.ovulationLatest) {
    used.push(`Estimate ranges (${ALGORITHM_VERSION})`);
    parts.push(
      `Your next period is estimated between ${shortDate(e.nextStartEarliest)} and ${shortDate(e.nextStartLatest)}. That is a range based on your past cycles, not a promise.`
    );
    const ovNote =
      e.ovulationSource === 'calendar'
        ? 'using a typical luteal phase assumption rather than your own measurements'
        : e.ovulationSource === 'lh'
        ? 'adjusted by your positive LH test'
        : 'adjusted by your temperature pattern';
    parts.push(
      `Ovulation is estimated between ${shortDate(e.ovulationEarliest)} and ${shortDate(e.ovulationLatest)}, ${ovNote}.`
    );
    parts.push(`Confidence is ${confidenceLabel(e.confidence).toLowerCase()}.`);
  }
  if (e.missing.length > 0) {
    parts.push(`Things that would make this clearer, if you want to add them: ${e.missing[0].toLowerCase()}`);
  }
  parts.push('None of this is a diagnosis.');
  return { text: parts.join(' '), dataUsed: used };
}

// ---- Lip-sync visemes -------------------------------------------------------

export type Viseme = 'rest' | 'closed' | 'open' | 'wide' | 'round' | 'teeth';

export interface MouthPose {
  open: number;
  width: number;
  teeth: boolean;
}

export const MOUTH_REST: MouthPose = { open: 0, width: 0.55, teeth: false };

const POSES: Record<Viseme, MouthPose> = {
  rest: MOUTH_REST,
  closed: { open: 0, width: 0.5, teeth: false },
  open: { open: 0.95, width: 0.7, teeth: false },
  wide: { open: 0.35, width: 1.0, teeth: false },
  round: { open: 0.5, width: 0.12, teeth: false },
  teeth: { open: 0.18, width: 0.75, teeth: true },
};

export function lerpMouth(a: MouthPose, b: MouthPose, t: number): MouthPose {
  return {
    open: a.open + (b.open - a.open) * t,
    width: a.width + (b.width - a.width) * t,
    teeth: t < 0.5 ? a.teeth : b.teeth,
  };
}

export function visemesForText(text: string): Viseme[] {
  const lower = text.toLowerCase();
  const out: Viseme[] = [];
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if ('mbp'.includes(ch)) out.push('closed');
    else if ('fv'.includes(ch)) out.push('teeth');
    else if ('ouwq'.includes(ch)) out.push('round');
    else if ('iey'.includes(ch)) out.push('wide');
    else if (ch === 'a') out.push('open');
    else if (' .,;:!?\n'.includes(ch)) out.push('rest');
    else if (/[a-z]/.test(ch)) out.push('teeth');
    else out.push('rest');
  }
  return out;
}

export class LipSyncController {
  private visemes: Viseme[] = [];
  private pos = 0;
  private startMs = 0;
  private lastMs = 0;
  private msPerChar = 65;
  private lastProgressMs: number | null = null;
  private lastProgressChar = 0;
  public running = false;
  private cur: MouthPose = MOUTH_REST;

  start(text: string) {
    this.visemes = visemesForText(text);
    this.pos = 0;
    this.startMs = performance.now();
    this.lastMs = 0;
    this.lastProgressMs = null;
    this.lastProgressChar = 0;
    this.running = true;
  }

  stop() {
    this.running = false;
    this.cur = MOUTH_REST;
  }

  progress(charIndex: number) {
    if (!this.running) return;
    const now = performance.now() - this.startMs;
    if (this.lastProgressMs !== null && charIndex > this.lastProgressChar && now > this.lastProgressMs) {
      const observed = (now - this.lastProgressMs) / (charIndex - this.lastProgressChar);
      this.msPerChar = Math.max(35, Math.min(140, this.msPerChar * 0.6 + observed * 0.4));
    }
    this.lastProgressMs = now;
    this.lastProgressChar = charIndex;
    this.pos = charIndex;
    this.lastMs = now;
  }

  sample(): MouthPose {
    if (!this.running || this.visemes.length === 0) {
      this.cur = lerpMouth(this.cur, MOUTH_REST, 0.4);
      return this.cur;
    }
    const now = performance.now() - this.startMs;
    this.pos += (now - this.lastMs) / this.msPerChar;
    this.lastMs = now;
    if (this.pos >= this.visemes.length) {
      this.cur = lerpMouth(this.cur, MOUTH_REST, 0.3);
      return this.cur;
    }
    const i = Math.max(0, Math.min(this.visemes.length - 1, Math.floor(this.pos)));
    this.cur = lerpMouth(this.cur, POSES[this.visemes[i]], 0.35);
    return this.cur;
  }
}
