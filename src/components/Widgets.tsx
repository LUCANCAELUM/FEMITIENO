import React, { useEffect } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';
import { tr } from '../core/i18n';
import { useStore } from '../core/store';

export const Section: React.FC<{
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, trailing, children }) => {
  const { locale } = useStore();
  return (
    <section className="femi-card p-[18px] my-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h2 className="text-[16px] font-bold leading-snug">{tr(title, locale)}</h2>
          {subtitle && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
              {tr(subtitle, locale)}
            </p>
          )}
        </div>
        {trailing}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
};

export const Disclaimer: React.FC<{
  text: string;
  strong?: boolean;
  icon?: 'info' | 'warn';
}> = ({ text, strong = false, icon = 'info' }) => {
  const { locale } = useStore();
  const color = strong ? 'var(--femi-tertiary)' : 'var(--femi-secondary)';
  const bg = strong ? 'var(--femi-tertiary-soft)' : 'var(--femi-secondary-soft)';
  return (
    <div
      className="flex items-start gap-2.5 p-3 my-1.5 rounded-[14px] text-xs leading-relaxed"
      style={{
        backgroundColor: bg,
        border: `${strong ? '1.5px' : '1px'} solid ${color}`,
      }}
    >
      <span className="shrink-0 mt-0.5" style={{ color }}>
        {icon === 'warn' || strong ? <AlertTriangle size={18} /> : <Info size={18} />}
      </span>
      <span className="flex-1">{tr(text, locale)}</span>
    </div>
  );
};

export function ChoiceRow<T extends string | number | boolean>({
  label,
  options,
  value,
  onChanged,
  notSureLabel = 'Not sure',
}: {
  label: string;
  options: { key: T; label: string }[];
  value: T | null;
  onChanged: (v: T | null) => void;
  notSureLabel?: string;
}) {
  const { locale } = useStore();
  return (
    <div className="py-1.5">
      <div className="text-sm font-medium mb-1.5">{tr(label, locale)}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = value === o.key;
          return (
            <button
              key={String(o.key)}
              type="button"
              onClick={() => onChanged(selected ? null : o.key)}
              className="femi-chip px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: selected ? 'var(--femi-primary-soft)' : 'transparent',
                borderColor: selected ? 'var(--femi-primary)' : 'var(--femi-border)',
                color: selected ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
              }}
            >
              {selected ? '✓ ' : ''}
              {tr(o.label, locale)}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onChanged(null)}
          className="femi-chip px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: value === null ? 'var(--femi-primary-soft)' : 'transparent',
            borderColor: value === null ? 'var(--femi-primary)' : 'var(--femi-border)',
            color: value === null ? 'var(--femi-primary)' : 'var(--femi-on-surface)',
          }}
        >
          {value === null ? '✓ ' : ''}
          {tr(notSureLabel, locale)}
        </button>
      </div>
    </div>
  );
}

export const WhyModal: React.FC<{
  open: boolean;
  title: string;
  reasons: string[];
  missing?: string[];
  onClose: () => void;
}> = ({ open, title, reasons, missing = [], onClose }) => {
  const { locale } = useStore();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-[460px] max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 shadow-xl"
        style={{
          backgroundColor: 'var(--femi-card)',
          color: 'var(--femi-on-surface)',
          paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-lg font-bold">{tr(title, locale)}</h3>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:opacity-75 cursor-pointer">
            <X size={20} />
          </button>
        </div>
        <div className="text-sm font-bold">{tr('What this is based on', locale)}</div>
        <ul className="mt-1 space-y-2 text-sm">
          {reasons.map((r, idx) => (
            <li key={idx}>• {tr(r, locale)}</li>
          ))}
        </ul>
        {missing.length > 0 && (
          <>
            <div className="text-sm font-bold mt-4">{tr("What's missing (optional to add)", locale)}</div>
            <ul className="mt-1 space-y-2 text-sm">
              {missing.map((m, idx) => (
                <li key={idx}>• {tr(m, locale)}</li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-4">
          <Disclaimer text="This is an estimate from your own logs, not a diagnosis, and it has not been clinically validated." />
        </div>
      </div>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  body: string;
  yesLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, body, yesLabel = 'Continue', onConfirm, onCancel }) => {
  const { locale } = useStore();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onCancel}>
      <div
        className="w-full max-w-md rounded-3xl p-5 shadow-xl"
        style={{ backgroundColor: 'var(--femi-card)', color: 'var(--femi-on-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold">{tr(title, locale)}</h3>
        <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--femi-muted)' }}>
          {body}
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-xl cursor-pointer"
            style={{ color: 'var(--femi-primary)' }}
          >
            {tr('Cancel', locale)}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="femi-btn-primary px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            {tr(yesLabel, locale)}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Toast: React.FC<{ message: string | null; onDone: () => void }> = ({ message, onDone }) => {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDone, 3200);
    return () => clearTimeout(id);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-lg text-sm font-medium max-w-sm text-center"
      style={{
        bottom: 'calc(5.25rem + env(safe-area-inset-bottom))',
        backgroundColor: 'var(--femi-on-surface)',
        color: 'var(--femi-surface)',
      }}
    >
      {message}
    </div>
  );
};
