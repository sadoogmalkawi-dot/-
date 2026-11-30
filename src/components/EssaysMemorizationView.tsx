import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Keyboard,
  Lightbulb,
  MousePointerClick,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ESSAY_PROMPTS, MEM_PASSAGES } from '../data/essaysAndMemorization';
import { createSeededRng } from '../utils/studyEngine';
import {
  gradeRecitationBlanks,
  splitRecitationToken,
  type RecitationGradeSummary,
} from '../utils/recitationEngine';
import { InheritanceTrainer } from './InheritanceTrainer';
import { MIRATH_SOLVER_CASES } from '../utils/inheritanceSolver';

interface EssaysMemorizationViewProps {
  memorizedIds: string[];
  essayDrafts: Record<string, string>;
  onToggleMemorized: (passageId: string) => void;
  onUpdateEssayDraft: (essayId: string, text: string) => void;
  onAwardRecitationXp?: (amount: number, label?: string) => void;
  focusRequest?: { subTab: 'mem' | 'essays' | 'mirath'; itemId: string; seq: number } | null;
}

export const EssaysMemorizationView: React.FC<EssaysMemorizationViewProps> = ({
  memorizedIds,
  essayDrafts,
  onToggleMemorized,
  onUpdateEssayDraft,
  onAwardRecitationXp,
  focusRequest,
}) => {
  const [subTab, setSubTab] = useState<'mem' | 'essays' | 'mirath'>('mem');
  const [memMode, setMemMode] = useState<'peek' | 'typing'>('peek');
  const [focusedMirathCaseId, setFocusedMirathCaseId] = useState<string | null>(null);

  const solvedMirathIds = useMemo(() => {
    try {
      const raw = essayDrafts['__mirath_solved'];
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }, [essayDrafts]);

  // Memorization state
  const [selectedPassageId, setSelectedPassageId] = useState(MEM_PASSAGES[0].id);
  const [hidePct, setHidePct] = useState<number>(35);
  const [revealedWords, setRevealedWords] = useState<Record<number, boolean>>({});
  const [memRoundSeed, setMemRoundSeed] = useState(1);

  // Typing recitation state
  const [typedInputs, setTypedInputs] = useState<Record<number, string>>({});
  const [recitationResult, setRecitationResult] = useState<RecitationGradeSummary | null>(null);
  const [awardedRoundKey, setAwardedRoundKey] = useState<string | null>(null);
  const blankInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Essay state
  const [essayFilter, setEssayFilter] = useState<'all' | 'مسألة شرعية' | 'تعليل واستدلال' | 'تحليل نصوص'>('all');
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openModels, setOpenModels] = useState<Record<string, boolean>>({});
  const [highlightedEssayId, setHighlightedEssayId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusRequest) return;
    setSubTab(focusRequest.subTab);
    if (focusRequest.subTab === 'mem') {
      const exists = MEM_PASSAGES.some((p) => p.id === focusRequest.itemId);
      if (exists) {
        setSelectedPassageId(focusRequest.itemId);
        setRevealedWords({});
        setTypedInputs({});
        setRecitationResult(null);
      }
    } else if (focusRequest.subTab === 'mirath') {
      setFocusedMirathCaseId(focusRequest.itemId);
    } else {
      setEssayFilter('all');
      setHighlightedEssayId(focusRequest.itemId);
      window.setTimeout(() => {
        document.getElementById(`essay-card-${focusRequest.itemId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
    }
  }, [focusRequest]);

  const activePassage = useMemo(
    () => MEM_PASSAGES.find((p) => p.id === selectedPassageId) ?? MEM_PASSAGES[0],
    [selectedPassageId]
  );

  const words = useMemo(() => activePassage.text.split(/\s+/), [activePassage.text]);

  const hiddenIndices = useMemo(() => {
    if (hidePct <= 0) return new Set<number>();
    if (hidePct >= 100) return new Set(words.map((_, i) => i));
    const rng = createSeededRng(`${activePassage.id}-${memRoundSeed}`);
    const set = new Set<number>();
    for (let i = 0; i < words.length; i++) {
      if (rng() * 100 < hidePct) set.add(i);
    }
    return set;
  }, [activePassage.id, hidePct, memRoundSeed, words]);

  const hiddenSortedList = useMemo(
    () => Array.from(hiddenIndices).sort((a, b) => a - b),
    [hiddenIndices]
  );

  const isMemorized = memorizedIds.includes(activePassage.id);

  const filteredEssays = useMemo(() => {
    if (essayFilter === 'all') return ESSAY_PROMPTS;
    return ESSAY_PROMPTS.filter((e) => e.category === essayFilter);
  }, [essayFilter]);

  const resetRecitationRound = (bumpSeed: boolean) => {
    if (bumpSeed) setMemRoundSeed((s) => s + 1);
    setRevealedWords({});
    setTypedInputs({});
    setRecitationResult(null);
  };

  const handleGradeTyping = () => {
    if (hiddenSortedList.length === 0) return;
    const summary = gradeRecitationBlanks(words, hiddenIndices, typedInputs);
    setRecitationResult(summary);
    const roundKey = `${activePassage.id}-${memRoundSeed}-${hidePct}`;
    if (summary.passed && awardedRoundKey !== roundKey) {
      setAwardedRoundKey(roundKey);
      onAwardRecitationXp?.(25);
    }
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--ink)]">
            الاستظهار التفاعلي والأسئلة المقالية
          </h1>
          <p className="text-xs text-[var(--muted)]">
            تسميع الآيات والأحاديث المقررة (10 نصوص) مع حل مسائل الميراث والعدة والوصية
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[var(--card)] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setSubTab('mem')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition ${
              subTab === 'mem'
                ? 'bg-[#14265a] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
            <span>الاستظهار ({memorizedIds.length}/10)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mirath')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition ${
              subTab === 'mirath'
                ? 'bg-[#14265a] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>مدرّب الميراث ({solvedMirathIds.length}/{MIRATH_SOLVER_CASES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('essays')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition ${
              subTab === 'essays'
                ? 'bg-[#14265a] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>المقالي والمسائل (8)</span>
          </button>
        </div>
      </div>

      {subTab === 'mem' ? (
        <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
          {/* Passage Selector Sidebar */}
          <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3">
            <div className="px-2 py-1 text-xs font-bold text-[var(--muted)]">
              النصوص المطلوب حفظها (6 آيات + 4 أحاديث)
            </div>
            <div className="space-y-1.5">
              {MEM_PASSAGES.map((p) => {
                const active = p.id === activePassage.id;
                const done = memorizedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPassageId(p.id);
                      resetRecitationRound(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right text-xs font-semibold transition ${
                      active
                        ? 'border-[#2a4fa3] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-transparent bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--line)]'
                    }`}
                  >
                    <span className="truncate">{p.title}</span>
                    {done && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-label="تم الحفظ" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Hiding & Typing Recitation Panel */}
          <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
              <div>
                <div className="text-xs font-bold text-[var(--brand)]">
                  {activePassage.kind === 'quran' ? 'القرآن الكريم' : 'الحديث النبوي الشريف'} ·{' '}
                  {activePassage.surahOrHadith}
                </div>
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  {activePassage.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onToggleMemorized(activePassage.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  isMemorized
                    ? 'bg-emerald-700 text-white'
                    : 'border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] hover:border-emerald-500'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isMemorized ? 'تمّ التسميع والحفظ ✓' : 'اعتماد كمحفوظ'}</span>
              </button>
            </div>

            {/* Peek vs Typing Recitation Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMemMode('peek')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                    memMode === 'peek'
                      ? 'bg-[#14265a] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>استظهار بالنقر</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMemMode('typing');
                    if (hidePct === 0) setHidePct(35);
                    setRecitationResult(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                    memMode === 'typing'
                      ? 'bg-[#14265a] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تسميع كتابي (إملاء)</span>
                </button>
              </div>

              {memMode === 'typing' && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { pct: 25, label: 'خفيف 25%' },
                      { pct: 50, label: 'متوسط 50%' },
                      { pct: 75, label: 'متقدّم 75%' },
                      { pct: 100, label: 'كامل 100%' },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.pct}
                      type="button"
                      onClick={() => {
                        setHidePct(preset.pct);
                        resetRecitationRound(false);
                      }}
                      className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                        hidePct === preset.pct
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                          : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Difficulty Hide Slider */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
              <div className="flex flex-1 items-center gap-3 min-w-[220px]">
                <label htmlFor="mem-hide-slider" className="text-xs font-bold text-[var(--ink)] whitespace-nowrap">
                  نسبة الإخفاء:
                </label>
                <input
                  id="mem-hide-slider"
                  type="range"
                  min={memMode === 'typing' ? 15 : 0}
                  max={100}
                  step={5}
                  value={hidePct}
                  onChange={(e) => {
                    setHidePct(Number(e.target.value));
                    resetRecitationRound(false);
                  }}
                  className="flex-1 accent-[#14265a]"
                />
                <span className="tabular-nums text-xs font-bold text-[var(--brand)] min-w-[36px]">
                  {hidePct}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => resetRecitationRound(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تبديل الكلمات</span>
                </button>
                {memMode === 'peek' && (
                  <button
                    type="button"
                    onClick={() => setHidePct(hidePct === 0 ? 50 : 0)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]"
                  >
                    {hidePct === 0 ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إخفاء 50%</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>كشف الكل</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Sacred Text Interactive Area */}
            <div className="sacred-frame rounded-2xl p-5 space-y-4">
              {memMode === 'peek' ? (
                <>
                  <p className="font-quran text-xl leading-[2.3] text-[var(--ink)] sm:text-2xl">
                    {words.map((word, idx) => {
                      const isHidden = hiddenIndices.has(idx) && !revealedWords[idx];
                      if (!isHidden) {
                        return (
                          <span key={idx} className="inline-block ml-1.5">
                            {word}
                          </span>
                        );
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setRevealedWords((prev) => ({ ...prev, [idx]: true }))}
                          className="mx-0.5 inline-flex min-w-[44px] items-center justify-center rounded-lg border border-dashed border-amber-500/70 bg-amber-100/70 px-2 py-0.5 text-sm font-sans font-bold text-amber-800 transition hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"
                          aria-label={`اكشفي الكلمة رقم ${idx + 1}`}
                        >
                          ••••
                        </button>
                      );
                    })}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">
                    تلميح: اضغطي على أي فراغ (••••) للتأكّد من الكلمة أثناء التسميع الشفهي.
                  </p>
                </>
              ) : (
                <>
                  <div className="font-quran text-lg leading-[2.5] text-[var(--ink)] sm:text-xl flex flex-wrap items-baseline gap-y-2 gap-x-1.5">
                    {words.map((word, idx) => {
                      if (!hiddenIndices.has(idx)) {
                        return (
                          <span key={idx} className="inline-block">
                            {word}
                          </span>
                        );
                      }
                      const { leading, core, trailing } = splitRecitationToken(word);
                      const grade = recitationResult?.grades[idx];
                      const blankOrderPos = hiddenSortedList.indexOf(idx);
                      const nextBlankIdx = hiddenSortedList[blankOrderPos + 1];

                      const inputStateClass = grade
                        ? grade.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'border-orange-500 bg-orange-50 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200'
                        : 'border-amber-500/75 bg-[var(--card)] text-[var(--ink)] focus:border-[var(--brand)]';

                      return (
                        <span key={idx} className="inline-flex items-baseline gap-1">
                          {leading && <span>{leading}</span>}
                          <input
                            ref={(el) => {
                              blankInputRefs.current[idx] = el;
                            }}
                            type="text"
                            dir="rtl"
                            autoComplete="off"
                            spellCheck={false}
                            size={Math.max(4, Math.min(16, (core || word).length + 1))}
                            value={typedInputs[idx] ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTypedInputs((prev) => ({ ...prev, [idx]: val }));
                              if (recitationResult) setRecitationResult(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (nextBlankIdx !== undefined) {
                                  blankInputRefs.current[nextBlankIdx]?.focus();
                                } else {
                                  handleGradeTyping();
                                }
                              }
                            }}
                            placeholder="...."
                            aria-label={`اكتبي الكلمة المخفية رقم ${blankOrderPos + 1}`}
                            className={`rounded-lg border px-2 py-0.5 text-center font-sans text-sm font-bold outline-none transition ${inputStateClass}`}
                          />
                          {grade && !grade.isCorrect && (
                            <span
                              className="rounded-md bg-emerald-100 px-1.5 py-0.5 font-quran text-sm font-bold text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200"
                              title="الكلمة الصحيحة بالتشكيل"
                            >
                              {core || word}
                            </span>
                          )}
                          {trailing && <span>{trailing}</span>}
                        </span>
                      );
                    })}
                  </div>

                  {/* Typing Recitation Action & Grading Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/40 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGradeTyping}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e3a8a]"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>تصحيح التسميع ({hiddenSortedList.length} فراغاً)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resetRecitationRound(false)}
                        className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--brand)]"
                      >
                        مسح الإجابات
                      </button>
                    </div>
                    <span className="text-[11px] text-[var(--muted)]">
                      تُقبل الكتابة بدون حركات؛ اضغطي Enter للانتقال السريع بين الفراغات.
                    </span>
                  </div>

                  {recitationResult && (
                    <div
                      role="status"
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                        recitationResult.passed
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                          : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold tabular-nums">
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          النتيجة: {recitationResult.correctCount} / {recitationResult.totalBlanks} كلمة صحيحة ({recitationResult.pct}%)
                        </span>
                        {recitationResult.passed && (
                          <span className="rounded-lg bg-emerald-700 px-2 py-0.5 text-[11px] text-white">
                            ممتاز (+25 نقطة خبرة)
                          </span>
                        )}
                      </div>
                      {recitationResult.passed && !isMemorized && (
                        <button
                          type="button"
                          onClick={() => onToggleMemorized(activePassage.id)}
                          className="rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white hover:bg-emerald-800"
                        >
                          اعتماد النص كـ محفوظ الآن
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Key Ministerial Takeaways */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 space-y-2">
              <h3 className="font-display text-xs font-bold text-[var(--brand)]">
                مواضع التركيز الوزاري في هذا النص:
              </h3>
              <ul className="space-y-1 text-xs text-[var(--ink)] list-disc pr-5">
                {activePassage.keyTakeaways.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : subTab === 'mirath' ? (
        <InheritanceTrainer
          solvedCaseIds={solvedMirathIds}
          focusCaseId={focusedMirathCaseId}
          onMarkCaseSolved={(caseId) => {
            if (solvedMirathIds.includes(caseId)) return;
            const updated = [...solvedMirathIds, caseId];
            onUpdateEssayDraft('__mirath_solved', JSON.stringify(updated));
            onAwardRecitationXp?.(30, 'لحل مسألة الميراث بإتقان');
          }}
        />
      ) : (
        /* Essays & Inheritance Problems */
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'مسألة شرعية', 'تعليل واستدلال', 'تحليل نصوص'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setEssayFilter(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  essayFilter === cat
                    ? 'border-[#14265a] bg-[#14265a] text-white'
                    : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--brand)]'
                }`}
              >
                {cat === 'all' ? 'جميع المسائل (8)' : cat}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredEssays.map((prompt) => {
              const draft = essayDrafts[prompt.id] ?? '';
              const hintOpen = Boolean(openHints[prompt.id]);
              const modelOpen = Boolean(openModels[prompt.id]);

              return (
                <article
                  id={`essay-card-${prompt.id}`}
                  key={prompt.id}
                  className={`rounded-2xl border bg-[var(--card)] p-5 space-y-3 transition ${
                    highlightedEssayId === prompt.id
                      ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/25'
                      : 'border-[var(--line)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--brand)]">
                      {prompt.category} · {prompt.unitLabel}
                    </span>
                    <span className="tabular-nums font-bold text-amber-700 dark:text-amber-300">
                      {prompt.points} علامات تقديرية
                    </span>
                  </div>

                  <h2 className="font-display text-base font-bold text-[var(--ink)]">
                    {prompt.title}
                  </h2>

                  <p className="whitespace-pre-line rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5 text-sm leading-relaxed text-[var(--ink)]">
                    {prompt.question}
                  </p>

                  <div>
                    <label
                      htmlFor={`essay-draft-${prompt.id}`}
                      className="block text-xs font-bold text-[var(--muted)] mb-1.5"
                    >
                      مسودّة إجابتكِ (تُحفظ تلقائياً):
                    </label>
                    <textarea
                      id={`essay-draft-${prompt.id}`}
                      rows={4}
                      value={draft}
                      onChange={(e) => onUpdateEssayDraft(prompt.id, e.target.value)}
                      placeholder="اكتبي خطوات الحل أو التعليل هنا قبل مقارنة الإجابة النموذجية..."
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenHints((p) => ({ ...p, [prompt.id]: !p[prompt.id] }))
                      }
                      aria-expanded={hintOpen}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{hintOpen ? 'إخفاء خطوات التفكير' : 'خطوات التفكير'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenModels((p) => ({ ...p, [prompt.id]: !p[prompt.id] }))
                      }
                      aria-expanded={modelOpen}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{modelOpen ? 'إخفاء الإجابة النموذجية' : 'عرض الإجابة النموذجية'}</span>
                    </button>
                  </div>

                  {hintOpen && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-1 dark:border-amber-800 dark:bg-amber-950/30">
                      <div className="font-bold text-amber-900 dark:text-amber-200">
                        توجيهات الحل:
                      </div>
                      <ul className="list-disc pr-5 space-y-0.5 text-amber-950 dark:text-amber-100">
                        {prompt.stepsHint.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {modelOpen && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs space-y-2 dark:border-emerald-800 dark:bg-emerald-950/30">
                      <div className="font-bold text-emerald-900 dark:text-emerald-200">
                        معايير التصحيح والإجابة النموذجية:
                      </div>
                      <ul className="space-y-1 text-emerald-950 dark:text-emerald-100">
                        {prompt.modelAnswer.map((line, i) => (
                          <li key={i} className="leading-relaxed">
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
