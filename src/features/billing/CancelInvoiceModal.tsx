import React, { useState } from 'react';
import { Ban, AlertTriangle, ShieldAlert } from 'lucide-react';
import { Invoice } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface CancelInvoiceModalProps {
  invoice: Invoice;
  onInvoiceCancelled: (updatedInvoice: Invoice) => void;
  onClose: () => void;
}

export const CancelInvoiceModal: React.FC<CancelInvoiceModalProps> = ({
  invoice,
  onInvoiceCancelled,
  onClose,
}) => {
  const [reason, setReason] = useState<string>('Clinical documentation error / procedure not rendered');
  const [authorizedBy, setAuthorizedBy] = useState<string>('Dr. Jane Doe (Practice Principal)');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reason.trim()) {
      setError('Please provide a mandatory cancellation reason for clinical audit integrity.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.cancelInvoice(invoice.id, reason, authorizedBy);
      onInvoiceCancelled(res);
      onClose();
    } catch (err: unknown) {
      console.error('Invoice cancellation error:', err);
      setError(getErrorMessage(err) || 'Failed to cancel invoice.');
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
          <div className="p-5 bg-gradient-to-r from-rose-800 to-rose-950 flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-rose-200" />
              <div>
                <h3 className="text-base font-bold">Void / Cancel Invoice</h3>
                <p className="text-xs text-rose-100">
                  Invoice #{invoice.invoiceNumber}
                </p>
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

            {/* Invoice Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-slate-600">
              <div className="flex justify-between">
                <span>Patient:</span>
                <span className="font-bold text-slate-900">{invoice.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Amount:</span>
                <span className="font-mono font-bold">LKR {invoice.total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Already Paid:</span>
                <span className="font-mono text-emerald-700">LKR {invoice.amountPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Balance to be Voided:</span>
                <span className="font-mono text-rose-700">LKR {invoice.balanceDue.toLocaleString()}</span>
              </div>
            </div>

            {/* Warning Message */}
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-700 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                Cancelling this invoice will permanently mark it as <strong>Cancelled</strong>, reset outstanding balance in the patient ledger, and write a financial reversal audit record.
              </div>
            </div>

            {/* Cancellation Reason */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Cancellation Reason *
              </label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white mb-2"
              >
                <option value="Clinical documentation error / procedure not rendered">
                  Clinical documentation error / procedure not rendered
                </option>
                <option value="Treatment plan amended before commencement">
                  Treatment plan amended before commencement
                </option>
                <option value="Duplicate invoice generated in error">
                  Duplicate invoice generated in error
                </option>
                <option value="Pricing recalculated / rebilled under insurance claim">
                  Pricing recalculated / rebilled under insurance claim
                </option>
                <option value="Patient refused treatment at reception">
                  Patient refused treatment at reception
                </option>
              </select>
              <textarea
                rows={2}
                placeholder="Optional additional notes..."
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            {/* Authorized Clinician */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Authorized By *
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
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Confirm Invoice Cancellation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
