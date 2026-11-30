import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Layers,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { ExamPaper, QuizMode, SkillId, Unit, UserProgress } from '../types/study';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import { getLevelInfo } from '../utils/studyEngine';

interface HomeViewProps {
  progress: UserProgress;
  units: Unit[];
  ministerialExams: ExamPaper[];
  simulatedExam: ExamPaper;
  onStartExam: (examId: string, mode: QuizMode) => void;
  onOpenUnit: (unitId: string) => void;
  onStartDailyChallenge: () => void;
  onStartMistakesReview: () => void;
  onStartMixedPractice: (skillFilter?: SkillId) => void;
  onOpenSearch: () => void;
  onAddThoughtNote: (note: string) => void;
  onDeleteThoughtNote: (idx: number) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  units,
  ministerialExams,
  simulatedExam,
  onStartExam,
  onOpenUnit,
  onStartDailyChallenge,
  onStartMistakesReview,
  onStartMixedPractice,
  onOpenSearch,
  onAddThoughtNote,
  onDeleteThoughtNote,
}) => {
  const [semesterFilter, setSemesterFilter] = useState<'all' | 1 | 2>('all');
  const [noteInput, setNoteInput] = useState('');

  const levelInfo = useMemo(() => getLevelInfo(progress.xp), [progress.xp]);

  const filteredUnits = useMemo(() => {
    if (semesterFilter === 'all') return units;
    return units.filter((u) => u.semester === semesterFilter);
  }, [units, semesterFilter]);

  const completedExamsCount = useMemo(
    () => Object.values(progress.attempts).filter((a) => a.submitted).length,
    [progress.attempts]
  );

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteInput.trim();
    if (!cleaned) return;
    onAddThoughtNote(cleaned);
    setNoteInput('');
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Zayon Navy OMR Hero */}
      <section className="omr-hero-bg rounded-2xl p-5 text-white shadow-md sm:p-7">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
              <span>المنهاج الأردني 2026</span>
              <span aria-hidden="true">·</span>
              <span>الصف الحادي عشر</span>
              <span aria-hidden="true">·</span>
              <span>160 سؤالاً وزارياً محلولاً + 40 محاكاة 2026</span>
            </div>
            <h1 className="font-display text-2xl font-bold leading-snug sm:text-3xl">
              أهلاً {progress.studentName}، جاهزةٌ للعلامة الكاملة في التربية الإسلامية
            </h1>
            <p className="text-sm leading-relaxed text-slate-200">
              حلّي امتحانات الوزارة السابقة (2025 و2026) مع تعليل كل خيار، وتدرّبي على نموذج
              المحاكاة الوزاري الجديد وخرائط الفقه والسيرة والميراث.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onStartExam(simulatedExam.id, 'practice')}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>ابدئي نموذج محاكاة 2026</span>
              </button>

              <button
                type="button"
                onClick={onStartDailyChallenge}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>تحدّي اليوم (10 أسئلة)</span>
              </button>
            </div>
          </div>

          {/* Level & Progress Card inside Hero */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm lg:min-w-[270px]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-200">المستوى {levelInfo.level}</div>
                <div className="font-display text-base font-bold text-white">{levelInfo.title}</div>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-bold tabular-nums">
                <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>{progress.streak} يوم</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-200 tabular-nums">
                <span>{progress.xp} نقطة خبرة</span>
                <span>{levelInfo.nextXp ? `التالي: ${levelInfo.nextXp}` : 'الحد الأقصى'}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-white/15 pt-2.5 text-center text-xs tabular-nums">
              <div>
                <div className="font-bold text-white">{completedExamsCount}</div>
                <div className="text-[11px] text-slate-200">اختبارات منجزة</div>
              </div>
              <div>
                <div className="font-bold text-white">{progress.wrongKeys.length}</div>
                <div className="text-[11px] text-slate-200">دفتر الأخطاء</div>
              </div>
              <div>
                <div className="font-bold text-white">{progress.memorizedPassages.length}/10</div>
                <div className="text-[11px] text-slate-200">نصوص محفوظة</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Global Search Bar Trigger */}
      <section aria-label="شريط البحث الشامل">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-right shadow-xs transition hover:border-[var(--brand)]"
        >
          <span className="flex min-w-0 items-center gap-2.5 text-xs text-[var(--muted)] sm:text-sm">
            <Search className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <span className="truncate">
              ابحثي في الدروس الـ 51، الأسئلة الوزارية، آيات الحفظ، الميراث، والمفردات...
            </span>
          </span>
          <span className="shrink-0 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--brand)]">
            بحث شامل
          </span>
        </button>
      </section>

      {/* Quick Action Bar: Mistakes Review + Mixed Practice */}
      <section className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onStartMistakesReview}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-right shadow-xs transition hover:border-[var(--brand)]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="font-display text-sm font-bold text-[var(--ink)]">
                دفتر الأخطاء والمراجعة الذكية
              </div>
              <div className="text-xs text-[var(--muted)] tabular-nums">
                {progress.wrongKeys.length > 0
                  ? `${progress.wrongKeys.length} أسئلة تحتاج تثبيتاً وإعادة حل`
                  : 'لا توجد أخطاء مسجّلة حتى الآن — سجل نظيف!'}
              </div>
            </div>
          </div>
          <ArrowLeft className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onStartMixedPractice()}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-right shadow-xs transition hover:border-[var(--brand)]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
              <Shuffle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="font-display text-sm font-bold text-[var(--ink)]">
                تدريب شامل عشوائي (15 سؤالاً)
              </div>
              <div className="text-xs text-[var(--muted)]">
                انتقاء متوازن من جميع الوحدات والامتحانات الوزارية
              </div>
            </div>
          </div>
          <ArrowLeft className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>
      </section>

      {/* Official Ministerial Exams + 2026 Simulated Paper */}
      <section className="space-y-3" aria-labelledby="ministerial-heading">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="ministerial-heading" className="font-display text-lg font-bold text-[var(--ink)]">
              امتحانات الوزارة المحلولة ونموذج المحاكاة 2026
            </h2>
            <p className="text-xs text-[var(--muted)]">
              كل فقرة مرفقة بـ: الصواب · لماذا صحّ؟ · استبعاد الخطأ · تلميح التفكير
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Simulated Exam Highlight */}
          <div className="md:col-span-2 flex flex-col justify-between gap-4 rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 dark:border-amber-700/60 dark:bg-amber-950/20 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>جديد على قالب الوزارة</span>
                <span aria-hidden="true">·</span>
                <span>{simulatedExam.items.length} فقرة</span>
                <span aria-hidden="true">·</span>
                <span>{simulatedExam.durationMinutes} دقيقة</span>
              </div>
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                {simulatedExam.title}
              </h3>
              <p className="text-xs text-[var(--muted)]">{simulatedExam.subtitle}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onStartExam(simulatedExam.id, 'practice')}
                className="rounded-xl bg-[#14265a] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1e3a8a]"
              >
                وضع التعلّم
              </button>
              <button
                type="button"
                onClick={() => onStartExam(simulatedExam.id, 'exam')}
                className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)]"
              >
                امتحان مؤقّت
              </button>
            </div>
          </div>

          {ministerialExams.map((paper) => {
            const attempt = progress.attempts[paper.id];
            const isDone = Boolean(attempt?.submitted);
            const scorePct =
              isDone && attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : null;

            return (
              <div
                key={paper.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--brand)]">
                      {paper.paperCode} · {paper.yearLabel}
                    </span>
                    {isDone && scorePct !== null && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ok)] tabular-nums">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{scorePct}%</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)] sm:text-base">
                    {paper.title}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">{paper.subtitle}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartExam(paper.id, 'practice')}
                    className="flex-1 rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs font-bold text-[var(--brand)] transition hover:bg-[#2a4fa3] hover:text-white"
                  >
                    حلّ وشرح فوري
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartExam(paper.id, 'exam')}
                    className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)]"
                  >
                    محاكاة {paper.durationMinutes} د
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8 Curriculum Units Grid */}
      <section className="space-y-3" aria-labelledby="units-heading">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="units-heading" className="font-display text-lg font-bold text-[var(--ink)]">
              وحدات الكتاب الثماني (51 درساً)
            </h2>
            <p className="text-xs text-[var(--muted)]">
              الفصل الأول (الوحدات 1–4) والفصل الثاني (الوحدات 5–8) مع اختبار وزاري لكل وحدة
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--card)] p-1 text-xs font-semibold">
            {(
              [
                { id: 'all', label: 'الكل (8)' },
                { id: 1, label: 'الفصل الأول (4)' },
                { id: 2, label: 'الفصل الثاني (4)' },
              ] as const
            ).map((opt) => (
              <button
                key={String(opt.id)}
                type="button"
                onClick={() => setSemesterFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  semesterFilter === opt.id
                    ? 'bg-[#14265a] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {filteredUnits.map((unit) => {
            const attempt = progress.attempts[unit.examId];
            const pct =
              attempt?.submitted && attempt.total > 0
                ? Math.round((attempt.score / attempt.total) * 100)
                : null;

            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onOpenUnit(unit.id)}
                className="group flex flex-col justify-between gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-right shadow-xs transition hover:border-[var(--brand)]"
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--brand)]">
                      الفصل {unit.semester === 1 ? 'الأول' : 'الثاني'} · {unit.lessons.length} دروس
                    </span>
                    {pct !== null ? (
                      <span className="tabular-nums font-bold text-[var(--ok)]">{pct}%</span>
                    ) : (
                      <span className="text-[var(--muted)]">8 أسئلة تدريبية</span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)] group-hover:text-[var(--brand)] sm:text-base">
                    {unit.title}
                  </h3>
                  <p className="font-quran text-xs text-slate-700 dark:text-slate-300">
                    {unit.quranBanner}
                  </p>
                </div>

                <div className="flex w-full items-center justify-between border-t border-[var(--line)] pt-2 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>عرض الدروس والتدريب</span>
                  </span>
                  <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Practice by Domain / Skill */}
      <section className="space-y-3" aria-labelledby="skills-heading">
        <div>
          <h2 id="skills-heading" className="font-display text-lg font-bold text-[var(--ink)]">
            تدرّبي حسب المجال الشرعي
          </h2>
          <p className="text-xs text-[var(--muted)]">
            ركّزي على المجال الذي تحتاجين تقويته في 12 سؤالاً مركّزاً
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SKILL_ORDER.map((skillId) => {
            const meta = SKILLS[skillId];
            return (
              <button
                key={skillId}
                type="button"
                onClick={() => onStartMixedPractice(skillId)}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-right transition hover:border-[var(--brand)]"
              >
                <div className="space-y-1">
                  <span className={`inline-block rounded-lg px-2 py-0.5 text-xs font-bold ${meta.bgClass} ${meta.colorClass}`}>
                    {meta.shortName}
                  </span>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)]">{meta.name}</h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">{meta.description}</p>
                </div>
                <div className="text-xs font-semibold text-[var(--brand)]">بدء تمرين مركّز ←</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Study Notes ("مفكرة تالا السريعة") */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            مفكّرة تالا السريعة للملاحظات والقواعد
          </h2>
          <p className="text-xs text-[var(--muted)]">
            دوّني أي فائدة أو خطأ متكرر لتظهر لكِ دائماً وتُحفظ مع نسختكِ الاحتياطية
          </p>
        </div>

        <form onSubmit={handleNoteSubmit} className="flex gap-2">
          <label htmlFor="quick-note-input" className="sr-only">
            أضيفي ملاحظة دراسية جديدة
          </label>
          <input
            id="quick-note-input"
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="مثال: عدة الوفاة 4 أشهر و10 أيام حتى قبل الدخول..."
            className="min-w-0 w-full flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#14265a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e3a8a]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إضافة</span>
          </button>
        </form>

        {progress.thoughtNotes.length > 0 && (
          <ul className="space-y-2 pt-1">
            {progress.thoughtNotes.map((note, idx) => (
              <li
                key={`${idx}-${note.slice(0, 12)}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)]"
              >
                <span>{note}</span>
                <button
                  type="button"
                  onClick={() => onDeleteThoughtNote(idx)}
                  className="rounded-lg p-1 text-[var(--muted)] transition hover:text-[var(--no)]"
                  aria-label={`حذف الملاحظة: ${note}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
