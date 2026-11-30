import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeArabicSearch, searchPlatformContent, type SearchCorpus } from './searchEngine';
import { UNITS } from '../data/units';
import { ALL_EXAMS } from '../data/examRegistry';
import { ESSAY_PROMPTS, MEM_PASSAGES } from '../data/essaysAndMemorization';
import { VOCAB_ITEMS } from '../data/vocab';
import {
  COMPARISON_TABLES,
  GOLDEN_RULES,
  MIND_MAPS,
  QURAN_DEBATE_ROWS,
} from '../data/guideAndMaps';

const CORPUS: SearchCorpus = {
  units: UNITS,
  exams: ALL_EXAMS,
  passages: MEM_PASSAGES,
  essays: ESSAY_PROMPTS,
  vocab: VOCAB_ITEMS,
  goldenRules: GOLDEN_RULES,
  tables: COMPARISON_TABLES,
  mindMaps: MIND_MAPS,
  debates: QURAN_DEBATE_ROWS,
};

test('normalizeArabicSearch normalizes diacritics, hamza, taa marbuta, and alef maqsura', () => {
  assert.equal(normalizeArabicSearch('الْعِدَّةُ وَالْوَصِيَّةُ'), 'العده والوصيه');
  assert.equal(normalizeArabicSearch('آل عِمْرَانَ'), 'ال عمران');
  assert.equal(normalizeArabicSearch('إبراهيم عَلَيْهِ'), 'ابراهيم عليه');
});

test('searchPlatformContent finds lessons, questions, memorization, and guide items regardless of diacritics or taa marbuta', () => {
  const inheritanceResults = searchPlatformContent('الميراث', CORPUS);
  assert.ok(inheritanceResults.length >= 4);
  const lessonHit = inheritanceResults.find((r) => r.category === 'lesson');
  assert.ok(lessonHit && lessonHit.target.kind === 'unit' && typeof lessonHit.target.lessonNum === 'number');
  assert.ok(inheritanceResults.some((r) => r.category === 'question'));
  assert.ok(
    inheritanceResults.some(
      (r) => r.target.kind === 'memorization' && r.target.subTab === 'mirath'
    )
  );

  const iddahWithHa = searchPlatformContent('عده الوفاه', CORPUS);
  assert.ok(iddahWithHa.length >= 1);

  const hadithThree = searchPlatformContent('الثلاثه رهط', CORPUS);
  assert.ok(hadithThree.some((r) => r.category === 'memorization' && r.target.kind === 'memorization'));
  assert.ok(hadithThree.some((r) => r.category === 'vocab'));

  const filterOnlyVocab = searchPlatformContent('رهط', CORPUS, 'vocab');
  assert.ok(filterOnlyVocab.length >= 1);
  assert.ok(filterOnlyVocab.every((r) => r.category === 'vocab'));
});

test('searchPlatformContent ignores queries shorter than 2 normalized characters', () => {
  assert.deepEqual(searchPlatformContent('ا', CORPUS), []);
  assert.deepEqual(searchPlatformContent('   ', CORPUS), []);
});
