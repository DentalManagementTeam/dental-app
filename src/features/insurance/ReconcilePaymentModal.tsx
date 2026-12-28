import React, { useState } from 'react';
import { X, DollarSign, CheckCircle2, ShieldCheck, AlertCircle, Receipt, ArrowRight } from 'lucide-react';
import { DentalClaim } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ReconcilePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReconcile: (data: {
    claimId: string;
    paymentReceivedAmount: number;
    payerPaymentReference: string;
    paymentDate?: string;
    autoPostToInvoice?: boolean;
    notes?: string;
  }) => Promise<void>;
  claim: DentalClaim;
}

export const ReconcilePaymentModal: React.FC<ReconcilePaymentModalProps> = ({
  isOpen,
  onClose,
  onReconcile,
  claim,
}) => {
  const [paymentReceivedAmount, setPaymentReceivedAmount] = useState<number>(
    claim.approvedAmount > 0 ? claim.approvedAmount : claim.totalBilledAmount * 0.8
  );
  const [payerPaymentReference, setPayerPaymentReference] = useState<string>(
    claim.payerPaymentReference || `EFT-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [autoPostToInvoice, setAutoPostToInvoice] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const diff = paymentReceivedAmount - claim.approvedAmount;
  let reconciliationNotice = 'Exact payment matching approved benefit';
  let noticeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';

  if (diff < 0) {
    reconciliationNotice = `Underpayment of LKR ${Math.abs(diff).toLocaleString()} compared to approved amount`;
    noticeColor = 'text-amber-800 bg-amber-50 border-amber-200';
  } else if (diff > 0) {
    reconciliationNotice = `Overpayment / Incentive of LKR ${diff.toLocaleString()} compared to approved amount`;
    noticeColor = 'text-indigo-800 bg-indigo-50 border-indigo-200';
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerPaymentReference.trim()) {
      setError('Please provide the EFT Trace or Check reference number.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onReconcile({
        claimId: claim.id,
        paymentReceivedAmount: Number(paymentReceivedAmount),
        payerPaymentReference: payerPaymentReference.trim(),
        paymentDate,
        autoPostToInvoice,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to reconcile claim payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Reconcile Insurance Remittance (ERA)</h2>
              <p className="text-xs text-indigo-200/80">
                Deposit matching for Claim #{claim.claimNumber} ({claim.providerName})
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

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Patient:</span>
              <span className="font-bold text-slate-900">{claim.patientName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Total Claim Billed:</span>
              <span className="font-bold text-slate-900">LKR {claim.totalBilledAmount.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Confirmed Approved by Insurer:</span>
              <span className="font-extrabold text-emerald-700">LKR {claim.approvedAmount.toLocaleString()}</span>
            </div>
            {claim.relatedInvoiceId && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-indigo-700">
                <span className="font-semibold">Linked Clinical Invoice:</span>
                <span className="font-mono font-bold">#{claim.relatedInvoiceId}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Actual Payment Remitted (LKR) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={paymentReceivedAmount}
                onChange={e => setPaymentReceivedAmount(Number(e.target.value))}
                className="w-full text-sm font-extrabold text-emerald-800 p-2.5 bg-emerald-50/50 border border-emerald-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Remittance Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={e => setPaymentDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Payer Payment Reference (EFT / ACH Trace / Check #) *
            </label>
            <input
              type="text"
              required
              value={payerPaymentReference}
              onChange={e => setPayerPaymentReference(e.target.value.toUpperCase())}
              placeholder="e.g. EFT-DELTA-20261101-998"
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          {/* Reconciliation Audit Pill */}
          <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${noticeColor}`}>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{reconciliationNotice}</span>
          </div>

          <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-start gap-2">
            <input
              type="checkbox"
              id="autoPost"
              checked={autoPostToInvoice}
              onChange={e => setAutoPostToInvoice(e.target.checked)}
              className="w-4 h-4 mt-0.5 text-indigo-600 rounded-md border-indigo-300 focus:ring-indigo-500"
            />
            <label htmlFor="autoPost" className="text-xs font-bold text-indigo-950 cursor-pointer">
              Auto-post payment to Billing Module
              <span className="block text-[11px] font-normal text-indigo-800/80">
                Automatically logs payment in the patient ledger, generates receipt, and decrements invoice balance due.
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reconciliation Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Direct electronic settlement deposited into bank account"
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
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
              className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Reconciling...' : 'Confirm Remittance & Close'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
