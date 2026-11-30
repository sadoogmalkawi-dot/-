export type ShareRuleCode =
  | '1/2'
  | '1/4'
  | '1/8'
  | '2/3'
  | '1/3'
  | '1/6'
  | '1/6+باقي'
  | 'عصبة'
  | 'عصبة بالغير'
  | 'محجوب';

export const SHARE_RULE_OPTIONS: { code: ShareRuleCode; label: string }[] = [
  { code: '1/2', label: 'النِّصف (1/2)' },
  { code: '1/4', label: 'الرُّبع (1/4)' },
  { code: '1/8', label: 'الثُّمن (1/8)' },
  { code: '2/3', label: 'الثُّلُثان (2/3)' },
  { code: '1/3', label: 'الثُّلث (1/3)' },
  { code: '1/6', label: 'السُّدس (1/6)' },
  { code: '1/6+باقي', label: 'السُّدس + الباقي تعصيباً' },
  { code: 'عصبة', label: 'الباقي تعصيباً' },
  { code: 'عصبة بالغير', label: 'عصبة بالغير (للذكر مثل حظ الأنثيين)' },
  { code: 'محجوب', label: 'محجوب (لا يرث)' },
];

export interface MirathHeirExpectation {
  id: string;
  heirName: string;
  expectedRule: ShareRuleCode;
  fractionNumerator: number;
  fractionDenominator: number;
  expectedAmount: number;
  reasoning: string;
}

export interface MirathCase {
  id: string;
  title: string;
  sourceLabel: string;
  prompt: string;
  grossEstate: number;
  burialCost: number;
  debtAmount: number;
  requestedWill: number;
  heirsConsentOverThird: boolean;
  heirs: MirathHeirExpectation[];
}

export interface EstateSettlementResult {
  afterBurial: number;
  afterDebt: number;
  maxAllowedWill: number;
  effectiveWill: number;
  wasWillCapped: boolean;
  netEstate: number;
}

export interface MirathSubmission {
  afterDebtInput: string;
  effectiveWillInput: string;
  netEstateInput: string;
  heirRules: Record<string, ShareRuleCode | ''>;
  heirAmounts: Record<string, string>;
}

export interface MirathHeirGrade {
  heirId: string;
  ruleOk: boolean;
  amountOk: boolean;
  expectedRule: ShareRuleCode;
  expectedAmount: number;
  reasoning: string;
}

export interface MirathGradeSummary {
  settlement: EstateSettlementResult;
  afterDebtOk: boolean;
  effectiveWillOk: boolean;
  netEstateOk: boolean;
  heirGrades: Record<string, MirathHeirGrade>;
  correctChecks: number;
  totalChecks: number;
  pct: number;
  passed: boolean;
}

/**
 * Computes estate settlement steps in strict canonical Islamic order:
 * 1) Burial expenses -> 2) Debts -> 3) Valid will (capped at 1/3 unless heirs consent) -> 4) Net estate.
 */
export function computeEstateSettlement(params: {
  grossEstate: number;
  burialCost: number;
  debtAmount: number;
  requestedWill: number;
  heirsConsentOverThird?: boolean;
}): EstateSettlementResult {
  const afterBurial = Math.max(0, params.grossEstate - params.burialCost);
  const afterDebt = Math.max(0, afterBurial - params.debtAmount);
  const maxAllowedWill = Math.floor((afterDebt / 3) * 100) / 100;
  const requested = Math.max(0, params.requestedWill);
  const needsCap = !params.heirsConsentOverThird && requested > maxAllowedWill;
  const effectiveWill = needsCap ? maxAllowedWill : Math.min(afterDebt, requested);
  const netEstate = Math.max(0, afterDebt - effectiveWill);

  return {
    afterBurial,
    afterDebt,
    maxAllowedWill,
    effectiveWill,
    wasWillCapped: needsCap,
    netEstate,
  };
}

function parseDinarInput(raw: string | undefined): number | null {
  if (!raw) return null;
  // Convert Arabic-Indic numerals if entered by user and strip commas/spaces
  const normalized = raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,،\s]/g, '')
    .trim();
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function approxEqualDinars(actual: number | null, expected: number, tolerance = 1): boolean {
  if (actual === null) return false;
  return Math.abs(actual - expected) <= tolerance;
}

