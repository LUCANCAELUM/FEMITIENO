import { dkey, parseKey } from './dateUtil';

export type BleedingLevel = 0 | 1 | 2 | 3 | 4; // 0 none, 1 spotting, 2 light, 3 medium, 4 heavy
export type CrampsLevel = 0 | 1 | 2 | 3; // 0 none .. 3 severe
export type Scale3 = 1 | 2 | 3; // 1 low .. 3 high
export type LhResult = 'negative' | 'positive' | 'unclear';
export type MoodValue = 'happy' | 'calm' | 'tired' | 'irritable' | 'anxious' | 'low';
export type MucusValue = 'dry' | 'sticky' | 'creamy' | 'watery' | 'egg-white';

export interface DailyLog {
  date: string; // YYYY-MM-DD
  bleeding: BleedingLevel | null;
  cramps: CrampsLevel | null;
  energy: Scale3 | null;
  libido: Scale3 | null;
  mood: MoodValue | null;
  mucus: MucusValue | null;
  contraception: string | null;
  medications: string | null;
  notes: string | null;
  lh: LhResult | null;
  sleepHours: number | null;
  bbt: number | null;
  intercourse: boolean | null;
  symptoms: string[];
  source: 'user' | 'demo';
  updatedAt?: string;
}

export function createEmptyLog(date: Date | string): DailyLog {
  return {
    date: typeof date === 'string' ? date : dkey(date),
    bleeding: null,
    cramps: null,
    energy: null,
    libido: null,
    mood: null,
    mucus: null,
    contraception: null,
    medications: null,
    notes: null,
    lh: null,
    sleepHours: null,
    bbt: null,
    intercourse: null,
    symptoms: [],
    source: 'user',
  };
}

export function isLogEmpty(l: DailyLog): boolean {
  return (
    l.bleeding === null &&
    l.cramps === null &&
    l.energy === null &&
    l.libido === null &&
    l.mood === null &&
    l.mucus === null &&
    l.contraception === null &&
    (!l.medications || l.medications.length === 0) &&
    (!l.notes || l.notes.length === 0) &&
    l.lh === null &&
    l.sleepHours === null &&
    l.bbt === null &&
    l.intercourse === null &&
    l.symptoms.length === 0
  );
}

export function logDate(l: DailyLog): Date {
  return parseKey(l.date);
}

export interface LogHistoryEntry {
  date: string;
  changedAt: string;
  reason: string;
  snapshot: DailyLog;
}

export interface PregnancyRecord {
  id: number;
  source: 'lmp' | 'ultrasound' | 'clinician';
  sourceDate: string; // YYYY-MM-DD
  gaDaysAtSource: number;
  dueDate: string; // YYYY-MM-DD
  status: 'active' | 'ended';
  outcome?: 'birth' | 'loss' | 'other' | null;
}

export interface Appointment {
  id: number;
  title: string;
  at: string; // ISO string
  notes?: string | null;
  done: boolean;
}

export interface QuestionItem {
  id: number;
  text: string;
  done: boolean;
}

export interface LifeEvent {
  id: number;
  date: string; // YYYY-MM-DD
  kind: 'travel' | 'illness' | 'stress' | 'schedule' | 'medication' | 'pregnancy_test' | 'other';
  note?: string | null;
}

export interface LearningProgress {
  lessonId: string;
  completed: boolean;
  bestScore?: number | null;
  revisit: boolean;
}

export interface PredictionSnapshot {
  day: string;
  algoVersion: string;
  logCount: number;
  output: unknown;
  createdAt: string;
}

export interface AttachmentThumb {
  id: string;
  date: string;
  dataUrl: string;
  bytes: number;
  createdAt: string;
}
