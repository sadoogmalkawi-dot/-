import type {
  ExamAttemptRecord,
  ExamPaper,
  Question,
  SkillId,
  TermBoxRecord,
  TermItem,
  UserProgress,
} from '../types/study';
import { SKILL_ORDER } from '../data/skills';

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
  progressPct: number;
}

export const LEVELS: { level: number; title: string; minXp: number }[] = [
  { level: 1, title: 'بداية موفّقة', minXp: 0 },
  { level: 2, title: 'طالبة مجتهدة', minXp: 150 },
  { level: 3, title: 'متقنة للمفاهيم', minXp: 400 },
  { level: 4, title: 'باحثة في الأدلة', minXp: 800 },
  { level: 5, title: 'حافظة متميّزة', minXp: 1350 },
  { level: 6, title: 'فقيهة المرحلة', minXp: 2100 },
  { level: 7, title: 'نجمة التوجيهي', minXp: 3000 },
  { level: 8, title: 'جاهزة للعلامة الكاملة', minXp: 4200 },
];

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let currentIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].minXp) currentIdx = i;
  }
  const current = LEVELS[currentIdx];
  const next = LEVELS[currentIdx + 1] ?? null;
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      nextXp: null,
      progressPct: 100,
    };
  }
  const span = next.minXp - current.minXp;
  const gained = safeXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextXp: next.minXp,
    progressPct,
  };
}

// 5-stage spaced repetition intervals in days
export const MASTER_BOX_DAYS = [0, 1, 2, 4, 8, 16] as const;

export const BOX_LABELS: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: 'جديدة',
  1: 'رأيتها',
  2: 'تعرّفتُ عليها',
  3: 'استدعيتها',
  4: 'تثبّتت',
  5: 'أتقنتها',
};

export function getDayStamp(date: Date = new Date()): number {
  return Math.floor(date.getTime() / 86_400_000);
}

export function getLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function advanceTermBox(
  record: TermBoxRecord | undefined,
  knewIt: boolean,
  todayDay: number = getDayStamp()
): TermBoxRecord {
  const prevBox = record?.box ?? 0;
  if (knewIt) {
    const nextBox = Math.min(5, prevBox + 1) as 0 | 1 | 2 | 3 | 4 | 5;
    return {
      box: nextBox,
      nextDueDay: todayDay + MASTER_BOX_DAYS[nextBox],
    };
  }
  return {
    box: 1,
    nextDueDay: todayDay + MASTER_BOX_DAYS[1],
  };
}

export function getDueTerms(
  terms: TermItem[],
  boxes: Record<string, TermBoxRecord>,
  todayDay: number = getDayStamp()
): TermItem[] {
  return terms.filter((t) => {
    const rec = boxes[t.id];
    if (!rec) return true;
    return rec.nextDueDay <= todayDay;
  });
}

export function calcExamStats(
  items: Question[],
  answers: Record<number, number>
): { answered: number; correct: number; wrong: number; pct: number } {
  let answered = 0;
  let correct = 0;
  let wrong = 0;
  for (let i = 0; i < items.length; i++) {
    const chosen = answers[i];
    if (chosen === undefined) continue;
    answered++;
    if (chosen === items[i].ans) correct++;
    else wrong++;
  }
  const pct = items.length > 0 ? Math.round((correct / items.length) * 100) : 0;
  return { answered, correct, wrong, pct };
}

export function calcSkillBreakdown(
  items: Question[],
  answers: Record<number, number>
): Record<SkillId, { total: number; correct: number; pct: number }> {
  const result = {} as Record<SkillId, { total: number; correct: number; pct: number }>;
  for (const sk of SKILL_ORDER) {
    result[sk] = { total: 0, correct: 0, pct: 0 };
  }
  for (let i = 0; i < items.length; i++) {
    const q = items[i];
    const bucket = result[q.skill];
    bucket.total++;
    if (answers[i] === q.ans) bucket.correct++;
  }
  for (const sk of SKILL_ORDER) {
    const b = result[sk];
    b.pct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
  }
  return result;
}

