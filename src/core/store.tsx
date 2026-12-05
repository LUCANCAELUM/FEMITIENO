import React, { createContext, useContext, useMemo, useState } from 'react';
import { addDays, dkey, today } from './dateUtil';
import { LocaleCode } from './i18n';
import {
  Appointment,
  AttachmentThumb,
  BleedingLevel,
  CrampsLevel,
  DailyLog,
  isLogEmpty,
  LearningProgress,
  LifeEvent,
  LogHistoryEntry,
  MoodValue,
  PregnancyRecord,
  QuestionItem,
  Scale3,
} from './models';
import { Estimate, estimateCycle } from './predictor';
import { BbtRow } from './bbtImport';

const STORAGE_KEY = 'femitieno_local_store_v1';

interface StoreData {
  prefs: Record<string, string>;
  logs: Record<string, DailyLog>;
  history: LogHistoryEntry[];
  pregnancies: PregnancyRecord[];
  appointments: Appointment[];
  questions: QuestionItem[];
  lifeEvents: LifeEvent[];
  learningProgress: Record<string, LearningProgress>;
  attachments: AttachmentThumb[];
  nextId: number;
}

const DEFAULT_DATA: StoreData = {
  prefs: {},
  logs: {},
  history: [],
  pregnancies: [],
  appointments: [],
  questions: [],
  lifeEvents: [],
  learningProgress: {},
  attachments: [],
  nextId: 1,
};

function loadStore(): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      prefs: parsed.prefs ?? {},
      logs: parsed.logs ?? {},
      history: parsed.history ?? [],
      pregnancies: parsed.pregnancies ?? [],
      appointments: parsed.appointments ?? [],
      questions: parsed.questions ?? [],
      lifeEvents: parsed.lifeEvents ?? [],
      learningProgress: parsed.learningProgress ?? {},
      attachments: parsed.attachments ?? [],
      nextId: parsed.nextId ?? 1,
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveStore(data: StoreData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded or unavailable in private mode
  }
}

interface StoreContextValue {
  prefs: Record<string, string>;
  locale: LocaleCode;
  prefFlag: (k: string, def?: boolean) => boolean;
  prefStr: (k: string, def?: string) => string;
  setPref: (k: string, v: string) => void;
  removePref: (k: string) => void;

  logs: DailyLog[];
  logFor: (dateKey: string) => DailyLog | null;
  upsertLog: (log: DailyLog, reason?: string) => void;
  historyFor: (dateKey: string) => LogHistoryEntry[];
  totalHistoryCount: number;

  estimate: Estimate;

  activePregnancy: PregnancyRecord | null;
  lastPregnancy: PregnancyRecord | null;
  savePregnancy: (p: Omit<PregnancyRecord, 'id'> & { id?: number }) => void;

  appointments: Appointment[];
  addAppointment: (title: string, at: string, notes?: string | null) => void;
  setAppointmentDone: (id: number, done: boolean) => void;
  deleteAppointment: (id: number) => void;

  questions: QuestionItem[];
  addQuestion: (text: string) => void;
  setQuestionDone: (id: number, done: boolean) => void;
  deleteQuestion: (id: number) => void;

  lifeEvents: LifeEvent[];
  addLifeEvent: (date: string, kind: LifeEvent['kind'], note?: string | null) => void;
  deleteLifeEvent: (id: number) => void;

  learningProgress: Record<string, LearningProgress>;
  saveProgress: (lessonId: string, opts: { completed?: boolean; score?: number; revisit?: boolean }) => void;

  attachments: AttachmentThumb[];
  attachmentsFor: (dateKey: string) => AttachmentThumb[];
  addAttachment: (dateKey: string, dataUrl: string, bytes: number) => void;
  deleteAttachment: (id: string) => void;

  applyBbtImport: (rows: BbtRow[], overwrite: boolean) => { added: number; updated: number; keptExisting: number };

  loadDemo: () => void;
  clearDemo: () => void;
  deleteAllData: () => void;
  exportJsonBackup: () => string;
  restoreJsonBackup: (jsonText: string, strategy: 'keepNewer' | 'keepMine' | 'preferBackup') => { added: number; conflicts: number; keptLocal: number; tookBackup: number };
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<StoreData>(() => loadStore());

  const update = (mutator: (prev: StoreData) => StoreData) => {
    setData((prev) => {
      const next = mutator(prev);
      saveStore(next);
      return next;
    });
  };

