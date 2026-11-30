import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  gradeInheritanceAttempt,
  MIRATH_SOLVER_CASES,
  SHARE_RULE_OPTIONS,
  type MirathGradeSummary,
  type ShareRuleCode,
} from '../utils/inheritanceSolver';

interface InheritanceTrainerProps {
  solvedCaseIds: string[];
  onMarkCaseSolved: (caseId: string) => void;
  focusCaseId?: string | null;
}

export const InheritanceTrainer: React.FC<InheritanceTrainerProps> = ({
  solvedCaseIds,
  onMarkCaseSolved,
  focusCaseId,
}) => {
  const [selectedId, setSelectedId] = useState(MIRATH_SOLVER_CASES[0].id);
  const [afterDebtInput, setAfterDebtInput] = useState('');
  const [effectiveWillInput, setEffectiveWillInput] = useState('');
  const [netEstateInput, setNetEstateInput] = useState('');
  const [heirRules, setHeirRules] = useState<Record<string, ShareRuleCode | ''>>({});
  const [heirAmounts, setHeirAmounts] = useState<Record<string, string>>({});
  const [gradeSummary, setGradeSummary] = useState<MirathGradeSummary | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [caseFilter, setCaseFilter] = useState<'all' | 'todo' | 'done'>('all');

  const resetInputs = () => {
    setAfterDebtInput('');
    setEffectiveWillInput('');
    setNetEstateInput('');
    setHeirRules({});
    setHeirAmounts({});
    setGradeSummary(null);
    setShowHint(false);
  };

  useEffect(() => {
    if (!focusCaseId) return;
    if (MIRATH_SOLVER_CASES.some((c) => c.id === focusCaseId)) {
      setSelectedId(focusCaseId);
      setCaseFilter('all');
      resetInputs();
    }
  }, [focusCaseId]);

  const activeCase = useMemo(
    () => MIRATH_SOLVER_CASES.find((c) => c.id === selectedId) ?? MIRATH_SOLVER_CASES[0],
    [selectedId]
  );

  const visibleCases = useMemo(() => {
    return MIRATH_SOLVER_CASES.filter((c) => {
      const done = solvedCaseIds.includes(c.id);
      if (caseFilter === 'todo') return !done;
      if (caseFilter === 'done') return done;
      return true;
    });
  }, [caseFilter, solvedCaseIds]);

  const handleSelectCase = (id: string) => {
    setSelectedId(id);
    resetInputs();
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const result = gradeInheritanceAttempt(activeCase, {
      afterDebtInput,
      effectiveWillInput,
      netEstateInput,
      heirRules,
      heirAmounts,
    });
    setGradeSummary(result);
    if (result.passed && !solvedCaseIds.includes(activeCase.id)) {
      onMarkCaseSolved(activeCase.id);
    }
  };

  const isSolved = solvedCaseIds.includes(activeCase.id);

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
      {/* Case Selector */}
      <div className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3">
        <div className="px-1.5 pt-0.5 text-xs font-bold text-[var(--muted)] tabular-nums">
          مسائل الميراث التفاعلية ({solvedCaseIds.length}/{MIRATH_SOLVER_CASES.length} منجزة)
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg)] p-1 text-[11px] font-bold">
          {(
            [
              { id: 'all', label: `الكل (${MIRATH_SOLVER_CASES.length})` },
              { id: 'todo', label: 'قيد الحل' },
              { id: 'done', label: 'متقنة' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCaseFilter(tab.id)}
              className={`rounded-lg py-1.5 transition whitespace-nowrap ${
                caseFilter === tab.id
                  ? 'bg-[var(--card)] text-[var(--brand)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-h-[540px] space-y-1.5 overflow-y-auto pl-0.5">
          {visibleCases.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg)] px-3 py-6 text-center text-xs text-[var(--muted)]">
              {caseFilter === 'done'
                ? 'لم تُنجز مسألة بعد. ابدئي بحل المسألة الأولى!'
                : 'أحسنتِ! جميع مسائل الميراث متقنة بالكامل.'}
            </div>
          ) : (
            visibleCases.map((c) => {
              const globalIdx = MIRATH_SOLVER_CASES.findIndex((item) => item.id === c.id);
              const active = c.id === activeCase.id;
              const done = solvedCaseIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCase(c.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right text-xs font-semibold transition min-h-[42px] ${
                    active
                      ? 'border-[#2a4fa3] bg-[var(--brand-soft)] text-[var(--brand)]'
                      : 'border-transparent bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--line)]'
                  }`}
                >
                  <span className="line-clamp-2">
                    {globalIdx + 1}. {c.title}
                  </span>
                  {done && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-label="تم الحل بإتقان" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Interactive Solver Workspace */}
      <form
        onSubmit={handleGrade}
        className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--brand)]">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{activeCase.sourceLabel}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">{activeCase.title}</h2>
          </div>

          {isSolved && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>متقنة ✓</span>
            </span>
          )}
        </div>

        {/* Problem Statement + Key Figures */}
        <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4">
          <p className="text-sm leading-relaxed text-[var(--ink)]">{activeCase.prompt}</p>
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2">
              <div className="text-[11px] text-[var(--muted)]">إجمالي التركة</div>
              <div className="font-bold text-[var(--ink)]">
                {activeCase.grossEstate.toLocaleString('en-US')} د
              </div>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2">
              <div className="text-[11px] text-[var(--muted)]">التجهيز والدفن</div>
              <div className="font-bold text-[var(--ink)]">
                {activeCase.burialCost.toLocaleString('en-US')} د
              </div>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2">
              <div className="text-[11px] text-[var(--muted)]">قضاء الدَّين</div>
              <div className="font-bold text-[var(--ink)]">
                {activeCase.debtAmount.toLocaleString('en-US')} د
              </div>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-2">
              <div className="text-[11px] text-[var(--muted)]">
                الوصية المطلوبة{activeCase.heirsConsentOverThird ? ' (مُجازة)' : ''}
              </div>
              <div className="font-bold text-[var(--ink)]">
                {activeCase.requestedWill.toLocaleString('en-US')} د
              </div>
            </div>
          </div>
        </div>

        {/* Step 1: Settlement Inputs */}
        <section className="space-y-3">
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            أولاً: تصفية التركة (بالترتيب الشرعي)
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="mirath-after-debt"
                className="block text-xs font-bold text-[var(--muted)] mb-1"
              >
                المتبقي بعد التجهيز والدَّين (دينار)
              </label>
              <input
                id="mirath-after-debt"
                type="text"
                inputMode="numeric"
                value={afterDebtInput}
                onChange={(e) => {
                  setAfterDebtInput(e.target.value);
                  if (gradeSummary) setGradeSummary(null);
                }}
                placeholder="مثال: 25000"
                className={`w-full rounded-xl border bg-[var(--bg)] px-3 py-2 text-sm font-bold tabular-nums text-[var(--ink)] outline-none transition min-h-[42px] ${
                  gradeSummary
                    ? gradeSummary.afterDebtOk
                      ? 'border-emerald-500'
                      : 'border-orange-500'
                    : 'border-[var(--line)] focus:border-[var(--brand)]'
                }`}
              />
              {gradeSummary && (
                <div
                  className={`mt-1 flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                    gradeSummary.afterDebtOk ? 'text-[var(--ok)]' : 'text-[var(--no)]'
                  }`}
                >
                  {gradeSummary.afterDebtOk ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>صحيح</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>الصواب: {gradeSummary.settlement.afterDebt.toLocaleString('en-US')} دينار</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="mirath-effective-will"
                className="block text-xs font-bold text-[var(--muted)] mb-1"
              >
                الوصية النافذة شرعاً (بحد أقصى الثلث)
              </label>
              <input
                id="mirath-effective-will"
                type="text"
                inputMode="numeric"
                value={effectiveWillInput}
                onChange={(e) => {
                  setEffectiveWillInput(e.target.value);
                  if (gradeSummary) setGradeSummary(null);
                }}
                placeholder="مثال: 1000 أو 0"
                className={`w-full rounded-xl border bg-[var(--bg)] px-3 py-2 text-sm font-bold tabular-nums text-[var(--ink)] outline-none transition min-h-[42px] ${
                  gradeSummary
                    ? gradeSummary.effectiveWillOk
                      ? 'border-emerald-500'
                      : 'border-orange-500'
                    : 'border-[var(--line)] focus:border-[var(--brand)]'
                }`}
              />
              {gradeSummary && (
                <div
                  className={`mt-1 flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                    gradeSummary.effectiveWillOk ? 'text-[var(--ok)]' : 'text-[var(--no)]'
                  }`}
                >
                  {gradeSummary.effectiveWillOk ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>صحيح</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        الصواب: {gradeSummary.settlement.effectiveWill.toLocaleString('en-US')} دينار
                        {gradeSummary.settlement.wasWillCapped ? ' (تُردّ للثلث)' : ''}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="mirath-net-estate"
                className="block text-xs font-bold text-[var(--muted)] mb-1"
              >
                صافي التركة للتوزيع (دينار)
              </label>
              <input
                id="mirath-net-estate"
                type="text"
                inputMode="numeric"
                value={netEstateInput}
                onChange={(e) => {
                  setNetEstateInput(e.target.value);
                  if (gradeSummary) setGradeSummary(null);
                }}
                placeholder="مثال: 24000"
                className={`w-full rounded-xl border bg-[var(--bg)] px-3 py-2 text-sm font-bold tabular-nums text-[var(--ink)] outline-none transition min-h-[42px] ${
                  gradeSummary
                    ? gradeSummary.netEstateOk
                      ? 'border-emerald-500'
                      : 'border-orange-500'
                    : 'border-[var(--line)] focus:border-[var(--brand)]'
                }`}
              />
              {gradeSummary && (
                <div
                  className={`mt-1 flex items-center gap-1 text-[11px] font-bold tabular-nums ${
                    gradeSummary.netEstateOk ? 'text-[var(--ok)]' : 'text-[var(--no)]'
                  }`}
                >
                  {gradeSummary.netEstateOk ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>صحيح</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>الصواب: {gradeSummary.settlement.netEstate.toLocaleString('en-US')} دينار</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Step 2: Heir Shares Table */}
        <section className="space-y-3">
          <h3 className="font-display text-sm font-bold text-[var(--ink)]">
            ثانياً: تحديد نصيب كل وارث (الفرض / الحجب + المبلغ بالدينار)
          </h3>

          <div className="space-y-2.5">
            {activeCase.heirs.map((heir) => {
              const hg = gradeSummary?.heirGrades[heir.id];
              return (
                <div
                  key={heir.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 space-y-2"
                >
                  <div className="grid items-center gap-3 sm:grid-cols-[1.1fr_1.3fr_1fr]">
                    <div className="font-display text-sm font-bold text-[var(--ink)]">
                      {heir.heirName}
                    </div>

                    <div>
                      <label htmlFor={`rule-${heir.id}`} className="sr-only">
                        فرض {heir.heirName}
                      </label>
                      <select
                        id={`rule-${heir.id}`}
                        value={heirRules[heir.id] ?? ''}
                        onChange={(e) => {
                          setHeirRules((prev) => ({
                            ...prev,
                            [heir.id]: e.target.value as ShareRuleCode | '',
                          }));
                          if (gradeSummary) setGradeSummary(null);
                        }}
                        className={`w-full rounded-xl border bg-[var(--card)] px-3 py-2 text-xs font-bold text-[var(--ink)] outline-none min-h-[40px] ${
                          hg
                            ? hg.ruleOk
                              ? 'border-emerald-500'
                              : 'border-orange-500'
                            : 'border-[var(--line)] focus:border-[var(--brand)]'
                        }`}
                      >
                        <option value="">-- اختاري الحكم / الفرض --</option>
                        {SHARE_RULE_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`amount-${heir.id}`} className="sr-only">
                        المبلغ بالدينار لـ {heir.heirName}
                      </label>
                      <input
                        id={`amount-${heir.id}`}
                        type="text"
                        inputMode="numeric"
                        value={heirAmounts[heir.id] ?? ''}
                        onChange={(e) => {
                          setHeirAmounts((prev) => ({ ...prev, [heir.id]: e.target.value }));
                          if (gradeSummary) setGradeSummary(null);
                        }}
                        placeholder="المبلغ بالدينار"
                        className={`w-full rounded-xl border bg-[var(--card)] px-3 py-2 text-xs font-bold tabular-nums text-[var(--ink)] outline-none min-h-[40px] ${
                          hg
                            ? hg.amountOk
                              ? 'border-emerald-500'
                              : 'border-orange-500'
                            : 'border-[var(--line)] focus:border-[var(--brand)]'
                        }`}
                      />
                    </div>
                  </div>

                  {hg && (
                    <div
                      className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                        hg.ruleOk && hg.amountOk
                          ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-950/35 dark:text-emerald-100'
                          : 'bg-amber-50 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-bold tabular-nums">
                        {hg.ruleOk && hg.amountOk ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        )}
                        <span>
                          الإجابة المعتمدة: {hg.expectedRule} ·{' '}
                          {hg.expectedAmount.toLocaleString('en-US')} دينار
                        </span>
                      </div>
                      <p className="mt-1 text-[11px]">{hg.reasoning}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e3a8a] min-h-[40px]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>تصحيح المسألة والتحقق</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              aria-expanded={showHint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 min-h-[40px]"
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              <span>{showHint ? 'إخفاء القاعدة' : 'تلميح القاعدة'}</span>
            </button>

            <button
              type="button"
              onClick={resetInputs}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--brand)] min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مسح الحقول</span>
            </button>
          </div>
        </div>

        {showHint && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            <strong>الترتيب الشرعي المعتمد:</strong> (1) تجهيز الميت، ثم (2) قضاء الديون، ثم (3)
            الوصية بحد أقصى الثلث مما بقي بعد الدين إلا إذا أجاز الورثة الزيادة، ثم (4) توزيع الصافي
            على أصحاب الفروض أولاً ثم العصبة بالنفس.
          </div>
        )}

        {gradeSummary && (
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
              gradeSummary.passed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold tabular-nums">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                النتيجة: {gradeSummary.correctChecks} / {gradeSummary.totalChecks} خطوات صحيحة (
                {gradeSummary.pct}%)
              </span>
            </div>
            {gradeSummary.passed && (
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                حلّ كامل متقن! (+30 XP عند الإنجاز الأول)
              </span>
            )}
          </div>
        )}
      </form>
    </div>
  );
};
