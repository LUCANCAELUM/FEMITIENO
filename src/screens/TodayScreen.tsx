import React, { useState } from 'react';
import {
  Baby,
  BedDouble,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Droplet,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  Flame,
  Heart,
  HeartPulse,
  Info,
  ShieldAlert,
  Smile,
  Sparkles,
  Timer,
  Users,
  Zap,
} from 'lucide-react';
import { daysBetween, dkey, longDate, parseKey, rangeText, today } from '../core/dateUtil';
import { dataQuality } from '../core/exporter';
import { tr } from '../core/i18n';
import { gestationalAge } from '../core/pregnancyDating';
import { confidenceLabel, phaseLabel } from '../core/predictor';
import { useStore } from '../core/store';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { FemiLogo } from '../components/Scene3D';
import { Disclaimer, Section, WhyModal } from '../components/Widgets';

export const TodayScreen: React.FC<{
  dark: boolean;
  onOpenLog: (dateKey: string) => void;
  onOpenCheckIn: () => void;
  onOpenPregnancy: () => void;
  onOpenEmergency: () => void;
}> = ({ dark, onOpenLog, onOpenCheckIn, onOpenPregnancy, onOpenEmergency }) => {
  const { locale, prefFlag, prefStr, setPref, logs, logFor, estimate, activePregnancy } = useStore();
  const [whyTarget, setWhyTarget] = useState<{ title: string; reasons: string[]; missing: string[] } | null>(null);

  const discreet = prefFlag('discreet');
  const mode = prefStr('mode', 'awareness');
  const demo = prefFlag('demo_active');
  const name = prefStr('name', '');
  const hideSexual = prefFlag('hide_sexual');
  const t = today();
  const tKey = dkey(t);
  const todayLog = logFor(tKey);

  const mask = (s: string) => (discreet ? '•••' : s);
  const quality = dataQuality(logs);

  const insightText = (() => {
    if (discreet) return null;
    const recent = logs.filter((l) => {
      const diff = daysBetween(parseKey(l.date), t);
      return diff >= 0 && diff <= 14;
    });
    const sleep = recent.filter((l) => l.sleepHours !== null);
    if (sleep.length >= 5) {
      const avg = sleep.reduce((a, l) => a + (l.sleepHours ?? 0), 0) / sleep.length;
      return `In the last two weeks you logged an average of ${avg.toFixed(1)} hours of sleep on ${sleep.length} days.`;
    }
    if (estimate.stats && estimate.stats.lengths.length >= 2) {
      return `Your logged cycles have ranged from ${estimate.stats.min} to ${estimate.stats.max} days (average ${estimate.stats.mean.toFixed(1)}).`;
    }
    if (estimate.cycleDay !== undefined) {
      return `You are on day ${estimate.cycleDay} of this cycle. Log a few signs this week to see patterns later.`;
    }
    return null;
  })();

  const quickChips = [
    { icon: Droplet, label: 'Bleeding', done: todayLog?.bleeding !== null && todayLog?.bleeding !== undefined },
    { icon: HeartPulse, label: 'Cramps', done: todayLog?.cramps !== null && todayLog?.cramps !== undefined },
    { icon: Smile, label: 'Mood', done: !!todayLog?.mood },
    { icon: Zap, label: 'Energy', done: todayLog?.energy !== null && todayLog?.energy !== undefined },
    { icon: BedDouble, label: 'Sleep', done: todayLog?.sleepHours !== null && todayLog?.sleepHours !== undefined },
    { icon: Sparkles, label: 'Mucus', done: !!todayLog?.mucus },
    { icon: Heart, label: 'Libido', done: todayLog?.libido !== null && todayLog?.libido !== undefined },
    ...(!hideSexual
      ? [
          { icon: Users, label: 'Intercourse', done: todayLog?.intercourse !== null && todayLog?.intercourse !== undefined },
          { icon: ShieldAlert, label: 'Contraception', done: !!todayLog?.contraception },
        ]
      : []),
    { icon: Flame, label: 'Symptoms', done: (todayLog?.symptoms.length ?? 0) > 0 },
    { icon: Edit3, label: 'Notes', done: !!(todayLog?.notes && todayLog.notes.length > 0) },
  ];

  return (
    <div className="space-y-2 pb-6">
      <header className="flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <FemiLogo size={36} animate={false} dark={dark} />
          <h1 className="text-[22px] font-semibold tracking-tight">
            {name ? `${tr('Today', locale)}, ${name}` : tr('Today', locale)}
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={() => setPref('discreet', discreet ? '0' : '1')}
            title={discreet ? 'Show values' : 'Privacy Shield: hide values'}
            aria-label={discreet ? 'Show values' : 'Hide values'}
            className="p-2.5 rounded-full hover:opacity-80 cursor-pointer"
          >
            {discreet ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </header>

      {demo && (
        <Disclaimer text="Sample data is loaded. Everything marked as sample is fictional. Turn it off in Profile → Privacy." />
      )}

      {mode === 'avoid' && (
        <Disclaimer
          strong
          icon="warn"
          text="FEMITIENO is not a contraceptive. Calendar-based estimates can be wrong and must not be your only method of preventing pregnancy."
        />
      )}

      {activePregnancy && (
        <button
          type="button"
          onClick={onOpenPregnancy}
          className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <Baby size={22} />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm">
              {discreet
                ? 'Pregnancy mode'
                : (() => {
                    const ga = gestationalAge(parseKey(activePregnancy.dueDate), t);
                    return `Pregnancy · ${ga.weeks} weeks ${ga.days} days (estimate)`;
                  })()}
            </div>
            <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              {discreet
                ? '•••'
                : `Estimated due date ${longDate(parseKey(activePregnancy.dueDate))}. Your clinician may revise it.`}
            </div>
          </div>
          <ChevronRight size={18} />
        </button>
      )}

      {estimate.cycleDay === undefined ? (
        <Section title="Your cycle">
          <p className="text-sm mb-2">
            No estimate yet. Log the first day of a period (Full log → Bleeding) and FEMITIENO will start from your own
            history. It never assumes a 28-day cycle.
          </p>
          {estimate.missing.map((m, i) => (
            <p key={i} className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              • {m}
            </p>
          ))}
        </Section>
      ) : (
        <Section
          title="Your cycle · estimate"
          trailing={
            <button
              type="button"
              onClick={() =>
                setWhyTarget({
                  title: 'Why am I seeing this?',
                  reasons: estimate.reasons,
                  missing: estimate.missing,
                })
              }
              className="text-sm font-semibold px-2 py-1 cursor-pointer"
              style={{ color: 'var(--femi-primary)' }}
            >
              Why?
            </button>
          }
        >
          <div className="flex items-baseline gap-3">
            <div className="text-4xl font-light">{mask(`Day ${estimate.cycleDay}`)}</div>
            <div className="text-base font-medium">{mask(phaseLabel(estimate.phase))}</div>
          </div>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium border" style={{ borderColor: 'var(--femi-border)' }}>
            <Info size={14} />
            {confidenceLabel(estimate.confidence)}
          </div>
          {estimate.hasPrediction && estimate.nextStartEarliest && estimate.nextStartLatest ? (
            <div className="mt-3 pt-3 border-t space-y-2 text-sm" style={{ borderColor: 'var(--femi-border)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Calendar size={16} /> Next period (estimate)
                </span>
                <span className="font-bold">{mask(rangeText(estimate.nextStartEarliest, estimate.nextStartLatest))}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Sparkles size={16} /> Ovulation (estimate)
                </span>
                <div className="text-right">
                  <div className="font-bold">
                    {mask(rangeText(estimate.ovulationEarliest!, estimate.ovulationLatest!))}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--femi-muted)' }}>
                    {estimate.ovulationSource === 'calendar'
                      ? 'from calendar'
                      : estimate.ovulationSource === 'lh'
                      ? 'adjusted by LH test'
                      : 'adjusted by temperature'}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Heart size={16} /> Fertile window (estimate)
                </span>
                <span className="font-bold">{mask(rangeText(estimate.fertileStart!, estimate.fertileEnd!))}</span>
              </div>
              <p className="text-xs pt-1" style={{ color: 'var(--femi-muted)' }}>
                Ranges, not exact dates. They can be wrong, and are not contraception.
              </p>
            </div>
          ) : (
            <p className="text-sm mt-2">{estimate.reasons[0] ?? ''}</p>
          )}
        </Section>
      )}

      <Section title="Quick log" subtitle="Anything you skip stays empty.">
        <div className="flex flex-wrap gap-2">
          {quickChips.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => onOpenLog(tKey)}
                className="femi-chip px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: c.done ? 'var(--femi-primary-soft)' : 'transparent',
                  borderColor: c.done ? 'var(--femi-primary)' : 'var(--femi-border)',
                }}
              >
                {c.done ? <CheckCircle2 size={15} style={{ color: 'var(--femi-primary)' }} /> : <Icon size={15} />}
                {tr(c.label, locale)}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={onOpenCheckIn}
            className="femi-btn-primary flex-1 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Timer size={18} />
            {tr('1-minute check-in', locale)}
          </button>
          <button
            type="button"
            onClick={() => onOpenLog(tKey)}
            className="femi-btn-outlined px-4 text-sm font-semibold cursor-pointer"
          >
            {tr('Full log', locale)}
          </button>
        </div>
      </Section>

      {insightText && (
        <Section title="Gentle insight" subtitle="From your own entries only">
          <p className="text-sm">{insightText}</p>
        </Section>
      )}

      <button
        type="button"
        onClick={() =>
          setWhyTarget({
            title: 'Data Quality Coach',
            reasons: quality.details,
            missing: [],
          })
        }
        className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
      >
        <FileCheck2 size={20} />
        <div className="flex-1">
          <div className="font-semibold text-sm">Data Quality Coach</div>
          <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
            {quality.headline}
          </div>
        </div>
        <ChevronRight size={18} />
      </button>

      {!activePregnancy && (
        <button
          type="button"
          onClick={onOpenPregnancy}
          className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <Baby size={20} />
          <div className="flex-1">
            <div className="font-semibold text-sm">Pregnancy mode</div>
            <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              Switch on if you are pregnant, or record a home test result.
            </div>
          </div>
          <ChevronRight size={18} />
        </button>
      )}

      <button
        type="button"
        onClick={onOpenEmergency}
        className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
      >
        <ShieldAlert size={20} />
        <div className="flex-1">
          <div className="font-semibold text-sm">{tr('Emergency guidance', locale)}</div>
          <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
            Works offline
          </div>
        </div>
        <ChevronRight size={18} />
      </button>

      <p className="text-xs pt-1" style={{ color: 'var(--femi-muted)' }}>
        {tr('FEMITIENO provides tracking and education. It cannot diagnose conditions, confirm pregnancy or replace a clinician.', locale)}
      </p>

      <WhyModal
        open={whyTarget !== null}
        title={whyTarget?.title ?? ''}
        reasons={whyTarget?.reasons ?? []}
        missing={whyTarget?.missing}
        onClose={() => setWhyTarget(null)}
      />
    </div>
  );
};
