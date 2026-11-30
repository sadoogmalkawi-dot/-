import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Languages,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { TermBoxRecord, TermItem } from '../types/study';
import { VOCAB_ITEMS } from '../data/vocab';
import { UNITS } from '../data/units';
import { BOX_LABELS, getDueTerms } from '../utils/studyEngine';

interface VocabLabViewProps {
  vocabBoxes: Record<string, TermBoxRecord>;
  onGradeTerm: (termId: string, knewIt: boolean) => void;
  onGainXp: (amount: number) => void;
  focusSearch?: { term: string; seq: number } | null;
}

export const VocabLabView: React.FC<VocabLabViewProps> = ({
  vocabBoxes,
  onGradeTerm,
  onGainXp,
  focusSearch,
}) => {
  const [subTab, setSubTab] = useState<'review' | 'bank' | 'quiz'>('review');
  const [flipped, setFlipped] = useState(false);

  // Bank filter state
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!focusSearch) return;
    setSubTab('bank');
    setUnitFilter('all');
    setCatFilter('all');
    setSearchQuery(focusSearch.term);
  }, [focusSearch]);

  // Quick Vocab Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizSeed, setQuizSeed] = useState(1);

  const dueTerms = useMemo(() => getDueTerms(VOCAB_ITEMS, vocabBoxes), [vocabBoxes]);
  const activeReviewTerm: TermItem | undefined = dueTerms[0] ?? VOCAB_ITEMS[0];

  const boxCounts = useMemo(() => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const item of VOCAB_ITEMS) {
      const box = vocabBoxes[item.id]?.box ?? 0;
      counts[box] = (counts[box] || 0) + 1;
    }
    return counts;
  }, [vocabBoxes]);

  const filteredBank = useMemo(() => {
    const q = searchQuery.trim();
    return VOCAB_ITEMS.filter((item) => {
      if (unitFilter !== 'all' && item.unitId !== unitFilter) return false;
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (q && !item.term.includes(q) && !item.meaning.includes(q) && !item.example.includes(q)) {
        return false;
      }
      return true;
    });
  }, [unitFilter, catFilter, searchQuery]);

  // Build deterministic 8-question vocab quiz
  const quizQuestions = useMemo(() => {
    const step = Math.max(1, Math.floor(VOCAB_ITEMS.length / 8));
    const chosen: TermItem[] = [];
    for (let i = 0; i < 8; i++) {
      const idx = (i * step + quizSeed * 3) % VOCAB_ITEMS.length;
      chosen.push(VOCAB_ITEMS[idx]);
    }
    return chosen.map((target, qIdx) => {
      const distractors: string[] = [];
      let cursor = (qIdx * 5 + quizSeed + 1) % VOCAB_ITEMS.length;
      while (distractors.length < 3) {
        const cand = VOCAB_ITEMS[cursor];
        if (cand.id !== target.id && !distractors.includes(cand.meaning)) {
          distractors.push(cand.meaning);
        }
        cursor = (cursor + 1) % VOCAB_ITEMS.length;
      }
      const correctPos = (qIdx + quizSeed) % 4;
      const options = [...distractors];
      options.splice(correctPos, 0, target.meaning);
      return {
        target,
        options,
        ans: correctPos,
      };
    });
  }, [quizSeed]);

  const handleGrade = (knewIt: boolean) => {
    if (!activeReviewTerm) return;
    onGradeTerm(activeReviewTerm.id, knewIt);
    setFlipped(false);
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--ink)]">
            مختبر المفردات والتراكيب والمصطلحات
          </h1>
          <p className="text-xs text-[var(--muted)]">
            التكرار المتباعد لـ {VOCAB_ITEMS.length} مفردة ومفهوماً شرعياً من كتابي الفصلين
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--card)] p-1 text-xs font-bold">
          {(
            [
              { id: 'review', label: `مراجعة اليوم (${dueTerms.length})` },
              { id: 'bank', label: `بنك المفردات (${VOCAB_ITEMS.length})` },
              { id: 'quiz', label: 'اختبار سريع' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                subTab === t.id
                  ? 'bg-[#14265a] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5-Stage Spaced Repetition Meter */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {([0, 1, 2, 3, 4, 5] as const).map((box) => (
          <div
            key={box}
            className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-2.5 text-center"
          >
            <div className="tabular-nums text-base font-bold text-[var(--brand)]">
              {boxCounts[box]}
            </div>
            <div className="text-[11px] font-semibold text-[var(--muted)]">{BOX_LABELS[box]}</div>
          </div>
        ))}
      </div>

      {/* 1. Today's Flashcard Review */}
      {subTab === 'review' && (
        <div className="mx-auto max-w-xl space-y-4">
          {dueTerms.length === 0 ? (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center space-y-2 dark:border-emerald-800 dark:bg-emerald-950/30">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-emerald-900 dark:text-emerald-200">
                أتممتِ جميع مراجعات المفردات المستحقة اليوم!
              </h2>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                يمكنكِ تصفّح بنك المفردات أو خوض الاختبار السريع للمراجعة الإضافية.
              </p>
            </div>
          ) : (
            activeReviewTerm && (
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                  <span className="font-bold text-[var(--brand)]">
                    {activeReviewTerm.category} · {activeReviewTerm.unitLabel}
                  </span>
                  <span className="tabular-nums">متبقّي للمراجعة: {dueTerms.length}</span>
                </div>

                <div className="sacred-frame rounded-2xl p-6 text-center space-y-2">
                  <div className="font-quran text-2xl font-bold text-[var(--ink)] sm:text-3xl">
                    {activeReviewTerm.term}
                  </div>
                  <p className="text-xs text-[var(--muted)]">{activeReviewTerm.example}</p>
                </div>

                {!flipped ? (
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="w-full rounded-xl bg-[#14265a] py-3 text-sm font-bold text-white transition hover:bg-[#1e3a8a]"
                  >
                    اقلبي البطاقة لعرض المعنى ورابط التذكّر
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 text-center dark:border-emerald-800 dark:bg-emerald-950/30">
                      <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        المعنى المعتمد في الكتاب:
                      </div>
                      <div className="mt-1 font-display text-lg font-bold text-emerald-950 dark:text-emerald-100">
                        {activeReviewTerm.meaning}
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Brain className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                        رابط التذكّر:{' '}
                      </span>
                      {activeReviewTerm.memoryHook}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleGrade(false)}
                        className="rounded-xl border border-orange-300 bg-orange-50 py-2.5 text-xs font-bold text-orange-900 transition hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-200"
                      >
                        أخطأتُ — تحتاج مراجعة غداً
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGrade(true)}
                        className="rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                      >
                        أعرفها ✓ — تقدّم للمرحلة التالية
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* 2. Term Bank */}
      {subTab === 'bank' && (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[var(--muted)]"
                aria-hidden="true"
              />
              <label htmlFor="vocab-search" className="sr-only">
                البحث في بنك المفردات
              </label>
              <input
                id="vocab-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحثي عن كلمة أو معنى..."
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] py-2 pr-9 pl-3 text-xs text-[var(--ink)]"
              />
            </div>

            <div>
              <label htmlFor="vocab-unit-filter" className="sr-only">
                تصفية حسب الوحدة
              </label>
              <select
                id="vocab-unit-filter"
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
              >
                <option value="all">جميع الوحدات (1–8)</option>
                {UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="vocab-cat-filter" className="sr-only">
                تصفية حسب التصنيف
              </label>
              <select
                id="vocab-cat-filter"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
              >
                <option value="all">كل التصنيفات</option>
                <option value="مفردات قرآنية">مفردات قرآنية</option>
                <option value="مفردات حديثية">مفردات حديثية</option>
                <option value="مصطلحات شرعية">مصطلحات شرعية</option>
                <option value="أعلام ومواقع">أعلام ومواقع</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredBank.map((item) => {
              const box = vocabBoxes[item.id]?.box ?? 0;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--brand)]">
                      {item.category} · {item.unitLabel}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--muted)]">
                      {BOX_LABELS[box]}
                    </span>
                  </div>
                  <div className="font-display text-base font-bold text-[var(--ink)]">
                    {item.term}
                  </div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {item.meaning}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">{item.memoryHook}</p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Quick Term Quiz */}
      {subTab === 'quiz' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          {quizIndex >= quizQuestions.length ? (
            <div className="text-center space-y-3 py-4">
              <Sparkles className="mx-auto h-9 w-9 text-amber-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                انتهى اختبار المفردات السريع!
              </h2>
              <p className="tabular-nums text-sm font-bold text-[var(--brand)]">
                نتيجتكِ: {quizScore} من {quizQuestions.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizIndex(0);
                  setQuizScore(0);
                  setQuizSelected(null);
                  setQuizSeed((s) => s + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-4 py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>جولة مفردات جديدة</span>
              </button>
            </div>
          ) : (
            (() => {
              const current = quizQuestions[quizIndex];
              return (
                <>
                  <div className="flex items-center justify-between text-xs text-[var(--muted)] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--brand)]">
                      <Languages className="h-4 w-4" aria-hidden="true" />
                      سؤال {quizIndex + 1} من {quizQuestions.length}
                    </span>
                    <span>النقاط: {quizScore}</span>
                  </div>

                  <div className="sacred-frame rounded-xl p-4 text-center space-y-1">
                    <div className="text-xs text-[var(--muted)]">ما معنى الكلمة أو المفهوم الآتي؟</div>
                    <div className="font-quran text-2xl font-bold text-[var(--ink)]">
                      {current.target.term}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {current.options.map((opt, idx) => {
                      const answered = quizSelected !== null;
                      const isRight = idx === current.ans;
                      const isChosen = quizSelected === idx;
                      let cls = 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]';
                      if (answered) {
                        if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100';
                        else if (isChosen) cls = 'border-orange-500 bg-orange-50 text-orange-950 dark:bg-orange-950/40 dark:text-orange-100';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => {
                            setQuizSelected(idx);
                            if (idx === current.ans) {
                              setQuizScore((s) => s + 1);
                              onGainXp(5);
                            }
                          }}
                          className={`flex w-full items-center justify-between rounded-xl border p-3 text-right text-xs font-semibold transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
                          {answered && isChosen && !isRight && <XCircle className="h-4 w-4 text-orange-600" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  {quizSelected !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizIndex((i) => i + 1);
                        setQuizSelected(null);
                      }}
                      className="w-full rounded-xl bg-[#14265a] py-2.5 text-xs font-bold text-white"
                    >
                      {quizIndex + 1 === quizQuestions.length ? 'عرض النتيجة النهائية' : 'المفردة التالية'}
                    </button>
                  )}
                </>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
};