  const logs = useMemo(
    () => Object.values(data.logs).sort((a, b) => a.date.localeCompare(b.date)),
    [data.logs]
  );

  const estimate = useMemo(() => estimateCycle(logs, today()), [logs]);

  const prefFlag = (k: string, def = false) => {
    const v = data.prefs[k];
    if (v === undefined) return def;
    return v === '1' || v === 'true';
  };

  const prefStr = (k: string, def = '') => data.prefs[k] ?? def;

  const locale: LocaleCode = data.prefs['locale'] === 'sw' ? 'sw' : 'en';

  const setPref = (k: string, v: string) =>
    update((prev) => ({ ...prev, prefs: { ...prev.prefs, [k]: v } }));

  const removePref = (k: string) =>
    update((prev) => {
      const nextPrefs = { ...prev.prefs };
      delete nextPrefs[k];
      return { ...prev, prefs: nextPrefs };
    });

  const logFor = (dateKey: string) => data.logs[dateKey] ?? null;

  const upsertLog = (l: DailyLog, reason = 'edit') =>
    update((prev) => {
      const existing = prev.logs[l.date];
      const nextHistory = [...prev.history];
      if (existing) {
        nextHistory.unshift({
          date: l.date,
          changedAt: new Date().toISOString(),
          reason,
          snapshot: existing,
        });
      }
      const nextLogs = { ...prev.logs };
      if (isLogEmpty(l)) {
        delete nextLogs[l.date];
      } else {
        nextLogs[l.date] = {
          ...l,
          updatedAt: new Date().toISOString(),
        };
      }
      return { ...prev, logs: nextLogs, history: nextHistory };
    });

  const historyFor = (dateKey: string) => data.history.filter((h) => h.date === dateKey);

  const activePregnancy = useMemo(() => {
    const active = data.pregnancies.filter((p) => p.status === 'active');
    return active.length > 0 ? active[active.length - 1] : null;
  }, [data.pregnancies]);

  const lastPregnancy = useMemo(() => {
    return data.pregnancies.length > 0 ? data.pregnancies[data.pregnancies.length - 1] : null;
  }, [data.pregnancies]);

  const savePregnancy = (p: Omit<PregnancyRecord, 'id'> & { id?: number }) =>
    update((prev) => {
      if (p.id === undefined) {
        const id = prev.nextId;
        return {
          ...prev,
          nextId: id + 1,
          pregnancies: [...prev.pregnancies, { ...p, id }],
        };
      }
      return {
        ...prev,
        pregnancies: prev.pregnancies.map((item) => (item.id === p.id ? { ...p, id: item.id } : item)),
      };
    });

  const addAppointment = (title: string, at: string, notes?: string | null) =>
    update((prev) => {
      const id = prev.nextId;
      return {
        ...prev,
        nextId: id + 1,
        appointments: [...prev.appointments, { id, title, at, notes: notes ?? null, done: false }].sort((a, b) =>
          a.at.localeCompare(b.at)
        ),
      };
    });

