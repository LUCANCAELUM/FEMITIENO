import React, { useState } from 'react';
import {
  Baby,
  Bell,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  EyeOff,
  FileText,
  Lock,
  LogIn,
  LogOut,
  LucideIcon,
  MessageSquare,
  Share2,
  Shield,
  Thermometer,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../core/AuthContext';
import { addDays, dkey, longDate, parseKey, today } from '../core/dateUtil';
import { BbtPreview, DateOrder, parseBbtCsv, TempUnit } from '../core/bbtImport';
import {
  canNativeShare,
  cycleCsv,
  dataQuality,
  downloadTextFile,
  nativeShareText,
  partnerSummary,
  reportText,
} from '../core/exporter';
import { LocaleCode, SUPPORTED_LOCALES, tr } from '../core/i18n';
import { ALGORITHM_VERSION } from '../core/predictor';
import { useStore } from '../core/store';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ConfirmModal, Disclaimer, Section } from '../components/Widgets';

export type ProfileSubPage =
  | 'main'
  | 'privacy'
  | 'partner'
  | 'passport'
  | 'import'
  | 'backup'
  | 'feedback'
  | 'reminders';

export const ProfileScreen: React.FC<{
  subPage: ProfileSubPage;
  setSubPage: (p: ProfileSubPage) => void;
  onOpenPregnancy: () => void;
  onOpenEmergency: () => void;
  onToast: (msg: string) => void;
}> = ({ subPage, setSubPage, onOpenPregnancy, onOpenEmergency, onToast }) => {
  const { user, signingIn, authError, signIn, signOut } = useAuth();
  const {
    locale,
    prefFlag,
    prefStr,
    setPref,
    logs,
    totalHistoryCount,
    appointments,
    questions,
    learningProgress,
    attachments,
    estimate,
    loadDemo,
    clearDemo,
    deleteAllData,
    applyBbtImport,
    exportJsonBackup,
    restoreJsonBackup,
  } = useStore();

  const [confirmCsv, setConfirmCsv] = useState(false);
  const [confirmReport, setConfirmReport] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  // Partner summary state
  const [pPhase, setPPhase] = useState(false);
  const [pPeriod, setPPeriod] = useState(false);
  const [pFertile, setPFertile] = useState(false);
  const [pName, setPName] = useState('');
  const [pNote, setPNote] = useState('');

  // Passport state
  const [passFrom, setPassFrom] = useState(() => dkey(addDays(today(), -180)));
  const [passTo, setPassTo] = useState(() => dkey(today()));
  const [passCycles, setPassCycles] = useState(true);
  const [passSym, setPassSym] = useState(true);
  const [passMeds, setPassMeds] = useState(true);
  const [passBbt, setPassBbt] = useState(false);
  const [passSexual, setPassSexual] = useState(false);
  const [passNotes, setPassNotes] = useState(false);
  const [passQs, setPassQs] = useState(true);
  const [redactDate, setRedactDate] = useState('');
  const [redacted, setRedacted] = useState<string[]>([]);
  const [passPreview, setPassPreview] = useState<string | null>(null);

  // BBT Import state
  const [csvText, setCsvText] = useState('');
  const [bbtPreview, setBbtPreview] = useState<BbtPreview | null>(null);
  const [bbtOrder, setBbtOrder] = useState<DateOrder>('dmy');
  const [bbtUnit, setBbtUnit] = useState<TempUnit>('auto');
  const [bbtOverwrite, setBbtOverwrite] = useState(false);
  const [confirmImport, setConfirmImport] = useState(false);

  // Backup restore state
  const [restoreStrategy, setRestoreStrategy] = useState<'keepNewer' | 'keepMine' | 'preferBackup'>('keepNewer');

  // Feedback state
  const [feedbackText, setFeedbackText] = useState('');

  const backBar = (title: string) => (
    <div className="flex items-center gap-2 pt-2 mb-2">
      <button
        type="button"
        onClick={() => setSubPage('main')}
        className="p-2 rounded-full hover:opacity-75 cursor-pointer"
        aria-label="Back to Profile"
      >
        <ChevronLeft size={20} />
      </button>
      <h1 className="text-[22px] font-semibold">{title}</h1>
    </div>
  );

  // ---- Privacy Subpage ------------------------------------------------------
  if (subPage === 'privacy') {
    const realCount = logs.filter((l) => l.source !== 'demo').length;
    const demoCount = logs.length - realCount;
    return (
      <div className="space-y-3 pb-8">
        {backBar(tr('Privacy and data', locale))}

        <Section title="What is stored, and where">
          <p className="text-sm mb-3">
            Everything is stored locally on this device in browser storage. There is no account, no analytics and no advertising.
          </p>
          <div className="space-y-1 text-xs" style={{ color: 'var(--femi-muted)' }}>
            <p>• Daily entries: {realCount} yours{demoCount > 0 ? `, ${demoCount} sample` : ''}</p>
            <p>• Correction history versions: {totalHistoryCount}</p>
            <p>• Appointments & questions: {appointments.length + questions.length}</p>
            <p>• Lessons recorded: {Object.keys(learningProgress).length}</p>
            <p>• Attached LH photos: {attachments.length}</p>
          </div>
        </Section>

        <Section title="Privacy Shield" subtitle="Hides sensitive values on Today, Calendar and History">
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{tr('Discreet mode', locale)}</div>
                <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  Hides cycle values on Today, Calendar and History.
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefFlag('discreet')}
                onChange={(e) => setPref('discreet', e.target.checked ? '1' : '0')}
                className="w-5 h-5 accent-[var(--femi-primary)]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="text-sm font-medium">Hide intercourse and contraception fields</div>
              <input
                type="checkbox"
                checked={prefFlag('hide_sexual')}
                onChange={(e) => setPref('hide_sexual', e.target.checked ? '1' : '0')}
                className="w-5 h-5 accent-[var(--femi-primary)]"
              />
            </label>
          </div>
        </Section>

        <Section title="Sample data" subtitle="Fictional entries, clearly marked as sample">
          {prefFlag('demo_active') ? (
            <button
              type="button"
              onClick={() => {
                clearDemo();
                onToast('Sample data removed');
              }}
              className="femi-btn-outlined px-4 text-sm font-medium cursor-pointer"
            >
              Remove sample data
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDemo(true)}
              className="femi-btn-outlined px-4 text-sm font-medium cursor-pointer"
            >
              Load sample data
            </button>
          )}
        </Section>

        <Section title="Delete everything" subtitle="Permanent. Backups you saved elsewhere are not touched.">
          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            className="px-4 py-2.5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--femi-tertiary-soft)', color: 'var(--femi-tertiary)' }}
          >
            <Trash2 size={16} />
            Delete all data on this device
          </button>
        </Section>

        <ConfirmModal
          open={confirmDemo}
          title="Load sample data?"
          body="Adds about 8 fictional cycles so you can explore. It never overwrites your real entries and can be removed anytime."
          yesLabel="Load"
          onCancel={() => setConfirmDemo(false)}
          onConfirm={() => {
            loadDemo();
            setConfirmDemo(false);
            onToast('Sample data loaded');
          }}
        />

        <ConfirmModal
          open={confirmDeleteAll}
          title="Delete all data?"
          body="This permanently erases every entry and setting stored on this device. It cannot be undone."
          yesLabel="Delete everything"
          onCancel={() => setConfirmDeleteAll(false)}
          onConfirm={() => {
            deleteAllData();
            setConfirmDeleteAll(false);
            onToast('All data deleted');
          }}
        />
      </div>
    );
  }

  // ---- Partner Summary Subpage ----------------------------------------------
  if (subPage === 'partner') {
    const text = partnerSummary(estimate, {
      phase: pPhase,
      nextPeriod: pPeriod,
      fertileWindow: pFertile,
      note: pNote,
      fromName: pName,
    });
    return (
      <div className="space-y-3 pb-8">
        {backBar(tr('Share a summary', locale))}
        <Disclaimer text="You choose every line. Only estimates are used, never symptoms, mood, notes, intimacy or temperatures. The app sends nothing: you copy the text or save it and share it yourself." />
        <div className="femi-card p-4 space-y-3">
          {[
            { label: 'Where I am in my cycle', val: pPhase, set: setPPhase },
            { label: 'Next period range', val: pPeriod, set: setPPeriod },
            { label: 'Estimated fertile window', val: pFertile, set: setPFertile },
          ].map((item) => (
            <label key={item.label} className="flex items-center justify-between text-sm cursor-pointer">
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => item.set(e.target.checked)}
                className="w-5 h-5 accent-[var(--femi-primary)]"
              />
            </label>
          ))}
          <input
            type="text"
            value={pName}
            onChange={(e) => setPName(e.target.value)}
            placeholder="Sign as (optional)"
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
          <textarea
            rows={2}
            maxLength={300}
            value={pNote}
            onChange={(e) => setPNote(e.target.value)}
            placeholder="Your own message (optional)"
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
        </div>
        <Section title="Preview">
          <pre className="whitespace-pre-wrap text-sm font-sans">
            {text ?? 'Nothing selected, or no estimate is available yet.'}
          </pre>
        </Section>
        <div className="flex flex-wrap gap-2">
          {canNativeShare() && (
            <button
              type="button"
              disabled={!text}
              onClick={async () => {
                if (!text) return;
                await nativeShareText('FEMITIENO Cycle Summary', text);
              }}
              className="femi-btn-primary px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Share2 size={16} /> Share
            </button>
          )}
          <button
            type="button"
            disabled={!text}
            onClick={() => {
              if (!text) return;
              navigator.clipboard?.writeText(text);
              onToast('Copied. Paste it where you want to share it.');
            }}
            className={`${canNativeShare() ? 'femi-btn-outlined' : 'femi-btn-primary'} px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40`}
          >
            <Copy size={16} /> Copy
          </button>
          <button
            type="button"
            disabled={!text}
            onClick={() => {
              if (!text) return;
              downloadTextFile('femitieno-summary.txt', text);
              onToast('Saved');
            }}
            className="femi-btn-outlined px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <Download size={16} /> Save as file
          </button>
        </div>
      </div>
    );
  }

  // ---- Health Passport Subpage ----------------------------------------------
  if (subPage === 'passport') {
    const buildPreview = () => {
      const text = reportText(
        logs,
        {
          from: parseKey(passFrom),
          to: parseKey(passTo),
          cycles: passCycles,
          symptoms: passSym,
          medications: passMeds,
          bbtLh: passBbt,
          sexual: passSexual,
          notes: passNotes,
          questions: passQs ? questions.filter((q) => !q.done).map((q) => q.text) : [],
          redactedDates: new Set(redacted),
        },
        'Reproductive Health Passport'
      );
      setPassPreview(text);
    };

    return (
      <div className="space-y-3 pb-8">
        {backBar('Health Passport')}
        <Disclaimer text="You decide what goes in. Preview exactly what will be exported. Nothing is sent anywhere; you save the file and share it yourself." />
        <Section title="Date range">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs block mb-1">From</label>
              <input
                type="date"
                value={passFrom}
                onChange={(e) => setPassFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              />
            </div>
            <div>
              <label className="text-xs block mb-1">To</label>
              <input
                type="date"
                value={passTo}
                onChange={(e) => setPassTo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              />
            </div>
          </div>
        </Section>
        <Section title="Include">
          <div className="space-y-2.5 text-sm">
            {[
              { label: 'Cycle lengths and periods', v: passCycles, s: setPassCycles },
              { label: 'Symptoms', v: passSym, s: setPassSym },
              { label: 'Medications / supplements', v: passMeds, s: setPassMeds },
              { label: 'Temperature and LH tests', v: passBbt, s: setPassBbt },
              { label: 'Contraception (as logged)', v: passSexual, s: setPassSexual },
              { label: 'My free-text notes', v: passNotes, s: setPassNotes },
              { label: 'My open questions', v: passQs, s: setPassQs },
            ].map((item) => (
              <label key={item.label} className="flex items-center justify-between cursor-pointer">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.v}
                  onChange={(e) => item.s(e.target.checked)}
                  className="w-5 h-5 accent-[var(--femi-primary)]"
                />
              </label>
            ))}
          </div>
        </Section>
        <Section title="Redact days" subtitle={`${redacted.length} day(s) excluded`}>
          <div className="flex gap-2">
            <input
              type="date"
              value={redactDate}
              onChange={(e) => setRedactDate(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
            <button
              type="button"
              onClick={() => {
                if (redactDate && !redacted.includes(redactDate)) {
                  setRedacted((p) => [...p, redactDate]);
                  setRedactDate('');
                }
              }}
              className="femi-btn-outlined px-4 text-xs font-semibold cursor-pointer"
            >
              Exclude day
            </button>
          </div>
          {redacted.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {redacted.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRedacted((p) => p.filter((x) => x !== r))}
                  className="femi-chip px-3 py-1 text-xs cursor-pointer"
                >
                  {r} ✕
                </button>
              ))}
            </div>
          )}
        </Section>

        <button type="button" onClick={buildPreview} className="femi-btn-primary w-full text-sm font-semibold cursor-pointer">
          Preview
        </button>

        {passPreview !== null && (
          <div className="space-y-2">
            <div className="femi-card p-4">
              <pre className="whitespace-pre-wrap text-xs font-mono leading-relaxed">{passPreview}</pre>
            </div>
            <div className="flex flex-wrap gap-2">
              {canNativeShare() && (
                <button
                  type="button"
                  onClick={() => nativeShareText('FEMITIENO Health Passport', passPreview)}
                  className="femi-btn-primary px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Share2 size={16} /> Share
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  downloadTextFile('femitieno-passport.txt', passPreview);
                  onToast('Saved');
                }}
                className="femi-btn-primary flex-1 text-sm font-semibold cursor-pointer"
              >
                Save as text
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="femi-btn-outlined px-5 text-sm font-semibold cursor-pointer"
              >
                Print / PDF
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---- BBT CSV Import Subpage -----------------------------------------------
  if (subPage === 'import') {
    const runParse = (txt: string, ord?: DateOrder, unit?: TempUnit) => {
      const p = parseBbtCsv(txt, ord, unit ?? bbtUnit);
      setBbtPreview(p);
    };

    return (
      <div className="space-y-3 pb-8">
        {backBar(tr('Import temperatures', locale))}
        <Disclaimer text="Import a CSV or TSV exported from a thermometer app. Existing temperatures are kept unless you choose to replace them." />

        <Section title="Choose CSV file">
          <label className="femi-btn-outlined px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Upload size={16} /> Pick CSV / TSV file
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const txt = String(reader.result ?? '');
                  setCsvText(txt);
                  runParse(txt);
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </label>
        </Section>

        {bbtPreview && (
          <Section title="Preview">
            <div className="space-y-2 text-sm">
              <p>
                Usable readings: <strong>{bbtPreview.rows.length}</strong> · Skipped: <strong>{bbtPreview.skipped.length}</strong>
              </p>
              {bbtPreview.ambiguousDates && (
                <div className="flex items-center gap-2 text-xs">
                  <span>Date order:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBbtOrder('dmy');
                      runParse(csvText, 'dmy', bbtUnit);
                    }}
                    className="femi-chip px-2.5 py-1 cursor-pointer"
                  >
                    Day/Month
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBbtOrder('mdy');
                      runParse(csvText, 'mdy', bbtUnit);
                    }}
                    className="femi-chip px-2.5 py-1 cursor-pointer"
                  >
                    Month/Day
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 text-xs">
                <span>Unit:</span>
                {(['auto', 'celsius', 'fahrenheit'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setBbtUnit(u);
                      runParse(csvText, bbtOrder, u);
                    }}
                    className="femi-chip px-2.5 py-1 capitalize cursor-pointer"
                    style={{ backgroundColor: bbtUnit === u ? 'var(--femi-primary-soft)' : 'transparent' }}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={bbtOverwrite}
                  onChange={(e) => setBbtOverwrite(e.target.checked)}
                  className="w-4 h-4 accent-[var(--femi-primary)]"
                />
                <span>Replace existing temperatures (archived in correction history)</span>
              </label>
              <button
                type="button"
                disabled={bbtPreview.rows.length === 0}
                onClick={() => setConfirmImport(true)}
                className="femi-btn-primary px-5 text-sm font-semibold mt-2 cursor-pointer disabled:opacity-40"
              >
                Import {bbtPreview.rows.length} readings
              </button>
            </div>
          </Section>
        )}

        <ConfirmModal
          open={confirmImport}
          title={`Import ${bbtPreview?.rows.length ?? 0} temperatures?`}
          body="They are added to your daily entries on this device."
          yesLabel="Import"
          onCancel={() => setConfirmImport(false)}
          onConfirm={() => {
            if (bbtPreview) {
              const res = applyBbtImport(bbtPreview.rows, bbtOverwrite);
              onToast(`Added ${res.added}, replaced ${res.updated}, kept ${res.keptExisting} existing.`);
            }
            setConfirmImport(false);
          }}
        />
      </div>
    );
  }

  // ---- Backup Subpage -------------------------------------------------------
  if (subPage === 'backup') {
    return (
      <div className="space-y-3 pb-8">
        {backBar('Backup & restore')}
        <Disclaimer text="Off by default. Nothing is uploaded anywhere. You can download a local JSON backup file (excluding sample data and photos) or restore one." />
        <Section title="Create backup file">
          <button
            type="button"
            onClick={() => {
              downloadTextFile(`femitieno-backup-${dkey(today())}.json`, exportJsonBackup(), 'application/json');
              onToast('Backup file downloaded');
            }}
            className="femi-btn-primary px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download size={16} /> Download backup (.json)
          </button>
        </Section>
        <Section title="Restore from file">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { id: 'keepNewer' as const, label: 'Keep newer' },
                { id: 'keepMine' as const, label: 'Keep mine' },
                { id: 'preferBackup' as const, label: 'Prefer backup' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setRestoreStrategy(s.id)}
                  className="femi-chip px-3 py-1.5 cursor-pointer"
                  style={{ backgroundColor: restoreStrategy === s.id ? 'var(--femi-primary-soft)' : 'transparent' }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <label className="femi-btn-outlined px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
              <Upload size={16} /> Choose backup file
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      const rep = restoreJsonBackup(String(reader.result ?? ''), restoreStrategy);
                      onToast(`Added ${rep.added}, kept ${rep.keptLocal}, replaced ${rep.tookBackup}`);
                    } catch {
                      onToast('Could not read that backup file');
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </Section>
      </div>
    );
  }

  // ---- Reminders Subpage ----------------------------------------------------
  if (subPage === 'reminders') {
    const quietStart = Number(prefStr('quiet_start', '22'));
    const quietEnd = Number(prefStr('quiet_end', '7'));
    const items = [
      { key: 'checkin', title: 'Daily check-in', dh: '20', dm: '00' },
      { key: 'period', title: 'Period heads-up', dh: '09', dm: '00' },
      { key: 'meds', title: 'Medication / supplement', dh: '08', dm: '30' },
      { key: 'learn', title: 'Learning nudge', dh: '18', dm: '00' },
    ];
    return (
      <div className="space-y-3 pb-8">
        {backBar(tr('Reminders', locale))}
        <Disclaimer text='Off by default. Notifications show neutral wording like "Reminder", never health details, and there are no streak or guilt messages.' />
        {items.map((it) => {
          const on = prefFlag(`rem_${it.key}`);
          const h = prefStr(`rem_${it.key}_h`, it.dh);
          const m = prefStr(`rem_${it.key}_m`, it.dm);
          return (
            <Section key={it.key} title={it.title}>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>{on ? `On at ${h.padStart(2, '0')}:${m.padStart(2, '0')}` : 'Off'}</span>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => setPref(`rem_${it.key}`, e.target.checked ? '1' : '0')}
                  className="w-5 h-5 accent-[var(--femi-primary)]"
                />
              </label>
              {on && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span>Time:</span>
                  <input
                    type="time"
                    value={`${h.padStart(2, '0')}:${m.padStart(2, '0')}`}
                    onChange={(e) => {
                      const [nh, nm] = e.target.value.split(':');
                      if (nh && nm) {
                        setPref(`rem_${it.key}_h`, nh);
                        setPref(`rem_${it.key}_m`, nm);
                      }
                    }}
                    className="px-2 py-1 rounded-lg border bg-transparent"
                    style={{ borderColor: 'var(--femi-border)' }}
                  />
                </div>
              )}
            </Section>
          );
        })}
        <Section title="Quiet hours" subtitle="Reminders that fall inside are moved to the end of this window">
          <div className="flex items-center gap-3 text-sm">
            <label>
              From{' '}
              <select
                value={quietStart}
                onChange={(e) => setPref('quiet_start', e.target.value)}
                className="px-2 py-1 rounded-lg border bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>
            <label>
              Until{' '}
              <select
                value={quietEnd}
                onChange={(e) => setPref('quiet_end', e.target.value)}
                className="px-2 py-1 rounded-lg border bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Section>
      </div>
    );
  }

  // ---- Feedback Subpage -----------------------------------------------------
  if (subPage === 'feedback') {
    return (
      <div className="space-y-3 pb-8">
        {backBar(tr('Feedback', locale))}
        <Disclaimer text="FEMITIENO has no server of its own and does not send anything. Write your feedback, then copy it or save it and send it yourself. Please do not include health details you want to keep private." />
        <textarea
          rows={7}
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="What worked, what did not, what is missing?"
          className="w-full p-3 rounded-2xl border text-sm bg-transparent"
          style={{ borderColor: 'var(--femi-border)' }}
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(feedbackText);
              onToast('Copied. Paste it wherever you want to send it.');
            }}
            className="femi-btn-primary px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Copy size={16} /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              downloadTextFile('femitieno-feedback.txt', feedbackText);
              onToast('Saved');
            }}
            className="femi-btn-outlined px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download size={16} /> Save as file
          </button>
        </div>
      </div>
    );
  }

  // ---- Main Profile Screen --------------------------------------------------
  const theme = prefStr('theme', 'system');
  const name = prefStr('name', '');
  const miraName = prefStr('mira_name', 'MIRA');

  const navTiles: { icon: LucideIcon; title: string; sub: string; onClick: () => void }[] = [
    { icon: Lock, title: tr('Privacy and data', locale), sub: 'Discreet mode, sample data, delete all', onClick: () => setSubPage('privacy') },
    { icon: Baby, title: tr('Pregnancy', locale), sub: 'Dating, clinic prep, postpartum', onClick: onOpenPregnancy },
    { icon: Bell, title: tr('Reminders', locale), sub: 'Off by default. Neutral wording.', onClick: () => setSubPage('reminders') },
    { icon: Share2, title: tr('Share a summary', locale), sub: 'You choose every line', onClick: () => setSubPage('partner') },
    { icon: FileText, title: 'Reproductive Health Passport', sub: 'Preview and export a clinician summary', onClick: () => setSubPage('passport') },
    { icon: Thermometer, title: tr('Import temperatures', locale), sub: 'From CSV exported by another app', onClick: () => setSubPage('import') },
    { icon: Cloud, title: 'Backup & restore', sub: 'Local file backup. Nothing uploaded.', onClick: () => setSubPage('backup') },
    { icon: Shield, title: tr('Emergency guidance', locale), sub: 'Works offline', onClick: onOpenEmergency },
  ];

  return (
    <div className="space-y-2 pb-8">
      <header className="pt-2">
        <h1 className="text-[22px] font-semibold">{tr('Profile', locale)}</h1>
      </header>

      <Section title="Account" subtitle="Optional sign-in for MIRA companion preferences">
        {user ? (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user.displayName || 'Signed-in user'}</div>
              <div className="text-xs truncate" style={{ color: 'var(--femi-muted)' }}>
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onToast('Signed out');
              }}
              className="femi-btn-outlined px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              Sign in with Google to save your MIRA AI provider preferences across sessions. Health logs remain strictly local on this device.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={signIn}
              className="femi-btn-primary px-4 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogIn size={15} />
              <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>
            {authError && (
              <p className="text-xs" style={{ color: 'var(--femi-tertiary)' }}>
                {authError}
              </p>
            )}
          </div>
        )}
      </Section>

      <Section title="You">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium block mb-1">Name or nickname (optional, stays on this device)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setPref('name', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium mr-2">{tr('Appearance', locale)}</span>
            {(['system', 'light', 'dark'] as const).map((tOpt) => (
              <button
                key={tOpt}
                type="button"
                onClick={() => setPref('theme', tOpt)}
                className="femi-chip px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer"
                style={{
                  backgroundColor: theme === tOpt ? 'var(--femi-primary-soft)' : 'transparent',
                  borderColor: theme === tOpt ? 'var(--femi-primary)' : 'var(--femi-border)',
                  color: theme === tOpt ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
                }}
              >
                {tr(tOpt === 'system' ? 'System' : tOpt === 'dark' ? 'Dark' : 'Light', locale)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">{tr('Language', locale)}</span>
            <select
              value={locale}
              onChange={(e) => setPref('locale', e.target.value as LocaleCode)}
              className="px-3 py-1.5 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            >
              {Object.entries(SUPPORTED_LOCALES).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {locale === 'sw' && (
            <Disclaimer text="Kiswahili text is machine-assisted and needs review by a native speaker and a clinician. Where a line is not translated yet, English is shown." />
          )}
        </div>
      </Section>

      <Section title="Companion (MIRA)">
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>{tr('Show the companion', locale)}</span>
            <input
              type="checkbox"
              checked={prefFlag('mira_enabled', true)}
              onChange={(e) => setPref('mira_enabled', e.target.checked ? '1' : '0')}
              className="w-5 h-5 accent-[var(--femi-primary)]"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <div>
              <div>{tr('Speak aloud (on-device voice)', locale)}</div>
              <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                Off means text only
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefFlag('mira_voice')}
              onChange={(e) => setPref('mira_voice', e.target.checked ? '1' : '0')}
              className="w-5 h-5 accent-[var(--femi-primary)]"
            />
          </label>
          <div>
            <label className="text-xs font-medium block mb-1">Rename your companion</label>
            <input
              type="text"
              value={miraName}
              onChange={(e) => setPref('mira_name', e.target.value || 'MIRA')}
              className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
          </div>
        </div>
      </Section>

      <PWAInstallButton variant="card" onInstalled={() => onToast('FEMITIENO installed')} />

      {navTiles.map((tl) => {
        const Icon = tl.icon;
        return (
          <button
            key={tl.title}
            type="button"
            onClick={tl.onClick}
            className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
          >
            <Icon size={20} />
            <div className="flex-1">
              <div className="text-sm font-semibold">{tl.title}</div>
              <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                {tl.sub}
              </div>
            </div>
            <ChevronRight size={18} />
          </button>
        );
      })}

      <Section title="Export" subtitle="Saved wherever you choose">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConfirmCsv(true)}
            className="femi-btn-outlined px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={15} /> Cycle history (CSV)
          </button>
          <button
            type="button"
            onClick={() => setConfirmReport(true)}
            className="femi-btn-outlined px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText size={15} /> Cycle report (TXT)
          </button>
        </div>
      </Section>

      <button
        type="button"
        onClick={() => setSubPage('feedback')}
        className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
      >
        <MessageSquare size={20} />
        <div className="flex-1">
          <div className="text-sm font-semibold">{tr('Feedback', locale)}</div>
          <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
            Written by you, never attached automatically
          </div>
        </div>
        <ChevronRight size={18} />
      </button>

      <Section title="About">
        <div className="text-xs space-y-1">
          <p className="font-semibold">FEMITIENO 0.1.0</p>
          <p>Estimate algorithm {ALGORITHM_VERSION}</p>
          <p>{dataQuality(logs).headline}</p>
          <p className="pt-1" style={{ color: 'var(--femi-muted)' }}>
            {tr('FEMITIENO provides tracking and education. It cannot diagnose conditions, confirm pregnancy or replace a clinician.', locale)}
          </p>
        </div>
      </Section>

      <ConfirmModal
        open={confirmCsv}
        title="Export CSV?"
        body="The file contains your daily entries in plain text. Anyone who gets the file can read it."
        yesLabel="Save CSV"
        onCancel={() => setConfirmCsv(false)}
        onConfirm={() => {
          downloadTextFile(
            'femitieno-cycle-history.csv',
            cycleCsv(logs, !prefFlag('hide_sexual')),
            'text/csv;charset=utf-8'
          );
          setConfirmCsv(false);
          onToast('Saved');
        }}
      />

      <ConfirmModal
        open={confirmReport}
        title="Export Cycle report?"
        body="The report summarises your cycles and symptoms. Anyone who gets the file can read it."
        yesLabel="Save report"
        onCancel={() => setConfirmReport(false)}
        onConfirm={() => {
          const txt = reportText(
            logs,
            { from: addDays(today(), -365), to: today(), cycles: true, symptoms: true, medications: true },
            'Cycle report'
          );
          downloadTextFile('femitieno-report.txt', txt);
          setConfirmReport(false);
          onToast('Saved');
        }}
      />
    </div>
  );
};
