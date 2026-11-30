import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  Scale,
  Search,
  Sparkles,
  Table2,
} from 'lucide-react';
import {
  COMPARISON_TABLES,
  GOLDEN_RULES,
  MIND_MAPS,
  QURAN_DEBATE_ROWS,
  QURAN_VERIFICATION_RULES,
} from '../data/guideAndMaps';

interface GuideMindMapViewProps {
  focusSubTab?: { subTab: 'rules' | 'tables' | 'maps' | 'debate'; seq: number } | null;
}

export const GuideMindMapView: React.FC<GuideMindMapViewProps> = ({ focusSubTab }) => {
  const [subTab, setSubTab] = useState<'rules' | 'tables' | 'maps' | 'debate'>('rules');
  const [activeMapId, setActiveMapId] = useState(MIND_MAPS[0].id);
  const [activeBranchId, setActiveBranchId] = useState<string>('all');
  const [hideDetailsMode, setHideDetailsMode] = useState(false);
  const [revealedLeaves, setRevealedLeaves] = useState<Record<string, boolean>>({});
  const [debateQuery, setDebateQuery] = useState('');

  useEffect(() => {
    if (!focusSubTab) return;
    setSubTab(focusSubTab.subTab);
  }, [focusSubTab]);

  const activeMap = useMemo(
    () => MIND_MAPS.find((m) => m.id === activeMapId) ?? MIND_MAPS[0],
    [activeMapId]
  );

  const visibleBranches = useMemo(() => {
    if (activeBranchId === 'all') return activeMap.branches;
    return activeMap.branches.filter((b) => b.id === activeBranchId);
  }, [activeMap, activeBranchId]);

  const filteredDebates = useMemo(() => {
    const q = debateQuery.trim();
    if (!q) return QURAN_DEBATE_ROWS;
    return QURAN_DEBATE_ROWS.filter(
      (r) =>
        r.prophet.includes(q) ||
        r.people.includes(q) ||
        r.verseText.includes(q) ||
        r.surahRef.includes(q) ||
        r.rhetoricNote.includes(q)
    );
  }, [debateQuery]);

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--ink)]">
          دليل التوجيهي والخرائط الذهنية والشواهد
        </h1>
        <p className="text-xs text-[var(--muted)]">
          مفاتيح الحل الوزاري السريع، جداول المقارنات الفاصلة، الخرائط التفاعلية، ومختبر الشواهد والحجاج القرآني
        </p>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'rules', label: 'مفاتيح الحلّ الذهبية', icon: Sparkles },
            { id: 'tables', label: 'جداول المقارنات (6)', icon: Table2 },
            { id: 'maps', label: 'خرائط المفاهيم', icon: GitBranch },
            { id: 'debate', label: 'مختبر الحجاج والشواهد', icon: Scale },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'border-[#14265a] bg-[#14265a] text-white'
                  : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--brand)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Golden Rules */}
      {subTab === 'rules' && (
        <div className="grid gap-3 md:grid-cols-2">
          {GOLDEN_RULES.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <span className="tabular-nums flex h-6 w-6 items-center justify-center rounded-lg bg-[#14265a] text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <h2 className="font-display text-sm font-bold text-[var(--ink)]">{item.title}</h2>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink)]">{item.rule}</p>
              <div className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs font-semibold text-[var(--brand)]">
                {item.example}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 2. Comparison Tables */}
      {subTab === 'tables' && (
        <div className="space-y-5">
          {COMPARISON_TABLES.map((tbl) => (
            <section
              key={tbl.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-3"
            >
              <div>
                <h2 className="font-display text-base font-bold text-[var(--ink)]">{tbl.title}</h2>
                <p className="text-xs text-[var(--muted)]">{tbl.subtitle}</p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[var(--bg)] text-[var(--brand)]">
                    <tr>
                      {tbl.headers.map((h, i) => (
                        <th key={i} className="px-3 py-2.5 font-bold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[var(--bg)]/60">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-2.5 leading-relaxed ${
                              cIdx === 0 ? 'font-bold text-[var(--ink)]' : 'text-[var(--ink)]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 3. Interactive Mind Maps */}
      {subTab === 'maps' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {MIND_MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveMapId(m.id);
                    setActiveBranchId('all');
                    setRevealedLeaves({});
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    activeMap.id === m.id
                      ? 'border-[#2a4fa3] bg-[var(--brand-soft)] text-[var(--brand)]'
                      : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink)]'
                  }`}
                >
                  {m.center}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setHideDetailsMode((v) => !v);
                setRevealedLeaves({});
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
            >
              {hideDetailsMode ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>كشف كل التفاصيل</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>اختبري نفسكِ (إخفاء الشرح)</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
              <div>
                <div className="text-xs font-bold text-[var(--brand)]">{activeMap.unitLabel}</div>
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">{activeMap.center}</h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveBranchId('all')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    activeBranchId === 'all'
                      ? 'bg-[#14265a] text-white'
                      : 'bg-[var(--bg)] text-[var(--muted)]'
                  }`}
                >
                  كل الفروع
                </button>
                {activeMap.branches.map((br) => (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => setActiveBranchId(br.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      activeBranchId === br.id
                        ? 'bg-[#14265a] text-white'
                        : 'bg-[var(--bg)] text-[var(--muted)]'
                    }`}
                  >
                    {br.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {visibleBranches.map((br) => (
                <div
                  key={br.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3"
                >
                  <div className="space-y-1 border-b border-[var(--line)] pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: br.color }}
                      />
                      <h3 className="font-display text-sm font-bold text-[var(--ink)]">{br.label}</h3>
                    </div>
                    <p className="text-[11px] font-semibold text-[var(--brand)]">{br.tip}</p>
                  </div>

                  <div className="space-y-2">
                    {br.leaves.map((leaf, i) => {
                      const key = `${br.id}-${i}`;
                      const hidden = hideDetailsMode && !revealedLeaves[key];
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-2.5 text-xs space-y-1"
                        >
                          <div className="font-bold text-[var(--ink)]">{leaf.term}</div>
                          {hidden ? (
                            <button
                              type="button"
                              onClick={() => setRevealedLeaves((p) => ({ ...p, [key]: true }))}
                              className="w-full rounded-lg border border-dashed border-amber-400 bg-amber-50/70 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                            >
                              اضغطي لاختبار تذكّركِ وكشف التفصيل
                            </button>
                          ) : (
                            <p className="text-[var(--muted)] leading-relaxed">{leaf.detail}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Quranic Debate & Text Verification Lab (from user's script_quran_debate.py) */}
      {subTab === 'debate' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  مختبر الحِجاج القرآني وتوثيق الشواهد (جدل الأنبياء مع أقوامهم)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  نموذج تحليلي يجمع محاورات الأنبياء مع أقوامهم وضوابط الدقة في الاستشهاد بالآيات ومفهوم «التبكيت الحجاجي»
                </p>
              </div>
            </div>

            {/* Verification Guard Rules */}
            <div className="rounded-xl border border-emerald-300/70 bg-emerald-50/60 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/30 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>ضوابط «حارس الصدق» في توثيق الشواهد القرآنية:</span>
              </div>
              <ul className="list-disc pr-5 text-xs text-emerald-950 dark:text-emerald-100 space-y-1">
                {QURAN_VERIFICATION_RULES.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>

            {/* Search Filter */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[var(--muted)]"
                aria-hidden="true"
              />
              <label htmlFor="debate-search-input" className="sr-only">
                ابحثي في محاورات الأنبياء والشواهد القرآنية
              </label>
              <input
                id="debate-search-input"
                type="text"
                value={debateQuery}
                onChange={(e) => setDebateQuery(e.target.value)}
                placeholder="ابحثي باسم النبي (نوح، هود، صالح، إبراهيم، موسى) أو السورة أو التبكيت الحجاجي..."
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-2 pr-9 pl-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredDebates.map((row) => (
              <article
                key={row.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
                  <div className="flex items-center gap-2 text-xs">
                    <BookOpen className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                    <span className="font-display text-sm font-bold text-[var(--ink)]">
                      {row.prophet}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[var(--muted)]">{row.people}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>موثّق: {row.surahRef}</span>
                  </span>
                </div>

                <div className="sacred-frame rounded-xl p-3 text-center font-quran text-base text-[var(--ink)]">
                  ﴿{row.verseText}﴾
                </div>

                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-[var(--bg)] p-2.5">
                    <span className="font-bold text-[var(--no)]">المعبود وشبهة القوم: </span>
                    <span className="text-[var(--ink)]">
                      {row.deity} — {row.argument}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--bg)] p-2.5">
                    <span className="font-bold text-[var(--ok)]">الرد والمنهج القرآني: </span>
                    <span className="text-[var(--ink)]">{row.quranicResponse}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs text-[var(--brand)]">
                  <span className="font-bold">تحليل الأسلوب (التبكيت الحجاجي): </span>
                  {row.rhetoricNote}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
