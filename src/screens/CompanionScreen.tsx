import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Baby,
  BookOpen,
  Calendar,
  Check,
  Cpu,
  HeartHandshake,
  LineChart,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../core/AuthContext';
import { LESSONS } from '../core/content';
import { tr } from '../core/i18n';
import {
  buildMiraContextSummary,
  ChartNarration,
  LipSyncController,
  miraAnswer,
  narrateChart,
} from '../core/miraBrain';
import { phaseLabel } from '../core/predictor';
import { useStore } from '../core/store';
import { MiraAvatar } from '../components/Scene3D';
import { ConfirmModal } from '../components/Widgets';

type ProviderChoice = 'gemini' | 'openai' | 'anthropic' | 'custom' | 'local';

interface ServerProviderInfo {
  id: 'gemini' | 'openai' | 'anthropic' | 'custom';
  name: string;
  subtitle: string;
  configured: boolean;
  secretHint: string;
  model: string;
}

interface ChatMsg {
  fromUser: boolean;
  text: string;
  lessonId?: string;
  urgent?: boolean;
  isError?: boolean;
  providerLabel?: string;
  suggestions?: string[];
  topic?: string;
  paragraphOffset?: number;
}

const DEFAULT_PROVIDERS: ServerProviderInfo[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    subtitle: 'Built-in Gemini AI assistant',
    configured: false,
    secretHint: 'GEMINI_API_KEY',
    model: 'gemini-4-hydrogen',
  },
  {
    id: 'openai',
    name: 'ChatGPT (OpenAI)',
    subtitle: 'Connect OpenAI via Settings > Secrets',
    configured: false,
    secretHint: 'OPENAI_API_KEY',
    model: 'gpt-4o-mini',
  },
  {
    id: 'anthropic',
    name: 'Claude (Anthropic)',
    subtitle: 'Connect Anthropic via Settings > Secrets',
    configured: false,
    secretHint: 'ANTHROPIC_API_KEY',
    model: 'claude-3-5-sonnet-latest',
  },
  {
    id: 'custom',
    name: 'Custom AI Provider',
    subtitle: 'OpenAI-compatible endpoint via Settings > Secrets',
    configured: false,
    secretHint: 'CUSTOM_AI_BASE_URL + CUSTOM_AI_API_KEY',
    model: 'custom',
  },
];

