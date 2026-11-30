import React, { useEffect, useState } from 'react';
import { Coffee, Play, Settings2, X } from 'lucide-react';
import { formatMinutesSeconds } from '../utils/studyEngine';

interface BreakOverlayProps {
  open: boolean;
  durationSec: number;
  intervalMin: number;
  simpleBg: boolean;
  onUpdateSettings: (intervalMin: number, durationSec: number, simpleBg: boolean) => void;
  onResume: () => void;
}

export const BreakOverlay: React.FC<BreakOverlayProps> = ({
  open,
  durationSec,
  intervalMin,
  simpleBg,
  onUpdateSettings,
  onResume,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (open) {
      setSecondsLeft(durationSec);
    }
  }, [open, durationSec]);

  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-dialog-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        simpleBg
          ? 'bg-slate-900/95'
          : 'bg-gradient-to-br from-[#0b1636]/95 via-[#14265a]/95 to-[#1d3577]/95 backdrop-blur-md'
      }`}
    >
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 text-center text-white shadow-2xl backdrop-blur-md space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الإعدادات</span>
          </button>
          <button
            type="button"
            onClick={onResume}
            className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            aria-label="إغلاق شاشة الاستراحة"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-300/60 bg-amber-400/15 animate-float-slow">
          <Coffee className="h-10 w-10 text-amber-300" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <h2 id="break-dialog-title" className="font-display text-xl font-bold">
            استراحة تنفّس وذكر لله يا تالا
          </h2>
          <p className="text-xs leading-relaxed text-slate-200">
            أغمضي عينيكِ لثوانٍ، خذي نَفَساً عميقاً، واشربي رشفة ماء لتجديد التركيز.
          </p>
        </div>

        <div className="tabular-nums font-display text-4xl font-bold text-amber-300">
          {formatMinutesSeconds(secondsLeft)}
        </div>

        <p className="font-quran text-sm text-amber-100">
          ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾
        </p>

        {showSettings && (
          <div className="space-y-3 rounded-2xl border border-white/15 bg-black/20 p-4 text-right text-xs">
            <div>
              <label htmlFor="break-interval-select" className="block font-semibold text-slate-200 mb-1">
                تنبيه الاستراحة كل:
              </label>
              <select
                id="break-interval-select"
                value={intervalMin}
                onChange={(e) => onUpdateSettings(Number(e.target.value), durationSec, simpleBg)}
                className="w-full rounded-xl border border-white/20 bg-slate-900 px-3 py-1.5 text-white"
              >
                <option value={15}>15 دقيقة</option>
                <option value={25}>25 دقيقة</option>
                <option value={40}>40 دقيقة</option>
              </select>
            </div>

            <div>
              <label htmlFor="break-duration-select" className="block font-semibold text-slate-200 mb-1">
                مدّة الاستراحة:
              </label>
              <select
                id="break-duration-select"
                value={durationSec}
                onChange={(e) => onUpdateSettings(intervalMin, Number(e.target.value), simpleBg)}
                className="w-full rounded-xl border border-white/20 bg-slate-900 px-3 py-1.5 text-white"
              >
                <option value={30}>30 ثانية</option>
                <option value={45}>45 ثانية</option>
                <option value={90}>90 ثانية</option>
              </select>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onResume}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{secondsLeft === 0 ? 'انتهت الاستراحة — عودة للدراسة' : 'متابعة الدراسة الآن'}</span>
        </button>
      </div>
    </div>
  );
};
