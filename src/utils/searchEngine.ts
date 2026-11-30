import type {
  ComparisonTable,
  EssayPrompt,
  ExamPaper,
  GoldenRule,
  MemPassage,
  MindMapTopic,
  TermItem,
  Unit,
} from '../types/study';
import type { ProphetDebateRow } from '../data/guideAndMaps';
import { MIRATH_SOLVER_CASES } from './inheritanceSolver';

export type SearchCategory = 'lesson' | 'question' | 'memorization' | 'vocab' | 'guide';

export type SearchTarget =
  | { kind: 'unit'; unitId: string; lessonNum?: number }
  | { kind: 'question'; examId: string; questionIndex: number }
  | { kind: 'memorization'; subTab: 'mem' | 'essays' | 'mirath'; itemId: string }
  | { kind: 'vocab'; term: string }
  | { kind: 'guide'; subTab: 'rules' | 'tables' | 'maps' | 'debate' };

export interface SearchResultItem {
  id: string;
  category: SearchCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  snippet: string;
  score: number;
  target: SearchTarget;
}

export interface SearchCorpus {
  units: Unit[];
  exams: ExamPaper[];
  passages: MemPassage[];
  essays: EssayPrompt[];
  vocab: TermItem[];
  goldenRules: GoldenRule[];
  tables: ComparisonTable[];
  mindMaps: MindMapTopic[];
  debates: ProphetDebateRow[];
}

