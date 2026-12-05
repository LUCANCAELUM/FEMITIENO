import React, { useState } from 'react';
import { Camera, History, PlusCircle, Trash2, X } from 'lucide-react';
import { longDate, parseKey } from '../core/dateUtil';
import { tr } from '../core/i18n';
import {
  BleedingLevel,
  CrampsLevel,
  createEmptyLog,
  DailyLog,
  LhResult,
  MoodValue,
  MucusValue,
  Scale3,
} from '../core/models';
import { useStore } from '../core/store';
import { ChoiceRow, ConfirmModal, Disclaimer } from './Widgets';

const COMMON_SYMPTOMS = [
  'cramps',
  'bloating',
  'headache',
  'fatigue',
  'breast tenderness',
  'back pain',
  'nausea',
  'acne',
  'cravings',
  'insomnia',
  'spotting',
];

export const LogSheetModal: React.FC<{
  dateKey: string | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}> = ({ dateKey, onClose, onSaved }) => {
  const {
    locale,
    logFor,
    upsertLog,
    historyFor,
    prefFlag,
    setPref,
    attachmentsFor,
    addAttachment,
    deleteAttachment,
  } = useStore();

  const existing = dateKey ? logFor(dateKey) : null;
  const [log, setLog] = useState<DailyLog>(() =>
    existing ? { ...existing, symptoms: [...existing.symptoms] } : createEmptyLog(dateKey ?? '2026-01-01')
  );
  const [bbtInput, setBbtInput] = useState<string>(() => (existing?.bbt !== null && existing?.bbt !== undefined ? String(existing.bbt) : ''));
  const [medsInput, setMedsInput] = useState<string>(() => existing?.medications ?? '');
  const [notesInput, setNotesInput] = useState<string>(() => existing?.notes ?? '');
  const [customTag, setCustomTag] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmPhotoConsent, setConfirmPhotoConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!dateKey) return null;

  const hideSexual = prefFlag('hide_sexual');
  const history = historyFor(dateKey);
  const photos = attachmentsFor(dateKey);
  const allSymptoms = Array.from(new Set([...COMMON_SYMPTOMS, ...log.symptoms]));

  const handleSave = () => {
    setError(null);
    let parsedBbt: number | null = null;
    if (bbtInput.trim() !== '') {
      const v = Number(bbtInput.trim());
      if (!Number.isFinite(v) || v < 34 || v > 42) {
        setError('Temperature looks outside 34–42 °C. Leave empty if unsure.');
        return;
      }
      parsedBbt = v;
    }
    const updated: DailyLog = {
      ...log,
      date: dateKey,
      bbt: parsedBbt,
      medications: medsInput.trim() || null,
      notes: notesInput.trim() || null,
      source: 'user',
    };
    upsertLog(updated, 'edit');
    onSaved(tr('Saved on this device', locale));
    onClose();
  };

  const addCustom = () => {
    const t = customTag.trim().toLowerCase();
    if (!t) return;
    if (!log.symptoms.includes(t)) {
      setLog((prev) => ({ ...prev, symptoms: [...prev.symptoms, t] }));
    }
    setCustomTag('');
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addAttachment(dateKey, reader.result, file.size);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-[460px] max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-3"
        style={{
          backgroundColor: 'var(--femi-card)',
          color: 'var(--femi-on-surface)',
          paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">{longDate(parseKey(dateKey))}</h2>
            <p className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              {tr('Everything is optional. "Not sure" leaves a field empty.', locale)}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:opacity-75 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {log.source === 'demo' && (
          <Disclaimer text="This day is sample data. Saving it converts it to your own entry." />
        )}

        <ChoiceRow<BleedingLevel>
          label="Bleeding"
          value={log.bleeding}
          onChanged={(v) => setLog((p) => ({ ...p, bleeding: v }))}
          options={[
            { key: 0, label: 'None' },
            { key: 1, label: 'Spotting' },
            { key: 2, label: 'Light' },
            { key: 3, label: 'Medium' },
            { key: 4, label: 'Heavy' },
          ]}
        />

        <ChoiceRow<CrampsLevel>
          label="Cramps / pain"
          value={log.cramps}
          onChanged={(v) => setLog((p) => ({ ...p, cramps: v }))}
          options={[
            { key: 0, label: 'None' },
            { key: 1, label: 'Mild' },
            { key: 2, label: 'Moderate' },
            { key: 3, label: 'Severe' },
          ]}
        />

        {log.cramps === 3 && (
          <Disclaimer
            strong
            icon="warn"
            text="Severe or sudden pelvic pain, especially with fever, faintness or in pregnancy, can need urgent care. This app cannot assess emergencies."
          />
        )}

        {log.bleeding === 4 && (
          <Disclaimer
            strong
            icon="warn"
            text="If you are soaking through a pad or tampon every hour for several hours, or feel faint, seek urgent local medical care."
          />
        )}

        <ChoiceRow<MoodValue>
          label="Mood"
          value={log.mood}
          onChanged={(v) => setLog((p) => ({ ...p, mood: v }))}
          options={[
            { key: 'happy', label: 'Happy' },
            { key: 'calm', label: 'Calm' },
            { key: 'tired', label: 'Tired' },
            { key: 'irritable', label: 'Irritable' },
            { key: 'anxious', label: 'Anxious' },
            { key: 'low', label: 'Low' },
          ]}
        />

        <ChoiceRow<Scale3>
          label="Energy"
          value={log.energy}
          onChanged={(v) => setLog((p) => ({ ...p, energy: v }))}
          options={[
            { key: 1, label: 'Low' },
            { key: 2, label: 'Medium' },
            { key: 3, label: 'High' },
          ]}
        />

        <ChoiceRow<number>
          label="Sleep (hours)"
          value={log.sleepHours}
          onChanged={(v) => setLog((p) => ({ ...p, sleepHours: v }))}
          options={[
            { key: 4, label: '≤4' },
            { key: 5, label: '5' },
            { key: 6, label: '6' },
            { key: 7, label: '7' },
            { key: 8, label: '8' },
            { key: 9, label: '9+' },
          ]}
        />

        <ChoiceRow<MucusValue>
          label="Cervical mucus"
          value={log.mucus}
          onChanged={(v) => setLog((p) => ({ ...p, mucus: v }))}
          options={[
            { key: 'dry', label: 'Dry' },
            { key: 'sticky', label: 'Sticky' },
            { key: 'creamy', label: 'Creamy' },
            { key: 'watery', label: 'Watery' },
            { key: 'egg-white', label: 'Egg-white / stretchy' },
          ]}
        />

        <ChoiceRow<Scale3>
          label="Libido"
          value={log.libido}
          onChanged={(v) => setLog((p) => ({ ...p, libido: v }))}
          options={[
            { key: 1, label: 'Low' },
            { key: 2, label: 'Typical' },
            { key: 3, label: 'High' },
          ]}
        />

        {!hideSexual && (
          <>
            <ChoiceRow<boolean>
              label="Intercourse / insemination"
              value={log.intercourse}
              onChanged={(v) => setLog((p) => ({ ...p, intercourse: v }))}
              notSureLabel="Prefer not to say"
              options={[
                { key: true, label: 'Yes' },
                { key: false, label: 'No' },
              ]}
            />
            <ChoiceRow<string>
              label="Contraception used"
              value={log.contraception}
              onChanged={(v) => setLog((p) => ({ ...p, contraception: v }))}
              notSureLabel="Prefer not to say"
              options={[
                { key: 'none', label: 'None' },
                { key: 'condom', label: 'Condom' },
                { key: 'pill', label: 'Pill' },
                { key: 'iud', label: 'IUD' },
                { key: 'implant', label: 'Implant' },
                { key: 'injection', label: 'Injection' },
                { key: 'other', label: 'Other' },
              ]}
            />
          </>
        )}

        <div className="py-1">
          <div className="text-sm font-medium mb-1.5">{tr('Symptoms', locale)}</div>
          <div className="flex flex-wrap gap-2">
            {allSymptoms.map((s) => {
              const sel = log.symptoms.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setLog((p) => ({
                      ...p,
                      symptoms: sel ? p.symptoms.filter((x) => x !== s) : [...p.symptoms, s],
                    }))
                  }
                  className="femi-chip px-3 py-1.5 text-sm cursor-pointer"
                  style={{
                    backgroundColor: sel ? 'var(--femi-primary-soft)' : 'transparent',
                    borderColor: sel ? 'var(--femi-primary)' : 'var(--femi-border)',
                    color: sel ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
                  }}
                >
                  {sel ? '✓ ' : ''}
                  {s}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustom();
                }
              }}
              placeholder={tr('Add your own symptom tag', locale)}
              className="flex-1 px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
            <button type="button" onClick={addCustom} aria-label="Add tag" className="p-2 cursor-pointer" style={{ color: 'var(--femi-primary)' }}>
              <PlusCircle size={22} />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium block">{tr('Basal body temperature (°C), optional', locale)}</label>
          <input
            type="number"
            step="0.01"
            value={bbtInput}
            onChange={(e) => setBbtInput(e.target.value)}
            placeholder="e.g. 36.45"
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
          {error && <p className="text-xs font-medium" style={{ color: 'var(--femi-tertiary)' }}>{error}</p>}
        </div>

        <ChoiceRow<LhResult>
          label="LH test"
          value={log.lh}
          onChanged={(v) => setLog((p) => ({ ...p, lh: v }))}
          options={[
            { key: 'negative', label: 'Negative' },
            { key: 'positive', label: 'Positive' },
            { key: 'unclear', label: 'Unclear' },
          ]}
        />

        <div className="py-1 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">LH test photo (optional)</span>
            {prefFlag('photo_consent') ? (
              <label className="femi-btn-outlined px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <Camera size={15} /> Attach photo
                <input type="file" accept="image/*" onChange={handleFilePick} className="hidden" />
              </label>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmPhotoConsent(true)}
                className="femi-btn-outlined px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera size={15} /> Attach photo
              </button>
            )}
          </div>
          {photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photos.map((ph) => (
                <div key={ph.id} className="relative w-20 h-20 rounded-xl overflow-hidden border" style={{ borderColor: 'var(--femi-border)' }}>
                  <img src={ph.dataUrl} alt="LH test strip" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => deleteAttachment(ph.id)}
                    aria-label="Delete photo"
                    className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium block">{tr('Medication / supplements (what you took)', locale)}</label>
          <input
            type="text"
            value={medsInput}
            onChange={(e) => setMedsInput(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium block">{tr('Notes', locale)}</label>
          <textarea
            rows={3}
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            className="inline-flex items-center gap-1.5 text-sm font-medium cursor-pointer"
            style={{ color: 'var(--femi-primary)' }}
          >
            <History size={16} />
            {tr('Correction history', locale)} ({history.length})
          </button>
        )}

        {showHistory && (
          <div className="rounded-xl p-3 space-y-2 text-xs" style={{ backgroundColor: 'var(--femi-primary-soft)' }}>
            {history.map((h, i) => {
              const s = h.snapshot;
              const bits = [
                s.bleeding !== null ? `bleeding ${s.bleeding}` : null,
                s.cramps !== null ? `cramps ${s.cramps}` : null,
                s.mood ?? null,
                s.symptoms.length ? s.symptoms.join(', ') : null,
                s.bbt !== null ? `${s.bbt}°C` : null,
                s.lh ? `LH ${s.lh}` : null,
              ].filter(Boolean);
              return (
                <div key={i} className="border-b pb-1.5 last:border-b-0" style={{ borderColor: 'var(--femi-border)' }}>
                  <div className="font-semibold">
                    {h.reason} · {h.changedAt.slice(0, 16).replace('T', ' ')} UTC
                  </div>
                  <div style={{ color: 'var(--femi-muted)' }}>{bits.length ? bits.join(' · ') : 'previous version'}</div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          {existing ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-sm font-medium px-3 py-2 cursor-pointer"
              style={{ color: 'var(--femi-tertiary)' }}
            >
              {tr('Clear day', locale)}
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={handleSave} className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer">
            {tr('Save', locale)}
          </button>
        </div>

        <ConfirmModal
          open={confirmClear}
          title="Clear this day?"
          body="The entry is removed; a copy stays in the correction history."
          yesLabel="Clear"
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            upsertLog(createEmptyLog(dateKey), 'cleared');
            setConfirmClear(false);
            onSaved('Day cleared');
            onClose();
          }}
        />

        <ConfirmModal
          open={confirmPhotoConsent}
          title="Attach LH test photo?"
          body="Photos stay only on this device, are never read or analysed by the app, and are excluded from backups and exports."
          yesLabel="I understand"
          onCancel={() => setConfirmPhotoConsent(false)}
          onConfirm={() => {
            setPref('photo_consent', '1');
            setConfirmPhotoConsent(false);
          }}
        />
      </div>
    </div>
  );
};
