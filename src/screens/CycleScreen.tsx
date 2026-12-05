import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Droplet,
  FileText,
  Flag,
  FlaskConical,
  LucideIcon,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { addDays, daysBetween, dkey, FULL_MONTHS, longDate, parseKey, rangeText, shortDate, today } from '../core/dateUtil';
import { dataQuality, findPatterns, simText, simulateHormones } from '../core/exporter';
import { tr } from '../core/i18n';
import { DailyLog, isLogEmpty } from '../core/models';
import { computeCycleStats, extractRuns } from '../core/predictor';
import { useStore } from '../core/store';
import { Disclaimer, Section } from '../components/Widgets';

export type InsightPage = 'hub' | 'confidence' | 'patterns' | 'events' | 'simulator' | 'whatIf';

export const CycleScreen: React.FC<{
  onOpenLog: (dateKey: string) => void;
  onOpenPassport: () => void;
}> = ({ onOpenLog, onOpenPassport }) => {
  const { locale } = useStore();
  const [subTab, setSubTab] = useState<'calendar' | 'history' | 'fertility' | 'insights'>('calendar');
  const [insightPage, setInsightPage] = useState<InsightPage>('hub');

  const tabs: { id: typeof subTab; label: string }[] = [
    { id: 'calendar', label: tr('Calendar', locale) },
    { id: 'history', label: tr('History', locale) },
    { id: 'fertility', label: tr('Fertility', locale) },
    { id: 'insights', label: tr('Insights', locale) },
  ];

  return (
    <div className="space-y-3 pb-6">
      <header className="pt-2">
        <h1 className="text-[22px] font-semibold mb-2">{tr('Cycle', locale)}</h1>
        <div className="flex border-b" style={{ borderColor: 'var(--femi-border)' }}>
          {tabs.map((tb) => {
            const active = subTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  setSubTab(tb.id);
                  if (tb.id !== 'insights') setInsightPage('hub');
                }}
                className="flex-1 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer"
                style={{
                  borderColor: active ? 'var(--femi-primary)' : 'transparent',
                  color: active ? 'var(--femi-primary)' : 'var(--femi-muted)',
                }}
              >
                {tb.label}
              </button>
            );
          })}
        </div>
      </header>

      {subTab === 'calendar' && <CalendarTab onOpenLog={onOpenLog} />}
      {subTab === 'history' && <HistoryTab onOpenLog={onOpenLog} />}
      {subTab === 'fertility' && <FertilityTab onOpenLog={onOpenLog} />}
      {subTab === 'insights' && (
        <InsightsTab
          page={insightPage}
          setPage={setInsightPage}
          onOpenPassport={onOpenPassport}
        />
      )}
    </div>
  );
};

// ---- Calendar Tab -----------------------------------------------------------

