import React, { useState } from 'react';
import { X, RotateCcw, AlertTriangle, Send, Paperclip, AlertCircle } from 'lucide-react';
import { DentalClaim, ClaimAttachment } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ResubmitClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResubmit: (data: {
    claimId: string;
    changesSummary: string;
    addedAttachments?: ClaimAttachment[];
    notes?: string;
  }) => Promise<void>;
  claim: DentalClaim;
}

export const ResubmitClaimModal: React.FC<ResubmitClaimModalProps> = ({
  isOpen,
  onClose,
  onResubmit,
  claim,
}) => {
  const [changesSummary, setChangesSummary] = useState('');
  const [newAttTitle, setNewAttTitle] = useState('');
  const [newAttType, setNewAttType] = useState('Periapical X-Ray');
  const [addedAttachments, setAddedAttachments] = useState<ClaimAttachment[]>([]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddAttachment = () => {
    if (!newAttTitle.trim()) return;
    setAddedAttachments(prev => [
      ...prev,
      {
        fileId: `att-resub-${Date.now()}`,
        title: newAttTitle.trim(),
        imageType: newAttType,
        url: `/storage/imaging/appeal_${Date.now()}.png`,
        captureDate: new Date().toISOString().split('T')[0],
      },
    ]);
    setNewAttTitle('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changesSummary.trim()) {
      setError('Please provide a summary of corrections or appeal justification made to the claim.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onResubmit({
        claimId: claim.id,
        changesSummary: changesSummary.trim(),
        addedAttachments,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to resubmit claim.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Appeal & Resubmit Dental Claim</h2>
              <p className="text-xs text-indigo-200/80">
                Claim #{claim.claimNumber} | Iteration #{claim.resubmissionCount + 1}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Prior Rejection Context */}
          <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Prior Payer Rejection / Disallowance Reason</span>
            </div>
            <p className="text-xs text-rose-800 font-medium pl-5">
              {claim.rejectionReason || 'Claim was rejected or marked with disallowance by payer.'}
            </p>
            {claim.rejectionReasonCodes && claim.rejectionReasonCodes.length > 0 && (
              <div className="pl-5 flex flex-wrap gap-1.5 pt-1">
                {claim.rejectionReasonCodes.map((code, i) => (
                  <span key={i} className="px-2 py-0.5 bg-rose-200/80 text-rose-900 rounded-md text-[10px] font-mono font-bold">
                    {code}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Corrections Summary & Clinical Appeal Justification *
            </label>
            <textarea
              rows={3}
              required
              value={changesSummary}
              onChange={e => setChangesSummary(e.target.value)}
              placeholder="e.g. Added occlusal surface specification for #16 composite and attached high-resolution post-op bitewing verifying marginal seal."
              className="w-full text-xs p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          {/* Additional Attachments */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Attach Additional Clinical Proof / Appeal Letter
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Attachment Description (e.g. Operative Narrative, New X-Ray)"
                value={newAttTitle}
                onChange={e => setNewAttTitle(e.target.value)}
                className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg grow"
              />
              <select
                value={newAttType}
                onChange={e => setNewAttType(e.target.value)}
                className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
              >
                <option value="Periapical X-Ray">Periapical Radiograph</option>
                <option value="Bitewing">Bitewing Radiograph</option>
                <option value="Narrative">Clinical Appeal Narrative</option>
                <option value="Periodontal Chart">Periodontal Charting</option>
              </select>
              <button
                type="button"
                onClick={handleAddAttachment}
                className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200"
              >
                + Add
              </button>
            </div>

            {addedAttachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {addedAttachments.map((att, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800"
                  >
                    <span>{att.title} ({att.imageType})</span>
                    <button
                      type="button"
                      onClick={() => setAddedAttachments(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Resubmitting...' : 'Transmit Appeal to Payer'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
