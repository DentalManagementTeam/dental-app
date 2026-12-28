import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, ShieldCheck, DollarSign, AlertCircle, FileText } from 'lucide-react';
import { DentalClaim } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface AdjudicateClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdjudicate: (data: {
    claimId: string;
    payerClaimControlNumber?: string;
    allowedAmount: number;
    deductibleApplied: number;
    approvedAmount: number;
    rejectedAmount: number;
    patientResponsibility: number;
    status: string;
    rejectionReason?: string;
    rejectionReasonCodes?: string[];
  }) => Promise<void>;
  claim: DentalClaim;
}

export const AdjudicateClaimModal: React.FC<AdjudicateClaimModalProps> = ({
  isOpen,
  onClose,
  onAdjudicate,
  claim,
}) => {
  const [controlNumber, setControlNumber] = useState(claim.payerClaimControlNumber || `ICN-${Date.now()}`);
  const [allowedAmount, setAllowedAmount] = useState<number>(claim.totalBilledAmount);
  const [deductibleApplied, setDeductibleApplied] = useState<number>(0);
  const [approvedAmount, setApprovedAmount] = useState<number>(claim.totalBilledAmount * 0.8);
  const [rejectedAmount, setRejectedAmount] = useState<number>(0);
  const [patientResponsibility, setPatientResponsibility] = useState<number>(claim.totalBilledAmount * 0.2);
  const [status, setStatus] = useState<string>('Approved');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [carcCode, setCarcCode] = useState<string>('CARC-45: Charges exceed fee schedule maximum');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Auto-calculate rejection and patient responsibility
  const handleApprovedChange = (val: number) => {
    setApprovedAmount(val);
    const rej = Math.max(0, claim.totalBilledAmount - val - patientResponsibility);
    setRejectedAmount(rej);
    if (val === 0) {
      setStatus('Rejected');
    } else if (val < claim.totalBilledAmount) {
      setStatus('Partially Approved');
    } else {
      setStatus('Approved');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setError(null);
      await onAdjudicate({
        claimId: claim.id,
        payerClaimControlNumber: controlNumber.trim(),
        allowedAmount: Number(allowedAmount),
        deductibleApplied: Number(deductibleApplied),
        approvedAmount: Number(approvedAmount),
        rejectedAmount: Number(rejectedAmount),
        patientResponsibility: Number(patientResponsibility),
        status,
        rejectionReason: rejectionReason.trim() || (status !== 'Approved' ? 'Payer fee schedule adjudication reduction applied' : undefined),
        rejectionReasonCodes: status !== 'Approved' ? [carcCode] : [],
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to record adjudication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Record Claim Adjudication (EOB / ERA)</h2>
              <p className="text-xs text-indigo-200/80">
                Claim #{claim.claimNumber} | {claim.patientName} | {claim.providerName}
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

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 font-semibold block">Total Claim Billed:</span>
              <span className="text-sm font-extrabold text-slate-900">LKR {claim.totalBilledAmount.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-indigo-600 font-semibold block">Original Estimate:</span>
              <span className="text-sm font-extrabold text-indigo-700">LKR {claim.estimatedInsuranceCoverage.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Current Status:</span>
              <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                {claim.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Payer Claim Control Number (ICN/CCN) *
              </label>
              <input
                type="text"
                required
                value={controlNumber}
                onChange={e => setControlNumber(e.target.value)}
                placeholder="e.g. ICN-2026-990184"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Adjudication Decision Status *
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="Approved">Approved (Full Coverage)</option>
                <option value="Partially Approved">Partially Approved (Reduced Payment)</option>
                <option value="Rejected">Rejected (Claim Error / Needs Correction)</option>
                <option value="Denied">Denied (Non-Covered Service)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                Allowed Amount (Fee Schedule Max)
              </label>
              <input
                type="number"
                min="0"
                value={allowedAmount}
                onChange={e => setAllowedAmount(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-emerald-200 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                Confirmed Approved Insurance Amount *
              </label>
              <input
                type="number"
                min="0"
                value={approvedAmount}
                onChange={e => handleApprovedChange(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-emerald-300 rounded-lg font-extrabold text-emerald-800 text-base"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Deductible Applied to Claim
              </label>
              <input
                type="number"
                min="0"
                value={deductibleApplied}
                onChange={e => setDeductibleApplied(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-rose-900 mb-1">
                Rejected / Disallowed Amount
              </label>
              <input
                type="number"
                min="0"
                value={rejectedAmount}
                onChange={e => setRejectedAmount(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-rose-200 rounded-lg font-bold text-rose-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Final Patient Responsibility (Co-Pay / Deductible)
              </label>
              <input
                type="number"
                min="0"
                value={patientResponsibility}
                onChange={e => setPatientResponsibility(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-800"
              />
            </div>
          </div>

          {status !== 'Approved' && (
            <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 space-y-3">
              <h4 className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Payer Rejection / Disallowance Codes & Reasons</span>
              </h4>

              <div>
                <label className="block text-[11px] font-bold text-rose-900 mb-1">
                  CARC Code (Claim Adjustment Reason Code)
                </label>
                <select
                  value={carcCode}
                  onChange={e => setCarcCode(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-rose-200 rounded-lg font-semibold text-rose-900"
                >
                  <option value="CARC-45: Charges exceed fee schedule maximum">CARC-45: Charges exceed fee schedule maximum</option>
                  <option value="CARC-96: Non-covered charge(s)">CARC-96: Non-covered charge(s) under policy</option>
                  <option value="CARC-16: Claim lacks information needed for adjudication">CARC-16: Lacks information / missing x-ray or tooth surface</option>
                  <option value="CARC-119: Benefit maximum for this time period has been reached">CARC-119: Annual benefit maximum has been reached</option>
                  <option value="CARC-197: Precertification/preauthorization/authorization was absent">CARC-197: Prior authorization absent or expired</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-rose-900 mb-1">
                  Specific Rejection Reason / Remittance Remarks
                </label>
                <textarea
                  rows={2}
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="e.g. Tooth surfaces must be specified for posterior resin restoration D2391."
                  className="w-full text-xs p-2 bg-white border border-rose-200 rounded-lg font-medium"
                />
              </div>
            </div>
          )}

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
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Recording...' : 'Commit Adjudication Decision'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