  const setAppointmentDone = (id: number, done: boolean) =>
    update((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, done } : a)),
    }));

  const deleteAppointment = (id: number) =>
    update((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== id),
    }));

  const addQuestion = (text: string) =>
    update((prev) => {
      const id = prev.nextId;
      return {
        ...prev,
        nextId: id + 1,
        questions: [...prev.questions, { id, text, done: false }],
      };
    });

  const setQuestionDone = (id: number, done: boolean) =>
    update((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, done } : q)),
    }));

  const deleteQuestion = (id: number) =>
    update((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
    }));

  const addLifeEvent = (date: string, kind: LifeEvent['kind'], note?: string | null) =>
    update((prev) => {
      const id = prev.nextId;
      return {
        ...prev,
        nextId: id + 1,
        lifeEvents: [{ id, date, kind, note: note ?? null }, ...prev.lifeEvents].sort((a, b) =>
          b.date.localeCompare(a.date)
        ),
      };
    });

  const deleteLifeEvent = (id: number) =>
    update((prev) => ({
      ...prev,
      lifeEvents: prev.lifeEvents.filter((e) => e.id !== id),
    }));

  const saveProgress = (lessonId: string, opts: { completed?: boolean; score?: number; revisit?: boolean }) =>
    update((prev) => {
      const cur = prev.learningProgress[lessonId] ?? { lessonId, completed: false, revisit: false };
      const bestScore =
        opts.score === undefined
          ? cur.bestScore
          : cur.bestScore !== undefined && cur.bestScore !== null && cur.bestScore > opts.score
          ? cur.bestScore
          : opts.score;
      return {
        ...prev,
        learningProgress: {
          ...prev.learningProgress,
          [lessonId]: {
            lessonId,
            completed: opts.completed ?? cur.completed,
            bestScore,
            revisit: opts.revisit ?? cur.revisit,
          },
        },
      };
    });

  const attachmentsFor = (dateKey: string) => data.attachments.filter((a) => a.date === dateKey);

  const addAttachment = (dateKey: string, dataUrl: string, bytes: number) =>
    update((prev) => ({
      ...prev,
      attachments: [
        ...prev.attachments,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: dateKey,
          dataUrl,
          bytes,
          createdAt: new Date().toISOString(),
        },
      ],
    }));

  const deleteAttachment = (id: string) =>
    update((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== id),
    }));

  const applyBbtImport = (rows: BbtRow[], overwrite: boolean) => {
    let added = 0;
    let updated = 0;
    let keptExisting = 0;
    update((prev) => {
      const nextLogs = { ...prev.logs };
      const nextHistory = [...prev.history];
      for (const r of rows) {
        const existing = nextLogs[r.date];
        if (!existing) {
          nextLogs[r.date] = {
            date: r.date,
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
            bbt: r.celsius,
            intercourse: null,
            symptoms: [],
            source: 'user',
            updatedAt: new Date().toISOString(),
          };
          added++;
        } else if (existing.bbt !== null && !overwrite) {
          keptExisting++;
        } else if (existing.bbt === r.celsius) {
          keptExisting++;
        } else {
          nextHistory.unshift({
            date: r.date,
            changedAt: new Date().toISOString(),
            reason: 'import',
            snapshot: existing,
          });
          nextLogs[r.date] = {
            ...existing,
            bbt: r.celsius,
            source: 'user',
            updatedAt: new Date().toISOString(),
          };
          updated++;
        }
      }
      return { ...prev, logs: nextLogs, history: nextHistory };
    });
    return { added, updated, keptExisting };
  };

  const loadDemo = () =>
    update((prev) => {
      let seed = 7;
      const nextRand = (n: number) => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed % n;
      };
      const t = today();
      const tKey = dkey(t);
      const lengths = [29, 31, 27, 30, 33, 28, 30];
      let start = addDays(t, -(lengths.reduce((a, b) => a + b, 0) + 12));
      const moods: MoodValue[] = ['calm', 'happy', 'tired', 'irritable', 'anxious'];
      const nextLogs = { ...prev.logs };

      const put = (l: DailyLog) => {
        if (nextLogs[l.date]) return;
        l.source = 'demo';
        l.updatedAt = new Date().toISOString();
        nextLogs[l.date] = l;
      };

      for (let c = 0; c <= lengths.length; c++) {
        const len = c < lengths.length ? lengths[c] : 30;
        for (let d = 0; d < 5; d++) {
          const day = addDays(start, d);
          const dk = dkey(day);
          if (dk > tKey) break;
          put({
            date: dk,
            bleeding: ([3, 4, 3, 2, 1][d] as BleedingLevel),
            cramps: (d < 2 ? 1 + nextRand(2) : 0) as CrampsLevel,
            energy: null,
            libido: null,
            mood: moods[nextRand(moods.length)],
            mucus: null,
            contraception: null,
            medications: null,
            notes: null,
            lh: null,
            sleepHours: null,
            bbt: null,
            intercourse: null,
            symptoms: d < 2 ? ['cramps', 'fatigue'] : [],
            source: 'demo',
          });
        }
        const ov = len - 14;
        for (let d = 6; d < len; d++) {
          const day = addDays(start, d);
          const dk = dkey(day);
          if (dk > tKey) break;
          put({
            date: dk,
            bleeding: null,
            cramps: null,
            energy: (1 + nextRand(3)) as Scale3,
            libido: null,
            mood: null,
            mucus: d >= ov - 5 && d <= ov ? (d >= ov - 1 ? 'egg-white' : 'creamy') : null,
            contraception: null,
            medications: null,
            notes: null,
            lh: d === ov - 1 ? 'positive' : null,
            sleepHours: null,
            bbt: Number((36.3 + (d >= ov ? 0.35 : 0) + nextRand(10) / 100).toFixed(2)),
            intercourse: null,
            symptoms: d >= len - 4 ? ['bloating', 'headache'] : [],
            source: 'demo',
          });
        }
        start = addDays(start, len);
      }

      return {
        ...prev,
        logs: nextLogs,
        prefs: { ...prev.prefs, demo_active: '1' },
      };
    });

  const clearDemo = () =>
    update((prev) => {
      const nextLogs: Record<string, DailyLog> = {};
      const demoDates = new Set<string>();
      for (const [k, v] of Object.entries(prev.logs)) {
        if (v.source === 'demo') demoDates.add(k);
        else nextLogs[k] = v;
      }
      return {
        ...prev,
        logs: nextLogs,
        history: prev.history.filter((h) => !demoDates.has(h.date)),
        prefs: { ...prev.prefs, demo_active: '0' },
      };
    });

  const deleteAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setData(structuredClone(DEFAULT_DATA));
  };

  const exportJsonBackup = () => {
    const cleanLogs: Record<string, DailyLog> = {};
    for (const [k, v] of Object.entries(data.logs)) {
      if (v.source !== 'demo') cleanLogs[k] = v;
    }
    const cleanPrefs = { ...data.prefs };
    delete cleanPrefs.demo_active;
    return JSON.stringify(
      {
        format: 'femitieno-backup',
        schema: 1,
        created_at: new Date().toISOString(),
        logs: cleanLogs,
        history: data.history,
        pregnancies: data.pregnancies,
        appointments: data.appointments,
        questions: data.questions,
        lifeEvents: data.lifeEvents,
        learningProgress: data.learningProgress,
        prefs: cleanPrefs,
      },
      null,
      2
    );
  };

  const restoreJsonBackup = (
    jsonText: string,
    strategy: 'keepNewer' | 'keepMine' | 'preferBackup'
  ) => {
    const parsed = JSON.parse(jsonText) as Partial<StoreData> & { format?: string };
    if (parsed.format !== 'femitieno-backup') {
      throw new Error('This file is not a valid FEMITIENO backup.');
    }
    let added = 0;
    let conflicts = 0;
    let keptLocal = 0;
    let tookBackup = 0;

    update((prev) => {
      const nextLogs = { ...prev.logs };
      const nextHistory = [...prev.history];
      const incomingLogs = parsed.logs ?? {};
      for (const [dk, inc] of Object.entries(incomingLogs)) {
        const local = nextLogs[dk];
        if (!local) {
          nextLogs[dk] = inc;
          added++;
          continue;
        }
        const same =
          JSON.stringify({ ...local, updatedAt: undefined, source: undefined }) ===
          JSON.stringify({ ...inc, updatedAt: undefined, source: undefined });
        if (same) continue;
        conflicts++;
        const takeBackup =
          strategy === 'preferBackup'
            ? true
            : strategy === 'keepMine'
            ? false
            : (inc.updatedAt ?? '') > (local.updatedAt ?? '');
        if (takeBackup) {
          nextHistory.unshift({
            date: dk,
            changedAt: new Date().toISOString(),
            reason: 'restore-replaced',
            snapshot: local,
          });
          nextLogs[dk] = inc;
          tookBackup++;
        } else {
          keptLocal++;
        }
      }
      const nextPrefs = { ...prev.prefs };
      for (const [pk, pv] of Object.entries(parsed.prefs ?? {})) {
        if (!(pk in nextPrefs) || strategy === 'preferBackup') nextPrefs[pk] = pv;
      }
      return {
        ...prev,
        logs: nextLogs,
        history: nextHistory,
        prefs: nextPrefs,
        learningProgress: { ...(parsed.learningProgress ?? {}), ...prev.learningProgress },
      };
    });

    return { added, conflicts, keptLocal, tookBackup };
  };

  return (
    <StoreContext.Provider
      value={{
        prefs: data.prefs,
        locale,
        prefFlag,
        prefStr,
        setPref,
        removePref,
        logs,
        logFor,
        upsertLog,
        historyFor,
        totalHistoryCount: data.history.length,
        estimate,
        activePregnancy,
        lastPregnancy,
        savePregnancy,
        appointments: data.appointments,
        addAppointment,
        setAppointmentDone,
        deleteAppointment,
        questions: data.questions,
        addQuestion,
        setQuestionDone,
        deleteQuestion,
        lifeEvents: data.lifeEvents,
        addLifeEvent,
        deleteLifeEvent,
        learningProgress: data.learningProgress,
        saveProgress,
        attachments: data.attachments,
        attachmentsFor,
        addAttachment,
        deleteAttachment,
        applyBbtImport,
        loadDemo,
        clearDemo,
        deleteAllData,
        exportJsonBackup,
        restoreJsonBackup,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