const CalendarTab: React.FC<{ onOpenLog: (dk: string) => void }> = ({ onOpenLog }) => {
  const { logs, estimate, prefFlag } = useStore();
  const discreet = prefFlag('discreet');
  const t = today();
  const [month, setMonth] = useState(() => new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)));

  const byDay = new Map<string, DailyLog>();
  for (const l of logs) byDay.set(l.date, l);

  const firstWeekday = (month.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const daysInMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = firstWeekday + daysInMonth;
  const rows = Math.ceil(cells / 7);
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const inRange = (d: Date, a?: Date, b?: Date) =>
    a !== undefined && b !== undefined && d.getTime() >= a.getTime() && d.getTime() <= b.getTime();

  const tKey = dkey(t);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)))}
          className="p-2 rounded-full hover:opacity-75 cursor-pointer"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => setMonth(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)))}
          className="text-lg font-semibold cursor-pointer"
        >
          {FULL_MONTHS[month.getUTCMonth()]} {month.getUTCFullYear()}
        </button>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)))}
          className="p-2 rounded-full hover:opacity-75 cursor-pointer"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs font-medium mb-1" style={{ color: 'var(--femi-muted)' }}>
        {dow.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: rows * 7 }).map((_, cellIdx) => {
          const idx = cellIdx - firstWeekday;
          if (idx < 0 || idx >= daysInMonth) return <div key={cellIdx} className="h-14" />;
          const day = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), idx + 1));
          const dk = dkey(day);
          const l = discreet ? undefined : byDay.get(dk);
          const isToday = dk === tKey;
          const predPeriod = !discreet && dk > tKey && inRange(day, estimate.nextStartEarliest, estimate.nextStartLatest);
          const fertile = !discreet && inRange(day, estimate.fertileStart, estimate.fertileEnd);
          const ovulation = !discreet && inRange(day, estimate.ovulationEarliest, estimate.ovulationLatest);
          const b = l?.bleeding;

          return (
            <button
              key={dk}
              type="button"
              onClick={() => onOpenLog(dk)}
              aria-label={longDate(day)}
              className="relative h-14 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors"
              style={{
                border: isToday ? '2px solid var(--femi-primary)' : '1px solid transparent',
                backgroundColor: fertile ? 'var(--femi-secondary-soft)' : 'transparent',
              }}
            >
              <span className={`text-sm ${isToday ? 'font-extrabold' : 'font-medium'}`}>{day.getUTCDate()}</span>
              <div className="h-4 flex items-center justify-center gap-0.5">
                {b !== null && b !== undefined && b >= 2 && (
                  <Droplet size={12} fill="currentColor" style={{ color: 'var(--femi-tertiary)' }} />
                )}
                {b === 1 && <Droplet size={12} style={{ color: 'var(--femi-tertiary)' }} />}
                {predPeriod && <Circle size={10} style={{ color: 'var(--femi-tertiary)' }} />}
                {ovulation && <Star size={11} style={{ color: 'var(--femi-secondary)' }} />}
                {l && !isLogEmpty(l) && b === null && (
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--femi-muted)' }} />
                )}
              </div>
              {fertile && (
                <span
                  className="absolute bottom-1 left-2 right-2 h-[3px] rounded-full"
                  style={{ backgroundColor: 'var(--femi-secondary)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs pt-1">
        <span className="inline-flex items-center gap-1">
          <Droplet size={13} fill="currentColor" style={{ color: 'var(--femi-tertiary)' }} /> Period
        </span>
        <span className="inline-flex items-center gap-1">
          <Droplet size={13} style={{ color: 'var(--femi-tertiary)' }} /> Spotting
        </span>
        <span className="inline-flex items-center gap-1">
          <Circle size={11} style={{ color: 'var(--femi-tertiary)' }} /> Estimated period
        </span>
        <span className="inline-flex items-center gap-1">
          <Star size={12} style={{ color: 'var(--femi-secondary)' }} /> Estimated ovulation
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-[3px] inline-block rounded-full" style={{ backgroundColor: 'var(--femi-secondary)' }} /> Estimated fertile window
        </span>
      </div>

      <Disclaimer text="Predicted days are estimates from your own logs and can be wrong. Fertile-window shading is not contraception." />
    </div>
  );
};

// ---- History Tab ------------------------------------------------------------

const HistoryTab: React.FC<{ onOpenLog: (dk: string) => void }> = ({ onOpenLog }) => {
  const { logs, prefFlag } = useStore();
  if (prefFlag('discreet')) {
    return <div className="py-12 text-center text-sm">Hidden by Privacy Shield</div>;
  }
  const runs = extractRuns(logs);
  if (runs.length === 0) {
    return (
      <div className="py-12 text-center text-sm px-4" style={{ color: 'var(--femi-muted)' }}>
        No periods logged yet. Tap a day in the calendar and log bleeding.
      </div>
    );
  }
  const starts = runs.map((r) => r.start);
  const stats = computeCycleStats(starts);
  const periodLens = runs.map((r) => r.length);
  const avgPeriod = periodLens.reduce((a, b) => a + b, 0) / periodLens.length;
  const maxLen = stats.lengths.length ? Math.max(...stats.lengths) : 1;
  const shown = stats.lengths.length > 12 ? stats.lengths.slice(-12) : stats.lengths;
  const offset = stats.lengths.length - shown.length;

  return (
    <div className="space-y-2">
      <Section title="Summary" subtitle="Only your own logged data">
        {stats.lengths.length > 0 && (
          <p className="text-sm mb-1.5">
            Cycle length: average {stats.mean.toFixed(1)} days, median {stats.median.toFixed(1)}, range {stats.min}–{stats.max}, variation ±{stats.sd.toFixed(1)}.
          </p>
        )}
        <p className="text-sm mb-2">
          Period length: average {avgPeriod.toFixed(1)} days ({Math.min(...periodLens)}–{Math.max(...periodLens)}).
        </p>
        <p className="text-xs" style={{ color: 'var(--femi-muted)' }}>
          Variation is normal. These numbers describe your past cycles; they do not diagnose anything.
        </p>
      </Section>

      {stats.lengths.length > 0 && (
        <Section title="Cycle lengths" subtitle="Numbers shown on each bar">
          <div className="space-y-1.5">
            {shown.map((len, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className="w-14 shrink-0" style={{ color: 'var(--femi-muted)' }}>
                  {shortDate(starts[i + offset])}
                </span>
                <div className="flex-1 h-5 rounded-md overflow-hidden" style={{ backgroundColor: 'var(--femi-primary-soft)' }}>
                  <div
                    className="h-full rounded-md flex items-center justify-end pr-2 font-bold"
                    style={{
                      width: `${Math.max(12, (len / maxLen) * 100)}%`,
                      backgroundColor: 'var(--femi-primary)',
                      color: 'var(--femi-on-primary)',
                    }}
                  >
                    {len}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Periods">
        <div className="divide-y" style={{ borderColor: 'var(--femi-border)' }}>
          {[...runs].reverse().map((r, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onOpenLog(dkey(r.start))}
              className="w-full py-2.5 flex items-center justify-between text-sm text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Droplet size={16} />
                {longDate(r.start)} · {r.length} day{r.length === 1 ? '' : 's'}
              </span>
              <span className="text-xs opacity-60">Edit</span>
            </button>
          ))}
        </div>
      </Section>

      <Disclaimer text="Comparing months: cycles naturally differ because of stress, illness, travel and more. A single longer or shorter cycle is rarely meaningful on its own." />
    </div>
  );
};

// ---- Fertility Tab ----------------------------------------------------------

const FertilityTab: React.FC<{ onOpenLog: (dk: string) => void }> = ({ onOpenLog }) => {
  const { prefStr, setPref, logs, estimate } = useStore();
  const mode = prefStr('mode', 'awareness');
  const start = estimate.lastStart;
  const startKey = start ? dkey(start) : null;
  const cycleLogs = startKey ? logs.filter((l) => l.date >= startKey) : [];
  const hasSign = cycleLogs.some((l) => l.bbt !== null || l.lh !== null || l.mucus !== null);

  return (
    <div className="space-y-2">
      <Section title="Your goal">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'conceive', label: 'Trying to conceive' },
            { id: 'awareness', label: 'Cycle awareness' },
            { id: 'avoid', label: 'Avoiding pregnancy' },
          ].map((g) => {
            const active = mode === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setPref('mode', g.id)}
                className="px-2 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--femi-primary-soft)' : 'transparent',
                  borderColor: active ? 'var(--femi-primary)' : 'var(--femi-border)',
                  color: active ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
                }}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </Section>

      {mode === 'avoid' && (
        <Disclaimer
          strong
          icon="warn"
          text="FEMITIENO is NOT a contraceptive. Estimated fertile windows can be wrong and must not be your only method of preventing pregnancy. A clinician or pharmacist can explain methods that suit you."
        />
      )}

      <Disclaimer text="Calendar-based predictions are less reliable than most other methods, and no observation here can guarantee when ovulation happens." />

      <Section title="Fertility chart · this cycle" subtitle={start ? `Cycle started ${longDate(start)}` : undefined}>
        {!hasSign || !start ? (
          <p className="text-sm">
            No temperature, LH or mucus entries this cycle yet. They are optional; add them from the daily log.
          </p>
        ) : (
          <FertilityChartCanvas cycleStart={start} logs={cycleLogs} fertileStart={estimate.fertileStart} fertileEnd={estimate.fertileEnd} />
        )}
      </Section>

      <Section title="What supports the estimate">
        <ul className="space-y-1.5 text-sm">
          {estimate.reasons.map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
          {estimate.missing.map((m, i) => (
            <li key={`m-${i}`} style={{ color: 'var(--femi-muted)' }}>
              ○ Missing: {m}
            </li>
          ))}
          {estimate.reasons.length === 0 && estimate.missing.length === 0 && <li>Log a period start to begin.</li>}
        </ul>
      </Section>

      <button
        type="button"
        onClick={() => onOpenLog(dkey(today()))}
        className="femi-btn-primary w-full px-4 text-sm font-semibold cursor-pointer"
      >
        + Log today's temperature / LH / mucus
      </button>
    </div>
  );
};

const FertilityChartCanvas: React.FC<{
  cycleStart: Date;
  logs: DailyLog[];
  fertileStart?: Date;
  fertileEnd?: Date;
}> = ({ cycleStart, logs, fertileStart, fertileEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showTable, setShowTable] = useState(false);
  const rows = logs.filter((l) => l.bbt !== null || l.lh !== null || l.mucus !== null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 520;
    const h = 210;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const style = getComputedStyle(document.documentElement);
    const primary = style.getPropertyValue('--femi-primary').trim() || '#4A1942';
    const secondary = style.getPropertyValue('--femi-secondary').trim() || '#236C70';
    const tertiary = style.getPropertyValue('--femi-tertiary').trim() || '#A63F34';
    const text = style.getPropertyValue('--femi-on-surface').trim() || '#241226';

    const left = 36, bottom = 36, top = 8, right = 8;
    const pw = w - left - right;
    const ph = h - top - bottom;
    const lastDay = Math.max(30, ...logs.map((l) => daysBetween(cycleStart, parseKey(l.date)) + 1));
    const x = (day: number) => left + (pw * (day - 1)) / (lastDay - 1);

    ctx.strokeStyle = 'rgba(128,128,128,0.35)';
    ctx.beginPath();
    ctx.moveTo(left, top + ph);
    ctx.lineTo(left + pw, top + ph);
    ctx.moveTo(left, top);
    ctx.lineTo(left, top + ph);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.font = '10px system-ui';
    for (let d = 1; d <= lastDay; d += 5) ctx.fillText(String(d), x(d) - 4, top + ph + 14);
    ctx.fillText('Cycle day', left + pw / 2 - 20, top + ph + 28);

    if (fertileStart && fertileEnd) {
      const a = Math.max(1, Math.min(lastDay, daysBetween(cycleStart, fertileStart) + 1));
      const b = Math.max(1, Math.min(lastDay, daysBetween(cycleStart, fertileEnd) + 1));
      ctx.fillStyle = 'rgba(35, 108, 112, 0.14)';
      ctx.fillRect(x(a), top, Math.max(4, x(b) - x(a)), ph);
      ctx.fillStyle = secondary;
      ctx.fillText('est. fertile', x(a) + 3, top + 12);
    }

    const temps = logs.filter((l) => l.bbt !== null).sort((a, b) => a.date.localeCompare(b.date));
    if (temps.length > 0) {
      const vals = temps.map((l) => l.bbt!);
      const lo = Math.min(...vals) - 0.1;
      const hi = Math.max(lo + 0.5, Math.max(...vals) + 0.1);
      const plotH = ph - 34;
      const y = (v: number) => top + plotH * (1 - (v - lo) / (hi - lo));

      ctx.fillStyle = text;
      ctx.fillText(hi.toFixed(1), 2, top + 10);
      ctx.fillText(lo.toFixed(1), 2, top + plotH);

      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      temps.forEach((l, idx) => {
        const px = x(daysBetween(cycleStart, parseKey(l.date)) + 1);
        const py = y(l.bbt!);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ctx.fillStyle = primary;
      temps.forEach((l) => {
        const px = x(daysBetween(cycleStart, parseKey(l.date)) + 1);
        const py = y(l.bbt!);
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const lhY = top + ph - 22;
    const muY = top + ph - 8;
    ctx.fillStyle = text;
    ctx.fillText('LH', 2, lhY + 3);
    ctx.fillText('Mucus', 0, muY + 3);

    for (const l of logs) {
      const px = x(daysBetween(cycleStart, parseKey(l.date)) + 1);
      if (l.lh === 'positive' || l.lh === 'negative') {
        ctx.beginPath();
        ctx.moveTo(px, lhY - 6);
        ctx.lineTo(px - 5, lhY + 4);
        ctx.lineTo(px + 5, lhY + 4);
        ctx.closePath();
        if (l.lh === 'positive') {
          ctx.fillStyle = tertiary;
          ctx.fill();
        } else {
          ctx.strokeStyle = tertiary;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      } else if (l.lh === 'unclear') {
        ctx.beginPath();
        ctx.arc(px, lhY, 3, 0, Math.PI * 2);
        ctx.strokeStyle = tertiary;
        ctx.stroke();
      }
      if (l.mucus) {
        ctx.beginPath();
        ctx.moveTo(px, muY - 5);
        ctx.lineTo(px + 5, muY);
        ctx.lineTo(px, muY + 5);
        ctx.lineTo(px - 5, muY);
        ctx.closePath();
        if (l.mucus === 'egg-white') {
          ctx.fillStyle = secondary;
          ctx.fill();
        } else {
          ctx.strokeStyle = secondary;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
    }
  }, [cycleStart, logs, fertileStart, fertileEnd]);

  return (
    <div className="space-y-2">
      <canvas ref={canvasRef} className="w-full h-[210px]" style={{ maxWidth: 520 }} />
      <div className="flex flex-wrap gap-3 text-xs">
        <span>● temperature</span>
        <span>▲ LH positive</span>
        <span>△ LH negative</span>
        <span>◆ egg-white mucus</span>
        <span>◇ other mucus</span>
      </div>
      <button
        type="button"
        onClick={() => setShowTable((s) => !s)}
        className="text-xs font-semibold cursor-pointer"
        style={{ color: 'var(--femi-primary)' }}
      >
        {showTable ? 'Hide table' : 'View as table'}
      </button>
      {showTable && (
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="text-left border-b" style={{ borderColor: 'var(--femi-border)' }}>
              <th className="py-1">Day</th>
              <th className="py-1">°C</th>
              <th className="py-1">LH / mucus</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.date} className="border-b" style={{ borderColor: 'var(--femi-border)' }}>
                <td className="py-1">{daysBetween(cycleStart, parseKey(l.date)) + 1}</td>
                <td className="py-1">{l.bbt?.toFixed(2) ?? '–'}</td>
                <td className="py-1">{[l.lh ? `LH ${l.lh}` : null, l.mucus].filter(Boolean).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

// ---- Insights Tab -----------------------------------------------------------

const InsightsTab: React.FC<{
  page: InsightPage;
  setPage: (p: InsightPage) => void;
  onOpenPassport: () => void;
}> = ({ page, setPage, onOpenPassport }) => {
  const { logs, estimate, lifeEvents, addLifeEvent, deleteLifeEvent } = useStore();
  const [simDay, setSimDay] = useState(1);
  const [whatIfDay, setWhatIfDay] = useState(1);
  const [whatIfLen, setWhatIfLen] = useState(32);
  const [whatIfLuteal, setWhatIfLuteal] = useState(12);
  const [eventKind, setEventKind] = useState<'travel' | 'illness' | 'stress' | 'schedule' | 'medication' | 'other'>('travel');
  const [eventDate, setEventDate] = useState(() => dkey(today()));
  const [eventNote, setEventNote] = useState('');

  if (page !== 'hub') {
    const backBar = (title: string) => (
      <div className="flex items-center gap-2 mb-2">
        <button
          type="button"
          onClick={() => setPage('hub')}
          className="p-1.5 rounded-full hover:opacity-75 cursor-pointer"
          aria-label="Back to Insights"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
    );

    if (page === 'confidence') {
      return (
        <div className="space-y-2">
          {backBar('Cycle Confidence Map')}
          <Disclaimer text="Ranges, not magic dates. This model has not been clinically validated." />
          {!estimate.hasPrediction ? (
            <Section title="Not enough data yet">
              {[...estimate.reasons, ...estimate.missing].map((m, i) => (
                <p key={i} className="text-sm mb-1">
                  • {m}
                </p>
              ))}
            </Section>
          ) : (
            <>
              <Section title="In words">
                <div className="text-sm space-y-1">
                  <p>Next period: {rangeText(estimate.nextStartEarliest!, estimate.nextStartLatest!)}</p>
                  <p>Ovulation: {rangeText(estimate.ovulationEarliest!, estimate.ovulationLatest!)}</p>
                  <p>Fertile window: {rangeText(estimate.fertileStart!, estimate.fertileEnd!)}</p>
                </div>
              </Section>
              <Section title="Signals that shaped this">
                {estimate.reasons.map((r, i) => (
                  <p key={i} className="text-sm mb-1">
                    • {r}
                  </p>
                ))}
              </Section>
              {estimate.missing.length > 0 && (
                <Section title="What is missing">
                  {estimate.missing.map((m, i) => (
                    <p key={i} className="text-sm mb-1">
                      ○ {m}
                    </p>
                  ))}
                </Section>
              )}
            </>
          )}
        </div>
      );
    }

    if (page === 'patterns') {
      const findings = findPatterns(logs);
      return (
        <div className="space-y-2">
          {backBar('Pattern Detective')}
          <Disclaimer text="Computed on this device from your own logs. A pattern may be associated with your cycle, but it does not show cause and is not a diagnosis. Chance can also create patterns." />
          {findings.length === 0 ? (
            <Section title="Nothing to show yet">
              <p className="text-sm">
                Patterns need at least 3 logged cycles with symptoms noted on similar cycle days. Keep logging only if and when you want to.
              </p>
            </Section>
          ) : (
            findings.map((p, i) => (
              <div key={i} className="femi-card p-4 flex items-start gap-3">
                <Search size={18} className="shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">
                    "{p.symptom}" may be associated with cycle days {p.dayFrom}–{p.dayTo}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
                    Noted in {p.cycles} of {p.total} cycles that had entries on those days.
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      );
    }

    if (page === 'events') {
      const kinds: { key: typeof eventKind; label: string }[] = [
        { key: 'travel', label: 'Travel' },
        { key: 'illness', label: 'Illness' },
        { key: 'stress', label: 'Stress' },
        { key: 'schedule', label: 'Schedule change' },
        { key: 'medication', label: 'Medication change' },
        { key: 'other', label: 'Other' },
      ];
      const visible = lifeEvents.filter((e) => e.kind !== 'pregnancy_test');
      return (
        <div className="space-y-2">
          {backBar('Life Events')}
          <Disclaimer text="Adding context is optional. The app only shows what happened around the same time. It cannot tell you that one thing caused another." />
          <Section title="Add an event">
            <div className="flex flex-wrap gap-2 mb-3">
              {kinds.map((k) => (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setEventKind(k.key)}
                  className="femi-chip px-3 py-1 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: eventKind === k.key ? 'var(--femi-primary-soft)' : 'transparent',
                    borderColor: eventKind === k.key ? 'var(--femi-primary)' : 'var(--femi-border)',
                  }}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              />
              <input
                type="text"
                value={eventNote}
                onChange={(e) => setEventNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full px-3 py-2 rounded-xl border text-sm bg-transparent"
                style={{ borderColor: 'var(--femi-border)' }}
              />
              <button
                type="button"
                onClick={() => {
                  addLifeEvent(eventDate, eventKind, eventNote.trim() || null);
                  setEventNote('');
                }}
                className="femi-btn-primary px-4 text-sm font-semibold cursor-pointer"
              >
                Save event
              </button>
            </div>
          </Section>
          {visible.map((e) => (
            <div key={e.id} className="femi-card p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">
                  {kinds.find((k) => k.key === e.kind)?.label ?? e.kind} · {longDate(parseKey(e.date))}
                </div>
                {e.note && (
                  <div className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
                    {e.note}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => deleteLifeEvent(e.id)}
                className="text-xs font-medium px-2 py-1 cursor-pointer"
                style={{ color: 'var(--femi-tertiary)' }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      );
    }

    const isWhatIf = page === 'whatIf';
    const curDay = isWhatIf ? Math.min(whatIfDay, whatIfLen) : simDay;
    const curLen = isWhatIf ? whatIfLen : 28;
    const curLut = isWhatIf ? Math.min(whatIfLuteal, curLen - 8) : 14;
    const h = simulateHormones(curDay, curLen, curLut);
    const lvl = (v: number) => (v < 0.33 ? 'low' : v < 0.66 ? 'medium' : 'high');

    return (
      <div className="space-y-2">
        {backBar(isWhatIf ? 'What-if Learning Lab' : 'Body Literacy Simulator')}
        <Disclaimer text="Simplified model for learning. Real cycles differ from person to person. Curves are illustrative, not measurements." />
        {isWhatIf && (
          <div className="space-y-2">
            <Disclaimer
              strong
              text="Hypothetical sandbox. Nothing here uses or changes your records, and it cannot predict anything about you."
            />
            <Section title="Parameters">
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block mb-1">Cycle length: {whatIfLen} days</label>
                  <input
                    type="range"
                    min={21}
                    max={40}
                    value={whatIfLen}
                    onChange={(e) => setWhatIfLen(Number(e.target.value))}
                    className="w-full accent-[var(--femi-primary)]"
                  />
                </div>
                <div>
                  <label className="block mb-1">Luteal phase: {curLut} days</label>
                  <input
                    type="range"
                    min={10}
                    max={Math.min(16, curLen - 8)}
                    value={curLut}
                    onChange={(e) => setWhatIfLuteal(Number(e.target.value))}
                    className="w-full accent-[var(--femi-primary)]"
                  />
                </div>
              </div>
            </Section>
          </div>
        )}
        <Section title="Hormone curves">
          <HormoneCurveSvg day={curDay} length={curLen} luteal={curLut} />
          <div className="mt-3">
            <label className="text-xs font-semibold block mb-1">Day {curDay} of {curLen}</label>
            <input
              type="range"
              min={1}
              max={curLen}
              value={curDay}
              onChange={(e) => (isWhatIf ? setWhatIfDay(Number(e.target.value)) : setSimDay(Number(e.target.value)))}
              className="w-full accent-[var(--femi-primary)]"
            />
          </div>
        </Section>
        <Section title="Text alternative">
          <p className="text-sm">{simText(curDay, curLen, curLut)}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--femi-muted)' }}>
            FSH {lvl(h.fsh)}, LH {lvl(h.lh)}, estrogen {lvl(h.estrogen)}, progesterone {lvl(h.progesterone)}; lining {lvl(h.lining)}; follicle size {lvl(h.follicle)}.
          </p>
        </Section>
      </div>
    );
  }

  const quality = dataQuality(logs);
  const tiles: { icon: LucideIcon; title: string; sub: string; onClick: () => void }[] = [
    { icon: TrendingUp, title: 'Cycle Confidence Map', sub: 'See estimates as ranges, and what shaped them', onClick: () => setPage('confidence') },
    { icon: Search, title: 'Pattern Detective', sub: 'Recurring associations, kept on this device', onClick: () => setPage('patterns') },
    { icon: Flag, title: 'Life Events', sub: 'Travel, illness, stress and other context', onClick: () => setPage('events') },
    { icon: Sparkles, title: 'Body Literacy Simulator', sub: 'Scrub through a simplified cycle model', onClick: () => setPage('simulator') },
    { icon: FlaskConical, title: 'What-if Learning Lab', sub: 'A sandbox, separate from your record', onClick: () => setPage('whatIf') },
    { icon: FileText, title: 'Reproductive Health Passport', sub: 'Build a summary for your clinician', onClick: onOpenPassport },
  ];

  return (
    <div className="space-y-2">
      <Disclaimer text="Insights show associations in your own logs. They never prove cause and are not diagnoses." />
      {tiles.map((tl) => {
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
      <Section title="Data Quality Coach" subtitle={quality.headline}>
        <ul className="space-y-1.5 text-sm">
          {quality.details.map((d, i) => (
            <li key={i}>• {d}</li>
          ))}
        </ul>
      </Section>
    </div>
  );
};

const HormoneCurveSvg: React.FC<{ day: number; length: number; luteal: number }> = ({ day, length, luteal }) => {
  const w = 480;
  const h = 170;
  const padL = 12;
  const padR = 12;
  const padT = 10;
  const padB = 20;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const x = (d: number) => padL + (pw * (d - 1)) / (length - 1);
  const y = (v: number) => padT + ph * (1 - v);

  const pathFor = (fn: (h: ReturnType<typeof simulateHormones>) => number) =>
    Array.from({ length }, (_, idx) => {
      const d = idx + 1;
      return `${idx === 0 ? 'M' : 'L'}${x(d).toFixed(1)},${y(fn(simulateHormones(d, length, luteal))).toFixed(1)}`;
    }).join(' ');

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44">
        <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity={0.25} />
        <path d={pathFor((s) => s.estrogen)} fill="none" stroke="var(--femi-primary)" strokeWidth={2.2} />
        <path d={pathFor((s) => s.progesterone)} fill="none" stroke="var(--femi-tertiary)" strokeWidth={2} strokeDasharray="5 3" />
        <path d={pathFor((s) => s.lh)} fill="none" stroke="var(--femi-secondary)" strokeWidth={2.4} strokeDasharray="2 3" />
        <path d={pathFor((s) => s.fsh)} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="7 3 2 3" />
        <line x1={x(day)} y1={4} x2={x(day)} y2={padT + ph} stroke="currentColor" strokeWidth={1.5} />
      </svg>
      <div className="flex flex-wrap gap-3 text-xs mt-1">
        <span style={{ color: 'var(--femi-primary)' }}>── estrogen</span>
        <span style={{ color: 'var(--femi-tertiary)' }}>- - progesterone</span>
        <span style={{ color: 'var(--femi-secondary)' }}>··· LH</span>
        <span>─ · FSH</span>
      </div>
    </div>
  );
};
