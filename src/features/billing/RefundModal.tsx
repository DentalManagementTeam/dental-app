import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, X, ShieldAlert } from 'lucide-react';
import { Payment } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface RefundModalProps {
  payment: Payment;
  onRefundCompleted: (refundPayment: Payment) => void;
  onClose: () => void;
}

export const RefundModal: React.FC<RefundModalProps> = ({
  payment,
  onRefundCompleted,
  onClose,
}) => {
  const [refundAmount, setRefundAmount] = useState<number>(payment.amount);
  const [refundReason, setRefundReason] = useState<string>('Clinical procedure cancelled / treatment plan revised');
  const [paymentMethod, setPaymentMethod] = useState<string>(payment.paymentMethod || 'Cash');
  const [authorizedBy, setAuthorizedBy] = useState<string>('Dr. Jane Doe (Practice Principal)');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (refundAmount <= 0 || refundAmount > payment.amount) {
      setError(`Refund amount must be between 1 and ${payment.amount.toLocaleString()} LKR.`);
      return;
    }

    if (!refundReason.trim()) {
      setError('A mandatory reason is required for clinical audit compliance.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.processRefund({
        paymentId: payment.id,
        amount: refundAmount,
        refundReason,
        paymentMethod,
        authorizedBy,
      });

      onRefundCompleted(res);
      onClose();
    } catch (err: unknown) {
      console.error('Refund processing error:', err);
      setError(getErrorMessage(err) || 'Failed to process refund reversal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l-2 border-rose-600 flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
          <div className="p-5 bg-gradient-to-r from-rose-700 to-rose-900 flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-rose-200" />
              <div>
                <h3 className="text-base font-bold">Issue Refund / Credit Note</h3>
                <p className="text-xs text-rose-100">Audit-controlled financial reversal</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
            >
              ✕ Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Original Payment Information */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-slate-600">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Original Transaction Details
              </div>
              <div className="flex justify-between">
                <span>Receipt #:</span>
                <span className="font-mono font-bold text-slate-900">{payment.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{payment.date}</span>
              </div>
              <div className="flex justify-between">
                <span>Original Amount:</span>
                <span className="font-mono font-bold text-slate-900">
                  LKR {payment.amount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment Method:</span>
                <span>{payment.paymentMethod}</span>
              </div>
            </div>

            {/* Warning Alert */}
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                Issuing this refund will create a negative transaction ledger entry and adjust the corresponding invoice balance due immediately. This action cannot be revoked.
              </div>
            </div>

            {/* Refund Amount */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Refund Amount (LKR) *</label>
              <input
                type="number"
                min={1}
                max={payment.amount}
                required
                value={refundAmount}
                onChange={e => setRefundAmount(Number(e.target.value))}
                className="w-full p-2.5 border border-slate-300 rounded-lg font-mono font-bold text-base text-rose-700"
              />
              <span className="text-[10px] text-slate-400">
                Max refundable: LKR {payment.amount.toLocaleString()}
              </span>
            </div>

            {/* Refund Method */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Disbursement Method *</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Cash">Cash Counter Reversal</option>
                <option value="Bank Transfer">Bank Refund Transfer</option>
                <option value="Credit Card">Card Terminal Refund</option>
                <option value="Credit Note">Patient Credit Balance (Ledger Note)</option>
              </select>
            </div>

            {/* Reason */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Reason for Refund / Credit Note *
              </label>
              <select
                value={refundReason}
                onChange={e => setRefundReason(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white mb-2"
              >
                <option value="Clinical procedure cancelled / treatment plan revised">
                  Clinical procedure cancelled / treatment plan revised
                </option>
                <option value="Billing correction / double payment recorded">
                  Billing correction / double payment recorded
                </option>
                <option value="Patient requested discontinuance of prosthodontic work">
                  Patient requested discontinuance of prosthodontic work
                </option>
                <option value="Retroactive senior citizen / promotional discount approved">
                  Retroactive senior citizen / promotional discount approved
                </option>
                <option value="Insurance copay recalculation / overpayment">
                  Insurance copay recalculation / overpayment
                </option>
                <option value="Other authorized clinical reversal">Other authorized clinical reversal</option>
              </select>
            </div>

            {/* Authorizing Clinician / Manager */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Authorized By (Clinician / Medical Director) *
              </label>
              <input
                type="text"
                required
                value={authorizedBy}
                onChange={e => setAuthorizedBy(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Processing...' : 'Authorize & Process Refund'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
