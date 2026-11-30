import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTermBox,
  calcCumulativeSkillStats,
  calcExamStats,
  calcSkillBreakdown,
  collectQuestionsFromKeys,
  createBackupPayload,
  createDefaultProgress,
  formatMinutesSeconds,
  getDueTerms,
  getEvaluationLabel,
  getLevelInfo,
  getWeakestSkill,
  parseBackupPayload,
  selectDailyChallengeQuestions,
  selectMixedPracticeQuestions,
  shouldShowBackupReminder,
  updateStreakOnVisit,
} from './studyEngine';
import { ALL_EXAMS, ALL_QUESTIONS, EXAMS_BY_ID, MINISTERIAL_EXAMS } from '../data/examRegistry';
import { UNITS, UNIT_EXAMS } from '../data/units';
import { VOCAB_ITEMS } from '../data/vocab';
import { ESSAY_PROMPTS, MEM_PASSAGES } from '../data/essaysAndMemorization';
import { SKILL_ORDER } from '../data/skills';

test('curriculum integrity: 4 ministerial exams (160 MCQs), 1 simulated (40 MCQs), 8 units (51 lessons, 64 MCQs)', () => {
  assert.equal(MINISTERIAL_EXAMS.length, 4);
  for (const paper of MINISTERIAL_EXAMS) {
    assert.equal(paper.items.length, 40, `Expected 40 items in ${paper.id}`);
  }
  assert.equal(EXAMS_BY_ID['exam-sim-2026'].items.length, 40);
  assert.equal(UNITS.length, 8);
  const totalLessons = UNITS.reduce((acc, u) => acc + u.lessons.length, 0);
  assert.equal(totalLessons, 51);
  assert.equal(UNIT_EXAMS.length, 8);
  assert.equal(ALL_QUESTIONS.length, 264);
});

test('all 264 questions have unique IDs, valid skills, 4 options, valid answer index, and full explanations', () => {
  const seenIds = new Set<string>();
  const validSkills = new Set(SKILL_ORDER);
  for (const exam of ALL_EXAMS) {
    for (const q of exam.items) {
      assert.equal(seenIds.has(q.id), false, `Duplicate question ID: ${q.id}`);
      seenIds.add(q.id);
      assert.equal(validSkills.has(q.skill), true, `Invalid skill ${q.skill} on ${q.id}`);
      assert.equal(q.opts.length, 4, `Question ${q.id} must have 4 options`);
      for (const opt of q.opts) {
        assert.ok(opt.trim().length > 0, `Empty option in ${q.id}`);
      }
      assert.ok(q.ans >= 0 && q.ans <= 3, `Invalid ans index in ${q.id}`);
      assert.ok(q.stem.trim().length > 5, `Empty stem in ${q.id}`);
      assert.ok(q.why.trim().length > 5, `Missing 'why' in ${q.id}`);
      assert.ok(q.elim.trim().length > 5, `Missing 'elim' in ${q.id}`);
      assert.ok(q.hint.trim().length > 5, `Missing 'hint' in ${q.id}`);
    }
  }
});

test('memorization passages, essays, and vocabulary bank are populated and valid', () => {
  assert.equal(MEM_PASSAGES.length, 10);
  assert.equal(MEM_PASSAGES.filter((p) => p.kind === 'quran').length, 6);
  assert.equal(MEM_PASSAGES.filter((p) => p.kind === 'hadith').length, 4);
  assert.equal(ESSAY_PROMPTS.length, 8);
  assert.ok(VOCAB_ITEMS.length >= 36);
});

test('level progression and XP percentage computation', () => {
  const l1 = getLevelInfo(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.progressPct, 0);

  const l2 = getLevelInfo(275);
  assert.equal(l2.level, 2);
  assert.equal(l2.progressPct, 50);

  const maxL = getLevelInfo(9999);
  assert.equal(maxL.level, 8);
  assert.equal(maxL.nextXp, null);
  assert.equal(maxL.progressPct, 100);
});

test('spaced repetition box advancement and due filtering', () => {
  const today = 20000;
  const r1 = advanceTermBox(undefined, true, today);
  assert.equal(r1.box, 1);
  assert.equal(r1.nextDueDay, today + 1);

  const r2 = advanceTermBox(r1, true, today);
  assert.equal(r2.box, 2);
  assert.equal(r2.nextDueDay, today + 2);

  const reset = advanceTermBox({ box: 4, nextDueDay: today }, false, today);
  assert.equal(reset.box, 1);
  assert.equal(reset.nextDueDay, today + 1);

  const sampleTerms = VOCAB_ITEMS.slice(0, 3);
  const due = getDueTerms(
    sampleTerms,
    {
      [sampleTerms[0].id]: { box: 2, nextDueDay: today + 2 },
      [sampleTerms[1].id]: { box: 1, nextDueDay: today },
    },
    today
  );
  assert.deepEqual(
    due.map((t) => t.id),
    [sampleTerms[1].id, sampleTerms[2].id]
  );
});