export interface CumulativeSkillStat {
  skill: SkillId;
  totalInBank: number;
  answered: number;
  correct: number;
  pct: number;
}

export function calcCumulativeSkillStats(
  allExams: ExamPaper[],
  attempts: Record<string, ExamAttemptRecord>
): CumulativeSkillStat[] {
  const map: Record<SkillId, CumulativeSkillStat> = {} as Record<SkillId, CumulativeSkillStat>;
  for (const sk of SKILL_ORDER) {
    map[sk] = { skill: sk, totalInBank: 0, answered: 0, correct: 0, pct: 0 };
  }
  for (const exam of allExams) {
    const attempt = attempts[exam.id];
    for (let i = 0; i < exam.items.length; i++) {
      const q = exam.items[i];
      const entry = map[q.skill];
      entry.totalInBank++;
      const chosen = attempt?.answers?.[i];
      if (chosen !== undefined) {
        entry.answered++;
        if (chosen === q.ans) entry.correct++;
      }
    }
  }
  for (const sk of SKILL_ORDER) {
    const entry = map[sk];
    entry.pct = entry.answered > 0 ? Math.round((entry.correct / entry.answered) * 100) : 0;
  }
  return SKILL_ORDER.map((sk) => map[sk]);
}

export function getWeakestSkill(stats: CumulativeSkillStat[]): CumulativeSkillStat | null {
  const answeredStats = stats.filter((s) => s.answered > 0);
  if (answeredStats.length === 0) return null;
  let weakest = answeredStats[0];
  for (const st of answeredStats) {
    if (st.pct < weakest.pct || (st.pct === weakest.pct && st.answered > weakest.answered)) {
      weakest = st;
    }
  }
  return weakest;
}

export function getQuestionKey(examId: string, index: number): string {
  return `${examId}:${index}`;
}

export function parseQuestionKey(key: string): { examId: string; index: number } | null {
  const colonIdx = key.lastIndexOf(':');
  if (colonIdx <= 0) return null;
  const examId = key.slice(0, colonIdx);
  const index = Number(key.slice(colonIdx + 1));
  if (!Number.isInteger(index) || index < 0) return null;
  return { examId, index };
}

export function collectQuestionsFromKeys(
  keys: string[],
  examsById: Record<string, ExamPaper>
): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  for (const k of keys) {
    const parsed = parseQuestionKey(k);
    if (!parsed) continue;
    const exam = examsById[parsed.examId];
    if (!exam) continue;
    const q = exam.items[parsed.index];
    if (!q || seen.has(q.id)) continue;
    seen.add(q.id);
    out.push(q);
  }
  return out;
}

