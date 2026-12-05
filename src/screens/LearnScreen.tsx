import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  X,
  XCircle,
} from 'lucide-react';
import { GLOSSARY, Lesson, LESSONS, MYTH_FACTS, QUIZ_QUESTIONS, QuizQuestion } from '../core/content';
import { tr } from '../core/i18n';
import { useStore } from '../core/store';
import { Disclaimer, Section } from '../components/Widgets';

export const LearnScreen: React.FC<{
  initialLessonId?: string | null;
  onClearInitialLesson?: () => void;
  onToast: (msg: string) => void;
}> = ({ initialLessonId, onClearInitialLesson, onToast }) => {
  const { locale, learningProgress, saveProgress } = useStore();
  const [subTab, setSubTab] = useState<'lessons' | 'myths' | 'glossary'>('lessons');
  const [openLessonId, setOpenLessonId] = useState<string | null>(initialLessonId ?? null);
  const [quizLessonId, setQuizLessonId] = useState<string | null | undefined>(undefined); // undefined = closed, null = mixed

  const activeLessonId = initialLessonId ?? openLessonId;
  const activeLesson = activeLessonId ? LESSONS.find((l) => l.id === activeLessonId) ?? null : null;

  if (quizLessonId !== undefined) {
    return (
      <QuizView
        lessonId={quizLessonId}
        onClose={() => setQuizLessonId(undefined)}
      />
    );
  }

  if (activeLesson) {
    const prog = learningProgress[activeLesson.id];
    return (
      <LessonDetailView
        lesson={activeLesson}
        completed={prog?.completed ?? false}
        revisit={prog?.revisit ?? false}
        onBack={() => {
          setOpenLessonId(null);
          onClearInitialLesson?.();
        }}
        onTakeQuiz={() => setQuizLessonId(activeLesson.id)}
        onMarkRead={() => {
          saveProgress(activeLesson.id, { completed: true });
          onToast('Marked as read');
        }}
        onToggleRevisit={() => {
          saveProgress(activeLesson.id, { revisit: !(prog?.revisit ?? false) });
          onToast('Updated your review list');
        }}
      />
    );
  }

  const revisitLessons = LESSONS.filter((l) => learningProgress[l.id]?.revisit);
  const tabs: { id: typeof subTab; label: string }[] = [
    { id: 'lessons', label: tr('Lessons', locale) },
    { id: 'myths', label: tr('Myths', locale) },
    { id: 'glossary', label: tr('Glossary', locale) },
  ];

  return (
    <div className="space-y-3 pb-6">
      <header className="pt-2">
        <h1 className="text-[22px] font-semibold mb-2">{tr('Learn', locale)}</h1>
        <div className="flex border-b" style={{ borderColor: 'var(--femi-border)' }}>
          {tabs.map((tb) => {
            const active = subTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setSubTab(tb.id)}
                className="flex-1 py-2.5 text-sm font-medium border-b-2 cursor-pointer"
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

      {subTab === 'lessons' && (
        <div className="space-y-2">
          <Disclaimer text='Draft educational content. Items marked "not yet clinician-reviewed" must be reviewed by a qualified clinician before public release.' />

          {revisitLessons.length > 0 && (
            <Section title="Review again" subtitle="Topics you chose to revisit">
              <div className="flex flex-wrap gap-2">
                {revisitLessons.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setOpenLessonId(l.id)}
                    className="femi-chip px-3 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {l.title}
                  </button>
                ))}
              </div>
            </Section>
          )}

          {LESSONS.map((l) => {
            const p = learningProgress[l.id];
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setOpenLessonId(l.id)}
                className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
              >
                {p?.completed ? (
                  <CheckCircle2 size={20} style={{ color: 'var(--femi-secondary)' }} className="shrink-0" />
                ) : (
                  <BookOpen size={20} className="shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{l.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--femi-muted)' }}>
                    {l.summary}
                  </div>
                  {p?.bestScore !== undefined && p?.bestScore !== null && (
                    <div className="text-xs font-medium mt-1" style={{ color: 'var(--femi-primary)' }}>
                      Best quiz: {p.bestScore}%
                    </div>
                  )}
                </div>
                <ChevronRight size={18} className="shrink-0" />
              </button>
            );
          })}

          <Section title="Interactive">
            <button
              type="button"
              onClick={() => setQuizLessonId(null)}
              className="w-full flex items-center gap-3 py-1 text-left cursor-pointer"
            >
              <HelpCircle size={20} />
              <div className="flex-1">
                <div className="text-sm font-semibold">Mixed quiz</div>
                <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
                  Questions from all lessons
                </div>
              </div>
              <ChevronRight size={18} />
            </button>
          </Section>
        </div>
      )}

      {subTab === 'myths' && (
        <div className="space-y-2">
          {MYTH_FACTS.map((m, idx) => (
            <div key={idx} className="femi-card p-4 space-y-2">
              <div className="flex items-start gap-2 text-sm font-bold">
                <X size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--femi-tertiary)' }} />
                <span>Myth: {m.myth}</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <Check size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--femi-secondary)' }} />
                <span>Fact: {m.fact}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'glossary' && (
        <div className="femi-card divide-y" style={{ borderColor: 'var(--femi-border)' }}>
          {Object.entries(GLOSSARY).map(([term, def]) => (
            <div key={term} className="p-4">
              <div className="text-sm font-bold">{term}</div>
              <div className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--femi-muted)' }}>
                {def}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const LessonDetailView: React.FC<{
  lesson: Lesson;
  completed: boolean;
  revisit: boolean;
  onBack: () => void;
  onTakeQuiz: () => void;
  onMarkRead: () => void;
  onToggleRevisit: () => void;
}> = ({ lesson, completed, revisit, onBack, onTakeQuiz, onMarkRead, onToggleRevisit }) => (
  <div className="space-y-4 pb-8">
    <div className="flex items-center gap-2 pt-2">
      <button type="button" onClick={onBack} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Back">
        <ChevronLeft size={20} />
      </button>
      <h1 className="text-lg font-bold truncate">{lesson.title}</h1>
    </div>

    <div className="space-y-3.5 text-base leading-relaxed">
      {lesson.paragraphs.map((p, idx) => (
        <p key={idx}>{p}</p>
      ))}
    </div>

    <Section title="Content governance">
      <div className="text-xs space-y-1">
        <p>
          Version {lesson.version} · Region: {lesson.region}
        </p>
        <p className="font-semibold">
          {lesson.reviewedOn ? `Reviewed by ${lesson.reviewer} on ${lesson.reviewedOn}` : 'Not yet clinician-reviewed'}
        </p>
        <p className="font-bold pt-2">Sources to check at review (not verified citations):</p>
        {lesson.suggestedSources.map((s, i) => (
          <p key={i}>• {s}</p>
        ))}
      </div>
    </Section>

    <Disclaimer text="General education only. It is not personal medical advice. For personal concerns, talk to a qualified clinician." />

    <button
      type="button"
      onClick={onTakeQuiz}
      className="femi-btn-primary w-full px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
    >
      <HelpCircle size={18} />
      Take the quiz
    </button>

    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={onMarkRead} className="femi-btn-outlined px-4 text-sm font-medium cursor-pointer">
        {completed ? 'Read ✓' : 'Mark as read'}
      </button>
      <button type="button" onClick={onToggleRevisit} className="femi-btn-outlined px-4 text-sm font-medium cursor-pointer">
        {revisit ? 'Remove from review' : 'Revisit later'}
      </button>
    </div>
  </div>
);

const QuizView: React.FC<{ lessonId: string | null; onClose: () => void }> = ({ lessonId, onClose }) => {
  const { saveProgress } = useStore();
  const qs: QuizQuestion[] = QUIZ_QUESTIONS.filter((q) => lessonId === null || q.lessonId === lessonId);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [matchPick, setMatchPick] = useState<Record<string, string>>({});
  const [answered, setAnswered] = useState(false);
  const [matchOk, setMatchOk] = useState<boolean | null>(null);

  if (qs.length === 0) {
    return (
      <div className="py-12 text-center space-y-4">
        <p>No questions for this lesson yet.</p>
        <button type="button" onClick={onClose} className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer">
          Back
        </button>
      </div>
    );
  }

  if (idx >= qs.length) {
    const pct = Math.round((100 * correct) / qs.length);
    return (
      <div className="py-16 text-center space-y-4 max-w-md mx-auto">
        <div className="text-4xl font-light">
          {correct} of {qs.length}
        </div>
        <p className="text-sm">
          {pct >= 70
            ? 'Nice work. Learning at your own pace is what counts.'
            : 'Good effort. We added this to your review list, with no pressure.'}
        </p>
        <button type="button" onClick={onClose} className="femi-btn-primary px-6 text-sm font-semibold cursor-pointer">
          Done
        </button>
      </div>
    );
  }

  const q = qs[idx];
  const nextQuestion = () => {
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setPicked(null);
    setMatchPick({});
    setAnswered(false);
    setMatchOk(null);
    if (nextIdx >= qs.length && lessonId) {
      const pct = Math.round((100 * correct) / qs.length);
      saveProgress(lessonId, { score: pct, revisit: pct < 70 ? true : undefined });
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center gap-2 pt-2">
        <button type="button" onClick={onClose} className="p-2 rounded-full hover:opacity-75 cursor-pointer" aria-label="Close quiz">
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-lg font-bold">
          Question {idx + 1} of {qs.length}
        </h1>
      </div>

      <p className="text-lg font-medium">{q.prompt}</p>

      {q.type === 'matching' && q.pairs ? (
        <div className="space-y-3">
          {Object.entries(q.pairs).map(([left]) => {
            const rights = Object.values(q.pairs!).sort();
            return (
              <div key={left} className="flex items-center gap-3">
                <span className="w-28 font-bold text-sm shrink-0">{left}</span>
                <select
                  disabled={answered}
                  value={matchPick[left] ?? ''}
                  onChange={(e) => setMatchPick((p) => ({ ...p, [left]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-xl border text-sm bg-transparent"
                  style={{ borderColor: 'var(--femi-border)' }}
                >
                  <option value="">Choose…</option>
                  {rights.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
          {!answered && (
            <button
              type="button"
              disabled={Object.keys(q.pairs).some((k) => !matchPick[k])}
              onClick={() => {
                const ok = Object.entries(q.pairs!).every(([k, v]) => matchPick[k] === v);
                setMatchOk(ok);
                setAnswered(true);
                if (ok) setCorrect((c) => c + 1);
              }}
              className="femi-btn-primary px-5 text-sm font-semibold cursor-pointer disabled:opacity-40"
            >
              Check answers
            </button>
          )}
          {answered && (
            <p className="text-sm font-bold">
              {matchOk
                ? 'Correct'
                : `Not quite. Correct pairs: ${Object.entries(q.pairs)
                    .map(([k, v]) => `${k} → ${v}`)
                    .join('; ')}`}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {(q.options ?? []).map((opt, k) => {
            const isCorrect = k === q.answer;
            const isPicked = k === picked;
            return (
              <button
                key={k}
                type="button"
                disabled={answered}
                onClick={() => {
                  setPicked(k);
                  setAnswered(true);
                  if (k === q.answer) setCorrect((c) => c + 1);
                }}
                className="femi-card w-full p-3.5 flex items-center gap-3 text-left cursor-pointer"
                style={{
                  borderColor: answered && isCorrect ? 'var(--femi-secondary)' : undefined,
                }}
              >
                {!answered ? (
                  <span className="w-4 h-4 rounded-full border shrink-0" style={{ borderColor: 'var(--femi-muted)' }} />
                ) : isCorrect ? (
                  <CheckCircle2 size={18} style={{ color: 'var(--femi-secondary)' }} className="shrink-0" />
                ) : isPicked ? (
                  <XCircle size={18} style={{ color: 'var(--femi-tertiary)' }} className="shrink-0" />
                ) : (
                  <span className="w-4 h-4 rounded-full border shrink-0" style={{ borderColor: 'var(--femi-muted)' }} />
                )}
                <span className="text-sm">{opt}</span>
              </button>
            );
          })}
          {answered && (
            <p className="text-sm font-bold">
              {picked === q.answer
                ? 'Correct'
                : `Not quite. The correct answer is "${q.options?.[q.answer ?? 0]}".`}
            </p>
          )}
        </div>
      )}

      {answered && (
        <div className="space-y-3 pt-2">
          <div className="femi-card p-3 flex items-start gap-2 text-xs">
            <Lightbulb size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--femi-secondary)' }} />
            <span>{q.explanation}</span>
          </div>
          <button type="button" onClick={nextQuestion} className="femi-btn-primary w-full text-sm font-semibold cursor-pointer">
            {idx + 1 >= qs.length ? 'Finish' : 'Next'}
          </button>
        </div>
      )}
    </div>
  );
};
