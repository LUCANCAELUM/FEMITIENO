import React, { useState } from 'react';
import { CloudOff, EyeOff, LogIn, SlidersHorizontal, Smartphone } from 'lucide-react';
import { useAuth } from '../core/AuthContext';
import { useStore } from '../core/store';
import { FemiLogo } from './Scene3D';
import { Disclaimer } from './Widgets';

export const OnboardingScreen: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const { setPref, loadDemo } = useStore();
  const { user, signingIn, authError, signIn } = useAuth();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<'awareness' | 'conceive' | 'avoid' | null>(null);
  const [ack, setAck] = useState(false);
  const [demo, setDemo] = useState(false);

  const finish = () => {
    setPref('mode', mode ?? 'awareness');
    setPref('onboarded', '1');
    if (demo) loadDemo();
  };

  return (
    <div
      className="flex-1 flex flex-col justify-between p-6"
      style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
    >
      <div className="flex-1 flex flex-col justify-center items-center py-6">
        {step === 0 && (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <FemiLogo size={160} dark={dark} />
            </div>
            <h1 className="text-3xl font-light tracking-[0.25em]">FEMITIENO</h1>
            <p className="text-base font-medium">
              A calm, private companion for your cycle, fertility and pregnancy.
            </p>
            <p className="text-sm" style={{ color: 'var(--femi-muted)' }}>
              No account required. Works offline. Sign in with Google anytime to sync companion preferences, or keep everything solely on this device.
            </p>
            <div className="pt-2 flex flex-col items-center gap-2">
              {user ? (
                <div
                  className="text-xs font-medium px-3 py-1.5 rounded-xl"
                  style={{ backgroundColor: 'var(--femi-secondary-soft)', color: 'var(--femi-secondary)' }}
                >
                  Signed in as {user.displayName || user.email}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={signIn}
                  className="femi-btn-outlined px-4 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogIn size={15} />
                  <span>{signingIn ? 'Signing in…' : 'Sign in with Google (optional)'}</span>
                </button>
              )}
              {authError && (
                <p className="text-xs" style={{ color: 'var(--femi-tertiary)' }}>
                  {authError}
                </p>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="w-full space-y-3">
            <h2 className="text-2xl font-semibold text-center">What brings you here?</h2>
            <p className="text-sm text-center" style={{ color: 'var(--femi-muted)' }}>
              You can change this anytime, or skip.
            </p>
            <div className="space-y-2.5 pt-2">
              {[
                { key: 'awareness' as const, label: 'Understanding my cycle' },
                { key: 'conceive' as const, label: 'Trying to conceive' },
                { key: 'avoid' as const, label: 'Avoiding pregnancy' },
              ].map((o) => (
                <label
                  key={o.key}
                  className="femi-card p-4 flex items-center gap-3 cursor-pointer"
                  style={{
                    borderColor: mode === o.key ? 'var(--femi-primary)' : undefined,
                    backgroundColor: mode === o.key ? 'var(--femi-primary-soft)' : undefined,
                  }}
                >
                  <input
                    type="radio"
                    name="goal"
                    checked={mode === o.key}
                    onChange={() => setMode(o.key)}
                    className="w-4 h-4 accent-[var(--femi-primary)]"
                  />
                  <span className="font-medium">{o.label}</span>
                </label>
              ))}
            </div>
            {mode === 'avoid' && (
              <Disclaimer
                strong
                icon="warn"
                text="FEMITIENO is not a contraceptive. Estimates can be wrong and must not be your only method of preventing pregnancy."
              />
            )}
          </div>
        )}

        {step === 2 && (
          <div className="w-full space-y-4">
            <h2 className="text-2xl font-semibold text-center">Your privacy</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Smartphone size={20} className="shrink-0 mt-0.5" />
                <span>Everything is stored locally on this device in your browser storage.</span>
              </div>
              <div className="flex items-start gap-3">
                <CloudOff size={20} className="shrink-0 mt-0.5" />
                <span>Nothing is uploaded automatically. Backup export is optional and under your control.</span>
              </div>
              <div className="flex items-start gap-3">
                <EyeOff size={20} className="shrink-0 mt-0.5" />
                <span>No ads, trackers or analytics. Discreet mode hides values.</span>
              </div>
              <div className="flex items-start gap-3">
                <SlidersHorizontal size={20} className="shrink-0 mt-0.5" />
                <span>Every question has a "Not sure" option.</span>
              </div>
            </div>

            <Disclaimer text="FEMITIENO offers tracking and education. Its predictions are estimates. It cannot diagnose, confirm pregnancy, or replace a clinician, and it cannot assess emergencies." />

            <label className="flex items-center gap-3 py-1 cursor-pointer">
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                className="w-5 h-5 accent-[var(--femi-primary)]"
              />
              <span className="font-medium text-sm">I understand</span>
            </label>

            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <div>
                <div className="font-medium text-sm">Explore with sample data</div>
                <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  Fictional entries, clearly marked, removable anytime
                </div>
              </div>
              <input
                type="checkbox"
                checked={demo}
                onChange={(e) => setDemo(e.target.checked)}
                className="w-5 h-5 accent-[var(--femi-primary)]"
              />
            </label>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-4">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((k) => (
            <span
              key={k}
              className="h-2 rounded-full transition-all"
              style={{
                width: k === step ? 22 : 8,
                backgroundColor: 'var(--femi-primary)',
                opacity: k === step ? 1 : 0.3,
              }}
            />
          ))}
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="femi-btn-outlined px-4 text-sm font-medium cursor-pointer"
            >
              Back
            </button>
          )}
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={!ack}
              onClick={finish}
              className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer disabled:opacity-40"
            >
              Start
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
