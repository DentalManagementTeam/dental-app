import React from 'react';
import { Loader2, Save, X } from 'lucide-react';

interface SummaryDialogProps {
  title: string;
  icon?: React.ReactNode;
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
  saveIcon?: React.ReactNode;
  saving?: boolean;
  footer?: string;
  width?: string;
  children: React.ReactNode;
}

export const SummaryDialog: React.FC<SummaryDialogProps> = ({
  title,
  icon,
  onClose,
  onSave,
  saveLabel = 'Save',
  saveIcon,
  saving = false,
  footer,
  width = 'max-w-lg',
  children,
}) => (
  <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/45 p-4" role="dialog" aria-modal="true">
    <div className={`flex max-h-[90vh] w-full ${width} flex-col overflow-hidden rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]`}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white">
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-semibold">
          {icon}
          <span className="truncate">{title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="flex h-7 items-center gap-1 rounded-sm border border-white bg-white px-2.5 text-[11px] font-semibold text-[#053824] hover:bg-[#edf7f2] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saveIcon ?? <Save className="h-3.5 w-3.5" />}
              {saveLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="grid h-7 w-7 place-items-center rounded-sm border border-rose-300 bg-rose-500 text-white hover:bg-rose-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 text-xs">{children}</div>
      <div className="flex h-8 shrink-0 items-center border-t border-[#cde9da] bg-[#edf7f2] px-3 text-[10px] font-semibold text-[#053824]">
        {footer}
      </div>
    </div>
  </div>
);