export function gradeInheritanceAttempt(
  caseItem: MirathCase,
  submission: MirathSubmission
): MirathGradeSummary {
  const settlement = computeEstateSettlement({
    grossEstate: caseItem.grossEstate,
    burialCost: caseItem.burialCost,
    debtAmount: caseItem.debtAmount,
    requestedWill: caseItem.requestedWill,
    heirsConsentOverThird: caseItem.heirsConsentOverThird,
  });

  const afterDebtOk = approxEqualDinars(
    parseDinarInput(submission.afterDebtInput),
    settlement.afterDebt
  );
  const effectiveWillOk = approxEqualDinars(
    parseDinarInput(submission.effectiveWillInput),
    settlement.effectiveWill
  );
  const netEstateOk = approxEqualDinars(
    parseDinarInput(submission.netEstateInput),
    settlement.netEstate
  );

  let correctChecks =
    (afterDebtOk ? 1 : 0) + (effectiveWillOk ? 1 : 0) + (netEstateOk ? 1 : 0);
  let totalChecks = 3;

  const heirGrades: Record<string, MirathHeirGrade> = {};
  for (const heir of caseItem.heirs) {
    const chosenRule = submission.heirRules[heir.id] ?? '';
    const ruleOk = chosenRule === heir.expectedRule;
    const parsedAmount = parseDinarInput(submission.heirAmounts[heir.id]);
    const amountOk = approxEqualDinars(parsedAmount, heir.expectedAmount);

    totalChecks += 2;
    if (ruleOk) correctChecks++;
    if (amountOk) correctChecks++;

    heirGrades[heir.id] = {
      heirId: heir.id,
      ruleOk,
      amountOk,
      expectedRule: heir.expectedRule,
      expectedAmount: heir.expectedAmount,
      reasoning: heir.reasoning,
    };
  }

  const pct = totalChecks > 0 ? Math.round((correctChecks / totalChecks) * 100) : 0;

  return {
    settlement,
    afterDebtOk,
    effectiveWillOk,
    netEstateOk,
    heirGrades,
    correctChecks,
    totalChecks,
    pct,
    passed: correctChecks === totalChecks,
  };
}

