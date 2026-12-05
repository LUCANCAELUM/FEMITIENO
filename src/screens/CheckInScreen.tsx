import React, { useState } from 'react';
import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { dkey, today } from '../core/dateUtil';
import { tr } from '../core/i18n';
import { BleedingLevel, CrampsLevel, createEmptyLog, DailyLog, MoodValue, Scale3 } from '../core/models';
import { useStore } from '../core/store';
import { MiraAvatar } from '../components/Scene3D';
import { Disclaimer } from '../components/Widgets';

interface StepDef {
  id: 'bleeding' | 'cramps' | 'mood' | 'energy' | 'sleep';
  prompt: string;
  options: { key: string; label: string }[];
}

const STEPS: StepDef[] = [
  {
    id: 'bleeding',
    prompt: 'Is there any bleeding today?',
    options: [
      { key: '0', label: 'None' },
      { key: '1', label: 'Spotting' },
      { key: '2', label: 'Light' },
      { key: '3', label: 'Medium' },
      { key: '4', label: 'Heavy' },
    ],
  },
  {
    id: 'cramps',
    prompt: 'Any cramps or pain?',
    options: [
      { key: '0', label: 'None' },
      { key: '1', label: 'Mild' },
      { key: '2', label: 'Moderate' },
      { key: '3', label: 'Severe' },
    ],
  },
  {
    id: 'mood',
    prompt: 'How is your mood?',
    options: [
      { key: 'happy', label: 'Happy' },
      { key: 'calm', label: 'Calm' },
      { key: 'tired', label: 'Tired' },
      { key: 'irritable', label: 'Irritable' },
      { key: 'anxious', label: 'Anxious' },
      { key: 'low', label: 'Low' },
    ],
  },
  {
    id: 'energy',
    prompt: 'How is your energy?',
    options: [
      { key: '1', label: 'Low' },
      { key: '2', label: 'Medium' },
      { key: '3', label: 'High' },
    ],
  },
  {
    id: 'sleep',
    prompt: 'About how many hours did you sleep?',
    options: [
      { key: '5', label: '≤5' },
      { key: '6', label: '6' },
      { key: '7', label: '7' },
      { key: '8', label: '8' },
      { key: '9', label: '9+' },
    ],
  },
];

export const CheckInScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { locale, prefFlag, prefStr, logFor, upsertLog } = useStore();
  const mira = prefFlag('mira_enabled', true);
  const miraName = prefStr('mira_name', 'MIRA');
  const tKey = dkey(today());

  const [stepIdx, setStepIdx] = useState(0);
  const [log, setLog] = useState<DailyLog>(() => {
    const cur = logFor(tKey);
    return cur ? { ...cur, symptoms: [...cur.symptoms] } : createEmptyLog(tKey);
  });

  const answer = (id: StepDef['id'], val: string | null) => {
    const nextLog = { ...log };
    if (val !== null) {
      if (id === 'bleeding') nextLog.bleeding = Number(val) as BleedingLevel;
      if (id === 'cramps') nextLog.cramps = Number(val) as CrampsLevel;
      if (id === 'mood') nextLog.mood = val as MoodValue;
      if (id === 'energy') nextLog.energy = Number(val) as Scale3;
      if (id === 'sleep') nextLog.sleepHours = Number(val);
    }
    setLog(nextLog);
    const nextIdx = stepIdx + 1;
    setStepIdx(nextIdx);
    if (nextIdx >= STEPS.length) {
      upsertLog(nextLog, 'check-in');
    }
  };

  const done = stepIdx >= STEPS.length;
  const step = !done ? STEPS[stepIdx] : null;

  return (
    <div
      className="flex-1 flex flex-col p-5"
      style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center gap-2 mb-4">
        <button type="button" onClick={onClose} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Close">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-lg font-bold">{tr('Daily check-in', locale)}</h1>
      </div>

      {mira && (
        <div className="flex justify-center mb-3">
          <MiraAvatar speaking={false} size={110} />
        </div>
      )}

      {!done && step ? (
        <div className="flex-1 flex flex-col items-center text-center space-y-5 pt-2">
          <span className="text-xs font-medium" style={{ color: 'var(--femi-muted)' }}>
            {stepIdx + 1} of {STEPS.length}
          </span>
          <h2 className="text-xl font-semibold">
            {mira ? `${miraName}: ${step.prompt}` : step.prompt}
          </h2>
          <div className="flex flex-wrap justify-center gap-2.5">
            {step.options.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => answer(step.id, o.key)}
                className="px-4 py-2.5 rounded-2xl text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--femi-primary-soft)',
                  color: 'var(--femi-primary)',
                }}
              >
                {tr(o.label, locale)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" onClick={() => answer(step.id, null)} className="femi-btn-outlined px-4 text-xs font-medium cursor-pointer">
              {tr('Not sure', locale)}
            </button>
            <button type="button" onClick={() => answer(step.id, null)} className="femi-btn-outlined px-4 text-xs font-medium cursor-pointer">
              {tr('Prefer not to say', locale)}
            </button>
            <button type="button" onClick={() => answer(step.id, null)} className="px-3 text-xs font-medium cursor-pointer" style={{ color: 'var(--femi-primary)' }}>
              Skip
            </button>
          </div>
          {step.id === 'cramps' && (
            <div className="w-full pt-2 text-left">
              <Disclaimer
                icon="warn"
                text="If you have sudden severe pain, heavy bleeding with faintness, or fever with pelvic pain, seek urgent local care. See Emergency guidance."
              />
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
          <CheckCircle2 size={64} style={{ color: 'var(--femi-secondary)' }} />
          <h2 className="text-xl font-bold">{tr('Saved on this device.', locale)}</h2>
          <p className="text-sm" style={{ color: 'var(--femi-muted)' }}>
            {tr('Skipped questions were left empty.', locale)}
          </p>
          <button type="button" onClick={onClose} className="femi-btn-primary px-8 text-sm font-semibold mt-4 cursor-pointer">
            {tr('Done', locale)}
          </button>
        </div>
      )}
    </div>
  );
};
