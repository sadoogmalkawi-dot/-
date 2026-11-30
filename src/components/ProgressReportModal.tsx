import React from 'react';
import { BarChart3, Printer, Target, Trophy, X } from 'lucide-react';
import type { ExamPaper, SkillId, UserProgress } from '../types/study';
import { SKILLS } from '../data/skills';
import {
  calcCumulativeSkillStats,
  getLevelInfo,
  getWeakestSkill,
} from '../utils/studyEngine';

interface ProgressReportModalProps {
  open: boolean;
  progress: UserProgress;
  allExams: ExamPaper[];
  onClose: () => void;
  onPracticeSkill?: (skill: SkillId) => void;
}

export const ProgressReportModal: React.FC<ProgressReportModalProps> = ({
  open,
  progress,
  allExams,
  onClose,
  onPracticeSkill,
}) => {
  if (!open) return null;

  const levelInfo = getLevelInfo(progress.xp);
  const completedAttempts = allExams
    .map((exam) => ({
      exam,
      attempt: progress.attempts[exam.id],
    }))
    .filter((entry) => entry.attempt?.submitted);

  const skillStats = calcCumulativeSkillStats(allExams, progress.attempts);
  const weakestSkill = getWeakestSkill(skillStats);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <h2 id="report-modal-title" className="font-display text-lg font-bold text-[var(--ink)]">
              تقرير إنجاز {progress.studentName} — التربية الإسلامية 2026
            </h2>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold text-[var(--ink)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-[var(--muted)] hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="إغلاق نافذة التقرير"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-center">
            <div className="text-lg font-bold text-[var(--brand)]">{progress.xp}</div>
            <div className="text-[11px] text-[var(--muted)]">نقاط الخبرة (م{levelInfo.level})</div>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-center">
            <div className="text-lg font-bold text-[var(--ok)]">{completedAttempts.length}</div>
            <div className="text-[11px] text-[var(--muted)]">الاختبارات المكتملة</div>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-center">
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
              {progress.memorizedPassages.length}/10
            </div>
            <div className="text-[11px] text-[var(--muted)]">النصوص المحفوظة</div>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-center">
            <div className="text-lg font-bold text-[var(--no)]">{progress.wrongKeys.length}</div>
            <div className="text-[11px] text-[var(--muted)]">أسئلة للمراجعة</div>
          </div>
        </div>

        {/* 6-Domain Cumulative Skill Breakdown */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                تحليل الأداء حسب المجالات الشرعية الستة
              </h3>
            </div>
            {weakestSkill && onPracticeSkill && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeSkill(weakestSkill.skill);
                }}
                className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#1e3a8a]"
              >
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تدريب موجّه: {SKILLS[weakestSkill.skill].name}</span>
              </button>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {skillStats.map((st) => {
              const info = SKILLS[st.skill];
              const isWeakest = weakestSkill?.skill === st.skill && st.pct < 85;
              const barColor =
                st.answered === 0
                  ? 'bg-slate-300 dark:bg-slate-700'
                  : st.pct >= 80
                    ? 'bg-emerald-600'
                    : st.pct >= 60
                      ? 'bg-[#2a4fa3]'
                      : 'bg-amber-600';

              return (
                <div
                  key={st.skill}
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--ink)]">{info.name}</span>
                    <span className="tabular-nums font-bold text-[var(--brand)]">
                      {st.answered > 0 ? `${st.pct}% (${st.correct}/${st.answered})` : `0 / ${st.totalInBank} سؤال`}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${st.answered > 0 ? Math.max(4, st.pct) : 0}%` }}
                    />
                  </div>
                  {isWeakest && (
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      أولوية للمراجعة والتقوية
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Completed Exams Table */}
        <div className="space-y-2">
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            سجل الاختبارات المُسلّمة
          </h3>
          {completedAttempts.length === 0 ? (
            <p className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 text-center text-xs text-[var(--muted)]">
              لم تسلّمي أي اختبار بعد. أكملي اختباراً وزارياً أو نموذج محاكاة ليظهر هنا.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--line)]">
              <table className="w-full text-right text-xs">
                <thead className="bg-[var(--bg)] text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-2 font-bold">الاختبار</th>
                    <th className="px-3 py-2 font-bold">الدرجة</th>
                    <th className="px-3 py-2 font-bold">النسبة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] tabular-nums">
                  {completedAttempts.map(({ exam, attempt }) => {
                    const pct =
                      attempt && attempt.total > 0
                        ? Math.round((attempt.score / attempt.total) * 100)
                        : 0;
                    return (
                      <tr key={exam.id}>
                        <td className="px-3 py-2 font-semibold text-[var(--ink)]">{exam.title}</td>
                        <td className="px-3 py-2 text-[var(--muted)]">
                          {attempt?.score} / {attempt?.total}
                        </td>
                        <td className="px-3 py-2 font-bold text-[var(--brand)]">{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
