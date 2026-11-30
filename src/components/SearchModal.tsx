import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Compass,
  FileQuestion,
  Languages,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ALL_EXAMS } from '../data/examRegistry';
import { ESSAY_PROMPTS, MEM_PASSAGES } from '../data/essaysAndMemorization';
import {
  COMPARISON_TABLES,
  GOLDEN_RULES,
  MIND_MAPS,
  QURAN_DEBATE_ROWS,
} from '../data/guideAndMaps';
import { UNITS } from '../data/units';
import { VOCAB_ITEMS } from '../data/vocab';
import {
  searchPlatformContent,
  type SearchCategory,
  type SearchCorpus,
  type SearchTarget,
} from '../utils/searchEngine';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTarget: (target: SearchTarget) => void;
}

const SUGGESTED_QUERIES = [
  'الميراث',
  'الوصية',
  'العِدّة',
  'الثلاثة رهط',
  'عباد الرحمن',
  'تبوك',
  'التبكيت الحجاجي',
  'الوقفيات',
] as const;

const CATEGORY_TABS: { id: SearchCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'lesson', label: 'الدروس' },
  { id: 'question', label: 'الأسئلة' },
  { id: 'memorization', label: 'الحفظ والمقالي' },
  { id: 'vocab', label: 'المفردات' },
  { id: 'guide', label: 'الدليل والشواهد' },
];

const SEARCH_CORPUS: SearchCorpus = {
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

function renderCategoryIcon(category: SearchCategory) {
  switch (category) {
    case 'lesson':
      return <BookOpen className="h-4 w-4" aria-hidden="true" />;
    case 'question':
      return <FileQuestion className="h-4 w-4" aria-hidden="true" />;
    case 'memorization':
      return <BookMarked className="h-4 w-4" aria-hidden="true" />;
    case 'vocab':
      return <Languages className="h-4 w-4" aria-hidden="true" />;
    case 'guide':
      return <Compass className="h-4 w-4" aria-hidden="true" />;
  }
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onSelectTarget,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory | 'all'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const results = useMemo(
    () => searchPlatformContent(query, SEARCH_CORPUS, category, 35),
    [query, category]
  );

  if (!open) return null;

  const hasQuery = query.trim().length >= 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-title"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-3 pt-10 backdrop-blur-xs sm:p-4 sm:pt-14"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] shadow-2xl">
        {/* Header & Search Input */}
        <div className="border-b border-[var(--line)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="global-search-title"
              className="font-display text-sm font-bold text-[var(--ink)] flex items-center gap-2"
            >
              <Search className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              <span>البحث الشامل في المنصة</span>
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-[var(--muted)] hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="إغلاق نافذة البحث"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute right-3.5 h-4 w-4 text-[var(--muted)]"
              aria-hidden="true"
            />
            <label htmlFor="global-search-input" className="sr-only">
              ابحثي في الدروس والأسئلة ونصوص الحفظ والمفردات والشواهد
            </label>
            <input
              ref={inputRef}
              id="global-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتبي كلمة أو موضوعاً (مثل: الميراث، الرهط، الوصية، الفرقان، تبوك)..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] py-2.5 pr-10 pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="مسح نص البحث"
                className="absolute left-2.5 rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  category === tab.id
                    ? 'border-[#14265a] bg-[#14265a] text-white'
                    : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!hasQuery ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>مواضيع سريعة مقترحة (اضغطي للبحث الفوري):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuery(q)}
                    className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                يبحث المحرّك تلقائياً دون تقيّد بالتشكيل أو الهمزات (مثلاً «عده الوفاه» يطابق «عِدّة الوفاة») عبر الدروس الـ 51، و264 سؤالاً، ونصوص الحفظ، والمفردات، وخرائط الدليل.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--bg)] p-6 text-center space-y-1.5">
              <div className="text-sm font-bold text-[var(--ink)]">
                لم يُعثر على نتائج مطابقة لـ «{query.trim()}»
              </div>
              <p className="text-xs text-[var(--muted)]">
                جرّبي كلمة أقصر أو اختاري تصنيف «الكل» أعلاه.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--muted)] tabular-nums">
                عُثر على {results.length} نتيجة:
              </div>
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTarget(item.target);
                    onClose();
                  }}
                  className="group flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-right transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/40"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                      {renderCategoryIcon(item.category)}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-md bg-[var(--card)] px-2 py-0.5 font-bold text-[var(--brand)] border border-[var(--line)]">
                          {item.categoryLabel}
                        </span>
                        <span className="text-[var(--muted)] truncate">{item.subtitle}</span>
                      </div>
                      <div className="font-display text-xs font-bold text-[var(--ink)] group-hover:text-[var(--brand)] sm:text-sm">
                        {item.title}
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-[var(--muted)]">
                        {item.snippet}
                      </p>
                    </div>
                  </div>
                  <ArrowLeft
                    className="mt-2 h-4 w-4 shrink-0 text-[var(--muted)] transition group-hover:-translate-x-0.5 group-hover:text-[var(--brand)]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
