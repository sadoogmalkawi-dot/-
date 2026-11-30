import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { ExamPaper } from '../types/study';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import {
  calcExamStats,
  calcSkillBreakdown,
  getEvaluationLabel,
} from '../utils/studyEngine';

interface ResultsViewProps {
  exam: ExamPaper;
  answers: Record<number, number>;
  onPracticeMistakes: () => void;
  onRetryExam: () => void;
  onBackHome: () => void;
}

const ARABIC_OMR_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

export const ResultsView: React.FC<ResultsViewProps> = ({
  exam,
  answers,
  onPracticeMistakes,
  onRetryExam,
  onBackHome,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'wrong'>('all');
  const stats = calcExamStats(exam.items, answers);
  const breakdown = calcSkillBreakdown(exam.items, answers);
  const evalInfo = getEvaluationLabel(stats.pct);

  const wrongIndices = exam.items
    .map((q, idx) => (answers[idx] !== q.ans ? idx : -1))
    .filter((i) => i >= 0);

  const answeredWrongCount = exam.items.filter(
    (q, idx) => answers[idx] !== undefined && answers[idx] !== q.ans
  ).length;
  const unansweredCount = exam.items.length - stats.answered;

  const displayedIndices =
    filterMode === 'wrong'
      ? wrongIndices
      : exam.items.map((_, idx) => idx);

  return (
    <div className="space-y-6 pb-28">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)]"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        <span>العودة إلى الرئيسية</span>
      </button>

      {/* Score Summary Card */}
      <section className="omr-hero-bg rounded-2xl p-5 text-white shadow-md sm:p-6">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>نتيجة الاختبار</span>
              </span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-amber-200">{exam.title}</span>
            </div>
            <h1 className="font-display text-2xl font-bold">{evalInfo.label}</h1>
            <p className="text-sm text-slate-200 max-w-xl">{evalInfo.note}</p>

            <div className="flex flex-wrap gap-2 pt-2">
              {wrongIndices.length > 0 && (
                <button
                  type="button"
                  onClick={onPracticeMistakes}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                >
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {answeredWrongCount > 0
                      ? `تدرّبي على الأخطاء والمتروك (${wrongIndices.length})`
                      : `إكمال الأسئلة المتروكة (${unansweredCount})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onRetryExam}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>إعادة الاختبار</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-7 py-4 text-center backdrop-blur-sm">
            <div className="tabular-nums font-display text-4xl font-bold text-amber-300">
              {stats.pct}%
            </div>
            <div className="tabular-nums mt-1 text-xs font-semibold text-slate-100">
              {stats.correct} من {exam.items.length} إجابة صحيحة
            </div>
            <div className="tabular-nums mt-0.5 text-[11px] text-slate-300">
              أخطاء: {answeredWrongCount} · غير مُجاب: {unansweredCount}
            </div>
          </div>
        </div>
      </section>

      {/* Domain Breakdown Bars */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--ink)]">
          تحليل الأداء حسب المجال الشرعي
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {SKILL_ORDER.map((sk) => {
            const b = breakdown[sk];
            if (b.total === 0) return null;
            const meta = SKILLS[sk];
            return (
              <div key={sk} className="space-y-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--ink)]">{meta.name}</span>
                  <span className="tabular-nums text-[var(--brand)]">
                    {b.correct}/{b.total} ({b.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${meta.barClass} transition-all duration-500`}
                    style={{ width: `${b.pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Review List */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            مراجعة الأسئلة والإجابات النموذجية
          </h2>
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--card)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3 py-1 transition ${
                filterMode === 'all'
                  ? 'bg-[#14265a] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              جميع الأسئلة ({exam.items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('wrong')}
              className={`rounded-lg px-3 py-1 transition ${
                filterMode === 'wrong'
                  ? 'bg-[#14265a] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              الأخطاء فقط ({wrongIndices.length})
            </button>
          </div>
        </div>

        {displayedIndices.length === 0 ? (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center text-sm font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            مبارك يا تالا! جميع إجاباتكِ في هذا الاختبار صحيحة 100%.
          </div>
        ) : (
          <div className="space-y-3">
            {displayedIndices.map((idx) => {
              const q = exam.items[idx];
              const chosen = answers[idx];
              const ok = chosen === q.ans;
              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--brand)] tabular-nums">
                      سؤال {idx + 1} · {SKILLS[q.skill].shortName}
                    </span>
                    {ok ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--ok)]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>إجابة صحيحة</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--no)]">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {chosen === undefined
                            ? 'لم يُجب عنه'
                            : `إجابتك: (${ARABIC_OMR_LETTERS[chosen]})`}
                        </span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)]">{q.stem}</h3>
                  <div className="rounded-xl bg-emerald-50/70 p-2.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                    الصواب ({ARABIC_OMR_LETTERS[q.ans]}): {q.opts[q.ans]}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">
                    <span className="font-bold text-[var(--ink)]">التعليل: </span>
                    {q.why}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
