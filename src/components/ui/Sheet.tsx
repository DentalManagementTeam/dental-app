import React, { useEffect } from 'react';
import { Save, X } from 'lucide-react';

export interface SheetProps {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  /** Defaults to the Add/Edit Patient pattern: a 760px sheet from the left. */
  side?: 'left' | 'right';
  widthClass?: string;
  onSave?: () => void;
  saving?: boolean;
  saveLabel?: string;
  /** Extra controls placed in the title bar before Save. */
  actions?: React.ReactNode;
  footer?: React.ReactNode;
}

/** DMS sheet chrome: glossy h-10 title bar with Save and close at the far end, pale h-8 footer without buttons. */
export const Sheet: React.FC<SheetProps> = ({
  title,
  onClose,
  children,
  icon,
  side = 'left',
  widthClass = 'w-[760px]',
  onSave,
  saving = false,
  saveLabel = 'Save',
  actions,
  footer,
}) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const shadow = side === 'left' ? 'shadow-[8px_0_0_rgba(5,40,28,0.18)]' : 'shadow-[-8px_0_0_rgba(5,40,28,0.18)]';

  return (
    <div className={`fixed inset-0 z-50 flex bg-slate-900/20 ${side === 'right' ? 'justify-end' : ''}`} onClick={onClose}>
      <div role="dialog" aria-modal="true" className={`flex h-full ${widthClass} max-w-full flex-col bg-white ${shadow}`} onClick={event => event.stopPropagation()}>
        <div className="flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
          {icon}
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {actions}
          {onSave && (
            <button type="button" disabled={saving} onClick={onSave} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-[#053824] disabled:opacity-60">
              <Save size={14} /> {saving ? 'Saving…' : saveLabel}
            </button>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white hover:bg-rose-700">
            <X size={15} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        <div className="flex h-8 shrink-0 items-center border-t border-slate-200 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] px-3 text-[11px] text-slate-600">
          {footer}
        </div>
      </div>
    </div>
  );
};
