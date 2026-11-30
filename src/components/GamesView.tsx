import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Heart,
  Link2,
  ListOrdered,
  SearchCheck,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { ALL_QUESTIONS } from '../data/examRegistry';
import { GAME_DATASETS } from '../data/guideAndMaps';
import { selectMixedPracticeQuestions } from '../utils/studyEngine';

type GameId =
  | 'menu'
  | 'blitz'
  | 'survival'
  | 'spot'
  | 'chronology'
  | 'match'
  | 'essayOrder'
  | 'evidenceToTerm';

interface GamesViewProps {
  gamesPlayed: number;
  bestBlitz: number;
  bestSurvival: number;
  onRecordGameResult: (gameKind: 'blitz' | 'survival' | 'other', score: number) => void;
}

export const GamesView: React.FC<GamesViewProps> = ({
  gamesPlayed,
  bestBlitz,
  bestSurvival,
  onRecordGameResult,
}) => {
  const [activeGame, setActiveGame] = useState<GameId>('menu');

  // Blitz & Survival shared state
  const [roundSeed, setRoundSeed] = useState(1);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [blitzSeconds, setBlitzSeconds] = useState(45);
  const [hearts, setHearts] = useState(3);
  const [gameOver, setGameOver] = useState(false);

  // Spot Evidence state
  const [spotIdx, setSpotIdx] = useState(0);
  const [spotSelected, setSpotSelected] = useState<number | null>(null);

  // Chronology Order state
  const [chronoSetIdx, setChronoSetIdx] = useState(0);
  const [chronoOrder, setChronoOrder] = useState<string[]>([]);
  const [chronoChecked, setChronoChecked] = useState<boolean | null>(null);

  // Match Pairs state
  const [matchSetIdx, setMatchSetIdx] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<string[]>([]);
  const [matchWrongFlash, setMatchWrongFlash] = useState<string | null>(null);

  // Essay Order state
  const [eoSetIdx, setEoSetIdx] = useState(0);
  const [eoItems, setEoItems] = useState<{ text: string; role: string }[]>([]);
  const [eoChecked, setEoChecked] = useState<boolean | null>(null);

  // Evidence to Term state
  const [etIdx, setEtIdx] = useState(0);
  const [etSelected, setEtSelected] = useState<number | null>(null);

  const blitzPool = useMemo(
    () => selectMixedPracticeQuestions(ALL_QUESTIONS, 40, undefined, `blitz-${roundSeed}`),
    [roundSeed]
  );

  // Blitz countdown timer
  useEffect(() => {
    if (activeGame !== 'blitz' || gameOver) return;
    const t = window.setInterval(() => {
      setBlitzSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeGame, gameOver]);

  const startBlitz = () => {
    setRoundSeed((s) => s + 1);
    setQIdx(0);
    setScore(0);
    setBlitzSeconds(45);
    setGameOver(false);
    setActiveGame('blitz');
  };

  const startSurvival = () => {
    setRoundSeed((s) => s + 1);
    setQIdx(0);
    setScore(0);
    setHearts(3);
    setGameOver(false);
    setActiveGame('survival');
  };

  const initChronology = (idx: number) => {
    const target = GAME_DATASETS.chronologyOrder[idx];
    // Deterministic scrambled order
    const scrambled = [target.items[2], target.items[0], target.items[3], target.items[1]];
    setChronoSetIdx(idx);
    setChronoOrder(scrambled);
    setChronoChecked(null);
    setActiveGame('chronology');
  };

  const initMatch = (idx: number) => {
    setMatchSetIdx(idx);
    setSelectedLeft(null);
    setMatchedLefts([]);
    setMatchWrongFlash(null);
    setActiveGame('match');
  };

  const initEssayOrder = (idx: number) => {
    const target = GAME_DATASETS.essayOrders[idx];
    const scrambled = [target.steps[1], target.steps[3], target.steps[0], target.steps[2]];
    setEoSetIdx(idx);
    setEoItems(scrambled);
    setEoChecked(null);
    setActiveGame('essayOrder');
  };

  const currentMatchSet = GAME_DATASETS.matchSets[matchSetIdx];
  const shuffledRightPairs = useMemo(() => {
    const arr = [...currentMatchSet.pairs];
    // Simple deterministic permutation for clean display
    return arr.sort((a, b) => a.right.localeCompare(b.right, 'ar'));
  }, [currentMatchSet]);

  if (activeGame === 'menu') {
    const cards: {
      id: GameId;
      title: string;
      desc: string;
      tag: string;
      icon: React.ComponentType<{ className?: string }>;
      launch: () => void;
    }[] = [
      {
        id: 'blitz',
        title: '١. تحدّي السرعة (45 ثانية)',
        desc: 'أجيبي عن أكبر عدد ممكن من الأسئلة الوزارية قبل انتهاء الوقت.',
        tag: `أفضل نتيجة: ${bestBlitz}`,
        icon: Timer,
        launch: startBlitz,
      },
      {
        id: 'survival',
        title: '٢. تحدّي البقاء (3 قلوب)',
        desc: 'سلسلة أسئلة متتابعة — معكِ 3 محاولات، كل إجابة خاطئة تفقدكِ قلباً.',
        tag: `أعلى سلسلة: ${bestSurvival}`,
        icon: Heart,
        launch: startSurvival,
      },
      {
        id: 'spot',
        title: '٣. اكتشفي الدليل من النص',
        desc: 'استخرجي العبارة القرآنية أو الحديثية الدقيقة التي توافق الحكم المطلوب.',
        tag: `${GAME_DATASETS.spotEvidence.length} جولات`,
        icon: SearchCheck,
        launch: () => {
          setSpotIdx(0);
          setSpotSelected(null);
          setActiveGame('spot');
        },
      },
      {
        id: 'chronology',
        title: '٤. رتّبي الأحداث والمراحل',
        desc: 'رتّبي مراحل خدمة القرآن، وقادة مؤتة، وأحداث اليوم الآخر، وترتيب الولي.',
        tag: `${GAME_DATASETS.chronologyOrder.length} سلاسل`,
        icon: ListOrdered,
        launch: () => initChronology(0),
      },
      {
        id: 'match',
        title: '٥. وصّلي الأزواج المترابطة',
        desc: 'اربطي بين الوقفيات والعلماء، السفراء والملوك، وأنصبة الميراث والمقاصد.',
        tag: `${GAME_DATASETS.matchSets.length} مجموعات`,
        icon: Link2,
        launch: () => initMatch(0),
      },
      {
        id: 'essayOrder',
        title: '٦. رتّبي خطوات الحلّ الفقهي',
        desc: 'أتقني تسلسل خطوات حل مسائل الميراث وتحليل قضايا الطلاق والعدة.',
        tag: `${GAME_DATASETS.essayOrders.length} قضايا`,
        icon: Zap,
        launch: () => initEssayOrder(0),
      },
      {
        id: 'evidenceToTerm',
        title: '٧. من النصّ الشرعي إلى المفهوم',
        desc: 'اقرئي الآية أو الحديث واستنتجي المصطلح الشرعي أو الحق المستفاد فوراً.',
        tag: `${GAME_DATASETS.evidenceToTerm.length} تحدّيات`,
        icon: Sparkles,
        launch: () => {
          setEtIdx(0);
          setEtSelected(null);
          setActiveGame('evidenceToTerm');
        },
      },
    ];

    return (
      <div className="space-y-5 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--ink)]">
              ساحة الألعاب التعليمية والتثبيت السريع
            </h1>
            <p className="text-xs text-[var(--muted)]">
              7 ألعاب تفاعلية مبنية مباشرة من نصوص الكتاب وأسئلة الوزارة (جولات مُنجزة: {gamesPlayed})
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={c.launch}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-right transition hover:border-[var(--brand)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="tabular-nums text-[11px] font-bold text-amber-700 dark:text-amber-300">
                      {c.tag}
                    </span>
                  </div>
                  <h2 className="font-display text-sm font-bold text-[var(--ink)]">{c.title}</h2>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">{c.desc}</p>
                </div>
                <span className="text-xs font-bold text-[var(--brand)]">ابدئي اللعب ←</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <button
        type="button"
        onClick={() => setActiveGame('menu')}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)]"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        <span>العودة إلى قائمة الألعاب</span>
      </button>

      {/* Blitz or Survival */}
      {(activeGame === 'blitz' || activeGame === 'survival') && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 text-xs font-bold tabular-nums">
            <span className="text-[var(--brand)]">
              {activeGame === 'blitz' ? 'تحدي السرعة' : 'تحدي البقاء'} · النقاط: {score}
            </span>
            {activeGame === 'blitz' ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <Timer className="h-4 w-4" aria-hidden="true" />
                <span>{blitzSeconds} ث</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>{hearts} قلوب متبقية</span>
              </span>
            )}
          </div>

          {gameOver ? (
            <div className="py-5 text-center space-y-3">
              <Trophy className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                انتهت الجولة!
              </h2>
              <p className="tabular-nums text-sm font-bold text-[var(--brand)]">
                رصيدكِ في هذه الجولة: {score} نقطة
              </p>
              <button
                type="button"
                onClick={activeGame === 'blitz' ? startBlitz : startSurvival}
                className="rounded-xl bg-[#14265a] px-5 py-2.5 text-xs font-bold text-white"
              >
                لعب جولة جديدة
              </button>
            </div>
          ) : (
            (() => {
              const q = blitzPool[qIdx % blitzPool.length];
              return (
                <div className="space-y-3">
                  <h2 className="font-display text-sm font-bold leading-relaxed text-[var(--ink)] sm:text-base">
                    {q.stem}
                  </h2>
                  <div className="space-y-2">
                    {q.opts.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (idx === q.ans) {
                            const nextScore = score + 1;
                            setScore(nextScore);
                            if (activeGame === 'blitz') {
                              onRecordGameResult('blitz', nextScore);
                            } else {
                              onRecordGameResult('survival', nextScore);
                            }
                            setQIdx((i) => i + 1);
                          } else {
                            if (activeGame === 'survival') {
                              const nextH = hearts - 1;
                              setHearts(nextH);
                              if (nextH <= 0) {
                                onRecordGameResult('survival', score);
                                setGameOver(true);
                                return;
                              }
                            }
                            setQIdx((i) => i + 1);
                          }
                        }}
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-right text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* Spot Evidence */}
      {activeGame === 'spot' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          {(() => {
            const item = GAME_DATASETS.spotEvidence[spotIdx];
            return (
              <>
                <div className="text-xs font-bold text-[var(--brand)] tabular-nums">
                  جولة {spotIdx + 1} من {GAME_DATASETS.spotEvidence.length}
                </div>
                <h2 className="font-display text-base font-bold text-[var(--ink)]">{item.prompt}</h2>
                <div className="space-y-2">
                  {item.tokens.map((tok, i) => {
                    const answered = spotSelected !== null;
                    const isRight = i === item.correctIndex;
                    const isChosen = spotSelected === i;
                    let cls = 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]';
                    if (answered) {
                      if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100';
                      else if (isChosen) cls = 'border-orange-500 bg-orange-50 text-orange-950 dark:bg-orange-950/40 dark:text-orange-100';
                    }
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setSpotSelected(i);
                          if (i === item.correctIndex) onRecordGameResult('other', 1);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-right font-quran text-base ${cls}`}
                      >
                        <span>{tok}</span>
                        {answered && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
                        {answered && isChosen && !isRight && <XCircle className="h-4 w-4 text-orange-600" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {spotSelected !== null && (
                  <div className="space-y-3">
                    <p className="rounded-xl bg-[var(--bg)] p-3 text-xs text-[var(--ink)]">
                      {item.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSpotIdx((i) => (i + 1) % GAME_DATASETS.spotEvidence.length);
                        setSpotSelected(null);
                      }}
                      className="w-full rounded-xl bg-[#14265a] py-2.5 text-xs font-bold text-white"
                    >
                      الجولة التالية
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Chronology Order */}
      {activeGame === 'chronology' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GAME_DATASETS.chronologyOrder.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => initChronology(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  chronoSetIdx === idx
                    ? 'bg-[#14265a] text-white'
                    : 'bg-[var(--bg)] text-[var(--muted)]'
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>

          <h2 className="font-display text-base font-bold text-[var(--ink)]">
            {GAME_DATASETS.chronologyOrder[chronoSetIdx].instruction}
          </h2>

          <div className="space-y-2">
            {chronoOrder.map((text, idx) => (
              <div
                key={text}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs font-semibold text-[var(--ink)]"
              >
                <span>
                  {idx + 1}. {text}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...chronoOrder];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      setChronoOrder(next);
                      setChronoChecked(null);
                    }}
                    className="rounded-lg border border-[var(--line)] bg-[var(--card)] p-1 disabled:opacity-30"
                    aria-label={`تحريك البند ${idx + 1} للأعلى`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === chronoOrder.length - 1}
                    onClick={() => {
                      const next = [...chronoOrder];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      setChronoOrder(next);
                      setChronoChecked(null);
                    }}
                    className="rounded-lg border border-[var(--line)] bg-[var(--card)] p-1 disabled:opacity-30"
                    aria-label={`تحريك البند ${idx + 1} للأسفل`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const expected = GAME_DATASETS.chronologyOrder[chronoSetIdx].items;
              const ok = chronoOrder.every((v, i) => v === expected[i]);
              setChronoChecked(ok);
              if (ok) onRecordGameResult('other', 1);
            }}
            className="w-full rounded-xl bg-[#14265a] py-2.5 text-xs font-bold text-white"
          >
            التحقّق من الترتيب
          </button>

          {chronoChecked !== null && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold ${
                chronoChecked
                  ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-200'
              }`}
            >
              {chronoChecked
                ? `ترتيب صحيح! ${GAME_DATASETS.chronologyOrder[chronoSetIdx].explanation}`
                : 'الترتيب غير مطابق بعد — أعيدي التحريك باستخدام الأسهم ثم تحقّقي مرة أخرى.'}
            </div>
          )}
        </div>
      )}

      {/* Match Pairs */}
      {activeGame === 'match' && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GAME_DATASETS.matchSets.map((ms, idx) => (
              <button
                key={ms.id}
                type="button"
                onClick={() => initMatch(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  matchSetIdx === idx
                    ? 'bg-[#14265a] text-white'
                    : 'bg-[var(--bg)] text-[var(--muted)]'
                }`}
              >
                {ms.title}
              </button>
            ))}
          </div>

          <p className="text-xs text-[var(--muted)]">
            اختاري بنداً من العمود الأيمن ثم اختاري ما يطابقه من العمود الأيسر ({matchedLefts.length}/
            {currentMatchSet.pairs.length}).
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              {currentMatchSet.pairs.map((p) => {
                const isMatched = matchedLefts.includes(p.left);
                const isSel = selectedLeft === p.left;
                return (
                  <button
                    key={p.left}
                    type="button"
                    disabled={isMatched}
                    onClick={() => setSelectedLeft(p.left)}
                    className={`w-full rounded-xl border p-3 text-right text-xs font-bold transition ${
                      isMatched
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : isSel
                        ? 'border-[#14265a] bg-[var(--brand-soft)] text-[var(--brand)] ring-1 ring-[#14265a]'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    {p.left}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              {shuffledRightPairs.map((p) => {
                const isMatched = matchedLefts.includes(p.left);
                const isWrong = matchWrongFlash === p.right;
                return (
                  <button
                    key={p.right}
                    type="button"
                    disabled={isMatched || !selectedLeft}
                    onClick={() => {
                      if (!selectedLeft) return;
                      const expectedPair = currentMatchSet.pairs.find(
                        (pair) => pair.left === selectedLeft
                      );
                      if (expectedPair && expectedPair.right === p.right) {
                        const next = [...matchedLefts, selectedLeft];
                        setMatchedLefts(next);
                        setSelectedLeft(null);
                        if (next.length === currentMatchSet.pairs.length) {
                          onRecordGameResult('other', 1);
                        }
                      } else {
                        setMatchWrongFlash(p.right);
                        window.setTimeout(() => setMatchWrongFlash(null), 600);
                      }
                    }}
                    className={`w-full rounded-xl border p-3 text-right text-xs font-semibold transition ${
                      isMatched
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : isWrong
                        ? 'border-orange-500 bg-orange-50 text-orange-800'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    {p.right}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Essay Steps Order */}
      {activeGame === 'essayOrder' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GAME_DATASETS.essayOrders.map((eo, idx) => (
              <button
                key={eo.id}
                type="button"
                onClick={() => initEssayOrder(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  eoSetIdx === idx
                    ? 'bg-[#14265a] text-white'
                    : 'bg-[var(--bg)] text-[var(--muted)]'
                }`}
              >
                {eo.title}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {eoItems.map((step, idx) => (
              <div
                key={step.role}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-xs text-[var(--ink)]"
              >
                <div>
                  <div className="font-bold text-[var(--brand)]">{step.role}</div>
                  <div>{step.text}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...eoItems];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      setEoItems(next);
                      setEoChecked(null);
                    }}
                    className="rounded-lg border border-[var(--line)] bg-[var(--card)] p-1 disabled:opacity-30"
                    aria-label={`رفع الخطوة ${idx + 1}`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === eoItems.length - 1}
                    onClick={() => {
                      const next = [...eoItems];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      setEoItems(next);
                      setEoChecked(null);
                    }}
                    className="rounded-lg border border-[var(--line)] bg-[var(--card)] p-1 disabled:opacity-30"
                    aria-label={`خفض الخطوة ${idx + 1}`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const expected = GAME_DATASETS.essayOrders[eoSetIdx].steps;
              const ok = eoItems.every((v, i) => v.role === expected[i].role);
              setEoChecked(ok);
              if (ok) onRecordGameResult('other', 1);
            }}
            className="w-full rounded-xl bg-[#14265a] py-2.5 text-xs font-bold text-white"
          >
            تحقّق من ترتيب المنهجية
          </button>

          {eoChecked !== null && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold ${
                eoChecked
                  ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-200'
              }`}
            >
              {eoChecked
                ? 'ممتاز! هذا هو التسلسل المنهجي الصحيح للحل الوزاري.'
                : 'جرّبي تبديل الخطوات؛ التزمي بتصفية التركة ثم الفروض ثم العصبات.'}
            </div>
          )}
        </div>
      )}

      {/* Evidence to Term */}
      {activeGame === 'evidenceToTerm' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 space-y-4">
          {(() => {
            const item = GAME_DATASETS.evidenceToTerm[etIdx];
            return (
              <>
                <div className="text-xs font-bold text-[var(--brand)] tabular-nums">
                  تحدّي {etIdx + 1} من {GAME_DATASETS.evidenceToTerm.length}
                </div>
                <div className="sacred-frame rounded-xl p-4 text-center font-quran text-lg text-[var(--ink)]">
                  {item.evidence}
                </div>
                <h2 className="font-display text-sm font-bold text-[var(--ink)]">
                  {item.question}
                </h2>
                <div className="space-y-2">
                  {item.options.map((opt, idx) => {
                    const answered = etSelected !== null;
                    const isRight = idx === item.ans;
                    const isChosen = etSelected === idx;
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
                          setEtSelected(idx);
                          if (idx === item.ans) onRecordGameResult('other', 1);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-right text-xs font-semibold ${cls}`}
                      >
                        <span>{opt}</span>
                        {answered && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
                        {answered && isChosen && !isRight && <XCircle className="h-4 w-4 text-orange-600" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {etSelected !== null && (
                  <div className="space-y-3">
                    <p className="rounded-xl bg-[var(--bg)] p-3 text-xs text-[var(--ink)]">
                      {item.why}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEtIdx((i) => (i + 1) % GAME_DATASETS.evidenceToTerm.length);
                        setEtSelected(null);
                      }}
                      className="w-full rounded-xl bg-[#14265a] py-2.5 text-xs font-bold text-white"
                    >
                      السؤال التالي
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
