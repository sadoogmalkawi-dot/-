export type SkillId =
  | 'quran'
  | 'hadith'
  | 'aqeedah'
  | 'fiqh'
  | 'seerah'
  | 'akhlaq';

export interface SkillMeta {
  id: SkillId;
  name: string;
  shortName: string;
  colorClass: string;
  bgClass: string;
  barClass: string;
  hex: string;
  description: string;
  method: string;
}

export interface Question {
  id: string;
  skill: SkillId;
  stem: string;
  sacredText?: string;
  opts: [string, string, string, string];
  ans: 0 | 1 | 2 | 3;
  why: string;
  elim: string;
  hint: string;
  tip?: string;
  sourceLabel?: string;
  unitId?: string;
}

export interface ExamPaper {
  id: string;
  title: string;
  subtitle: string;
  group: 'ministerial' | 'simulated' | 'unit';
  semester?: 1 | 2;
  yearLabel: string;
  paperCode?: string;
  durationMinutes: number;
  items: Question[];
}

export interface UnitLesson {
  num: number;
  title: string;
  keyFocus: string;
}

export interface Unit {
  id: string;
  semester: 1 | 2;
  unitNumber: number;
  title: string;
  quranBanner: string;
  subtitle: string;
  lessons: UnitLesson[];
  examId: string;
}

export interface TermItem {
  id: string;
  term: string;
  meaning: string;
  unitId: string;
  unitLabel: string;
  category: 'مفردات قرآنية' | 'مفردات حديثية' | 'مصطلحات شرعية' | 'أعلام ومواقع';
  memoryHook: string;
  example: string;
}

export interface MemPassage {
  id: string;
  title: string;
  surahOrHadith: string;
  unitId: string;
  kind: 'quran' | 'hadith';
  narrator?: string;
  text: string;
  keyTakeaways: string[];
}

export interface EssayPrompt {
  id: string;
  title: string;
  category: 'مسألة شرعية' | 'تعليل واستدلال' | 'تحليل نصوص';
  points: number;
  unitLabel: string;
  question: string;
  stepsHint: string[];
  criteria: string[];
  modelAnswer: string[];
}

export interface ComparisonTable {
  id: string;
  title: string;
  subtitle: string;
  headers: string[];
  rows: string[][];
}

export interface GoldenRule {
  id: string;
  title: string;
  rule: string;
  example: string;
}

export interface MindMapBranch {
  id: string;
  label: string;
  color: string;
  tip: string;
  leaves: {
    term: string;
    detail: string;
  }[];
}

export interface MindMapTopic {
  id: string;
  center: string;
  unitLabel: string;
  branches: MindMapBranch[];
}

export interface SpotEvidenceItem {
  id: string;
  prompt: string;
  tokens: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChronologyOrderItem {
  id: string;
  title: string;
  instruction: string;
  items: string[];
  explanation: string;
}

export interface MatchPairSet {
  id: string;
  title: string;
  pairs: { left: string; right: string }[];
}

export interface EssayOrderItem {
  id: string;
  title: string;
  steps: { text: string; role: string }[];
}

export interface EvidenceToTermItem {
  id: string;
  evidence: string;
  question: string;
  options: string[];
  ans: number;
  why: string;
}

export interface GameDatasets {
  spotEvidence: SpotEvidenceItem[];
  chronologyOrder: ChronologyOrderItem[];
  matchSets: MatchPairSet[];
  essayOrders: EssayOrderItem[];
  evidenceToTerm: EvidenceToTermItem[];
}

export interface ExamAttemptRecord {
  answers: Record<number, number>;
  submitted: boolean;
  score: number;
  total: number;
  lastUpdated: number;
}

export interface TermBoxRecord {
  box: 0 | 1 | 2 | 3 | 4 | 5;
  nextDueDay: number;
}

export interface UserProgress {
  studentName: string;
  xp: number;
  streak: number;
  lastActiveDay: string;
  attempts: Record<string, ExamAttemptRecord>;
  wrongKeys: string[];
  vocabBoxes: Record<string, TermBoxRecord>;
  memorizedPassages: string[];
  essayDrafts: Record<string, string>;
  thoughtNotes: string[];
  gamesPlayed: number;
  gamesBestBlitz: number;
  gamesBestSurvival: number;
  theme: 'light' | 'dark';
  breakIntervalMin: number;
  breakDurationSec: number;
  breakSimpleBg: boolean;
  lastBackupXp?: number;
  lastBackupAt?: string;
}

export type MainTab = 'tests' | 'games' | 'essays' | 'guide' | 'vocab';
export type QuizMode = 'practice' | 'exam';
