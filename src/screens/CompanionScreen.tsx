import React, { useEffect, useRef, useState } from 'react';
import {
  Baby,
  BookOpen,
  HeartHandshake,
  LineChart,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LESSONS } from '../core/content';
import { tr } from '../core/i18n';
import { ChartNarration, LipSyncController, miraAnswer, narrateChart } from '../core/miraBrain';
import { useStore } from '../core/store';
import { MiraAvatar } from '../components/Scene3D';
import { ConfirmModal } from '../components/Widgets';

interface ChatMsg {
  fromUser: boolean;
  text: string;
  lessonId?: string;
  urgent?: boolean;
}

export const CompanionScreen: React.FC<{
  onOpenCheckIn: () => void;
  onOpenLesson: (lessonId: string) => void;
  onToast: (msg: string) => void;
}> = ({ onOpenCheckIn, onOpenLesson, onToast }) => {
  const { locale, prefFlag, prefStr, setPref, logs, estimate } = useStore();
  const enabled = prefFlag('mira_enabled', true);
  const voice = prefFlag('mira_voice');
  const miraName = prefStr('mira_name', 'MIRA');

  const [msgs, setMsgs] = useState<ChatMsg[]>(() => [
    {
      fromUser: false,
      text: `Hi, I'm ${miraName}. I'm a guide, not a doctor. I can explain how cycles work, walk you through a quick check-in, or describe your chart. Everything stays on this device.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [narrationPreview, setNarrationPreview] = useState<ChartNarration | null>(null);
  const [askMicConsent, setAskMicConsent] = useState(false);

  const lipRef = useRef<LipSyncController>(new LipSyncController());
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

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

  const sendQuestion = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setInput('');
    const reply = miraAnswer(q);
    setMsgs((prev) => [
      ...prev,
      { fromUser: true, text: q },
      { fromUser: false, text: reply.text, lessonId: reply.lessonId, urgent: reply.urgent },
    ]);
    speakText(reply.text);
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
      <header className="flex items-center justify-between py-2 shrink-0">
        <h1 className="text-[22px] font-semibold">{miraName}</h1>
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
          className="p-2 rounded-full hover:opacity-75 cursor-pointer"
        >
          {voice ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </header>

      <div className="flex justify-center py-1 shrink-0">
        <MiraAvatar speaking={speaking} lip={lipRef.current} size={96} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 shrink-0">
        {[
          { label: tr('Daily check-in', locale), icon: Timer, onClick: onOpenCheckIn },
          {
            label: tr('Explain my chart', locale),
            icon: LineChart,
            onClick: () => setNarrationPreview(narrateChart(logs, estimate)),
          },
          { label: tr('How cycles work', locale), icon: RefreshCw, onClick: () => sendQuestion('how does the menstrual cycle and hormones work') },
          { label: tr('Fertile window', locale), icon: Sparkles, onClick: () => sendQuestion('what is the fertile window and ovulation') },
          { label: tr('Pregnancy dating', locale), icon: Baby, onClick: () => sendQuestion('how is pregnancy due date dating done') },
          { label: tr('Contraception', locale), icon: Shield, onClick: () => sendQuestion('contraception basics') },
          { label: tr('When to seek care', locale), icon: HeartHandshake, onClick: () => sendQuestion('when to seek care') },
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
          return (
            <div key={i} className={`flex ${m.fromUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[85%] sm:max-w-[520px] rounded-2xl p-3 text-sm whitespace-pre-line"
                style={{
                  backgroundColor: m.urgent
                    ? 'var(--femi-tertiary-soft)'
                    : m.fromUser
                    ? 'var(--femi-primary-soft)'
                    : 'var(--femi-secondary-soft)',
                  border: m.urgent ? '1.5px solid var(--femi-tertiary)' : 'none',
                }}
              >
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
          );
        })}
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
          placeholder={tr('Ask about cycles, ovulation, pregnancy dating…', locale)}
          className="flex-1 px-4 py-2.5 rounded-2xl border text-sm bg-transparent"
          style={{ borderColor: 'var(--femi-border)' }}
        />
        <button
          type="submit"
          aria-label={tr('Send', locale)}
          className="p-2.5 rounded-full cursor-pointer"
          style={{ color: 'var(--femi-primary)' }}
        >
          <Send size={20} />
        </button>
      </form>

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
            setMsgs((prev) => [...prev, { fromUser: false, text: narrationPreview.text }]);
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
