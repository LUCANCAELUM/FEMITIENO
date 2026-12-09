import { daysBetween, longDate, parseKey, rangeText, shortDate, today } from './dateUtil';
import { dataQuality, findPatterns } from './exporter';
import { DailyLog, LifeEvent, PregnancyRecord } from './models';
import { gestationalAge, trimesterOf } from './pregnancyDating';
import { ALGORITHM_VERSION, confidenceLabel, Estimate, extractRuns, phaseLabel } from './predictor';
import { GLOSSARY, LESSONS, Lesson, MYTH_FACTS } from './content';

export interface MiraReply {
  text: string;
  lessonId?: string;
  urgent?: boolean;
  suggestions?: string[];
  topic?: string;
  paragraphOffset?: number;
}

export interface MiraContext {
  logs?: DailyLog[];
  estimate?: Estimate;
  activePregnancy?: PregnancyRecord | null;
  lifeEvents?: LifeEvent[];
  mode?: string;
  discreet?: boolean;
  lastTopic?: string;
  lastLessonId?: string;
  lastParagraphOffset?: number;
}

const RED_FLAGS = [
  'faint',
  'passing out',
  'passed out',
  'dizzy with bleeding',
  'soaking',
  'soaked through',
  'pad every hour',
  'severe pain',
  'sudden pain',
  'unbearable pain',
  "can't breathe",
  'cannot breathe',
  'shortness of breath',
  'heavy bleeding',
  'bleeding a lot',
  'fever',
  'suicid',
  'kill myself',
  'harm myself',
  'end my life',
  'ectopic',
  'hemorrhage',
  'haemorrhage',
];

const SYNONYMS: Record<string, string[]> = {
  period: ['menstruation', 'menstrual', 'bleed', 'bleeding', 'flow', 'cycle'],
  bleed: ['bleeding', 'period', 'spotting', 'flow', 'heavy'],
  fertile: ['fertility', 'ovulation', 'ovulate', 'conceive', 'pregnant', 'window'],
  ovulate: ['ovulation', 'fertile', 'egg', 'lh'],
  pain: ['cramp', 'cramps', 'ache', 'hurt', 'sore', 'pelvic'],
  cramp: ['cramps', 'pain', 'pms', 'period'],
  contracept: ['contraception', 'birth control', 'condom', 'pill', 'iud', 'implant', 'prevent'],
  discharge: ['mucus', 'cervical', 'wet', 'egg-white', 'sticky'],
  temp: ['temperature', 'bbt', 'basal', 'thermometer'],
  pregnant: ['pregnancy', 'conceive', 'due date', 'trimester', 'gestational', 'prenatal'],
  late: ['delayed', 'missed', 'irregular', 'long cycle'],
  menopause: ['perimenopause', 'hot flush', 'hot flash', 'midlife'],
  std: ['sti', 'infection', 'testing', 'chlamydia', 'hiv', 'hpv'],
  stress: ['travel', 'illness', 'sick', 'sleep', 'tired'],
};

function tokenize(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
  const expanded = new Set<string>(raw);
  for (const w of raw) {
    for (const [key, syns] of Object.entries(SYNONYMS)) {
      if (w.includes(key) || syns.some((s) => w.includes(s))) {
        expanded.add(key);
        syns.forEach((s) => expanded.add(s));
      }
    }
  }
  return Array.from(expanded);
}

function hasAny(q: string, phrases: string[]): boolean {
  return phrases.some((p) => q.includes(p));
}

