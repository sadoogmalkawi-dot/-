import React from 'react';
import {
  BookMarked,
  ClipboardCheck,
  Compass,
  Gamepad2,
  Languages,
} from 'lucide-react';
import type { MainTab } from '../types/study';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  dueVocabCount: number;
}

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'tests', label: 'الاختبارات', icon: ClipboardCheck },
  { id: 'games', label: 'ألعاب', icon: Gamepad2 },
  { id: 'essays', label: 'الاستظهار والمقالي', icon: BookMarked },
  { id: 'guide', label: 'الدليل والخرائط', icon: Compass },
  { id: 'vocab', label: 'المفردات', icon: Languages },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  dueVocabCount,
}) => {
  return (
    <nav
      aria-label="التنقل الرئيسي بين أقسام المنصة"
      className="no-print fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 pointer-events-none"
    >
      <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-1 rounded-2xl border border-[var(--line)] bg-[var(--card)]/95 p-1.5 shadow-lg backdrop-blur-md">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-[10.5px] font-semibold transition sm:px-1.5 sm:text-xs ${
                isActive
                  ? 'bg-[#14265a] text-white shadow-sm'
                  : 'text-[var(--muted)] hover:bg-slate-100 hover:text-[var(--ink)] dark:hover:bg-slate-800'
              }`}
            >
              <span className="relative">
                <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
                {item.id === 'vocab' && dueVocabCount > 0 && (
                  <span
                    className={`tabular-nums absolute -left-3 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-500 text-slate-950'
                    }`}
                    aria-label={`${dueVocabCount} مفردات مستحقة للمراجعة`}
                  >
                    {dueVocabCount}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
