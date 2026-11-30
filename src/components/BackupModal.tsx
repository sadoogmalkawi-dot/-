import React, { useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { UserProgress } from '../types/study';
import { createBackupPayload, parseBackupPayload } from '../utils/studyEngine';

interface BackupModalProps {
  open: boolean;
  progress: UserProgress;
  onRestoreProgress: (restored: UserProgress) => void;
  onResetAllProgress: () => void;
  onBackupRecorded?: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  progress,
  onRestoreProgress,
  onResetAllProgress,
  onBackupRecorded,
  onClose,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);

  if (!open) return null;

  const backupCode = createBackupPayload(progress);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(backupCode);
      setCopied(true);
      onBackupRecorded?.();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg({ kind: 'err', text: 'انسخي الرمز يدوياً من المربع أعلاه.' });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([backupCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tala-islamic-2026-backup.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onBackupRecorded?.();
  };

  const handleDownloadOfflineHtml = async () => {
    setStatusMsg(null);
    setDownloadingHtml(true);
    try {
      const { OFFLINE_HTML } = await import('../generated/offlineHtml');
      if (!OFFLINE_HTML || OFFLINE_HTML.length < 100_000) {
        throw new Error('لم يتم تجهيز حزمة الأوفلاين الكاملة.');
      }
      const blob = new Blob([OFFLINE_HTML], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tala-islamic-2026.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      onBackupRecorded?.();
      setStatusMsg({
        kind: 'ok',
        text: `تمّ تنزيل نسخة المنصة الكاملة (${Math.round(blob.size / 1024)} كيلوبايت).`,
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'تعذّر تجهيز ملف الأوفلاين.',
      });
    } finally {
      setDownloadingHtml(false);
    }
  };

  const handleImport = () => {
    setStatusMsg(null);
    try {
      const restored = parseBackupPayload(importText);
      onRestoreProgress(restored);
      setStatusMsg({ kind: 'ok', text: 'تمّت استعادة تقدّمكِ بنجاح!' });
      setImportText('');
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'رمز النسخة غير صالح.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
          <h2 id="backup-modal-title" className="font-display text-base font-bold text-[var(--ink)]">
            حفظ واستعادة التقدّم (رمز TALA1)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[var(--muted)] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="إغلاق نافذة النسخ الاحتياطي"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Export Section */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="backup-export-area" className="block text-xs font-bold text-[var(--ink)]">
              رمز نسختكِ الاحتياطية الحالية:
            </label>
            {progress.lastBackupAt && (
              <span className="text-[11px] text-[var(--muted)] tabular-nums">
                آخر حفظ: {progress.lastBackupAt}
              </span>
            )}
          </div>
          <textarea
            id="backup-export-area"
            readOnly
            rows={3}
            value={backupCode}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 text-left font-mono text-[11px] text-[var(--ink)]"
            dir="ltr"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14265a] px-3.5 py-2 text-xs font-bold text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الرمز'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تنزيل رمز النسخة (.txt)</span>
            </button>
          </div>
        </div>

        {/* Import Section */}
        <div className="space-y-2 border-t border-[var(--line)] pt-3">
          <label htmlFor="backup-import-area" className="block text-xs font-bold text-[var(--ink)]">
            استعادة من رمز سابق:
          </label>
          <textarea
            id="backup-import-area"
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="الصقي رمز TALA1:... هنا"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2.5 text-left font-mono text-[11px] text-[var(--ink)]"
            dir="ltr"
          />
          {statusMsg && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                statusMsg.kind === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-orange-50 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
          <button
            type="button"
            onClick={handleImport}
            disabled={!importText.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>استعادة البيانات</span>
          </button>
        </div>

        {/* Offline Single-File HTML Export */}
        {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
          <div className="space-y-2 border-t border-[var(--line)] pt-3">
            <div className="text-xs font-bold text-[var(--ink)]">
              نسخة أوفلاين (ملف HTML واحد كامل ~1.4 ميجابايت):
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--muted)]">
              نزّلي المنصة كاملة بجميع الامتحانات والوحدات والحلول في ملف واحد يفتح مباشرة من الهاتف أو اللابتوب دون إنترنت.
            </p>
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              disabled={downloadingHtml}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand)] bg-[var(--brand-soft)] px-3.5 py-2 text-xs font-bold text-[var(--brand)] transition hover:bg-[#2a4fa3] hover:text-white disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {downloadingHtml ? 'جارٍ تجهيز الملف الكامل...' : 'تنزيل ملف المنصة الكامل (HTML)'}
              </span>
            </button>
          </div>
        )}

        {/* Reset Confirmation */}
        <div className="border-t border-[var(--line)] pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--no)] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>بدء سجل جديد ومسح جميع البيانات</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs dark:border-orange-800 dark:bg-orange-950/40">
              <span className="font-bold text-orange-900 dark:text-orange-200">
                هل أنتِ متأكدة من مسح كافة المحاولات؟
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rounded-lg bg-orange-700 px-3 py-1 font-bold text-white"
                >
                  نعم، امسح الكل
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 py-1 font-semibold text-[var(--ink)]"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