const SEARCH_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const SEARCH_PUNCT_REGEX = /[﴿﴾«».,،؛:؟?!()[\]{}\-_"'`]/g;

/**
 * Normalizes Arabic & Latin text for forgiving global search across lessons, exams, verses, and vocab.
 */
export function normalizeArabicSearch(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(SEARCH_DIACRITICS_REGEX, '')
    .replace(SEARCH_PUNCT_REGEX, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreMatch(titleNorm: string, bodyNorm: string, queryNorm: string, tokens: string[]): number {
  const combined = `${titleNorm} ${bodyNorm}`;
  for (const tok of tokens) {
    if (!combined.includes(tok)) return 0;
  }
  let score = 10;
  if (titleNorm === queryNorm) score += 100;
  else if (titleNorm.includes(queryNorm)) score += 60;
  else if (bodyNorm.includes(queryNorm)) score += 25;

  for (const tok of tokens) {
    if (titleNorm.includes(tok)) score += 15;
  }
  return score;
}

export function searchPlatformContent(
  query: string,
  corpus: SearchCorpus,
  categoryFilter: SearchCategory | 'all' = 'all',
  limit: number = 30
): SearchResultItem[] {
  const queryNorm = normalizeArabicSearch(query);
  if (queryNorm.length < 2) return [];
  const tokens = queryNorm.split(' ').filter((t) => t.length > 0);
  if (tokens.length === 0) return [];

  const results: SearchResultItem[] = [];

  // 1. Units & Lessons
  if (categoryFilter === 'all' || categoryFilter === 'lesson') {
    for (const unit of corpus.units) {
      for (const lesson of unit.lessons) {
        const titleNorm = normalizeArabicSearch(`${lesson.title} ${unit.title}`);
        const bodyNorm = normalizeArabicSearch(`${lesson.keyFocus} ${unit.subtitle} ${unit.quranBanner}`);
        const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
        if (score > 0) {
          results.push({
            id: `lesson-${unit.id}-${lesson.num}`,
            category: 'lesson',
            categoryLabel: 'درس كتاب',
            title: `الدرس ${lesson.num}: ${lesson.title}`,
            subtitle: `الفصل ${unit.semester === 1 ? 'الأول' : 'الثاني'} · ${unit.title}`,
            snippet: lesson.keyFocus,
            score: score + 5,
            target: { kind: 'unit', unitId: unit.id, lessonNum: lesson.num },
          });
        }
      }
    }
  }

  // 2. Memorization passages & essays
  if (categoryFilter === 'all' || categoryFilter === 'memorization') {
    for (const p of corpus.passages) {
      const titleNorm = normalizeArabicSearch(`${p.title} ${p.surahOrHadith} ${p.narrator || ''}`);
      const bodyNorm = normalizeArabicSearch(`${p.text} ${p.keyTakeaways.join(' ')}`);
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `mem-${p.id}`,
          category: 'memorization',
          categoryLabel: 'نص حفظ وتسميع',
          title: p.title,
          subtitle: p.surahOrHadith,
          snippet: p.text.slice(0, 110) + (p.text.length > 110 ? '...' : ''),
          score: score + 4,
          target: { kind: 'memorization', subTab: 'mem', itemId: p.id },
        });
      }
    }
    for (const e of corpus.essays) {
      const titleNorm = normalizeArabicSearch(`${e.title} ${e.category} ${e.unitLabel}`);
      const bodyNorm = normalizeArabicSearch(`${e.question} ${e.modelAnswer.join(' ')}`);
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `essay-${e.id}`,
          category: 'memorization',
          categoryLabel: 'سؤال مقالي / مسألة',
          title: e.title,
          subtitle: `${e.unitLabel} · ${e.points} علامات`,
          snippet: e.question.slice(0, 110) + (e.question.length > 110 ? '...' : ''),
          score: score + 3,
          target: { kind: 'memorization', subTab: 'essays', itemId: e.id },
        });
      }
    }
    for (const m of MIRATH_SOLVER_CASES) {
      const titleNorm = normalizeArabicSearch(`${m.title} ${m.sourceLabel} مدرّب الميراث`);
      const bodyNorm = normalizeArabicSearch(
        `${m.prompt} ${m.heirs.map((h) => `${h.heirName} ${h.reasoning}`).join(' ')}`
      );
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `mirath-${m.id}`,
          category: 'memorization',
          categoryLabel: 'مدرّب الميراث التفاعلي',
          title: m.title,
          subtitle: m.sourceLabel,
          snippet: m.prompt.slice(0, 110) + (m.prompt.length > 110 ? '...' : ''),
          score: score + 4,
          target: { kind: 'memorization', subTab: 'mirath', itemId: m.id },
        });
      }
    }
  }

  // 3. Questions across ministerial, simulated & unit exams
  if (categoryFilter === 'all' || categoryFilter === 'question') {
    for (const exam of corpus.exams) {
      exam.items.forEach((q, qIdx) => {
        const titleNorm = normalizeArabicSearch(`${q.stem} ${q.sourceLabel || exam.title}`);
        const bodyNorm = normalizeArabicSearch(
          `${q.sacredText || ''} ${q.opts.join(' ')} ${q.why} ${q.hint}`
        );
        const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
        if (score > 0) {
          results.push({
            id: `q-${exam.id}-${q.id}`,
            category: 'question',
            categoryLabel: exam.group === 'ministerial' ? 'سؤال وزاري' : exam.group === 'simulated' ? 'محاكاة 2026' : 'تدريب وحدة',
            title: q.stem,
            subtitle: `${exam.title} · سؤال ${qIdx + 1}`,
            snippet: `الصواب: ${q.opts[q.ans]} — ${q.why}`.slice(0, 120) + '...',
            score,
            target: { kind: 'question', examId: exam.id, questionIndex: qIdx },
          });
        }
      });
    }
  }

  // 4. Vocabulary bank
  if (categoryFilter === 'all' || categoryFilter === 'vocab') {
    for (const v of corpus.vocab) {
      const titleNorm = normalizeArabicSearch(`${v.term} ${v.meaning}`);
      const bodyNorm = normalizeArabicSearch(`${v.memoryHook} ${v.example} ${v.unitLabel}`);
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `vocab-${v.id}`,
          category: 'vocab',
          categoryLabel: 'مفردات ومفاهيم',
          title: `${v.term} — ${v.meaning}`,
          subtitle: `${v.unitLabel} · ${v.category}`,
          snippet: v.example,
          score: score + 2,
          target: { kind: 'vocab', term: v.term },
        });
      }
    }
  }

  // 5. Guide, comparison tables, mind maps & Quran debate lab
  if (categoryFilter === 'all' || categoryFilter === 'guide') {
    for (const r of corpus.goldenRules) {
      const titleNorm = normalizeArabicSearch(r.title);
      const bodyNorm = normalizeArabicSearch(`${r.rule} ${r.example}`);
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `rule-${r.id}`,
          category: 'guide',
          categoryLabel: 'مفتاح حلّ ذهبي',
          title: r.title,
          subtitle: 'دليل التوجيهي السريع',
          snippet: r.rule.slice(0, 115) + '...',
          score: score + 3,
          target: { kind: 'guide', subTab: 'rules' },
        });
      }
    }
    for (const t of corpus.tables) {
      const titleNorm = normalizeArabicSearch(`${t.title} ${t.subtitle}`);
      const bodyNorm = normalizeArabicSearch(t.rows.map((row) => row.join(' ')).join(' '));
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `table-${t.id}`,
          category: 'guide',
          categoryLabel: 'جدول مقارنة',
          title: t.title,
          subtitle: t.subtitle,
          snippet: t.rows[0]?.join(' · ') ?? '',
          score: score + 2,
          target: { kind: 'guide', subTab: 'tables' },
        });
      }
    }
    for (const m of corpus.mindMaps) {
      const titleNorm = normalizeArabicSearch(`${m.center} ${m.unitLabel}`);
      const bodyNorm = normalizeArabicSearch(
        m.branches.map((b) => `${b.label} ${b.leaves.map((l) => `${l.term} ${l.detail}`).join(' ')}`).join(' ')
      );
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `map-${m.id}`,
          category: 'guide',
          categoryLabel: 'خريطة ذهنية',
          title: m.center,
          subtitle: m.unitLabel,
          snippet: m.branches.map((b) => b.label).join(' · '),
          score: score + 2,
          target: { kind: 'guide', subTab: 'maps' },
        });
      }
    }
    for (const d of corpus.debates) {
      const titleNorm = normalizeArabicSearch(`${d.prophet} ${d.people} ${d.surahRef}`);
      const bodyNorm = normalizeArabicSearch(`${d.argument} ${d.quranicResponse} ${d.verseText} ${d.rhetoricNote}`);
      const score = scoreMatch(titleNorm, bodyNorm, queryNorm, tokens);
      if (score > 0) {
        results.push({
          id: `debate-${d.id}`,
          category: 'guide',
          categoryLabel: 'مختبر الحجاج والشواهد',
          title: `${d.prophet} مع ${d.people}`,
          subtitle: d.surahRef,
          snippet: d.rhetoricNote,
          score: score + 2,
          target: { kind: 'guide', subTab: 'debate' },
        });
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