export const MIRATH_SOLVER_CASES: MirathCase[] = [
  {
    id: 'mirath-book-main',
    title: 'مسألة الكتاب المعتمدة: البنت مع الزوجة والأب والأخ',
    sourceLabel: 'الكتاب المقرّر ص 122–123',
    prompt:
      'تُوفّي رجل وترك تركةً مقدارها (30,000) دينار، وبلغت تكاليف تجهيزه ودفنه (1,000) دينار، وعليه دَين مقداره (4,000) دينار، وأوصى لجمعية خيرية بـ (1,000) دينار، وترك: بنتاً واحدةً، وزوجةً، وأباً، وأخاً شقيقاً.',
    grossEstate: 30000,
    burialCost: 1000,
    debtAmount: 4000,
    requestedWill: 1000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'daughter',
        heirName: 'البنت الواحدة',
        expectedRule: '1/2',
        fractionNumerator: 1,
        fractionDenominator: 2,
        expectedAmount: 12000,
        reasoning: 'ترث البنت الواحدة النِّصف (1/2) فرضاً لانفرادها وعدم وجود ابن يُعصِّبها.',
      },
      {
        id: 'wife',
        heirName: 'الزوجة',
        expectedRule: '1/8',
        fractionNumerator: 1,
        fractionDenominator: 8,
        expectedAmount: 3000,
        reasoning: 'ترث الزوجة الثُّمن (1/8) فرضاً لوجود الفرع الوارث (البنت).',
      },
      {
        id: 'father',
        heirName: 'الأب',
        expectedRule: '1/6+باقي',
        fractionNumerator: 3,
        fractionDenominator: 8,
        expectedAmount: 9000,
        reasoning:
          'مع الفرع الوارث المؤنث (البنت فقط)، يأخذ الأب السُّدس (4,000) فرضاً + الباقي تعصيباً (5,000) = 9,000 دينار.',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'الأخ الشقيق محجوبٌ بالأب اتفاقاً ولا يرث شيئاً.',
      },
    ],
  },
  {
    id: 'mirath-will-cap',
    title: 'مسألة تجاوز الوصية للثلث مع الابن والأب',
    sourceLabel: 'تدريب وزاري متقدّم',
    prompt:
      'تُوفّي رجل وترك (41,000) دينار، وتكاليف التجهيز (2,000) دينار، وعليه دَين (3,000) دينار، وأوصى لبناء بئر بـ (15,000) دينار ولم يُجز الورثة الزيادة على الثلث، وترك: زوجةً، وأباً، وابناً، وأخاً لأم.',
    grossEstate: 41000,
    burialCost: 2000,
    debtAmount: 3000,
    requestedWill: 15000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'wife',
        heirName: 'الزوجة',
        expectedRule: '1/8',
        fractionNumerator: 1,
        fractionDenominator: 8,
        expectedAmount: 3000,
        reasoning: 'ترث الزوجة الثُّمن (1/8) لوجود الفرع الوارث (الابن).',
      },
      {
        id: 'father',
        heirName: 'الأب',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 4000,
        reasoning: 'لوجود الفرع الوارث الذَّكَر (الابن)، يرث الأب السُّدس (1/6) فرضاً فقط.',
      },
      {
        id: 'son',
        heirName: 'الابن',
        expectedRule: 'عصبة',
        fractionNumerator: 17,
        fractionDenominator: 24,
        expectedAmount: 17000,
        reasoning: 'الابن عاصبٌ بالنفس يأخذ الباقي بعد أصحاب الفروض (24,000 − 3,000 − 4,000 = 17,000).',
      },
      {
        id: 'maternal-brother',
        heirName: 'الأخ لأم',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'الأخ لأم محجوبٌ بالفرع الوارث (الابن) وبالأصل الذكر (الأب).',
      },
    ],
  },
  {
    id: 'mirath-husband-son',
    title: 'مسألة الزوج والأم والابن (فروض مع عاصب)',
    sourceLabel: 'تدريب تطبيقي ص 121',
    prompt:
      'تُوفّيت امرأة عن تركة مقدارها (26,500) دينار، وتكاليف تجهيزها (1,000) دينار، وعليها دَين (1,500) دينار، ولم تُوصِ بشيء، وتركت: زوجاً، وأمّاً، وابناً واحداً.',
    grossEstate: 26500,
    burialCost: 1000,
    debtAmount: 1500,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'husband',
        heirName: 'الزوج',
        expectedRule: '1/4',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 6000,
        reasoning: 'يرث الزوج الرُّبع (1/4) لوجود الفرع الوارث (الابن).',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 4000,
        reasoning: 'ترث الأم السُّدس (1/6) لوجود الفرع الوارث (الابن).',
      },
      {
        id: 'son',
        heirName: 'الابن',
        expectedRule: 'عصبة',
        fractionNumerator: 7,
        fractionDenominator: 12,
        expectedAmount: 14000,
        reasoning: 'يأخذ الابن الباقي تعصيباً بعد الزوج والأم (24,000 − 6,000 − 4,000 = 14,000).',
      },
    ],
  },
  {
    id: 'mirath-no-children',
    title: 'مسألة عدم وجود فرع وارث (زوجة وأم وعم شقيق)',
    sourceLabel: 'تطبيق على أنصبة الفروض',
    prompt:
      'تُوفّي رجل وليس له أولاد، وترك (15,000) دينار، وتكاليف التجهيز (1,000) دينار، والدَّين (2,000) دينار، ولا توجد وصية، وترك: زوجةً، وأمّاً، وعمّاً شقيقاً.',
    grossEstate: 15000,
    burialCost: 1000,
    debtAmount: 2000,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'wife',
        heirName: 'الزوجة',
        expectedRule: '1/4',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 3000,
        reasoning: 'ترث الزوجة الرُّبع (1/4) لعدم وجود فرع وارث للزوج المتوفّى.',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/3',
        fractionNumerator: 1,
        fractionDenominator: 3,
        expectedAmount: 4000,
        reasoning: 'ترث الأم الثُّلث (1/3) لعدم وجود فرع وارث ولا عدد من الإخوة.',
      },
      {
        id: 'uncle',
        heirName: 'العمّ الشقيق',
        expectedRule: 'عصبة',
        fractionNumerator: 5,
        fractionDenominator: 12,
        expectedAmount: 5000,
        reasoning: 'العم الشقيق أقرب عاصبٍ ذكر فيأخذ الباقي تعصيباً (12,000 − 3,000 − 4,000 = 5,000).',
      },
    ],
  },
  {
    id: 'mirath-two-daughters',
    title: 'مسألة تعدد البنات مع الزوجة والأم والأخ الشقيق',
    sourceLabel: 'مسألة شاملة لتعدد الورثة',
    prompt:
      'تُوفّي رجل وترك (53,000) دينار، وتكاليف تجهيزه (1,500) دينار، وعليه دَين (3,500) دينار، ولم يُوصِ، وترك: بنتين، وزوجةً، وأمّاً، وأخاً شقيقاً.',
    grossEstate: 53000,
    burialCost: 1500,
    debtAmount: 3500,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'daughters',
        heirName: 'البنتان (نصيبهما معاً)',
        expectedRule: '2/3',
        fractionNumerator: 2,
        fractionDenominator: 3,
        expectedAmount: 32000,
        reasoning: 'ترث البنتان الثُّلُثين (2/3) لكونهما اثنتين فأكثر وعدم وجود ابن يُعصّبهما (لكل بنت 16,000).',
      },
      {
        id: 'wife',
        heirName: 'الزوجة',
        expectedRule: '1/8',
        fractionNumerator: 1,
        fractionDenominator: 8,
        expectedAmount: 6000,
        reasoning: 'ترث الزوجة الثُّمن (1/8) لوجود الفرع الوارث (البنتين).',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 8000,
        reasoning: 'ترث الأم السُّدس (1/6) لوجود الفرع الوارث.',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'عصبة',
        fractionNumerator: 1,
        fractionDenominator: 24,
        expectedAmount: 2000,
        reasoning:
          'لعدم وجود الأب أو الابن، يرث الأخ الشقيق الباقي تعصيباً (48,000 − 32,000 − 6,000 − 8,000 = 2,000).',
      },
    ],
  },
  {
    id: 'mirath-will-consented',
    title: 'مسألة الوصية الزائدة على الثلث بإجازة الورثة',
    sourceLabel: 'أحكام الوصية والميراث',
    prompt:
      'تُوفّيت امرأة وتركت (30,000) دينار، وبلغت تكاليف تجهيزها (1,000) دينار، وعليها دَين (1,000) دينار، وأوصت لجمعية خيرية بـ (12,000) دينار وأجاز الورثةُ البالغون الزيادة على الثلث، وتركت: زوجاً، وبنتاً واحدةً، وأخاً شقيقاً.',
    grossEstate: 30000,
    burialCost: 1000,
    debtAmount: 1000,
    requestedWill: 12000,
    heirsConsentOverThird: true,
    heirs: [
      {
        id: 'husband',
        heirName: 'الزوج',
        expectedRule: '1/4',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 4000,
        reasoning: 'يرث الزوج الرُّبع (1/4) من صافي التركة (16,000) لوجود الفرع الوارث (البنت).',
      },
      {
        id: 'daughter',
        heirName: 'البنت الواحدة',
        expectedRule: '1/2',
        fractionNumerator: 1,
        fractionDenominator: 2,
        expectedAmount: 8000,
        reasoning: 'ترث البنت الواحدة النِّصف (1/2) لانفرادها وعدم وجود من يعصّبها.',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'عصبة',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 4000,
        reasoning: 'تنفذ الوصية كاملة (12,000) بإجازة الورثة، ثم يأخذ الأخ الشقيق الباقي تعصيباً = 4,000 دينار.',
      },
    ],
  },
  {
    id: 'mirath-grandfather-blocked',
    title: 'مسألة حجب الجد بالأب (الأصول والفرع)',
    sourceLabel: 'قواعد الحجب الشرعي',
    prompt:
      'تُوفّي رجل وترك (22,000) دينار، وتكاليف التجهيز (1,000) دينار، وعليه دَين (3,000) دينار، ولا توجد وصية، وترك: أماً، وأباً، وجداً لأب، وابناً واحداً.',
    grossEstate: 22000,
    burialCost: 1000,
    debtAmount: 3000,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 3000,
        reasoning: 'ترث الأم السُّدس (1/6) لوجود الفرع الوارث (الابن).',
      },
      {
        id: 'father',
        heirName: 'الأب',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 3000,
        reasoning: 'يرث الأب السُّدس (1/6) فرضاً فقط لوجود الفرع الوارث الذَّكَر (الابن).',
      },
      {
        id: 'grandfather',
        heirName: 'الجد لأب',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'الجد الصحيح محجوبٌ بالأب اتفاقاً لأن الأقرب من الأصول يحجب الأبعد.',
      },
      {
        id: 'son',
        heirName: 'الابن',
        expectedRule: 'عصبة',
        fractionNumerator: 2,
        fractionDenominator: 3,
        expectedAmount: 12000,
        reasoning: 'الابن عاصب بالنفس يأخذ الباقي (18,000 − 3,000 − 3,000 = 12,000).',
      },
    ],
  },
  {
    id: 'mirath-mother-siblings',
    title: 'مسألة تعدد الإخوة وتأثيرهم على فرض الأم',
    sourceLabel: 'أنصبة الأم والحجب',
    prompt:
      'تُوفّيت امرأة وليس لها أولاد ولا أب، وتركت (27,000) دينار، وتكاليف التجهيز (1,000) دينار، وعليها دَين (2,000) دينار، ولا توجد وصية، وتركت: زوجاً، وأماً، وأخوين شقيقين، وعماً شقيقاً.',
    grossEstate: 27000,
    burialCost: 1000,
    debtAmount: 2000,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'husband',
        heirName: 'الزوج',
        expectedRule: '1/2',
        fractionNumerator: 1,
        fractionDenominator: 2,
        expectedAmount: 12000,
        reasoning: 'يرث الزوج النِّصف (1/2) لعدم وجود فرع وارث للزوجة المتوفّاة.',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 4000,
        reasoning: 'يقلّ نصيب الأم من الثلث إلى السُّدس (1/6) لوجود عددٍ من الإخوة (اثنان فأكثر).',
      },
      {
        id: 'brothers',
        heirName: 'الأخوان الشقيقان (معاً)',
        expectedRule: 'عصبة',
        fractionNumerator: 1,
        fractionDenominator: 3,
        expectedAmount: 8000,
        reasoning: 'يرث الأخوان الشقيقان الباقي تعصيباً بالتساوي (24,000 − 12,000 − 4,000 = 8,000، لكل أخ 4,000).',
      },
      {
        id: 'uncle',
        heirName: 'العم الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'العم الشقيق محجوب بالأخوين الشقيقين لأنهما أقرب جهةً في العصبات.',
      },
    ],
  },
  {
    id: 'mirath-husband-daughter-uncle',
    title: 'مسألة البنت والزوج مع العم وابن العم',
    sourceLabel: 'تدريب عصبات الحواشي',
    prompt:
      'تُوفّيت امرأة عن (35,000) دينار، وبلغ التجهيز (1,500) دينار، والدَّين (3,500) دينار، وأوصت لدار أيتام بـ (6,000) دينار، وتركت: زوجاً، وبنتاً واحدةً، وعماً شقيقاً، وابن عم شقيق.',
    grossEstate: 35000,
    burialCost: 1500,
    debtAmount: 3500,
    requestedWill: 6000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'husband',
        heirName: 'الزوج',
        expectedRule: '1/4',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 6000,
        reasoning: 'يرث الزوج الرُّبع (1/4) لوجود الفرع الوارث (البنت) بعد إنفاذ الوصية (6,000 ≤ الثلث 10,000).',
      },
      {
        id: 'daughter',
        heirName: 'البنت الواحدة',
        expectedRule: '1/2',
        fractionNumerator: 1,
        fractionDenominator: 2,
        expectedAmount: 12000,
        reasoning: 'ترث البنت الواحدة النِّصف (1/2) لانفرادها وعدم وجود ابن.',
      },
      {
        id: 'uncle',
        heirName: 'العم الشقيق',
        expectedRule: 'عصبة',
        fractionNumerator: 1,
        fractionDenominator: 4,
        expectedAmount: 6000,
        reasoning: 'يرث العم الشقيق الباقي تعصيباً (24,000 − 6,000 − 12,000 = 6,000).',
      },
      {
        id: 'cousin',
        heirName: 'ابن العم الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'ابن العم الشقيق محجوب بالعم الشقيق لأنه أقرب درجة.',
      },
    ],
  },
  {
    id: 'mirath-son-daughter-taasib',
    title: 'مسألة التعصيب بالغير (الابن والبنت للذكر مثل حظ الأنثيين)',
    sourceLabel: 'التعصيب مع الزوجة والأم',
    prompt:
      'تُوفّي رجل وترك (76,000) دينار، وتكاليف تجهيزه (1,500) دينار، وعليه دَين (2,500) دينار، ولم يُوصِ، وترك: زوجةً، وأماً، وابناً، وبنتاً واحدةً.',
    grossEstate: 76000,
    burialCost: 1500,
    debtAmount: 2500,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'wife',
        heirName: 'الزوجة',
        expectedRule: '1/8',
        fractionNumerator: 1,
        fractionDenominator: 8,
        expectedAmount: 9000,
        reasoning: 'ترث الزوجة الثُّمن (1/8) لوجود الفرع الوارث (الابن والبنت).',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/6',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 12000,
        reasoning: 'ترث الأم السُّدس (1/6) لوجود الفرع الوارث.',
      },
      {
        id: 'son',
        heirName: 'الابن',
        expectedRule: 'عصبة بالغير',
        fractionNumerator: 17,
        fractionDenominator: 36,
        expectedAmount: 34000,
        reasoning: 'يتقاسم الابن والبنت الباقي (51,000) تعصيباً للذكر مثل حظ الأنثيين (3 أسهم: للابن سهمان = 34,000).',
      },
      {
        id: 'daughter',
        heirName: 'البنت',
        expectedRule: 'عصبة بالغير',
        fractionNumerator: 17,
        fractionDenominator: 72,
        expectedAmount: 17000,
        reasoning: 'يعصّبها أخوها الابن فترث سهماً واحداً من أصل 3 أسهم في الباقي (51,000 ÷ 3 = 17,000).',
      },
    ],
  },
  {
    id: 'mirath-husband-mother-no-branch',
    title: 'مسألة النصف للزوج والثلث للأم مع الأخ الشقيق',
    sourceLabel: 'تدريب تصفية ووصية ضمن الثلث',
    prompt:
      'تُوفّيت امرأة وليس لها أولاد، وتركت (34,000) دينار، وتكاليف التجهيز (1,000) دينار، والدَّين (3,000) دينار، وأوصت بـ (6,000) دينار لمستشفى خيري، وتركت: زوجاً، وأماً، وأخاً شقيقاً.',
    grossEstate: 34000,
    burialCost: 1000,
    debtAmount: 3000,
    requestedWill: 6000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'husband',
        heirName: 'الزوج',
        expectedRule: '1/2',
        fractionNumerator: 1,
        fractionDenominator: 2,
        expectedAmount: 12000,
        reasoning: 'يرث الزوج النِّصف (1/2) من صافي التركة (24,000) لعدم وجود فرع وارث.',
      },
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/3',
        fractionNumerator: 1,
        fractionDenominator: 3,
        expectedAmount: 8000,
        reasoning: 'ترث الأم الثُّلث (1/3) لعدم وجود فرع وارث ولا عددٍ من الإخوة (أخ واحد لا يحجبها عن الثلث).',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'عصبة',
        fractionNumerator: 1,
        fractionDenominator: 6,
        expectedAmount: 4000,
        reasoning: 'يرث الأخ الشقيق الباقي تعصيباً (24,000 − 12,000 − 8,000 = 4,000).',
      },
    ],
  },
  {
    id: 'mirath-daughters-father-cap',
    title: 'مسألة تعدد البنات مع الأب وردّ الوصية للثلث',
    sourceLabel: 'مسألة مركّبة (ثلث + سدس+باقي)',
    prompt:
      'تُوفّي رجل وترك (40,000) دينار، وتكاليف تجهيزه (1,000) دينار، وعليه دَين (3,000) دينار، وأوصى لوقف تعليمي بـ (15,000) دينار ولم يُجز الورثة الزيادة، وترك: ثلاث بنات، وأباً، وعماً شقيقاً.',
    grossEstate: 40000,
    burialCost: 1000,
    debtAmount: 3000,
    requestedWill: 15000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'daughters',
        heirName: 'البنات الثلاث (نصيبهن معاً)',
        expectedRule: '2/3',
        fractionNumerator: 2,
        fractionDenominator: 3,
        expectedAmount: 16000,
        reasoning: 'ترث البنات الثلاث الثُّلُثين (2/3) لكونهن اثنتين فأكثر وعدم وجود ابن، من الصافي 24,000 بعد رد الوصية إلى 12,000.',
      },
      {
        id: 'father',
        heirName: 'الأب',
        expectedRule: '1/6+باقي',
        fractionNumerator: 1,
        fractionDenominator: 3,
        expectedAmount: 8000,
        reasoning: 'مع الفرع الوارث المؤنث، يأخذ الأب السُّدس (4,000) فرضاً + الباقي تعصيباً (4,000) = 8,000 دينار.',
      },
      {
        id: 'uncle',
        heirName: 'العم الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'العم الشقيق محجوب بالأب ولا يرث شيئاً.',
      },
    ],
  },
  {
    id: 'mirath-two-wives-son',
    title: 'مسألة اشتراك الزوجتين في الثُّمن مع الابن والأخ الشقيق',
    sourceLabel: 'أحكام تعدد الزوجات في الفروض',
    prompt:
      'تُوفّي رجل وترك (30,000) دينار، وتكاليف التجهيز (2,000) دينار، وعليه دَين (4,000) دينار، ولم يُوصِ، وترك: زوجتين، وابناً واحداً، وأخاً شقيقاً.',
    grossEstate: 30000,
    burialCost: 2000,
    debtAmount: 4000,
    requestedWill: 0,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'wives',
        heirName: 'الزوجتان (نصيبهما معاً)',
        expectedRule: '1/8',
        fractionNumerator: 1,
        fractionDenominator: 8,
        expectedAmount: 3000,
        reasoning: 'تشترك الزوجتان في فرض الثُّمن (1/8) بالتساوي لوجود الابن (3,000 دينار، لكل زوجة 1,500).',
      },
      {
        id: 'son',
        heirName: 'الابن',
        expectedRule: 'عصبة',
        fractionNumerator: 7,
        fractionDenominator: 8,
        expectedAmount: 21000,
        reasoning: 'الابن عاصب بالنفس يأخذ الباقي بعد الزوجتين (24,000 − 3,000 = 21,000).',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'الأخ الشقيق محجوبٌ بالفرع الوارث الذَّكَر (الابن).',
      },
    ],
  },
  {
    id: 'mirath-mother-father-asaba',
    title: 'مسألة الأم والأب دون أولاد (الثلث والتعصيب)',
    sourceLabel: 'ميراث الأصول دون فرع وارث',
    prompt:
      'تُوفّي شاب أعزب وترك (21,000) دينار، وتكاليف تجهيزه (1,000) دينار، وعليه دَين (2,000) دينار، وأوصى بـ (3,000) دينار لصدقة جارية، وترك: أماً، وأباً، وأخاً شقيقاً.',
    grossEstate: 21000,
    burialCost: 1000,
    debtAmount: 2000,
    requestedWill: 3000,
    heirsConsentOverThird: false,
    heirs: [
      {
        id: 'mother',
        heirName: 'الأم',
        expectedRule: '1/3',
        fractionNumerator: 1,
        fractionDenominator: 3,
        expectedAmount: 5000,
        reasoning: 'ترث الأم الثُّلث (1/3) من صافي التركة (15,000) لعدم وجود فرع وارث ولا عددٍ من الإخوة.',
      },
      {
        id: 'father',
        heirName: 'الأب',
        expectedRule: 'عصبة',
        fractionNumerator: 2,
        fractionDenominator: 3,
        expectedAmount: 10000,
        reasoning: 'لعدم وجود فرع وارث، يرث الأب بالتعصيب المحض فيأخذ الباقي (15,000 − 5,000 = 10,000).',
      },
      {
        id: 'brother',
        heirName: 'الأخ الشقيق',
        expectedRule: 'محجوب',
        fractionNumerator: 0,
        fractionDenominator: 1,
        expectedAmount: 0,
        reasoning: 'الأخ الشقيق محجوب بالأب اتفاقاً.',
      },
    ],
  },
];
