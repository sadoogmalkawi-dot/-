import React, { useEffect } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, PlayCircle } from 'lucide-react';
import type { ExamPaper, QuizMode, Unit, UserProgress } from '../types/study';
import { VOCAB_ITEMS } from '../data/vocab';

interface UnitHubViewProps {
  unit: Unit;
  unitExam: ExamPaper;
  progress: UserProgress;
  highlightLessonNum?: number;
  focusSeq?: number;
  onBack: () => void;
  onStartExam: (examId: string, mode: QuizMode) => void;
}

export const UnitHubView: React.FC<UnitHubViewProps> = ({
  unit,
  unitExam,
  progress,
  highlightLessonNum,
  focusSeq,
  onBack,
  onStartExam,
}) => {
  const unitVocab = VOCAB_ITEMS.filter((v) => v.unitId === unit.id);
  const attempt = progress.attempts[unitExam.id];
  const pct =
    attempt?.submitted && attempt.total > 0
      ? Math.round((attempt.score / attempt.total) * 100)
      : null;

  useEffect(() => {
    if (!highlightLessonNum) return;
    const t = window.setTimeout(() => {
      document.getElementById(`lesson-card-${highlightLessonNum}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
    return () => window.clearTimeout(t);
  }, [highlightLessonNum, focusSeq, unit.id]);

  return (
    <div className="space-y-5 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)]"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        <span>العودة إلى الرئيسية</span>
      </button>

      {/* Unit Header Banner */}
      <div className="omr-hero-bg rounded-2xl p-5 text-white shadow-md sm:p-6">
        <div className="relative z-10 space-y-2.5">
          <div className="text-xs font-bold text-amber-300">
            الفصل {unit.semester === 1 ? 'الأول' : 'الثاني'} · الوحدة {unit.unitNumber} · {unit.lessons.length} دروس
          </div>
          <h1 className="font-display text-xl font-bold sm:text-2xl">{unit.title}</h1>
          <p className="font-quran text-base text-amber-100 sm:text-lg">{unit.quranBanner}</p>
          <p className="text-xs text-slate-200">{unit.subtitle}</p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onStartExam(unitExam.id, 'practice')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 sm:text-sm"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>بدء اختبار الوحدة ({unitExam.items.length} أسئلة)</span>
            </button>
            <button
              type="button"
              onClick={() => onStartExam(unitExam.id, 'exam')}
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
            >
              اختبار مؤقّت ({unitExam.durationMinutes} د)
            </button>
            {pct !== null && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-emerald-200 tabular-nums">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>آخر نتيجة: {pct}%</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Official Lessons Checklist */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">
          دروس الوحدة المعتمدة والمحاور الوزارية
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {unit.lessons.map((lesson) => {
            const isHighlighted = highlightLessonNum === lesson.num;
            return (
              <div
                id={`lesson-card-${lesson.num}`}
                key={lesson.num}
                className={`rounded-2xl border p-4 space-y-1.5 transition ${
                  isHighlighted
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35 ring-2 ring-[var(--brand)]/25'
                    : 'border-[var(--line)] bg-[var(--card)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--brand)] tabular-nums">
                    الدرس {lesson.num}
                    {isHighlighted && ' · الدرس المحدّد'}
                  </span>
                  <BookOpen className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">{lesson.title}</h3>
                <p className="text-xs leading-relaxed text-[var(--muted)]">{lesson.keyFocus}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Unit Vocabulary Preview */}
      {unitVocab.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            مفردات ومفاهيم أساسية في هذه الوحدة
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {unitVocab.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[var(--ink)]">{item.term}</span>
                  <span className="text-[11px] font-semibold text-[var(--brand)]">{item.category}</span>
                </div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  المعنى: {item.meaning}
                </p>
                <p className="text-[11px] text-[var(--muted)]">{item.example}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
