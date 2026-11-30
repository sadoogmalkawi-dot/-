import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Grid,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import type { ExamPaper, QuizMode } from '../types/study';
import { SKILLS } from '../data/skills';
import { calcExamStats, formatMinutesSeconds } from '../utils/studyEngine';

interface ExamRunnerViewProps {
  exam: ExamPaper;
  mode: QuizMode;
  answers: Record<number, number>;
  submitted: boolean;
  initialQuestionIndex?: number;
  initialFocusSeq?: number;
  onSelectAnswer: (qIdx: number, optIdx: number) => void;
  onSwitchMode: (mode: QuizMode) => void;
  onSubmitExam: () => void;
  onResetExam: () => void;
  onBack: () => void;
  onViewResults: () => void;
}

const ARABIC_OMR_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

export const ExamRunnerView: React.FC<ExamRunnerViewProps> = ({
  exam,
  mode,
  answers,
  submitted,
  initialQuestionIndex = 0,
  initialFocusSeq = 0,
  onSelectAnswer,
  onSwitchMode,
  onSubmitExam,
  onResetExam,
  onBack,
  onViewResults,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialQuestionIndex);
  const [showHint, setShowHint] = useState(false);
  const [showOmrGrid, setShowOmrGrid] = useState(false);
  const [examSecondsLeft, setExamSecondsLeft] = useState(exam.durationMinutes * 60);

  const items = exam.items;
  const safeIndex = Math.min(currentIndex, Math.max(0, items.length - 1));
  const q = items[safeIndex];
  const chosen = answers[safeIndex];
  const isAnswered = chosen !== undefined;
  const showFeedback = submitted || (mode === 'practice' && isAnswered);

  useEffect(() => {
    setCurrentIndex(Math.min(initialQuestionIndex, Math.max(0, exam.items.length - 1)));
    setShowHint(false);
    setExamSecondsLeft(exam.durationMinutes * 60);
  }, [exam.id, exam.durationMinutes, exam.items.length, initialQuestionIndex, initialFocusSeq]);

  useEffect(() => {
    setShowHint(false);
  }, [safeIndex]);

  // Countdown timer in exam mode before submission
  useEffect(() => {
    if (mode !== 'exam' || submitted) return;
    const timer = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, submitted, onSubmitExam]);

  // Keyboard shortcuts 1-4 for options
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key >= '1' && e.key <= '4') {
        if (submitted) return;
        if (mode === 'practice' && answers[safeIndex] !== undefined) return;
        const optIdx = Number(e.key) - 1;
        if (optIdx >= 0 && optIdx < 4) {
          onSelectAnswer(safeIndex, optIdx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, submitted, mode, answers, onSelectAnswer]);

  if (!q) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 text-center space-y-3">
        <p className="text-sm text-[var(--muted)]">لا توجد أسئلة متاحة في هذا الاختبار.</p>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl bg-[#14265a] px-4 py-2 text-xs font-bold text-white"
        >
          العودة للرئيسية
        </button>
      </div>
    );
  }

  const stats = calcExamStats(items, answers);
  const skillMeta = SKILLS[q.skill];

  return (
    <div className="space-y-4 pb-28">
      {/* Top Runner Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)]"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>الخروج</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {/* Practice vs Exam toggle */}
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--card)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onSwitchMode('practice')}
              className={`rounded-lg px-2.5 py-1 transition ${
                mode === 'practice'
                  ? 'bg-[#14265a] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              وضع التعلّم
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('exam')}
              className={`rounded-lg px-2.5 py-1 transition ${
                mode === 'exam'
                  ? 'bg-[#14265a] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              امتحان مؤقّت
            </button>
          </div>

          {mode === 'exam' && !submitted && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formatMinutesSeconds(examSecondsLeft)}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowOmrGrid((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)]"
            aria-expanded={showOmrGrid}
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ورقة الماسح ({stats.answered}/{items.length})</span>
          </button>
        </div>
      </div>

      {/* Exam Meta Bar */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-base font-bold text-[var(--ink)]">{exam.title}</h1>
            <p className="text-xs text-[var(--muted)]">{exam.subtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="question-jump-select" className="text-xs font-semibold text-[var(--muted)]">
              انتقال سريع:
            </label>
            <select
              id="question-jump-select"
              value={safeIndex}
              onChange={(e) => setCurrentIndex(Number(e.target.value))}
              className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)] tabular-nums"
            >
              {items.map((item, idx) => (
                <option key={item.id} value={idx}>
                  سؤال {idx + 1} {answers[idx] !== undefined ? '✓' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] tabular-nums">
            <span>السؤال {safeIndex + 1} من {items.length}</span>
            <span>المُجاب عنها: {stats.answered} من {items.length}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#2a4fa3] transition-all duration-300"
              style={{ width: `${Math.round(((safeIndex + 1) / items.length) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Optional OMR Sheet Drawer */}
      {showOmrGrid && (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--ink)]">
              شبكة القارئ الضوئي (اضغطي على رقم السؤال للانتقال)
            </h2>
            <button
              type="button"
              onClick={onResetExam}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--no)] hover:bg-orange-50 dark:hover:bg-orange-950/30"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مسح الإجابات</span>
            </button>
          </div>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
            {items.map((item, idx) => {
              const ansVal = answers[idx];
              const answered = ansVal !== undefined;
              const isCurrent = idx === safeIndex;
              let colorStyle = 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]';
              if ((submitted || (mode === 'practice' && answered)) && answered) {
                colorStyle =
                  ansVal === item.ans
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300';
              } else if (answered) {
                colorStyle = 'border-[#2a4fa3] bg-[var(--brand-soft)] text-[var(--brand)]';
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setShowOmrGrid(false);
                  }}
                  className={`tabular-nums rounded-lg border py-1.5 text-xs font-bold transition ${colorStyle} ${
                    isCurrent ? 'ring-2 ring-[#14265a] dark:ring-amber-400' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <article className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-lg px-2.5 py-1 font-bold ${skillMeta.bgClass} ${skillMeta.colorClass}`}>
              {skillMeta.name}
            </span>
            {q.sourceLabel && (
              <span className="font-semibold text-[var(--muted)]">{q.sourceLabel}</span>
            )}
          </div>

          {!showFeedback && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              aria-expanded={showHint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showHint ? 'إخفاء التلميح' : 'تلميح: كيف أفكر؟'}</span>
            </button>
          )}
        </div>

        {showHint && !showFeedback && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <span className="font-bold">مفتاح التفكير: </span>
            {q.hint}
          </div>
        )}

        {q.sacredText && (
          <div className="sacred-frame rounded-xl p-4 text-center font-quran text-lg text-[var(--ink)]">
            {q.sacredText}
          </div>
        )}

        <h2 className="font-display text-base font-bold leading-relaxed text-[var(--ink)] sm:text-lg">
          {safeIndex + 1}. {q.stem}
        </h2>

        {/* OMR Options */}
        <div className="space-y-2.5" role="radiogroup" aria-label={`خيارات السؤال ${safeIndex + 1}`}>
          {q.opts.map((opt, optIdx) => {
            const isSelected = chosen === optIdx;
            const isCorrectOpt = q.ans === optIdx;
            const locked = submitted || (mode === 'practice' && isAnswered);

            let cardCls =
              'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--brand)] text-[var(--ink)]';
            let circleCls =
              'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200';

            if (showFeedback) {
              if (isCorrectOpt) {
                cardCls =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100';
                circleCls = 'border-emerald-600 bg-emerald-600 text-white';
              } else if (isSelected && !isCorrectOpt) {
                cardCls =
                  'border-orange-500 bg-orange-50 text-orange-950 dark:bg-orange-950/40 dark:text-orange-100';
                circleCls = 'border-orange-600 bg-orange-600 text-white';
              } else {
                cardCls = 'border-[var(--line)] bg-[var(--bg)] opacity-75 text-[var(--muted)]';
              }
            } else if (isSelected) {
              cardCls =
                'border-[#2a4fa3] bg-[var(--brand-soft)] text-[var(--ink)] ring-1 ring-[#2a4fa3]';
              circleCls = 'border-[#14265a] bg-[#14265a] text-white';
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={locked}
                onClick={() => onSelectAnswer(safeIndex, optIdx)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-right transition ${cardCls}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${circleCls}`}
                >
                  {ARABIC_OMR_LETTERS[optIdx]}
                </span>
                <span className="flex-1 text-sm font-medium leading-relaxed">{opt}</span>
                {showFeedback && isCorrectOpt && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                )}
                {showFeedback && isSelected && !isCorrectOpt && (
                  <XCircle className="h-5 w-5 shrink-0 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* 4-Part Zayon Pedagogical Feedback */}
        {showFeedback && (
          <div className="mt-4 space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
            <div className="flex items-center gap-2 font-display text-sm font-bold">
              {chosen === q.ans ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" aria-hidden="true" />
                  <span className="text-[var(--ok)]">أحسنتِ يا تالا! إجابة صحيحة</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-[var(--no)]" aria-hidden="true" />
                  <span className="text-[var(--no)]">
                    الصواب هو الخيار ({ARABIC_OMR_LETTERS[q.ans]}): {q.opts[q.ans]}
                  </span>
                </>
              )}
            </div>

            <div className="grid gap-2.5 text-xs leading-relaxed">
              <div className="rounded-xl bg-[var(--card)] p-3 border border-[var(--line)]">
                <span className="font-bold text-[var(--brand)]">١. لماذا صحّ؟ </span>
                <span className="text-[var(--ink)]">{q.why}</span>
              </div>

              <div className="rounded-xl bg-[var(--card)] p-3 border border-[var(--line)]">
                <span className="font-bold text-[var(--no)]">٢. استبعاد الخيارات الخاطئة: </span>
                <span className="text-[var(--ink)]">{q.elim}</span>
              </div>

              <div className="rounded-xl bg-[var(--card)] p-3 border border-[var(--line)]">
                <span className="font-bold text-amber-700 dark:text-amber-300">
                  <Lightbulb className="inline h-3.5 w-3.5 ml-1" aria-hidden="true" />
                  ٣. خلاصة المنهج الوزاري:{' '}
                </span>
                <span className="text-[var(--ink)]">{q.tip || skillMeta.method}</span>
              </div>
            </div>
          </div>
        )}
      </article>

      {/* Bottom Question Pager & Submit */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] disabled:opacity-40"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>السابق</span>
          </button>

          <button
            type="button"
            disabled={safeIndex === items.length - 1}
            onClick={() => setCurrentIndex((i) => Math.min(items.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] disabled:opacity-40"
          >
            <span>التالي</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {submitted ? (
            <button
              type="button"
              onClick={onViewResults}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>عرض بطاقة النتيجة التفصيلية</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmitExam}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14265a] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1e3a8a]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>إنهاء الاختبار وعرض النتيجة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
