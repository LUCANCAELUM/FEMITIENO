import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Heart,
  PlusCircle,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { dkey, daysBetween, longDate, parseKey, today } from '../core/dateUtil';
import { tr } from '../core/i18n';
import { dueFromClinician, dueFromLmp, dueFromUltrasound, gestationalAge, trimesterOf } from '../core/pregnancyDating';
import { useStore } from '../core/store';
import { PregnancyOrb } from '../components/Scene3D';
import { ConfirmModal, Disclaimer, Section } from '../components/Widgets';

const MILESTONES: [number, number, string][] = [
  [1, 4, 'Weeks are counted from the first day of your last period, so early weeks are counted before conception. Ovulation and conception usually happen around the middle of that span.'],
  [5, 8, 'Early development. Tiredness, nausea and breast changes are common but vary a lot; none of them proves or rules out anything. Many health systems advise contacting antenatal care in this window.'],
  [9, 13, 'End of the first trimester. Your clinician may offer early scans and tests. Policies differ by region.'],
  [14, 27, 'Second trimester. Many people notice movement for the first time somewhere in the middle of this range. A detailed anatomy scan is often offered around the middle of the trimester. Timing varies.'],
  [28, 36, 'Third trimester. Appointments are usually more frequent. Ask your clinician what movements and symptoms to watch for.'],
  [37, 42, 'Around term. Your due date is an estimate; only a minority of babies arrive exactly on it.'],
];

