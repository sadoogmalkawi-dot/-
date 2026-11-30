import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gradeRecitationBlanks,
  isRecitationWordMatch,
  normalizeArabicForRecitation,
  splitRecitationToken,
} from './recitationEngine';

test('normalizeArabicForRecitation strips harakat, dagger alef, and alef hamza variants', () => {
  assert.equal(normalizeArabicForRecitation('الرَّحْمَٰنِ'), 'الرحمن');
  assert.equal(normalizeArabicForRecitation('أُولَٰئِكَ'), 'اولئك');
  assert.equal(normalizeArabicForRecitation('إِنَّ'), 'ان');
  assert.equal(normalizeArabicForRecitation('آيَاتِهِ'), 'اياته');
  assert.equal(normalizeArabicForRecitation('ثَلَاثًا:'), 'ثلاثا');
});

test('splitRecitationToken preserves trailing Arabic punctuation', () => {
  const parts = splitRecitationToken('وَيَسْخَطُ');
  assert.equal(parts.core, 'وَيَسْخَطُ');
  assert.equal(parts.trailing, '');

  const withColon = splitRecitationToken('ثَلَاثًا:');
  assert.equal(withColon.core, 'ثَلَاثًا');
  assert.equal(withColon.trailing, ':');
});

test('isRecitationWordMatch matches unvocalized student keyboard input against Quranic text', () => {
  assert.equal(isRecitationWordMatch('وَعِبَادُ', 'وعباد'), true);
  assert.equal(isRecitationWordMatch('الرَّحْمَٰنِ', 'الرحمن'), true);
  assert.equal(isRecitationWordMatch('السَّلَامُ', 'الحرام'), false);
  assert.equal(isRecitationWordMatch('الْمُفْلِسُ؟', 'المفلس'), true);
});

test('gradeRecitationBlanks computes exact counts, pct, and pass threshold', () => {
  const words = ['وَعِبَادُ', 'الرَّحْمَٰنِ', 'الَّذِينَ', 'يَمْشُونَ', 'هَوْنًا'];
  const hidden = new Set([1, 3, 4]);
  const summary = gradeRecitationBlanks(words, hidden, {
    1: 'الرحمن',
    3: 'يمشون',
    4: 'خطأ',
  });
  assert.equal(summary.totalBlanks, 3);
  assert.equal(summary.answeredCount, 3);
  assert.equal(summary.correctCount, 2);
  assert.equal(summary.pct, 67);
  assert.equal(summary.passed, false);
  assert.equal(summary.grades[1].isCorrect, true);
  assert.equal(summary.grades[4].isCorrect, false);

  const perfect = gradeRecitationBlanks(words, hidden, {
    1: 'الرحمن',
    3: 'يمشون',
    4: 'هونا',
  });
  assert.equal(perfect.pct, 100);
  assert.equal(perfect.passed, true);
});
