import React from 'react';
import {
  BookOpen,
  Coffee,
  Eye,
  EyeOff,
  FileBarChart2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  Sun,
} from 'lucide-react';
import { formatMinutesSeconds } from '../utils/studyEngine';

interface HeaderSessionBarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenReport: () => void;
  onOpenBackup: () => void;
  onTriggerBreak: () => void;
  breakIntervalMin: number;
  breakTimeLeftSec: number;
  breakPaused: boolean;
  timerHidden: boolean;
  onToggleBreakPause: () => void;
  onToggleTimerHidden: () => void;
  onResetSessionTimer: () => void;
}

export const HeaderSessionBar: React.FC<HeaderSessionBarProps> = ({
  theme,
  onToggleTheme,
  onGoHome,
  onOpenSearch,
  onOpenReport,
  onOpenBackup,
  onTriggerBreak,
  breakIntervalMin,
  breakTimeLeftSec,
  breakPaused,
  timerHidden,
  onToggleBreakPause,
  onToggleTimerHidden,
  onResetSessionTimer,
}) => {
  const totalIntervalSec = Math.max(60, breakIntervalMin * 60);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((totalIntervalSec - breakTimeLeftSec) / totalIntervalSec) * 100))
  );

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--card)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 items-center gap-2 rounded-xl px-1 py-1 text-right transition hover:bg-slate-100 dark:hover:bg-slate-800 sm:gap-2.5 sm:px-1.5"
          aria-label="العودة إلى الرئيسية — تالا تربية اسلامية 2026"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#14265a] text-white shadow-sm sm:h-9 sm:w-9">
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-display text-xs font-bold text-[var(--ink)] sm:text-base">
              تالا تربية اسلامية 2026
            </span>
            <span className="truncate text-[10px] font-medium text-[var(--muted)] sm:text-[11px]">
              الصف الحادي عشر · المنهاج الأردني
            </span>
          </span>
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand)]/40 bg-[var(--brand-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--brand)] transition hover:bg-[#2a4fa3] hover:text-white"
            aria-label="البحث الشامل في المنصة"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">بحث</span>
          </button>

          <button
            type="button"
            onClick={onTriggerBreak}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
            aria-label="أخذ استراحة قصيرة الآن"
          >
            <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">استراحة</span>
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
            aria-label="تقرير التقدّم والإنجاز"
          >
            <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">التقرير</span>
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
            aria-label="النسخ الاحتياطي وملف الأوفلاين"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">حفظ</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
            aria-label={theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Zayon Focus Session Strip */}
      <div className="border-t border-[var(--line)] bg-[var(--bg)]/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <div className="flex flex-1 items-center gap-2.5">
            <span className="font-semibold text-[var(--muted)]">مؤقّت الجلسة:</span>
            {!timerHidden ? (
              <>
                <span
                  className="tabular-nums font-bold text-[var(--ink)]"
                  data-testid="session-timer-display"
                >
                  {formatMinutesSeconds(breakTimeLeftSec)}
                </span>
                <div className="hidden h-1.5 max-w-[160px] flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:block">
                  <div
                    className="h-full rounded-full bg-[#2a4fa3] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </>
            ) : (
              <span className="text-[var(--muted)]">مُخفى</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleBreakPause}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] transition hover:bg-[var(--card)] hover:text-[var(--ink)]"
              aria-label={breakPaused ? 'استئناف مؤقت الجلسة' : 'إيقاف مؤقت الجلسة مؤقتاً'}
            >
              {breakPaused ? (
                <>
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>استئناف</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  <span>إيقاف مؤقت</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetSessionTimer}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] transition hover:bg-[var(--card)] hover:text-[var(--ink)]"
              aria-label="إعادة ضبط مؤقت الجلسة"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">إعادة</span>
            </button>

            <button
              type="button"
              onClick={onToggleTimerHidden}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] transition hover:bg-[var(--card)] hover:text-[var(--ink)]"
              aria-label={timerHidden ? 'إظهار مؤقت الجلسة' : 'إخفاء مؤقت الجلسة'}
            >
              {timerHidden ? (
                <Eye className="h-3 w-3" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{timerHidden ? 'إظهار' : 'إخفاء'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