export const PregnancyScreen: React.FC<{
  dark: boolean;
  onBack: () => void;
  onOpenClinicPrep: () => void;
  onOpenPostpartum: () => void;
  onToast: (msg: string) => void;
}> = ({ dark, onBack, onOpenClinicPrep, onOpenPostpartum, onToast }) => {
  const { locale, activePregnancy, lastPregnancy, savePregnancy, addLifeEvent } = useStore();
  const [source, setSource] = useState<'lmp' | 'ultrasound' | 'clinician'>('lmp');
  const [dateInput, setDateInput] = useState('');
  const [usWeeks, setUsWeeks] = useState(8);
  const [usDays, setUsDays] = useState(0);
  const [editingDue, setEditingDue] = useState(false);
  const [newDue, setNewDue] = useState('');
  const [confirmEnd, setConfirmEnd] = useState<'birth' | 'loss' | 'other' | null>(null);

  const t = today();
  const dating = (() => {
    if (!dateInput) return null;
    const d = parseKey(dateInput);
    if (source === 'lmp') return dueFromLmp(d);
    if (source === 'ultrasound') return dueFromUltrasound(d, usWeeks * 7 + usDays);
    return dueFromClinician(d);
  })();

  const endMsg = (o: 'birth' | 'loss' | 'other') =>
    o === 'loss'
      ? "I'm so sorry. There is no right way to feel, and nothing you need to explain here. Pregnancy mode will be closed and your entries stay private on this device. Your clinician or a support service can help with both physical recovery and how you are feeling."
      : o === 'birth'
      ? 'Congratulations. Pregnancy mode will close, and you can optionally turn on postpartum tracking.'
      : 'Pregnancy mode will close. Your entries stay private on this device.';

  return (
    <div className="space-y-3 pb-8">
      <div className="flex items-center gap-2 pt-2">
        <button type="button" onClick={onBack} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-semibold">{tr('Pregnancy', locale)}</h1>
      </div>

      <Disclaimer text="Everything here is an estimate. A late period or symptoms do not prove pregnancy. Only a test and a clinician can confirm it, and an ultrasound may revise your dating." />

      {!activePregnancy ? (
        <>
          <Section title="Start pregnancy mode" subtitle="Only if you are pregnant. You can end it anytime.">
            <div className="grid grid-cols-3 gap-1.5 mb-3">
              {[
                { id: 'lmp' as const, label: 'Last period' },
                { id: 'ultrasound' as const, label: 'Ultrasound' },
                { id: 'clinician' as const, label: 'Clinician date' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSource(s.id);
                    setDateInput('');
                  }}
                  className="px-2 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                  style={{
                    backgroundColor: source === s.id ? 'var(--femi-primary-soft)' : 'transparent',
                    borderColor: source === s.id ? 'var(--femi-primary)' : 'var(--femi-border)',
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <label className="text-xs font-medium block mb-1">
              {source === 'lmp'
                ? 'First day of last period'
                : source === 'ultrasound'
                ? 'Ultrasound date'
                : 'Due date given by clinician'}
            </label>
            <input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />

            {source === 'ultrasound' && (
              <div className="flex items-center gap-2 mt-2 text-sm">
                <span>Gestational age on that scan:</span>
                <select
                  value={usWeeks}
                  onChange={(e) => setUsWeeks(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--femi-border)' }}
                >
                  {Array.from({ length: 39 }, (_, i) => i + 4).map((w) => (
                    <option key={w} value={w}>
                      {w} w
                    </option>
                  ))}
                </select>
                <select
                  value={usDays}
                  onChange={(e) => setUsDays(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border bg-transparent"
                  style={{ borderColor: 'var(--femi-border)' }}
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {d} d
                    </option>
                  ))}
                </select>
              </div>
            )}

            {dating && (
              <div className="mt-3 space-y-2">
                <p className="text-sm font-bold">Estimated due date: {longDate(dating.dueDate)}</p>
                <p className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  {dating.assumption}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    savePregnancy({
                      source,
                      sourceDate: dateInput,
                      gaDaysAtSource: source === 'ultrasound' ? usWeeks * 7 + usDays : 0,
                      dueDate: dkey(dating.dueDate),
                      status: 'active',
                    });
                    onToast('Pregnancy mode enabled');
                  }}
                  className="femi-btn-primary px-5 text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            )}
          </Section>

          <Section title="Record a home test" subtitle="Self-reported. Not clinically confirmed.">
            <div className="flex flex-wrap gap-2">
              {(['positive', 'negative', 'unclear'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    addLifeEvent(dkey(t), 'pregnancy_test', r);
                    onToast(
                      r === 'negative'
                        ? 'Saved. Tests can miss early pregnancy; repeat if your period is still absent.'
                        : 'Saved. A clinician can confirm and guide next steps.'
                    );
                  }}
                  className="femi-chip px-4 py-1.5 text-sm font-medium capitalize cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
          </Section>

          {lastPregnancy && lastPregnancy.status === 'ended' && (
            <button
              type="button"
              onClick={onOpenPostpartum}
              className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
            >
              <Heart size={20} />
              <div className="flex-1">
                <div className="text-sm font-semibold">Postpartum and return to cycle</div>
                <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  Optional tracking after birth
                </div>
              </div>
              <ChevronRight size={18} />
            </button>
          )}
        </>
      ) : (
        (() => {
          const due = parseKey(activePregnancy.dueDate);
          const ga = gestationalAge(due, t);
          const milestone =
            MILESTONES.find((m) => ga.weeks >= m[0] && ga.weeks <= m[1])?.[2] ??
            'Your estimated gestational age is outside the usual range. Check the dates with your clinician.';
          const sourceName =
            activePregnancy.source === 'lmp'
              ? 'last menstrual period'
              : activePregnancy.source === 'ultrasound'
              ? 'ultrasound'
              : 'clinician-provided date';

          return (
            <>
              <Section
                title={`${ga.weeks} weeks ${ga.days} days · ${trimesterOf(ga.weeks)} (estimate)`}
                subtitle={`Estimated due date ${longDate(due)}`}
                trailing={
                  <button
                    type="button"
                    onClick={() => {
                      setNewDue(activePregnancy.dueDate);
                      setEditingDue((e) => !e);
                    }}
                    className="p-2 cursor-pointer"
                    aria-label="Edit dating"
                  >
                    <Edit3 size={18} />
                  </button>
                }
              >
                {editingDue && (
                  <div className="flex gap-2 mb-3">
                    <input
                      type="date"
                      value={newDue}
                      onChange={(e) => setNewDue(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border text-sm bg-transparent"
                      style={{ borderColor: 'var(--femi-border)' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newDue) {
                          savePregnancy({
                            id: activePregnancy.id,
                            source: 'clinician',
                            sourceDate: newDue,
                            gaDaysAtSource: 0,
                            dueDate: newDue,
                            status: 'active',
                          });
                          setEditingDue(false);
                        }
                      }}
                      className="femi-btn-primary px-4 text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                )}
                <p className="text-sm mb-2">
                  Source: {sourceName} ({longDate(parseKey(activePregnancy.sourceDate))})
                </p>
                <p className="text-sm mb-2">{milestone}</p>
                <p className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  Ultrasound or clinician assessment may revise this dating.
                </p>
              </Section>

              <Section title="Learning view" subtitle="Simplified and approximate">
                <PregnancyOrb weeks={ga.weeks} dark={dark} />
              </Section>

              <Section title="Seek urgent care for">
                <p className="text-sm">
                  Severe abdominal pain, heavy bleeding, fainting, severe headache with vision changes, fever, or if the
                  baby moves much less than usual in later pregnancy. This app cannot assess emergencies.
                </p>
              </Section>

              <Section title="Update pregnancy status" subtitle="Handled privately and without judgement">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setConfirmEnd('birth')} className="femi-btn-outlined px-4 text-xs font-semibold cursor-pointer">
                    I've given birth
                  </button>
                  <button type="button" onClick={() => setConfirmEnd('loss')} className="femi-btn-outlined px-4 text-xs font-semibold cursor-pointer">
                    I've had a loss
                  </button>
                  <button type="button" onClick={() => setConfirmEnd('other')} className="femi-btn-outlined px-4 text-xs font-semibold cursor-pointer">
                    Something else / prefer not to say
                  </button>
                </div>
              </Section>
            </>
          );
        })()
      )}

      <button
        type="button"
        onClick={onOpenClinicPrep}
        className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
      >
        <Calendar size={20} />
        <div className="flex-1">
          <div className="text-sm font-semibold">Appointments and questions</div>
          <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
            Offline clinic preparation
          </div>
        </div>
        <ChevronRight size={18} />
      </button>

      <ConfirmModal
        open={confirmEnd !== null}
        title="Close pregnancy mode?"
        body={confirmEnd ? endMsg(confirmEnd) : ''}
        yesLabel="Close pregnancy mode"
        onCancel={() => setConfirmEnd(null)}
        onConfirm={() => {
          if (activePregnancy && confirmEnd) {
            savePregnancy({
              ...activePregnancy,
              status: 'ended',
              outcome: confirmEnd,
            });
            const wasBirth = confirmEnd === 'birth';
            setConfirmEnd(null);
            if (wasBirth) onOpenPostpartum();
          }
        }}
      />
    </div>
  );
};

const CHECKLIST = [
  'First day of my last period (if known)',
  'Any home test dates and results',
  'Medicines, supplements or allergies',
  'Questions below',
  'Check whether I need to fast or bring anything',
];

export const ClinicPrepScreen: React.FC<{
  onBack: () => void;
  onOpenEmergency: () => void;
}> = ({ onBack, onOpenEmergency }) => {
  const {
    appointments,
    addAppointment,
    setAppointmentDone,
    deleteAppointment,
    questions,
    addQuestion,
    setQuestionDone,
    deleteQuestion,
  } = useStore();
  const [apptTitle, setApptTitle] = useState('');
  const [apptAt, setApptAt] = useState('');
  const [qText, setQText] = useState('');
  const [checked, setChecked] = useState<number[]>([]);

  return (
    <div className="space-y-3 pb-8">
      <div className="flex items-center gap-2 pt-2">
        <button type="button" onClick={onBack} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-semibold">Clinic prep</h1>
      </div>

      <Section title="Appointments">
        <div className="space-y-2">
          {appointments.map((a) => (
            <div key={a.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={a.done}
                onChange={(e) => setAppointmentDone(a.id, e.target.checked)}
                className="w-4 h-4 accent-[var(--femi-primary)]"
              />
              <div className="flex-1">
                <div className={a.done ? 'line-through opacity-60' : ''}>{a.title}</div>
                <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  {a.at.replace('T', ' ').slice(0, 16)}
                </div>
              </div>
              <button type="button" onClick={() => deleteAppointment(a.id)} aria-label="Delete" className="p-1 cursor-pointer">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <div className="space-y-2 pt-2">
            <input
              type="text"
              value={apptTitle}
              onChange={(e) => setApptTitle(e.target.value)}
              placeholder="New appointment (e.g. antenatal visit)"
              className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={apptAt}
                onChange={(e) => setApptAt(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border text-sm bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!apptTitle.trim() || !apptAt) return;
                  addAppointment(apptTitle.trim(), apptAt);
                  setApptTitle('');
                  setApptAt('');
                }}
                className="femi-btn-primary px-4 text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Questions for my clinician">
        <div className="space-y-2">
          {questions.map((x) => (
            <div key={x.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={x.done}
                onChange={(e) => setQuestionDone(x.id, e.target.checked)}
                className="w-4 h-4 accent-[var(--femi-primary)]"
              />
              <span className={`flex-1 ${x.done ? 'line-through opacity-60' : ''}`}>{x.text}</span>
              <button type="button" onClick={() => deleteQuestion(x.id)} aria-label="Delete" className="p-1 cursor-pointer">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <input
              type="text"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Add a question"
              className="flex-1 px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
            <button
              type="button"
              onClick={() => {
                if (!qText.trim()) return;
                addQuestion(qText.trim());
                setQText('');
              }}
              aria-label="Add question"
              className="p-2 cursor-pointer"
              style={{ color: 'var(--femi-primary)' }}
            >
              <PlusCircle size={22} />
            </button>
          </div>
        </div>
      </Section>

      <Section title="Before you go">
        <div className="space-y-2 text-sm">
          {CHECKLIST.map((item, i) => (
            <label key={i} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={checked.includes(i)}
                onChange={(e) =>
                  setChecked((prev) => (e.target.checked ? [...prev, i] : prev.filter((x) => x !== i)))
                }
                className="w-4 h-4 accent-[var(--femi-primary)]"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </Section>

      <button
        type="button"
        onClick={onOpenEmergency}
        className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
      >
        <ShieldAlert size={20} />
        <span className="flex-1 text-sm font-semibold">Emergency guidance (offline)</span>
        <ChevronRight size={18} />
      </button>

      <Disclaimer text="To print a summary for your visit, use Cycle → Insights → Reproductive Health Passport. Your questions can be included there." />
    </div>
  );
};

export const PostpartumScreen: React.FC<{
  onBack: () => void;
  onOpenLog: (dk: string) => void;
}> = ({ onBack, onOpenLog }) => {
  const { prefStr, setPref, removePref } = useStore();
  const birthStr = prefStr('birth_date');
  const feeding = prefStr('feeding');
  const t = today();

  return (
    <div className="space-y-3 pb-8">
      <div className="flex items-center gap-2 pt-2">
        <button type="button" onClick={onBack} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-semibold">Postpartum</h1>
      </div>

      <Disclaimer text="Optional. You choose what to enter. This is tracking and education, not medical advice." />

      <Section title="About you" subtitle="Both fields are optional">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium block mb-1">
              {birthStr
                ? `Birth date: ${longDate(parseKey(birthStr))} (${daysBetween(parseKey(birthStr), t)} days ago)`
                : 'Add birth date'}
            </label>
            <input
              type="date"
              value={birthStr}
              onChange={(e) => (e.target.value ? setPref('birth_date', e.target.value) : removePref('birth_date'))}
              className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: 'var(--femi-border)' }}
            />
          </div>

          <div>
            <div className="text-sm font-medium mb-1.5">Feeding</div>
            <div className="flex flex-wrap gap-2">
              {[
                { k: 'breast', l: 'Breastfeeding' },
                { k: 'formula', l: 'Formula' },
                { k: 'mixed', l: 'Mixed' },
              ].map((o) => (
                <button
                  key={o.k}
                  type="button"
                  onClick={() => setPref('feeding', o.k)}
                  className="femi-chip px-3 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: feeding === o.k ? 'var(--femi-primary-soft)' : 'transparent',
                    borderColor: feeding === o.k ? 'var(--femi-primary)' : 'var(--femi-border)',
                  }}
                >
                  {o.l}
                </button>
              ))}
              <button
                type="button"
                onClick={() => removePref('feeding')}
                className="femi-chip px-3 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: !feeding ? 'var(--femi-primary-soft)' : 'transparent',
                  borderColor: !feeding ? 'var(--femi-primary)' : 'var(--femi-border)',
                }}
              >
                Prefer not to say
              </button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Log recovery">
        <button
          type="button"
          onClick={() => onOpenLog(dkey(t))}
          className="femi-btn-primary px-5 text-sm font-semibold cursor-pointer"
        >
          Log bleeding, symptoms, mood
        </button>
      </Section>

      <Section title="Good to know">
        <ul className="space-y-1.5 text-sm">
          <li>• Ovulation can happen before your first period returns, so pregnancy is possible before then.</li>
          <li>• Breastfeeding does not guarantee protection from pregnancy.</li>
          <li>• The first cycles after birth are often irregular, and estimates will be wide.</li>
          <li>• Many people feel low or anxious after birth. It is common, and help is available. Tell a clinician or someone you trust.</li>
        </ul>
      </Section>

      <Disclaimer
        strong
        icon="warn"
        text="Seek care promptly for: heavy bleeding that soaks a pad in an hour, fever, severe pain, a swollen painful leg, chest pain or trouble breathing, or thoughts of harming yourself or your baby. This app cannot assess emergencies."
      />
    </div>
  );
};

export const EmergencyScreen: React.FC<{ onBack: () => void; onToast: (msg: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const { locale, prefStr, setPref } = useStore();
  const [number, setNumber] = useState(() => prefStr('emergency_number'));
  const [clinic, setClinic] = useState(() => prefStr('clinic_info'));

  const cards: { title: string; body: string; urgent: boolean }[] = [
    { title: 'Very heavy bleeding', body: 'Soaking through a pad or tampon every hour for several hours, passing large clots with dizziness, or feeling faint.', urgent: true },
    { title: 'Sudden severe pain', body: 'Sudden, severe pelvic or abdominal pain, especially if you might be pregnant or feel faint.', urgent: true },
    { title: 'Fever with pelvic pain', body: 'Fever with pelvic pain, unusual discharge or feeling very unwell.', urgent: true },
    { title: 'Pregnancy: pain or bleeding', body: 'Severe pain, heavy bleeding, fainting, shoulder-tip pain, or reduced baby movements in later pregnancy.', urgent: true },
    { title: 'Thoughts of harming yourself', body: 'If you are thinking of ending your life or hurting yourself, contact your local emergency number or a crisis service now, or go to the nearest emergency department.', urgent: true },
    { title: 'Book a visit soon', body: 'Periods stopped for several months (and you are not pregnant), bleeding after sex or between periods, pain that disrupts daily life, or anything that worries you.', urgent: false },
  ];

  return (
    <div className="space-y-3 pb-8">
      <div className="flex items-center gap-2 pt-2">
        <button type="button" onClick={onBack} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-semibold">{tr('Emergency guidance', locale)}</h1>
      </div>

      <Disclaimer
        strong
        icon="warn"
        text="This app cannot assess an emergency. If you are worried that something is seriously wrong, seek urgent local medical care or call your local emergency number. Do not wait for the app."
      />

      {cards.map((c) => (
        <div key={c.title} className="femi-card p-4 flex items-start gap-3">
          {c.urgent ? (
            <AlertTriangle size={20} style={{ color: 'var(--femi-tertiary)' }} className="shrink-0 mt-0.5" />
          ) : (
            <Calendar size={20} className="shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-bold">{c.title}</div>
            <div className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--femi-muted)' }}>
              {c.body}
            </div>
          </div>
        </div>
      ))}

      <Section title="My local details" subtitle="Saved only on this device. Enter the numbers that apply where you live.">
        <div className="space-y-2.5">
          <input
            type="tel"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Local emergency number"
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
          <textarea
            rows={3}
            value={clinic}
            onChange={(e) => setClinic(e.target.value)}
            placeholder="My clinic / sexual-health service / trusted contact"
            className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
            style={{ borderColor: 'var(--femi-border)' }}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setPref('emergency_number', number.trim());
                setPref('clinic_info', clinic.trim());
                onToast('Saved on this device');
              }}
              className="femi-btn-primary px-5 text-sm font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </Section>
    </div>
  );
};