export function createSeededRng(seedInput: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedInput.length; i++) {
    h ^= seedInput.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function selectDailyChallengeQuestions(
  allQuestions: Question[],
  dateIso: string,
  count: number = 10
): Question[] {
  if (allQuestions.length <= count) return [...allQuestions];
  const rng = createSeededRng(`tala-daily-${dateIso}`);
  const pool = [...allQuestions];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function selectMixedPracticeQuestions(
  allQuestions: Question[],
  count: number = 15,
  skillFilter?: SkillId,
  rngSeed: string = String(Date.now())
): Question[] {
  const base = skillFilter
    ? allQuestions.filter((q) => q.skill === skillFilter)
    : [...allQuestions];
  const rng = createSeededRng(rngSeed);
  const copy = [...base];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function createDefaultProgress(): UserProgress {
  return {
    studentName: 'تالا',
    xp: 0,
    streak: 1,
    lastActiveDay: getLocalIsoDate(),
    attempts: {},
    wrongKeys: [],
    vocabBoxes: {},
    memorizedPassages: [],
    essayDrafts: {},
    thoughtNotes: [],
    gamesPlayed: 0,
    gamesBestBlitz: 0,
    gamesBestSurvival: 0,
    theme: 'light',
    breakIntervalMin: 25,
    breakDurationSec: 45,
    breakSimpleBg: false,
    lastBackupXp: 0,
  };
}

export function shouldShowBackupReminder(
  progress: UserProgress,
  xpDeltaThreshold: number = 120
): boolean {
  const baseline = typeof progress.lastBackupXp === 'number' ? progress.lastBackupXp : 0;
  return progress.xp - baseline >= xpDeltaThreshold;
}

export function createBackupPayload(progress: UserProgress): string {
  const json = JSON.stringify(progress);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return 'TALA1:' + btoa(bin);
}

export function parseBackupPayload(raw: string): UserProgress {
  const trimmed = String(raw || '').replace(/\s+/g, '');
  if (!trimmed.startsWith('TALA1:')) {
    throw new Error('رمز النسخة الاحتياطية غير صالح (يجب أن يبدأ بـ TALA1:)');
  }
  const b64 = trimmed.slice(6);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as Partial<UserProgress>;
  if (!parsed || typeof parsed !== 'object' || typeof parsed.xp !== 'number') {
    throw new Error('تعذّر قراءة بيانات التقدّم من الرمز');
  }
  return {
    ...createDefaultProgress(),
    ...parsed,
    attempts: (parsed.attempts as Record<string, ExamAttemptRecord>) || {},
    wrongKeys: Array.isArray(parsed.wrongKeys) ? parsed.wrongKeys : [],
    vocabBoxes: (parsed.vocabBoxes as Record<string, TermBoxRecord>) || {},
    memorizedPassages: Array.isArray(parsed.memorizedPassages)
      ? parsed.memorizedPassages
      : [],
    essayDrafts: (parsed.essayDrafts as Record<string, string>) || {},
    thoughtNotes: Array.isArray(parsed.thoughtNotes) ? parsed.thoughtNotes : [],
  };
}

export function formatMinutesSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function updateStreakOnVisit(
  progress: UserProgress,
  todayIso: string = getLocalIsoDate()
): UserProgress {
  if (progress.lastActiveDay === todayIso) return progress;
  const last = new Date(progress.lastActiveDay + 'T00:00:00');
  const today = new Date(todayIso + 'T00:00:00');
  const diffDays = Math.round((today.getTime() - last.getTime()) / 86_400_000);
  const nextStreak = diffDays === 1 ? progress.streak + 1 : 1;
  return {
    ...progress,
    streak: nextStreak,
    lastActiveDay: todayIso,
  };
}

export function getEvaluationLabel(pct: number): {
  label: string;
  note: string;
  tone: 'ok' | 'brand' | 'warn';
} {
  if (pct >= 90) {
    return {
      label: 'أداء ممتاز ومتقن',
      note: 'ثبات رائع يا تالا! استمري على هذا التركيز مع مراجعة الدقائق التفصيلية.',
      tone: 'ok',
    };
  }
  if (pct >= 75) {
    return {
      label: 'جيد جداً — قريبة من العلامة الكاملة',
      note: 'الأساس قوي، وتركيزك على الأسئلة التي أخطأتِ بها سيرفع علامتك إلى 100٪.',
      tone: 'brand',
    };
  }
  if (pct >= 50) {
    return {
      label: 'بداية طيبة وتحتاج لتثبيت',
      note: 'راجعي شرح كل سؤال أخطأتِ فيه ثم أعيدي المحاولة عبر دفتر الأخطاء.',
      tone: 'warn',
    };
  }
  return {
    label: 'يحتاج مراجعة مركّزة',
    note: 'لا بأس أبداً! ابدئي بدليل الحل والخرائط الذهنية ثم عودي للتدريب خطوة بخطوة.',
    tone: 'warn',
  };
}