export const CompanionScreen: React.FC<{
  onOpenCheckIn: () => void;
  onOpenLesson: (lessonId: string) => void;
  onToast: (msg: string) => void;
}> = ({ onOpenCheckIn, onOpenLesson, onToast }) => {
  const { locale, prefFlag, prefStr, setPref, logs, estimate, activePregnancy, lifeEvents } = useStore();
  const { user, profile, signingIn, authError, signIn, signOut, syncPreferences } = useAuth();
  const enabled = prefFlag('mira_enabled', true);
  const voice = prefFlag('mira_voice');
  const discreet = prefFlag('discreet');
  const mode = prefStr('mode', 'awareness');
  const miraName = prefStr('mira_name', 'MIRA');
  const savedProvider = (prefStr('mira_provider', 'gemini') as ProviderChoice) || 'gemini';
  const shareContext = prefFlag('mira_share_context', true);

  const [provider, setProvider] = useState<ProviderChoice>(savedProvider);
  const [serverProviders, setServerProviders] = useState<ServerProviderInfo[]>(DEFAULT_PROVIDERS);
  const [backendAvailable, setBackendAvailable] = useState<boolean>(true);
  const [showProvidersModal, setShowProvidersModal] = useState(false);

  const makeWelcome = (): ChatMsg => {
    const cycleContext =
      estimate.cycleDay !== undefined && !discreet
        ? ` You're currently on day ${estimate.cycleDay} (${phaseLabel(estimate.phase).toLowerCase()}).`
        : '';
    return {
      fromUser: false,
      text: `Hi, I'm ${miraName}. I'm an educational guide, not a doctor.${cycleContext} Ask me any question — about your cycle, health, science, or everyday topics. Tap the AI badge above to switch between Gemini, ChatGPT, Claude, a custom AI, or On-device offline mode.`,
      suggestions: ['What is my cycle status?', 'What patterns do you see?', 'Am I in my fertile window?'],
    };
  };

  const [msgs, setMsgs] = useState<ChatMsg[]>(() => [makeWelcome()]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [narrationPreview, setNarrationPreview] = useState<ChartNarration | null>(null);
  const [askMicConsent, setAskMicConsent] = useState(false);

  const lipRef = useRef<LipSyncController>(new LipSyncController());
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/mira/providers')
      .then(async (r) => {
        if (!r.ok) throw new Error('No backend');
        const data = (await r.json()) as { providers?: ServerProviderInfo[] };
        if (!active || !Array.isArray(data.providers)) return;
        setBackendAvailable(true);
        setServerProviders(data.providers);
        // If saved cloud provider isn't configured yet, pick the first configured cloud provider if user hasn't picked local
        if (savedProvider !== 'local') {
          const cur = data.providers.find((p) => p.id === savedProvider);
          if (!cur?.configured) {
            const firstConfigured = data.providers.find((p) => p.configured);
            if (firstConfigured) {
              setProvider(firstConfigured.id);
              setPref('mira_provider', firstConfigured.id);
            }
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setBackendAvailable(false);
        if (savedProvider !== 'local') {
          setProvider('local');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (profile?.preferredProvider && (backendAvailable || profile.preferredProvider === 'local')) {
      setProvider(profile.preferredProvider);
    }
  }, [profile?.preferredProvider, backendAvailable]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, thinking]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      lipRef.current.stop();
    };
  }, []);

  const speakText = (txt: string) => {
    if (!voice || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(txt);
    utt.onstart = () => {
      lipRef.current.start(txt);
      setSpeaking(true);
    };
    utt.onboundary = (e) => {
      if (typeof e.charIndex === 'number') lipRef.current.progress(e.charIndex);
    };
    utt.onend = () => {
      lipRef.current.stop();
      setSpeaking(false);
    };
    utt.onerror = () => {
      lipRef.current.stop();
      setSpeaking(false);
    };
    window.speechSynthesis.speak(utt);
  };

  const activeProviderLabel =
    provider === 'local'
      ? 'On-device'
      : serverProviders.find((p) => p.id === provider)?.name ?? 'AI';

  const selectProvider = (next: ProviderChoice) => {
    setProvider(next);
    setPref('mira_provider', next);
    setShowProvidersModal(false);
    void syncPreferences({ preferredProvider: next }).catch(() => {
      onToast('Saved locally. Cloud preference sync failed.');
    });
  };

  const sendQuestion = async (raw: string) => {
    const q = raw.trim();
    if (!q || thinking) return;
    setInput('');

    const lastMira = [...msgs].reverse().find((m) => !m.fromUser);
    const localCtx = {
      logs,
      estimate,
      activePregnancy,
      lifeEvents,
      mode,
      discreet,
      lastTopic: lastMira?.topic,
      lastLessonId: lastMira?.lessonId,
      lastParagraphOffset: lastMira?.paragraphOffset,
    };

    const userMsg: ChatMsg = { fromUser: true, text: q };

    // Always evaluate local red-flag safety immediately
    const localSafety = miraAnswer(q, localCtx);
    if (localSafety.urgent) {
      setMsgs((prev) => [
        ...prev,
        userMsg,
        {
          fromUser: false,
          text: localSafety.text,
          lessonId: localSafety.lessonId,
          urgent: true,
          providerLabel: 'Safety check',
          topic: 'urgent',
        },
      ]);
      speakText(localSafety.text);
      return;
    }

    if (provider === 'local' || !backendAvailable) {
      setMsgs((prev) => [
        ...prev,
        userMsg,
        {
          fromUser: false,
          text: localSafety.text,
          lessonId: localSafety.lessonId,
          providerLabel: 'On-device',
          suggestions: localSafety.suggestions,
          topic: localSafety.topic,
          paragraphOffset: localSafety.paragraphOffset,
        },
      ]);
      speakText(localSafety.text);
      return;
    }

    const updatedMsgs = [...msgs, userMsg];
    setMsgs(updatedMsgs);
    setThinking(true);

    try {
      const historyPayload = updatedMsgs
        .slice(-16)
        .filter((m) => !m.isError)
        .map((m) => ({
          role: m.fromUser ? ('user' as const) : ('assistant' as const),
          text: m.text,
        }));

      const contextSummary = shareContext ? buildMiraContextSummary(localCtx) : undefined;

      const resp = await fetch('/api/mira/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          messages: historyPayload,
          contextSummary,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as { text?: string; error?: string };

      if (!resp.ok) {
        const errText =
          data.error || `Unable to reach ${activeProviderLabel} (status ${resp.status}).`;
        setMsgs((prev) => [
          ...prev,
          {
            fromUser: false,
            text: errText,
            isError: true,
            providerLabel: activeProviderLabel,
            suggestions: ['Switch to On-device mode'],
          },
        ]);
        return;
      }

      const replyText = (data.text || '').trim();
      setMsgs((prev) => [
        ...prev,
        {
          fromUser: false,
          text: replyText,
          providerLabel: activeProviderLabel,
          lessonId: localSafety.lessonId,
        },
      ]);
      speakText(replyText);
    } catch {
      setMsgs((prev) => [
        ...prev,
        {
          fromUser: false,
          text: `Could not connect to ${activeProviderLabel}. Check your network connection or switch to On-device offline mode.`,
          isError: true,
          providerLabel: activeProviderLabel,
          suggestions: ['Switch to On-device mode'],
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const startMic = () => {
    if (!prefFlag('mic_consent')) {
      setAskMicConsent(true);
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      onToast('Speech input is not available in this browser. You can type instead.');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = locale === 'sw' ? 'sw-KE' : 'en-US';
    rec.interimResults = true;
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript ?? '';
      if (txt) setInput(txt);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  if (!enabled) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-sm">The companion is turned off.</p>
        <button
          type="button"
          onClick={() => setPref('mira_enabled', '1')}
          className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer"
        >
          Turn on
        </button>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col"
      style={{ height: 'calc(100dvh - 5.5rem - env(safe-area-inset-top) - env(safe-area-inset-bottom))' }}
    >
      <header className="flex items-center justify-between py-2 shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-[22px] font-semibold truncate">{miraName}</h1>
          <button
            type="button"
            onClick={() => setShowProvidersModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-xl border cursor-pointer hover:opacity-85"
            style={{
              backgroundColor: 'var(--femi-secondary-soft)',
              borderColor: 'var(--femi-border)',
              color: 'var(--femi-secondary)',
            }}
            title="Connect or switch AI provider"
          >
            <Cpu size={13} />
            <span>{activeProviderLabel}</span>
          </button>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={() => setShowProvidersModal(true)}
              title="Sign in with Google"
              aria-label="Sign in with Google"
              className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1.5 rounded-xl border cursor-pointer hover:opacity-80"
              style={{
                borderColor: 'var(--femi-border)',
                color: 'var(--femi-primary)',
                backgroundColor: 'var(--femi-card)',
              }}
            >
              <LogIn size={13} />
              <span>Sign in</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              window.speechSynthesis?.cancel();
              lipRef.current.stop();
              setSpeaking(false);
              setMsgs([makeWelcome()]);
            }}
            title="New chat"
            aria-label="New chat"
            className="p-2 rounded-full hover:opacity-75 cursor-pointer"
          >
            <RotateCcw size={18} />
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !voice;
              setPref('mira_voice', next ? '1' : '0');
              if (!next) {
                window.speechSynthesis?.cancel();
                lipRef.current.stop();
                setSpeaking(false);
              }
            }}
            title={voice ? 'Voice on' : 'Voice off (text only)'}
            aria-label={voice ? 'Turn voice off' : 'Turn voice on'}
            className="p-2 rounded-full hover:opacity-75 cursor-pointer"
          >
            {voice ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </header>

      <div className="flex justify-center py-1 shrink-0">
        <MiraAvatar speaking={speaking || thinking} lip={lipRef.current} size={96} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 shrink-0">
        {[
          { label: tr('Daily check-in', locale), icon: Timer, onClick: onOpenCheckIn },
          { label: 'My cycle status', icon: Calendar, onClick: () => sendQuestion('What is my cycle status?') },
          { label: 'My patterns', icon: Activity, onClick: () => sendQuestion('What patterns do you see?') },
          {
            label: tr('Explain my chart', locale),
            icon: LineChart,
            onClick: () => setNarrationPreview(narrateChart(logs, estimate)),
          },
          { label: tr('Fertile window', locale), icon: Sparkles, onClick: () => sendQuestion('Am I in my fertile window?') },
          {
            label: activePregnancy ? 'My pregnancy' : tr('Pregnancy dating', locale),
            icon: Baby,
            onClick: () => sendQuestion(activePregnancy ? 'How many weeks pregnant am I?' : 'How is pregnancy dating done?'),
          },
          { label: tr('Contraception', locale), icon: Shield, onClick: () => sendQuestion('Contraception basics') },
          { label: tr('When to seek care', locale), icon: HeartHandshake, onClick: () => sendQuestion('When should I seek care?') },
        ].map((chip) => {
          const Icon = chip.icon;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClick}
              className="femi-chip px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon size={14} />
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 py-2 pr-1">
        {msgs.map((m, i) => {
          const lesson = m.lessonId ? LESSONS.find((l) => l.id === m.lessonId) : null;
          const isLatest = i === msgs.length - 1;
          return (
            <div key={i} className="space-y-1.5">
              <div className={`flex ${m.fromUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className="max-w-[85%] sm:max-w-[520px] rounded-2xl p-3 text-sm whitespace-pre-line"
                  style={{
                    backgroundColor:
                      m.urgent || m.isError
                        ? 'var(--femi-tertiary-soft)'
                        : m.fromUser
                        ? 'var(--femi-primary-soft)'
                        : 'var(--femi-secondary-soft)',
                    border: m.urgent || m.isError ? '1.5px solid var(--femi-tertiary)' : 'none',
                  }}
                >
                  {!m.fromUser && m.providerLabel && (
                    <div className="text-[11px] font-medium opacity-70 mb-1">{m.providerLabel}</div>
                  )}
                  <div>{m.text}</div>
                  {lesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="mt-2 px-2.5 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      style={{ borderColor: 'var(--femi-border)' }}
                    >
                      <BookOpen size={14} />
                      <span>
                        {lesson.title} · {lesson.reviewedOn ? `reviewed ${lesson.reviewedOn.slice(0, 7)}` : 'not yet clinician-reviewed'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              {!m.fromUser && isLatest && m.suggestions && m.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pl-1">
                  {m.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        if (s === 'Switch to On-device mode') {
                          selectProvider('local');
                          onToast('Switched MIRA to On-device offline mode.');
                        } else {
                          sendQuestion(s);
                        }
                      }}
                      className="px-2.5 py-1 rounded-xl border text-xs font-medium cursor-pointer hover:opacity-80"
                      style={{
                        borderColor: 'var(--femi-border)',
                        color: 'var(--femi-primary)',
                        backgroundColor: 'var(--femi-card)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {thinking && (
          <div className="flex justify-start">
            <div
              className="rounded-2xl px-3.5 py-2.5 text-sm opacity-80"
              style={{ backgroundColor: 'var(--femi-secondary-soft)' }}
            >
              {activeProviderLabel} is thinking…
            </div>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2 pt-2 pb-1 shrink-0"
      >
        <button
          type="button"
          onClick={startMic}
          title={listening ? 'Stop listening' : 'Speak (asks for permission)'}
          className="p-2.5 rounded-full hover:opacity-75 cursor-pointer"
        >
          {listening ? <Mic size={20} style={{ color: 'var(--femi-tertiary)' }} /> : <MicOff size={20} />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask MIRA anything…"
          className="flex-1 px-4 py-2.5 rounded-2xl border text-sm bg-transparent"
          style={{ borderColor: 'var(--femi-border)' }}
        />
        <button
          type="submit"
          disabled={thinking}
          aria-label={tr('Send', locale)}
          className="p-2.5 rounded-full cursor-pointer disabled:opacity-40"
          style={{ color: 'var(--femi-primary)' }}
        >
          <Send size={20} />
        </button>
      </form>

      {showProvidersModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowProvidersModal(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 shadow-xl space-y-3.5 max-h-[85dvh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--femi-card)',
              color: 'var(--femi-on-surface)',
              paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu size={19} style={{ color: 'var(--femi-primary)' }} />
                <h2 className="text-lg font-semibold">Connect AI Provider</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProvidersModal(false)}
                aria-label="Close"
                className="p-1.5 rounded-full hover:opacity-75 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--femi-muted)' }}>
              {backendAvailable
                ? 'Choose which AI powers MIRA. Custom provider API keys stay secured server-side in Settings > Secrets and are never entered in the browser.'
                : 'Cloud AI providers require the full-stack server runtime. In static offline hosting, MIRA runs privately on-device.'}
            </p>

            <div className="femi-card p-3.5 space-y-2">
              {user ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {user.displayName || user.email || 'Google account'}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                      Signed in · MIRA preferences sync across sessions
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void signOut();
                    }}
                    className="femi-btn-tonal px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <LogOut size={13} />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Sign in to save AI setup</div>
                    <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                      One-tap Google sign-in keeps your preferred AI model & privacy choice synced.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => {
                      void signIn();
                    }}
                    className="femi-btn-primary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <LogIn size={13} />
                    {signingIn ? 'Signing in…' : 'Sign in'}
                  </button>
                </div>
              )}
              {authError && (
                <div className="text-xs" style={{ color: 'var(--femi-tertiary)' }}>
                  {authError}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {serverProviders.map((p) => {
                const selected = provider === p.id;
                const disabled = !backendAvailable;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => selectProvider(p.id)}
                    className="femi-card w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-50"
                    style={{
                      borderColor: selected ? 'var(--femi-primary)' : undefined,
                      backgroundColor: selected ? 'var(--femi-primary-soft)' : undefined,
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold flex items-center gap-2">
                        <span>{p.name}</span>
                        <span
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md"
                          style={{
                            backgroundColor: p.configured
                              ? 'var(--femi-secondary-soft)'
                              : 'var(--femi-primary-soft)',
                            color: p.configured ? 'var(--femi-secondary)' : 'var(--femi-muted)',
                          }}
                        >
                          {p.configured ? 'Connected' : 'Not configured'}
                        </span>
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
                        {p.configured ? `Model: ${p.model}` : `Requires ${p.secretHint} in Settings > Secrets`}
                      </div>
                    </div>
                    {selected && <Check size={18} style={{ color: 'var(--femi-primary)' }} />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => selectProvider('local')}
                className="femi-card w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                style={{
                  borderColor: provider === 'local' ? 'var(--femi-primary)' : undefined,
                  backgroundColor: provider === 'local' ? 'var(--femi-primary-soft)' : undefined,
                }}
              >
                <div>
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <span>On-device MIRA (Offline)</span>
                    <span
                      className="text-[11px] font-medium px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: 'var(--femi-secondary-soft)',
                        color: 'var(--femi-secondary)',
                      }}
                    >
                      Always ready
                    </span>
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
                    100% local cycle, pattern, pregnancy, and educational guidance with zero network calls.
                  </div>
                </div>
                {provider === 'local' && <Check size={18} style={{ color: 'var(--femi-primary)' }} />}
              </button>
            </div>

            <label className="femi-card p-3 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={shareContext}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setPref('mira_share_context', checked ? '1' : '0');
                  void syncPreferences({ shareContextWithAi: checked }).catch(() => {
                    onToast('Saved locally. Cloud preference sync failed.');
                  });
                }}
                className="mt-0.5 w-4 h-4 accent-[var(--femi-primary)]"
              />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold">Share cycle summary with connected AI</div>
                <div style={{ color: 'var(--femi-muted)' }}>
                  Includes your cycle day, phase, and recurring symptom patterns so answers are personalized (ignored when Discreet mode is on).
                </div>
              </div>
            </label>
          </div>
        </div>
      )}

      <ConfirmModal
        open={narrationPreview !== null}
        title="Explain my chart"
        body={
          narrationPreview
            ? `Based only on your local data (${narrationPreview.dataUsed.join(', ')}):\n\n${narrationPreview.text}`
            : ''
        }
        yesLabel="Show in chat"
        onCancel={() => setNarrationPreview(null)}
        onConfirm={() => {
          if (narrationPreview) {
            setMsgs((prev) => [
              ...prev,
              {
                fromUser: false,
                text: narrationPreview.text,
                providerLabel: 'On-device chart analysis',
                topic: 'cycle',
                suggestions: ['How accurate is my estimate?', 'Am I in my fertile window?'],
              },
            ]);
            speakText(narrationPreview.text);
          }
          setNarrationPreview(null);
        }}
      />

      <ConfirmModal
        open={askMicConsent}
        title="Use the microphone?"
        body="Speech input needs microphone access. Your browser's speech service does the listening. Nothing you say is saved by FEMITIENO; only the text you confirm is used."
        yesLabel="Allow"
        onCancel={() => setAskMicConsent(false)}
        onConfirm={() => {
          setPref('mic_consent', '1');
          setAskMicConsent(false);
          startMic();
        }}
      />
    </div>
  );
};