test('exam statistics, skill breakdown, and cumulative 6-domain analytics', () => {
  const sample = ALL_EXAMS[0].items.slice(0, 4);
  const answers: Record<number, number> = {
    0: sample[0].ans,
    1: (sample[1].ans + 1) % 4,
    2: sample[2].ans,
  };
  const stats = calcExamStats(sample, answers);
  assert.equal(stats.answered, 3);
  assert.equal(stats.correct, 2);
  assert.equal(stats.wrong, 1);
  assert.equal(stats.pct, 50);

  const breakdown = calcSkillBreakdown(sample, answers);
  const totalInBreakdown = SKILL_ORDER.reduce((s, k) => s + breakdown[k].total, 0);
  assert.equal(totalInBreakdown, 4);

  const simExam = EXAMS_BY_ID['exam-sim-2026'];
  const simAnswers: Record<number, number> = {};
  simExam.items.forEach((q, idx) => {
    simAnswers[idx] = q.skill === 'fiqh' ? (q.ans + 1) % 4 : q.ans;
  });
  const cumulative = calcCumulativeSkillStats(ALL_EXAMS, {
    'exam-sim-2026': {
      answers: simAnswers,
      submitted: true,
      score: 30,
      total: 40,
      lastUpdated: Date.now(),
    },
  });
  assert.equal(cumulative.length, 6);
  const totalBankSum = cumulative.reduce((s, c) => s + c.totalInBank, 0);
  assert.equal(totalBankSum, 264);
  const weakest = getWeakestSkill(cumulative);
  assert.equal(weakest?.skill, 'fiqh');
  assert.equal(weakest?.pct, 0);
});

test('daily challenge determinism, mixed filter, and wrong-keys collector', () => {
  const dayA = selectDailyChallengeQuestions(ALL_QUESTIONS, '2026-11-28', 10);
  const dayASecond = selectDailyChallengeQuestions(ALL_QUESTIONS, '2026-11-28', 10);
  const dayB = selectDailyChallengeQuestions(ALL_QUESTIONS, '2026-11-29', 10);
  assert.equal(dayA.length, 10);
  assert.deepEqual(
    dayA.map((q) => q.id),
    dayASecond.map((q) => q.id)
  );
  assert.notDeepEqual(
    dayA.map((q) => q.id),
    dayB.map((q) => q.id)
  );

  const fiqhOnly = selectMixedPracticeQuestions(ALL_QUESTIONS, 12, 'fiqh', 'seed-1');
  assert.equal(fiqhOnly.length, 12);
  assert.equal(fiqhOnly.every((q) => q.skill === 'fiqh'), true);

  const collected = collectQuestionsFromKeys(
    ['exam-2026-226:0', 'exam-2025-404:39', 'bad-key', 'exam-2026-226:0'],
    EXAMS_BY_ID
  );
  assert.equal(collected.length, 2);
  assert.equal(collected[0].id, 'm226-1');
  assert.equal(collected[1].id, 'm404-40');
});

test('backup payload round-trip and streak / timer formatting', () => {
  const base = createDefaultProgress();
  base.xp = 420;
  base.wrongKeys = ['exam-2026-226:2'];
  base.thoughtNotes = ['تذكّر الفرق بين العزيمة والرخصة'];
  const encoded = createBackupPayload(base);
  assert.ok(encoded.startsWith('TALA1:'));

  const decoded = parseBackupPayload(encoded);
  assert.equal(decoded.xp, 420);
  assert.deepEqual(decoded.wrongKeys, ['exam-2026-226:2']);
  assert.deepEqual(decoded.thoughtNotes, ['تذكّر الفرق بين العزيمة والرخصة']);

  assert.throws(() => parseBackupPayload('INVALID:123'));

  const nextDay = updateStreakOnVisit({ ...base, streak: 3, lastActiveDay: '2026-11-27' }, '2026-11-28');
  assert.equal(nextDay.streak, 4);

  const broken = updateStreakOnVisit({ ...base, streak: 5, lastActiveDay: '2026-11-25' }, '2026-11-28');
  assert.equal(broken.streak, 1);

  assert.equal(formatMinutesSeconds(75), '01:15');
  assert.equal(getEvaluationLabel(95).tone, 'ok');

  assert.equal(shouldShowBackupReminder(createDefaultProgress()), false);
  assert.equal(shouldShowBackupReminder({ ...createDefaultProgress(), xp: 119 }), false);
  assert.equal(shouldShowBackupReminder({ ...createDefaultProgress(), xp: 120 }), true);
  assert.equal(
    shouldShowBackupReminder({ ...createDefaultProgress(), xp: 200, lastBackupXp: 150 }),
    false
  );
});
