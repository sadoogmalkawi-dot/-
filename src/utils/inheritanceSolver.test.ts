import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEstateSettlement,
  gradeInheritanceAttempt,
  MIRATH_SOLVER_CASES,
  type MirathSubmission,
} from './inheritanceSolver';

test('computeEstateSettlement follows canonical order and caps will at one-third without consent', () => {
  const book = computeEstateSettlement({
    grossEstate: 30000,
    burialCost: 1000,
    debtAmount: 4000,
    requestedWill: 1000,
    heirsConsentOverThird: false,
  });
  assert.equal(book.afterBurial, 29000);
  assert.equal(book.afterDebt, 25000);
  assert.equal(book.wasWillCapped, false);
  assert.equal(book.effectiveWill, 1000);
  assert.equal(book.netEstate, 24000);

  const capped = computeEstateSettlement({
    grossEstate: 41000,
    burialCost: 2000,
    debtAmount: 3000,
    requestedWill: 15000,
    heirsConsentOverThird: false,
  });
  assert.equal(capped.afterDebt, 36000);
  assert.equal(capped.maxAllowedWill, 12000);
  assert.equal(capped.wasWillCapped, true);
  assert.equal(capped.effectiveWill, 12000);
  assert.equal(capped.netEstate, 24000);

  const consented = computeEstateSettlement({
    grossEstate: 41000,
    burialCost: 2000,
    debtAmount: 3000,
    requestedWill: 15000,
    heirsConsentOverThird: true,
  });
  assert.equal(consented.wasWillCapped, false);
  assert.equal(consented.effectiveWill, 15000);
  assert.equal(consented.netEstate, 21000);
});

test('all MIRATH_SOLVER_CASES have consistent heirloom sums equal to net estate', () => {
  assert.equal(MIRATH_SOLVER_CASES.length, 14);
  const ids = new Set<string>();
  for (const item of MIRATH_SOLVER_CASES) {
    assert.equal(ids.has(item.id), false, `Duplicate case id: ${item.id}`);
    ids.add(item.id);
    const settlement = computeEstateSettlement(item);
    const totalDistributed = item.heirs.reduce((sum, h) => sum + h.expectedAmount, 0);
    assert.equal(
      totalDistributed,
      settlement.netEstate,
      `Heir share sum mismatch for case ${item.id}`
    );
  }
});

test('gradeInheritanceAttempt grades perfect and partially wrong submissions including Arabic numerals', () => {
  const bookCase = MIRATH_SOLVER_CASES[0];
  const perfect: MirathSubmission = {
    afterDebtInput: '٢٥٠٠٠',
    effectiveWillInput: '1000',
    netEstateInput: '24000',
    heirRules: {
      daughter: '1/2',
      wife: '1/8',
      father: '1/6+باقي',
      brother: 'محجوب',
    },
    heirAmounts: {
      daughter: '12000',
      wife: '3000',
      father: '9000',
      brother: '0',
    },
  };
  const passResult = gradeInheritanceAttempt(bookCase, perfect);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.pct, 100);
  assert.equal(passResult.afterDebtOk, true);
  assert.equal(passResult.effectiveWillOk, true);
  assert.equal(passResult.netEstateOk, true);

  const partial: MirathSubmission = {
    afterDebtInput: '25000',
    effectiveWillInput: '1000',
    netEstateInput: '24000',
    heirRules: {
      daughter: '1/2',
      wife: '1/4', // mistake: should be 1/8 with descendant
      father: '1/6+باقي',
      brother: 'محجوب',
    },
    heirAmounts: {
      daughter: '12000',
      wife: '6000', // mistake
      father: '9000',
      brother: '0',
    },
  };
  const failResult = gradeInheritanceAttempt(bookCase, partial);
  assert.equal(failResult.passed, false);
  assert.equal(failResult.heirGrades.wife.ruleOk, false);
  assert.equal(failResult.heirGrades.wife.amountOk, false);
  assert.equal(failResult.heirGrades.daughter.ruleOk, true);
  assert.equal(failResult.correctChecks, 9);
  assert.equal(failResult.totalChecks, 11);

  const consentedCase = MIRATH_SOLVER_CASES.find((c) => c.id === 'mirath-will-consented')!;
  const consentedResult = gradeInheritanceAttempt(consentedCase, {
    afterDebtInput: '28000',
    effectiveWillInput: '12000',
    netEstateInput: '16000',
    heirRules: { husband: '1/4', daughter: '1/2', brother: 'عصبة' },
    heirAmounts: { husband: '4000', daughter: '8000', brother: '4000' },
  });
  assert.equal(consentedResult.passed, true);
  assert.equal(consentedResult.settlement.wasWillCapped, false);
});