function summarizeRecentLogs(logs: DailyLog[], discreet: boolean): string[] {
  const t = today();
  const recent = logs.filter((l) => {
    const diff = daysBetween(parseKey(l.date), t);
    return diff >= 0 && diff <= 14;
  });
  if (recent.length === 0) return [];

  const notes: string[] = [];
  const sleepLogs = recent.filter((l) => l.sleepHours !== null);
  if (sleepLogs.length >= 2) {
    const avgSleep = sleepLogs.reduce((acc, l) => acc + (l.sleepHours ?? 0), 0) / sleepLogs.length;
    notes.push(
      discreet
        ? `Sleep was logged on ${sleepLogs.length} of the last 14 days.`
        : `Over the last 14 days you logged an average of ${avgSleep.toFixed(1)} hours of sleep across ${sleepLogs.length} days.`
    );
  }

  const moodCounts = new Map<string, number>();
  for (const l of recent) {
    if (l.mood) moodCounts.set(l.mood, (moodCounts.get(l.mood) ?? 0) + 1);
  }
  if (moodCounts.size > 0) {
    const topMood = Array.from(moodCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    notes.push(`Your most frequently logged recent mood was "${topMood[0]}" (${topMood[1]} day${topMood[1] === 1 ? '' : 's'}).`);
  }

  const crampDays = recent.filter((l) => (l.cramps ?? 0) > 0).length;
  if (crampDays > 0) {
    notes.push(`You noted cramps on ${crampDays} day${crampDays === 1 ? '' : 's'} in the past two weeks.`);
  }

  const symCounts = new Map<string, number>();
  for (const l of recent) {
    for (const s of l.symptoms) {
      symCounts.set(s, (symCounts.get(s) ?? 0) + 1);
    }
  }
  if (symCounts.size > 0) {
    const topSyms = Array.from(symCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([s, c]) => `${s} (${c}x)`);
    notes.push(`Recent symptoms logged: ${topSyms.join(', ')}.`);
  }

  return notes;
}

function buildCycleStatusReply(ctx: MiraContext, isLateQuery: boolean): MiraReply {
  const e = ctx.estimate;
  const logs = ctx.logs ?? [];
  const discreet = !!ctx.discreet;

  if (!e || e.cycleDay === undefined) {
    return {
      text: "You haven't logged a period start yet, so I don't know where you are in your cycle. FEMITIENO never guesses a 28-day default. Once you log your first period day, I can track your cycle day and share cycle estimates.",
      lessonId: 'cycle-hormones',
      topic: 'cycle',
      suggestions: ['How do cycles work?', 'What should I log?'],
    };
  }

  const parts: string[] = [];
  if (discreet) {
    parts.push(`Discreet mode is on. You have ${logs.length} local log entries recorded.`);
  } else {
    parts.push(`You are on day ${e.cycleDay} of your current cycle (${phaseLabel(e.phase).toLowerCase()}).`);
  }

  if (e.hasPrediction && e.nextStartEarliest && e.nextStartLatest) {
    if (!discreet) {
      if (e.pastExpectedRange || isLateQuery) {
        parts.push(
          `Your estimated period window was ${rangeText(e.nextStartEarliest, e.nextStartLatest)}, and you are past that range now. Cycles naturally shift with stress, illness, travel, or changing hormones. Only a pregnancy test and a clinician can confirm pregnancy.`
        );
      } else {
        parts.push(
          `Your next period is estimated between ${rangeText(e.nextStartEarliest, e.nextStartLatest)} (${confidenceLabel(e.confidence).toLowerCase()}).`
        );
      }
    } else {
      parts.push(`Confidence for your current estimate is ${confidenceLabel(e.confidence).toLowerCase()}.`);
    }
  } else {
    parts.push('You have one period start logged so far. Logging a second period start unlocks your first prediction range.');
  }

  const recentEvents = (ctx.lifeEvents ?? []).filter((ev) => {
    const diff = daysBetween(parseKey(ev.date), today());
    return diff >= 0 && diff <= 30;
  });
  if (recentEvents.length > 0 && !discreet) {
    const kinds = Array.from(new Set(recentEvents.map((ev) => ev.kind.replace('_', ' '))));
    parts.push(`You logged recent life events (${kinds.join(', ')}), which can shift ovulation and period timing.`);
  }

  if (ctx.mode === 'avoid') {
    parts.push('Reminder: FEMITIENO is not a contraceptive and estimates should not be relied on alone to prevent pregnancy.');
  }

  return {
    text: parts.join('\n\n'),
    lessonId: isLateQuery ? 'puberty-variability' : 'cycle-hormones',
    topic: 'cycle',
    suggestions: ['Am I in my fertile window?', 'How accurate is my estimate?', 'What patterns do you see?'],
  };
}

function buildFertileReply(ctx: MiraContext): MiraReply {
  const e = ctx.estimate;
  const logs = ctx.logs ?? [];
  const discreet = !!ctx.discreet;
  const t = today();

  if (!e || !e.hasPrediction || !e.fertileStart || !e.fertileEnd || !e.ovulationEarliest || !e.ovulationLatest) {
    return {
      text: "I don't have enough completed cycles yet to estimate a fertile window from your logs. Generally, the fertile window spans several days ending around ovulation because sperm can survive for several days while an egg is viable for roughly a day.\n\nIf you track cervical mucus, LH tests, or basal body temperature (BBT), those observations can add context.",
      lessonId: 'ovulation-fertile',
      topic: 'fertile',
      suggestions: ['How do mucus and BBT help?', 'What should I log?'],
    };
  }

  const inFertile = daysBetween(e.fertileStart, t) >= 0 && daysBetween(t, e.fertileEnd) >= 0;
  const parts: string[] = [];
  if (discreet) {
    parts.push(`Your current ovulation estimate uses ${e.ovulationSource === 'calendar' ? 'calendar history' : `${e.ovulationSource.toUpperCase()} observations`} (${confidenceLabel(e.confidence).toLowerCase()}).`);
  } else {
    parts.push(
      inFertile
        ? `Today falls inside your estimated fertile window (${rangeText(e.fertileStart, e.fertileEnd)}).`
        : `Your estimated fertile window is ${rangeText(e.fertileStart, e.fertileEnd)}, with ovulation estimated around ${rangeText(e.ovulationEarliest, e.ovulationLatest)}.`
    );
    const sourceNote =
      e.ovulationSource === 'lh'
        ? 'This estimate was refined by your positive LH test.'
        : e.ovulationSource === 'bbt'
        ? 'This estimate reflects a sustained BBT rise you logged.'
        : 'This is a calendar-based range using a 12–16 day luteal assumption, not a direct ovulation measurement.';
    parts.push(sourceNote);
  }

  // Check recent 7 days of fertility signs
  const recentSigns = logs.filter((l) => {
    const diff = daysBetween(parseKey(l.date), t);
    return diff >= 0 && diff <= 7 && (l.mucus !== null || l.lh !== null || l.bbt !== null);
  });
  if (recentSigns.length > 0 && !discreet) {
    const hasEggWhite = recentSigns.some((l) => l.mucus === 'egg-white' || l.mucus === 'watery');
    const hasPosLh = recentSigns.some((l) => l.lh === 'positive');
    if (hasPosLh) parts.push('You logged a positive LH test in the last 7 days, which often precedes ovulation by 1–2 days.');
    else if (hasEggWhite) parts.push('You logged watery or egg-white cervical mucus recently, which commonly appears near peak fertility.');
  }

  if (ctx.mode === 'avoid') {
    parts.push('Important: FEMITIENO is not a contraceptive. Do not rely on app estimates alone to prevent pregnancy.');
  }

  return {
    text: parts.join('\n\n'),
    lessonId: 'ovulation-fertile',
    topic: 'fertile',
    suggestions: ['How do mucus and BBT help?', 'What is my cycle status?', 'Contraception limits'],
  };
}

function buildPregnancyReply(ctx: MiraContext, q: string): MiraReply {
  const preg = ctx.activePregnancy;
  const discreet = !!ctx.discreet;

  if (q.includes('am i pregnant') || q.includes('could i be pregnant')) {
    return {
      text: "An app cannot tell whether you are pregnant from dates or symptoms. Many early signs overlap with normal cycle changes.\n\nOnly a pregnancy test and a clinician can confirm pregnancy. If your period is late or you've had unprotected sex, taking a test and speaking with a healthcare provider is the clearest step.",
      lessonId: 'pregnancy-postpartum',
      topic: 'pregnancy',
      suggestions: ['How is pregnancy dated?', 'When should I seek care?'],
    };
  }

  if (preg && !discreet) {
    const due = parseKey(preg.dueDate);
    const ga = gestationalAge(due, today());
    const tri = trimesterOf(ga.weeks);
    const sourceText =
      preg.source === 'lmp'
        ? 'from your last menstrual period'
        : preg.source === 'ultrasound'
        ? 'from an ultrasound scan'
        : 'as entered by your clinician';
    return {
      text: `Based on your active pregnancy record (${sourceText}), you are at about ${ga.weeks} weeks and ${ga.days} days (${tri}), with an estimated due date of ${longDate(due)}.\n\nAll dates are estimates and can be revised by a clinician or ultrasound. You can open Pregnancy mode from Today for prenatal checklists and clinic prep.`,
      lessonId: 'pregnancy-postpartum',
      topic: 'pregnancy',
      suggestions: ['When should I seek care?', 'Postpartum & breastfeeding facts'],
    };
  }

  return {
    text: 'Pregnancy is typically dated from the first day of your last period (about 40 weeks), even though conception happens roughly two weeks later. An early ultrasound gives the most accurate dating.\n\nIf you are tracking a pregnancy, you can start Pregnancy mode from the Today or Profile tab.',
    lessonId: 'pregnancy-postpartum',
    topic: 'pregnancy',
    suggestions: ['When should I seek care?', 'Can you get pregnant while breastfeeding?'],
  };
}

function buildPatternsReply(ctx: MiraContext): MiraReply {
  const logs = ctx.logs ?? [];
  const discreet = !!ctx.discreet;

  if (logs.length === 0) {
    return {
      text: "You don't have any daily logs yet, so I can't spot personal patterns yet. Even logging bleeding days, mood, cramps, or sleep a few times a week helps surface useful patterns over time.",
      topic: 'patterns',
      suggestions: ['What should I log?', 'How do cycles work?'],
    };
  }

  const patterns = findPatterns(logs);
  const recentSummary = summarizeRecentLogs(logs, discreet);
  const quality = dataQuality(logs);

  const parts: string[] = [];
  if (patterns.length > 0 && !discreet) {
    const top = patterns
      .slice(0, 3)
      .map((p) => `• ${p.symptom}: noticed around cycle days ${p.dayFrom}–${p.dayTo} in ${p.cycles} of ${p.total} logged cycles`)
      .join('\n');
    parts.push(`Here are recurring patterns in your logs:\n${top}`);
  } else {
    parts.push('I need at least 3 cycles with symptom entries to confirm recurring cycle-day patterns, so here is what I see in your recent logs:');
  }

  if (recentSummary.length > 0) {
    parts.push(recentSummary.join('\n'));
  }

  parts.push(`${quality.headline}. ${quality.details[0]}`);
  parts.push('Patterns in your logs can help you prepare or talk with a clinician, though they are never a diagnosis.');

  return {
    text: parts.join('\n\n'),
    lessonId: 'pms-symptoms',
    topic: 'patterns',
    suggestions: ['How accurate is my estimate?', 'What is my cycle status?'],
  };
}

function buildConfidenceReply(ctx: MiraContext): MiraReply {
  const e = ctx.estimate;
  const logs = ctx.logs ?? [];
  const quality = dataQuality(logs);

  const parts: string[] = [quality.headline + '.'];
  if (e && e.reasons.length > 0) {
    parts.push('Why your estimate looks the way it does:\n• ' + e.reasons.join('\n• '));
  }
  if (e && e.missing.length > 0) {
    parts.push('Optional data that narrows estimates:\n• ' + e.missing.join('\n• '));
  }
  if (parts.length === 1) {
    parts.push(quality.details.join(' '));
  }

  return {
    text: parts.join('\n\n'),
    topic: 'confidence',
    suggestions: ['Explain my chart', 'How do mucus and BBT help?'],
  };
}

function findBestLessonParagraph(q: string): { lesson: Lesson; paraIndex: number; score: number } | null {
  const tokens = tokenize(q);
  let best: { lesson: Lesson; paraIndex: number; score: number } | null = null;

  for (const l of LESSONS) {
    let baseScore = 0;
    const titleLower = l.title.toLowerCase();
    const summaryLower = l.summary.toLowerCase();

    for (const k of l.keywords) {
      if (q.includes(k)) baseScore += k.length * 2.2;
      else if (tokens.some((t) => k.includes(t) || t.includes(k))) baseScore += Math.min(k.length, 5);
    }
    for (const t of tokens) {
      if (titleLower.includes(t)) baseScore += 4;
      if (summaryLower.includes(t)) baseScore += 2.5;
    }

    // Score each paragraph to pick the most relevant answer paragraph
    let bestParaIdx = 0;
    let bestParaScore = -1;
    l.paragraphs.forEach((p, idx) => {
      const pLower = p.toLowerCase();
      let pScore = 0;
      for (const t of tokens) {
        if (pLower.includes(t)) pScore += 3;
      }
      if (pScore > bestParaScore) {
        bestParaScore = pScore;
        bestParaIdx = idx;
      }
    });

    const total = baseScore + Math.max(0, bestParaScore);
    if (total > 0 && (!best || total > best.score)) {
      best = { lesson: l, paraIndex: bestParaIdx, score: total };
    }
  }

  return best && best.score >= 3 ? best : null;
}

export function miraAnswer(input: string, ctx: MiraContext = {}): MiraReply {
  const q = input.toLowerCase().trim();
  if (!q) {
    return {
      text: 'You can ask me about your current cycle status, fertile window, personal symptom patterns, pregnancy dating, contraception basics, or when to seek care.',
      suggestions: ['What is my cycle status?', 'Am I in my fertile window?', 'What patterns do you see?'],
    };
  }

  // 1. Urgent red-flag safety check (highest priority)
  if (RED_FLAGS.some((f) => q.includes(f))) {
    return {
      text: "That sounds like it could be serious. I can't assess emergencies or diagnose. Please contact your local emergency number or go to the nearest health facility now. If you are thinking about harming yourself, please reach out to a crisis service or someone you trust right away. You can open Emergency guidance from the Today tab.",
      urgent: true,
      lessonId: 'seek-care',
      topic: 'urgent',
    };
  }

  // 2. Greetings & thanks
  if (/^(hi|hello|hey|habari|jambo|good morning|good afternoon|good evening)\b/.test(q) && q.split(/\s+/).length <= 5) {
    const e = ctx.estimate;
    const statusLine =
      e && e.cycleDay !== undefined && !ctx.discreet
        ? ` You're currently on day ${e.cycleDay} (${phaseLabel(e.phase).toLowerCase()}).`
        : '';
    return {
      text: `Hi! I'm ready to help.${statusLine} Ask me anything about your logs, cycle estimates, symptoms, or reproductive health topics.`,
      suggestions: ['What is my cycle status?', 'What patterns do you see?', 'Am I in my fertile window?'],
    };
  }
  if (/^(thanks|thank you|asante)\b/.test(q)) {
    return {
      text: "You're welcome! Everything we talk about stays right here on your device. Let me know anytime you want to check your logs or explore a topic.",
      suggestions: ['What is my cycle status?', 'What patterns do you see?'],
    };
  }

  // 3. Follow-up intent ("tell me more", "why", "continue")
  if (
    /^(more|tell me more|continue|next|explain|why\??|details|what else)\b/.test(q) ||
    q === 'elaborate'
  ) {
    if (ctx.lastLessonId) {
      const prevLesson = LESSONS.find((l) => l.id === ctx.lastLessonId);
      if (prevLesson) {
        const nextIdx = (ctx.lastParagraphOffset ?? 0) + 1;
        if (nextIdx < prevLesson.paragraphs.length) {
          const remaining = prevLesson.paragraphs.slice(nextIdx, nextIdx + 2).join('\n\n');
          return {
            text: `${remaining}\n\nFrom "${prevLesson.title}".`,
            lessonId: prevLesson.id,
            topic: ctx.lastTopic,
            paragraphOffset: nextIdx + 1,
            suggestions: nextIdx + 2 < prevLesson.paragraphs.length ? ['Tell me more'] : ['What patterns do you see?', 'What is my cycle status?'],
          };
        }
      }
    }
    if (ctx.lastTopic === 'cycle' || ctx.lastTopic === 'fertile') {
      return buildConfidenceReply(ctx);
    }
  }

  // 4. Diagnosis / confirmation guardrails
  if (hasAny(q, ['diagnos', 'do i have', 'is it normal', 'what is wrong with me'])) {
    return {
      text: "I can't diagnose conditions or tell from symptoms alone whether something is normal for you. A clinician can evaluate your health properly, and your FEMITIENO logs can help you describe what you've noticed.\n\nIf you'd like, I can summarize your recent symptom patterns or share general education.",
      lessonId: 'seek-care',
      topic: 'seek-care',
      suggestions: ['What patterns do you see?', 'When should I seek care?'],
    };
  }

  // 5. Personal cycle status / late period / next period
  if (
    hasAny(q, [
      'my cycle',
      'cycle status',
      'where am i',
      'what day',
      'cycle day',
      'what phase',
      'next period',
      'when is my period',
      'period due',
      'period coming',
      'period late',
      'late period',
      'missed period',
      'period is late',
      'am i late',
    ])
  ) {
    const isLate = hasAny(q, ['late', 'missed', 'delay']);
    return buildCycleStatusReply(ctx, isLate);
  }

  // 6. Personal fertile window / ovulation
  if (
    hasAny(q, [
      'am i fertile',
      'fertile window',
      'when do i ovulate',
      'when will i ovulate',
      'ovulating',
      'ovulation day',
      'fertile today',
      'chance of pregnancy',
      'can i get pregnant today',
    ])
  ) {
    return buildFertileReply(ctx);
  }

  // 7. Personal pregnancy status & dating
  if (hasAny(q, ['am i pregnant', 'could i be pregnant', 'how many weeks', 'my due date', 'trimester', 'pregnancy dating', 'due date'])) {
    return buildPregnancyReply(ctx, q);
  }

  // 8. Personal patterns / symptom history / what's in my logs
  if (
    hasAny(q, [
      'my pattern',
      'patterns',
      'my symptom',
      'my mood',
      'my sleep',
      'my cramps',
      'my logs',
      'summarize my',
      'what do you see',
      'why am i tired',
    ])
  ) {
    return buildPatternsReply(ctx);
  }

  // 9. Confidence / accuracy / what to log
  if (
    hasAny(q, [
      'accurate',
      'accuracy',
      'confident',
      'confidence',
      'why is my range',
      'range wide',
      'what should i log',
      'improve estimate',
      'improve prediction',
    ])
  ) {
    return buildConfidenceReply(ctx);
  }

  // 10. Myth checks
  if (hasAny(q, ['28 days', 'always 28', 'every cycle is 28'])) {
    return {
      text: `Myth vs. Fact: ${MYTH_FACTS[0].fact}`,
      lessonId: 'cycle-hormones',
      topic: 'myth',
      suggestions: ['What is my cycle status?', 'How do cycles work?'],
    };
  }
  if (hasAny(q, ['pregnant during my period', 'pregnant on my period', 'sex on period', 'during period'])) {
    return {
      text: `Myth vs. Fact: ${MYTH_FACTS[2].fact}`,
      lessonId: 'ovulation-fertile',
      topic: 'myth',
      suggestions: ['Am I in my fertile window?', 'Contraception limits'],
    };
  }
  if (hasAny(q, ['breastfeeding prevent', 'breastfeeding birth control', 'lactational'])) {
    return {
      text: `Myth vs. Fact: ${MYTH_FACTS[3].fact}`,
      lessonId: 'pregnancy-postpartum',
      topic: 'myth',
      suggestions: ['Contraception limits', 'Pregnancy dating'],
    };
  }

  // 11. Glossary definitions ("what is luteal phase?", "define amenorrhoea")
  if (hasAny(q, ['what is', 'what does', 'mean', 'define', 'definition', 'glossary'])) {
    for (const [term, def] of Object.entries(GLOSSARY)) {
      if (q.includes(term.toLowerCase())) {
        return {
          text: `${term}: ${def}`,
          topic: 'glossary',
          suggestions: ['Tell me more', 'How do cycles work?'],
        };
      }
    }
  }

  // 12. Weighted educational lesson search (returns best matching paragraph)
  const match = findBestLessonParagraph(q);
  if (match) {
    const { lesson, paraIndex } = match;
    const para = lesson.paragraphs[paraIndex];
    return {
      text: `${para}\n\nFrom "${lesson.title}"${lesson.reviewedOn ? '' : ' (general education, not yet clinician-reviewed)'}. Ask "tell me more" for more from this lesson, or ask a clinician about anything personal.`,
      lessonId: lesson.id,
      topic: lesson.id,
      paragraphOffset: paraIndex,
      suggestions:
        paraIndex + 1 < lesson.paragraphs.length
          ? ['Tell me more', 'What is my cycle status?']
          : ['What patterns do you see?', 'What is my cycle status?'],
    };
  }

  // 13. Fallback glossary check without "what is" prefix
  for (const [term, def] of Object.entries(GLOSSARY)) {
    if (q.includes(term.toLowerCase())) {
      return {
        text: `${term}: ${def}`,
        topic: 'glossary',
        suggestions: ['How do cycles work?', 'Am I in my fertile window?'],
      };
    }
  }

  return {
    text: "I'm not sure how to answer that reliably from my local knowledge and your logs, and I'd rather be honest than guess. Try asking about your cycle status, fertile window, symptom patterns, pregnancy dating, contraception, or when to seek care.",
    suggestions: ['What is my cycle status?', 'What patterns do you see?', 'Am I in my fertile window?'],
  };
}

export function buildMiraContextSummary(ctx: MiraContext): string {
  if (ctx.discreet) {
    return 'Discreet mode is active. Do not display specific cycle dates or sensitive values unless the user asks in general educational terms.';
  }
  const lines: string[] = [];
  const e = ctx.estimate;
  const logs = ctx.logs ?? [];

  if (ctx.mode) {
    lines.push(`User tracking goal: ${ctx.mode}.`);
  }
  if (e) {
    if (e.cycleDay !== undefined) {
      lines.push(`Current cycle day: ${e.cycleDay}, phase: ${phaseLabel(e.phase)}.`);
    }
    if (e.hasPrediction && e.nextStartEarliest && e.nextStartLatest) {
      lines.push(
        `Estimated next period window: ${rangeText(e.nextStartEarliest, e.nextStartLatest)} (${confidenceLabel(e.confidence)}).`
      );
    }
    if (e.hasPrediction && e.fertileStart && e.fertileEnd) {
      lines.push(`Estimated fertile window: ${rangeText(e.fertileStart, e.fertileEnd)} (source: ${e.ovulationSource}).`);
    }
    if (e.stats && e.stats.lengths.length > 0) {
      lines.push(
        `Logged cycle lengths: ${e.stats.lengths.join(', ')} days (mean ${e.stats.mean.toFixed(1)} days).`
      );
    }
  }
  if (ctx.activePregnancy) {
    const due = parseKey(ctx.activePregnancy.dueDate);
    const ga = gestationalAge(due, today());
    lines.push(
      `Active pregnancy: ${ga.weeks}w ${ga.days}d (${trimesterOf(ga.weeks)}), estimated due date ${longDate(due)}.`
    );
  }
  const patterns = findPatterns(logs);
  if (patterns.length > 0) {
    lines.push(
      'Recurring symptom patterns: ' +
        patterns
          .slice(0, 3)
          .map((p) => `${p.symptom} (days ${p.dayFrom}-${p.dayTo}, ${p.cycles}/${p.total} cycles)`)
          .join('; ')
    );
  }
  const recent = summarizeRecentLogs(logs, false);
  if (recent.length > 0) {
    lines.push(...recent);
  }
  return lines.join('\n');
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
