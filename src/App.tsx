import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ExamAttemptRecord,
  ExamPaper,
  MainTab,
  QuizMode,
  SkillId,
  UserProgress,
} from './types/study';
import {
  ALL_EXAMS,
  ALL_QUESTIONS,
  EXAMS_BY_ID,
  MINISTERIAL_EXAMS,
} from './data/examRegistry';
import { SIMULATED_EXAM } from './data/simulatedExam';
import { UNITS, UNIT_EXAMS } from './data/units';
import { VOCAB_ITEMS } from './data/vocab';
import { SKILLS } from './data/skills';
import {
  advanceTermBox,
  calcExamStats,
  collectQuestionsFromKeys,
  createDefaultProgress,
  getDueTerms,
  getLocalIsoDate,
  getQuestionKey,
  selectDailyChallengeQuestions,
  selectMixedPracticeQuestions,
  shouldShowBackupReminder,
  updateStreakOnVisit,
} from './utils/studyEngine';
import { HeaderSessionBar } from './components/HeaderSessionBar';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { UnitHubView } from './components/UnitHubView';
import { ExamRunnerView } from './components/ExamRunnerView';
import { ResultsView } from './components/ResultsView';
import { GamesView } from './components/GamesView';
import { EssaysMemorizationView } from './components/EssaysMemorizationView';
import { GuideMindMapView } from './components/GuideMindMapView';
import { VocabLabView } from './components/VocabLabView';
import { BreakOverlay } from './components/BreakOverlay';
import { ProgressReportModal } from './components/ProgressReportModal';
import { BackupModal } from './components/BackupModal';
import { SearchModal } from './components/SearchModal';
import type { SearchTarget } from './utils/searchEngine';

const STORAGE_KEY = 'tala_islamic_2026_v1';

type TestsSubView =
  | { kind: 'home' }
  | { kind: 'unit'; unitId: string; lessonNum?: number; focusSeq?: number }
  | { kind: 'exam'; exam: ExamPaper; mode: QuizMode }
  | { kind: 'results'; exam: ExamPaper };

function loadInitialProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const merged: UserProgress = {
      ...createDefaultProgress(),
      ...parsed,
      attempts: parsed.attempts || {},
      wrongKeys: Array.isArray(parsed.wrongKeys) ? parsed.wrongKeys : [],
      vocabBoxes: parsed.vocabBoxes || {},
      memorizedPassages: Array.isArray(parsed.memorizedPassages)
        ? parsed.memorizedPassages
        : [],
      essayDrafts: parsed.essayDrafts || {},
      thoughtNotes: Array.isArray(parsed.thoughtNotes) ? parsed.thoughtNotes : [],
    };
    return updateStreakOnVisit(merged);
  } catch {
    return createDefaultProgress();
  }
}

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadInitialProgress());
  const [activeTab, setActiveTab] = useState<MainTab>('tests');
  const [testsView, setTestsView] = useState<TestsSubView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return { kind: 'exam', exam: SIMULATED_EXAM, mode: 'practice' };
      }
    }
    return { kind: 'home' };
  });

  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [backupReminderDismissed, setBackupReminderDismissed] = useState(false);

  const [examFocus, setExamFocus] = useState<{ index: number; seq: number }>({
    index: 0,
    seq: 0,
  });
  const [essayFocus, setEssayFocus] = useState<{
    subTab: 'mem' | 'essays' | 'mirath';
    itemId: string;
    seq: number;
  } | null>(null);
  const [vocabFocus, setVocabFocus] = useState<{ term: string; seq: number } | null>(
    null
  );
  const [guideFocus, setGuideFocus] = useState<{
    subTab: 'rules' | 'tables' | 'maps' | 'debate';
    seq: number;
  } | null>(null);

  // Session Focus Timer & Calming Break State
  const [breakTimeLeftSec, setBreakTimeLeftSec] = useState(
    () => (loadInitialProgress().breakIntervalMin || 25) * 60
  );
  const [breakPaused, setBreakPaused] = useState(false);
  const [timerHidden, setTimerHidden] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.theme]);

  // Persist progress to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [progress]);

  // Session focus countdown interval
  useEffect(() => {
    if (breakPaused || breakOpen) return;
    const t = window.setInterval(() => {
      setBreakTimeLeftSec((prev) => {
        if (prev <= 1) {
          setBreakOpen(true);
          return progress.breakIntervalMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [breakPaused, breakOpen, progress.breakIntervalMin]);

  // Global Ctrl+K / Cmd+K shortcut for search modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((msg: string) => {
    setNoticeBanner(msg);
    window.setTimeout(() => {
      setNoticeBanner((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const dueVocabCount = useMemo(
    () => getDueTerms(VOCAB_ITEMS, progress.vocabBoxes).length,
    [progress.vocabBoxes]
  );

  // Dynamic ephemeral attempts for generated exams (daily / mistakes / mixed)
  const [ephemeralAttempts, setEphemeralAttempts] = useState<
    Record<string, ExamAttemptRecord>
  >({});

  const getAttempt = useCallback(
    (examId: string): ExamAttemptRecord => {
      if (examId.startsWith('dyn-')) {
        return (
          ephemeralAttempts[examId] || {
            answers: {},
            submitted: false,
            score: 0,
            total: 0,
            lastUpdated: Date.now(),
          }
        );
      }
      return (
        progress.attempts[examId] || {
          answers: {},
          submitted: false,
          score: 0,
          total: 0,
          lastUpdated: Date.now(),
        }
      );
    },
    [ephemeralAttempts, progress.attempts]
  );

  const handleStartExam = useCallback((examId: string, mode: QuizMode) => {
    const exam = EXAMS_BY_ID[examId];
    if (!exam) return;
    setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
    setActiveTab('tests');
    setTestsView({ kind: 'exam', exam, mode });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartDailyChallenge = useCallback(() => {
    const todayIso = getLocalIsoDate();
    const items = selectDailyChallengeQuestions(ALL_QUESTIONS, todayIso, 10);
    const exam: ExamPaper = {
      id: `dyn-daily-${todayIso}`,
      title: `تحدّي اليوم (${todayIso})`,
      subtitle: '10 أسئلة يومية متجددة من جميع وحدات المنهاج والامتحانات الوزارية',
      group: 'unit',
      yearLabel: 'تحدّي يومي',
      durationMinutes: 15,
      items,
    };
    setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
    setActiveTab('tests');
    setTestsView({ kind: 'exam', exam, mode: 'practice' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartMistakesReview = useCallback(() => {
    const wrongQuestions = collectQuestionsFromKeys(progress.wrongKeys, EXAMS_BY_ID);
    if (wrongQuestions.length === 0) {
      showToast('سجلّكِ نظيف يا تالا! لا توجد أخطاء مسجّلة في دفتر الأخطاء حالياً.');
      return;
    }
    const exam: ExamPaper = {
      id: `dyn-mistakes-${Date.now()}`,
      title: `مراجعة دفتر الأخطاء (${wrongQuestions.length} أسئلة)`,
      subtitle: 'إعادة التدريب على الفقرات التي أخطأتِ بها سابقاً لتثبيت علامتها الكاملة',
      group: 'unit',
      yearLabel: 'مراجعة الأخطاء',
      durationMinutes: Math.max(10, Math.ceil(wrongQuestions.length * 1.5)),
      items: wrongQuestions,
    };
    setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
    setActiveTab('tests');
    setTestsView({ kind: 'exam', exam, mode: 'practice' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [progress.wrongKeys, showToast]);

  const handleStartMixedPractice = useCallback((skillFilter?: SkillId) => {
    const items = selectMixedPracticeQuestions(
      ALL_QUESTIONS,
      skillFilter ? 12 : 15,
      skillFilter,
      String(Date.now())
    );
    const label = skillFilter ? SKILLS[skillFilter].name : 'تدريب شامل من كل الوحدات';
    const exam: ExamPaper = {
      id: `dyn-mixed-${skillFilter || 'all'}-${Date.now()}`,
      title: label,
      subtitle: `${items.length} سؤالاً منتقىً من أسئلة الوزارة والمحاكاة والوحدات`,
      group: 'unit',
      yearLabel: 'تدريب موجّه',
      durationMinutes: 20,
      items,
    };
    setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
    setActiveTab('tests');
    setTestsView({ kind: 'exam', exam, mode: 'practice' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSearchTarget = useCallback((target: SearchTarget) => {
    switch (target.kind) {
      case 'unit': {
        setActiveTab('tests');
        setTestsView({
          kind: 'unit',
          unitId: target.unitId,
          lessonNum: target.lessonNum,
          focusSeq: Date.now(),
        });
        if (!target.lessonNum) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }
      case 'question': {
        const exam = EXAMS_BY_ID[target.examId];
        if (!exam) return;
        setExamFocus((prev) => ({ index: target.questionIndex, seq: prev.seq + 1 }));
        setActiveTab('tests');
        setTestsView({ kind: 'exam', exam, mode: 'practice' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'memorization': {
        setEssayFocus((prev) => ({
          subTab: target.subTab,
          itemId: target.itemId,
          seq: (prev?.seq ?? 0) + 1,
        }));
        setActiveTab('essays');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'vocab': {
        setVocabFocus((prev) => ({
          term: target.term,
          seq: (prev?.seq ?? 0) + 1,
        }));
        setActiveTab('vocab');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'guide': {
        setGuideFocus((prev) => ({
          subTab: target.subTab,
          seq: (prev?.seq ?? 0) + 1,
        }));
        setActiveTab('guide');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
    }
  }, []);

  const handleSelectAnswer = useCallback(
    (exam: ExamPaper, mode: QuizMode, qIdx: number, optIdx: number) => {
      const q = exam.items[qIdx];
      if (!q) return;

      const isCorrect = optIdx === q.ans;
      const isStaticExam = !exam.id.startsWith('dyn-');
      const qKey = getQuestionKey(exam.id, qIdx);

      if (isStaticExam) {
        setProgress((prev) => {
          const prevAttempt = prev.attempts[exam.id] || {
            answers: {},
            submitted: false,
            score: 0,
            total: exam.items.length,
            lastUpdated: Date.now(),
          };
          const hadAnsweredBefore = prevAttempt.answers[qIdx] !== undefined;
          const nextAnswers = { ...prevAttempt.answers, [qIdx]: optIdx };
          const stats = calcExamStats(exam.items, nextAnswers);

          let nextWrongKeys = [...prev.wrongKeys];
          if (mode === 'practice') {
            if (!isCorrect && !nextWrongKeys.includes(qKey)) {
              nextWrongKeys.push(qKey);
            } else if (isCorrect) {
              nextWrongKeys = nextWrongKeys.filter((k) => k !== qKey);
            }
          }

          const xpGain = !hadAnsweredBefore && mode === 'practice' && isCorrect ? 10 : 0;

          return {
            ...prev,
            xp: prev.xp + xpGain,
            wrongKeys: nextWrongKeys,
            attempts: {
              ...prev.attempts,
              [exam.id]: {
                ...prevAttempt,
                answers: nextAnswers,
                score: stats.correct,
                total: exam.items.length,
                lastUpdated: Date.now(),
              },
            },
          };
        });
      } else {
        setEphemeralAttempts((prev) => {
          const prevAttempt = prev[exam.id] || {
            answers: {},
            submitted: false,
            score: 0,
            total: exam.items.length,
            lastUpdated: Date.now(),
          };
          const nextAnswers = { ...prevAttempt.answers, [qIdx]: optIdx };
          const stats = calcExamStats(exam.items, nextAnswers);
          return {
            ...prev,
            [exam.id]: {
              ...prevAttempt,
              answers: nextAnswers,
              score: stats.correct,
              total: exam.items.length,
              lastUpdated: Date.now(),
            },
          };
        });

        if (mode === 'practice' && isCorrect) {
          setProgress((prev) => ({ ...prev, xp: prev.xp + 8 }));
        }
      }
    },
    []
  );

  const handleSubmitExam = useCallback((exam: ExamPaper) => {
    const isStaticExam = !exam.id.startsWith('dyn-');
    if (isStaticExam) {
      setProgress((prev) => {
        const prevAttempt = prev.attempts[exam.id] || {
          answers: {},
          submitted: false,
          score: 0,
          total: exam.items.length,
          lastUpdated: Date.now(),
        };
        const stats = calcExamStats(exam.items, prevAttempt.answers);
        let nextWrongKeys = [...prev.wrongKeys];
        exam.items.forEach((q, idx) => {
          const qKey = getQuestionKey(exam.id, idx);
          const ans = prevAttempt.answers[idx];
          if (ans !== undefined && ans !== q.ans) {
            if (!nextWrongKeys.includes(qKey)) nextWrongKeys.push(qKey);
          } else if (ans === q.ans) {
            nextWrongKeys = nextWrongKeys.filter((k) => k !== qKey);
          }
        });
        const bonusXp = prevAttempt.submitted ? 0 : Math.max(15, stats.correct * 5);
        return {
          ...prev,
          xp: prev.xp + bonusXp,
          wrongKeys: nextWrongKeys,
          attempts: {
            ...prev.attempts,
            [exam.id]: {
              ...prevAttempt,
              submitted: true,
              score: stats.correct,
              total: exam.items.length,
              lastUpdated: Date.now(),
            },
          },
        };
      });
    } else {
      setEphemeralAttempts((prev) => {
        const prevAttempt = prev[exam.id] || {
          answers: {},
          submitted: false,
          score: 0,
          total: exam.items.length,
          lastUpdated: Date.now(),
        };
        const stats = calcExamStats(exam.items, prevAttempt.answers);
        return {
          ...prev,
          [exam.id]: {
            ...prevAttempt,
            submitted: true,
            score: stats.correct,
            total: exam.items.length,
            lastUpdated: Date.now(),
          },
        };
      });
      setProgress((prev) => ({ ...prev, xp: prev.xp + 25 }));
    }
    setTestsView({ kind: 'results', exam });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetExam = useCallback((exam: ExamPaper) => {
    const fresh: ExamAttemptRecord = {
      answers: {},
      submitted: false,
      score: 0,
      total: exam.items.length,
      lastUpdated: Date.now(),
    };
    if (!exam.id.startsWith('dyn-')) {
      setProgress((prev) => ({
        ...prev,
        attempts: { ...prev.attempts, [exam.id]: fresh },
      }));
    } else {
      setEphemeralAttempts((prev) => ({ ...prev, [exam.id]: fresh }));
    }
  }, []);

  const handleTabSelect = (tab: MainTab) => {
    setActiveTab(tab);
    if (tab === 'tests' && testsView.kind !== 'home') {
      // keep current subview or allow returning home from header
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <HeaderSessionBar
        theme={progress.theme}
        onToggleTheme={() =>
          setProgress((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
        }
        onGoHome={() => {
          setActiveTab('tests');
          setTestsView({ kind: 'home' });
        }}
        onOpenSearch={() => setShowSearchModal(true)}
        onOpenReport={() => setShowReportModal(true)}
        onOpenBackup={() => setShowBackupModal(true)}
        onTriggerBreak={() => setBreakOpen(true)}
        breakIntervalMin={progress.breakIntervalMin}
        breakTimeLeftSec={breakTimeLeftSec}
        breakPaused={breakPaused}
        timerHidden={timerHidden}
        onToggleBreakPause={() => setBreakPaused((v) => !v)}
        onToggleTimerHidden={() => setTimerHidden((v) => !v)}
        onResetSessionTimer={() => setBreakTimeLeftSec(progress.breakIntervalMin * 60)}
      />

      {noticeBanner && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-3 max-w-5xl px-4"
        >
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
            {noticeBanner}
          </div>
        </div>
      )}

      {!backupReminderDismissed && shouldShowBackupReminder(progress) && (
        <div className="mx-auto mt-3 max-w-5xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-xs dark:border-amber-800 dark:bg-amber-950/50">
            <div className="font-semibold text-amber-950 dark:text-amber-100">
              حقّقتِ تقدّماً جميلاً (+
              {(progress.xp - (progress.lastBackupXp ?? 0)).toLocaleString('en-US')} XP منذ آخر
              نسخة) — يُنصح بحفظ رمز النسخة الاحتياطية محلياً كي لا يضيع سجلّكِ عند مسح المتصفح.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBackupModal(true)}
                className="rounded-lg bg-[#14265a] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1e3a8a] whitespace-nowrap"
              >
                حفظ نسخة الآن
              </button>
              <button
                type="button"
                onClick={() => setBackupReminderDismissed(true)}
                className="rounded-lg border border-amber-300 bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] dark:border-amber-700 whitespace-nowrap"
              >
                لاحقاً
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-5">
        {activeTab === 'tests' && testsView.kind === 'home' && (
          <HomeView
            progress={progress}
            units={UNITS}
            ministerialExams={MINISTERIAL_EXAMS}
            simulatedExam={SIMULATED_EXAM}
            onStartExam={handleStartExam}
            onOpenUnit={(unitId) => {
              setTestsView({ kind: 'unit', unitId });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartDailyChallenge={handleStartDailyChallenge}
            onStartMistakesReview={handleStartMistakesReview}
            onStartMixedPractice={handleStartMixedPractice}
            onOpenSearch={() => setShowSearchModal(true)}
            onAddThoughtNote={(note) =>
              setProgress((p) => ({ ...p, thoughtNotes: [note, ...p.thoughtNotes] }))
            }
            onDeleteThoughtNote={(idx) =>
              setProgress((p) => ({
                ...p,
                thoughtNotes: p.thoughtNotes.filter((_, i) => i !== idx),
              }))
            }
          />
        )}

        {activeTab === 'tests' && testsView.kind === 'unit' && (() => {
          const unit = UNITS.find((u) => u.id === testsView.unitId);
          const unitExam = unit ? UNIT_EXAMS.find((e) => e.id === unit.examId) : undefined;
          if (!unit || !unitExam) return null;
          return (
            <UnitHubView
              unit={unit}
              unitExam={unitExam}
              progress={progress}
              highlightLessonNum={testsView.lessonNum}
              focusSeq={testsView.focusSeq}
              onBack={() => setTestsView({ kind: 'home' })}
              onStartExam={handleStartExam}
            />
          );
        })()}

        {activeTab === 'tests' && testsView.kind === 'exam' && (() => {
          const attempt = getAttempt(testsView.exam.id);
          return (
            <ExamRunnerView
              exam={testsView.exam}
              mode={testsView.mode}
              answers={attempt.answers}
              submitted={attempt.submitted}
              initialQuestionIndex={examFocus.index}
              initialFocusSeq={examFocus.seq}
              onSelectAnswer={(qIdx, optIdx) =>
                handleSelectAnswer(testsView.exam, testsView.mode, qIdx, optIdx)
              }
              onSwitchMode={(newMode) =>
                setTestsView({ kind: 'exam', exam: testsView.exam, mode: newMode })
              }
              onSubmitExam={() => handleSubmitExam(testsView.exam)}
              onResetExam={() => handleResetExam(testsView.exam)}
              onBack={() => setTestsView({ kind: 'home' })}
              onViewResults={() => setTestsView({ kind: 'results', exam: testsView.exam })}
            />
          );
        })()}

        {activeTab === 'tests' && testsView.kind === 'results' && (() => {
          const attempt = getAttempt(testsView.exam.id);
          return (
            <ResultsView
              exam={testsView.exam}
              answers={attempt.answers}
              onPracticeMistakes={() => {
                const wrongQs = testsView.exam.items.filter(
                  (q, idx) => attempt.answers[idx] !== q.ans
                );
                if (wrongQs.length === 0) return;
                const retryPaper: ExamPaper = {
                  id: `dyn-retry-${Date.now()}`,
                  title: `إعادة أخطاء: ${testsView.exam.title}`,
                  subtitle: `${wrongQs.length} أسئلة للمراجعة الفورية`,
                  group: 'unit',
                  yearLabel: 'تثبيت الأخطاء',
                  durationMinutes: Math.max(10, wrongQs.length * 2),
                  items: wrongQs,
                };
                setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
                setTestsView({ kind: 'exam', exam: retryPaper, mode: 'practice' });
              }}
              onRetryExam={() => {
                handleResetExam(testsView.exam);
                setExamFocus((prev) => ({ index: 0, seq: prev.seq + 1 }));
                setTestsView({ kind: 'exam', exam: testsView.exam, mode: 'practice' });
              }}
              onBackHome={() => setTestsView({ kind: 'home' })}
            />
          );
        })()}

        {activeTab === 'games' && (
          <GamesView
            gamesPlayed={progress.gamesPlayed}
            bestBlitz={progress.gamesBestBlitz}
            bestSurvival={progress.gamesBestSurvival}
            onRecordGameResult={(kind, sc) =>
              setProgress((p) => ({
                ...p,
                xp: p.xp + 5,
                gamesPlayed: p.gamesPlayed + 1,
                gamesBestBlitz: kind === 'blitz' ? Math.max(p.gamesBestBlitz, sc) : p.gamesBestBlitz,
                gamesBestSurvival:
                  kind === 'survival' ? Math.max(p.gamesBestSurvival, sc) : p.gamesBestSurvival,
              }))
            }
          />
        )}

        {activeTab === 'essays' && (
          <EssaysMemorizationView
            memorizedIds={progress.memorizedPassages}
            essayDrafts={progress.essayDrafts}
            focusRequest={essayFocus}
            onAwardRecitationXp={(amount, label) => {
              setProgress((p) => ({ ...p, xp: p.xp + amount }));
              showToast(
                label
                  ? `أحسنتِ يا تالا! تمّت إضافة +${amount} XP ${label}.`
                  : `أحسنتِ يا تالا! تمّت إضافة +${amount} XP لتسميعكِ المتقن.`
              );
            }}
            onToggleMemorized={(passageId) =>
              setProgress((p) => {
                const exists = p.memorizedPassages.includes(passageId);
                return {
                  ...p,
                  xp: exists ? p.xp : p.xp + 25,
                  memorizedPassages: exists
                    ? p.memorizedPassages.filter((id) => id !== passageId)
                    : [...p.memorizedPassages, passageId],
                };
              })
            }
            onUpdateEssayDraft={(essayId, text) =>
              setProgress((p) => ({
                ...p,
                essayDrafts: { ...p.essayDrafts, [essayId]: text },
              }))
            }
          />
        )}

        {activeTab === 'guide' && <GuideMindMapView focusSubTab={guideFocus} />}

        {activeTab === 'vocab' && (
          <VocabLabView
            vocabBoxes={progress.vocabBoxes}
            focusSearch={vocabFocus}
            onGradeTerm={(termId, knewIt) =>
              setProgress((p) => ({
                ...p,
                xp: p.xp + (knewIt ? 6 : 2),
                vocabBoxes: {
                  ...p.vocabBoxes,
                  [termId]: advanceTermBox(p.vocabBoxes[termId], knewIt),
                },
              }))
            }
            onGainXp={(amount) => setProgress((p) => ({ ...p, xp: p.xp + amount }))}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleTabSelect}
        dueVocabCount={dueVocabCount}
      />

      <BreakOverlay
        open={breakOpen}
        durationSec={progress.breakDurationSec}
        intervalMin={progress.breakIntervalMin}
        simpleBg={progress.breakSimpleBg}
        onUpdateSettings={(intervalMin, durationSec, simpleBg) => {
          setProgress((p) => ({
            ...p,
            breakIntervalMin: intervalMin,
            breakDurationSec: durationSec,
            breakSimpleBg: simpleBg,
          }));
          setBreakTimeLeftSec(intervalMin * 60);
        }}
        onResume={() => {
          setBreakOpen(false);
          setBreakTimeLeftSec(progress.breakIntervalMin * 60);
        }}
      />

      <ProgressReportModal
        open={showReportModal}
        progress={progress}
        allExams={ALL_EXAMS}
        onClose={() => setShowReportModal(false)}
        onPracticeSkill={(skill) => handleStartMixedPractice(skill)}
      />

      <BackupModal
        open={showBackupModal}
        progress={progress}
        onBackupRecorded={() => {
          setProgress((p) => ({
            ...p,
            lastBackupXp: p.xp,
            lastBackupAt: getLocalIsoDate(),
          }));
          setBackupReminderDismissed(false);
        }}
        onRestoreProgress={(restored) => {
          setProgress(restored);
          setBackupReminderDismissed(false);
          showToast('تمّت استعادة بياناتكِ بنجاح.');
        }}
        onResetAllProgress={() => {
          const fresh = createDefaultProgress();
          setProgress(fresh);
          setTestsView({ kind: 'home' });
          setBackupReminderDismissed(false);
          showToast('تمّ تصفير السجل وبدء رحلة جديدة.');
        }}
        onClose={() => setShowBackupModal(false)}
      />

      <SearchModal
        open={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelectTarget={handleSearchTarget}
      />
    </div>
  );
}
