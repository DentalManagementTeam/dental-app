import React, { useState, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  DollarSign,
  Download,
  Copy,
  Paperclip,
  Clock,
  ShieldCheck,
  Send,
  Building2,
  Calendar,
  Layers,
} from 'lucide-react';
import { DentalClaim } from '../../types/dental';
import { api } from '../../services/api';

interface ClaimDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  claim: DentalClaim;
  onOpenAdjudicate: (claim: DentalClaim) => void;
  onOpenResubmit: (claim: DentalClaim) => void;
  onOpenReconcile: (claim: DentalClaim) => void;
  onSubmitClaim: (claimId: string) => Promise<void>;
}

export const ClaimDetailModal: React.FC<ClaimDetailModalProps> = ({
  isOpen,
  onClose,
  claim,
  onOpenAdjudicate,
  onOpenResubmit,
  onOpenReconcile,
  onSubmitClaim,
}) => {
  const [activeTab, setActiveTab] = useState<'lines' | 'history' | 'attachments' | 'payload'>('lines');
  const [exportPayload, setExportPayload] = useState<any>(null);
  const [loadingPayload, setLoadingPayload] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && activeTab === 'payload' && !exportPayload) {
      loadPayload();
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const loadPayload = async () => {
    try {
      setLoadingPayload(true);
      const res = await api.exportClaimPayload(claim.id);
      setExportPayload(res);
    } catch (e) {
      console.error('Failed to load export payload', e);
    } finally {
      setLoadingPayload(false);
    }
  };

  const handleCopy = () => {
    if (exportPayload?.payloadData) {
      navigator.clipboard.writeText(exportPayload.payloadData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTransmit = async () => {
    try {
      setIsSubmitting(true);
      await onSubmitClaim(claim.id);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusColors: Record<string, string> = {
    Draft: 'bg-slate-100 text-slate-700 border-slate-200',
    Submitted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Acknowledged: 'bg-blue-50 text-blue-700 border-blue-200',
    'Under Review': 'bg-amber-50 text-amber-700 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Partially Approved': 'bg-teal-50 text-teal-700 border-teal-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    Denied: 'bg-rose-100 text-rose-800 border-rose-300',
    Appealed: 'bg-purple-50 text-purple-700 border-purple-200',
    Reconciled: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Dental Claim #{claim.claimNumber}</h2>
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${statusColors[claim.status] || 'bg-slate-100 text-slate-700'}`}>
                  {claim.status}
                </span>
                {claim.resubmissionCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30">
                    Appeal Rev #{claim.resubmissionCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-indigo-200/80">
                Patient: <span className="font-semibold text-white">{claim.patientName}</span> | Insurer: <span className="font-semibold text-white">{claim.providerName}</span> ({claim.planName})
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

        {/* 3-Stage Financial Separation Banner */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold block text-[11px]">1. Total Billed</span>
            <span className="text-base font-extrabold text-slate-900">LKR {claim.totalBilledAmount.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 block">Date of Service: {claim.dateOfService}</span>
          </div>

          <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 shadow-2xs">
            <span className="text-indigo-600 font-semibold block text-[11px]">2. Estimated Ins. Coverage</span>
            <span className="text-base font-extrabold text-indigo-700">LKR {claim.estimatedInsuranceCoverage.toLocaleString()}</span>
            <span className="text-[10px] text-indigo-500 block font-medium">Pre-adjudication estimate</span>
          </div>

          <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 shadow-2xs">
            <span className="text-emerald-700 font-semibold block text-[11px]">3. Confirmed Approved</span>
            <span className="text-base font-extrabold text-emerald-800">LKR {claim.approvedAmount.toLocaleString()}</span>
            <span className="text-[10px] text-emerald-600 block font-medium">Payer EOB liability</span>
          </div>

          <div className="bg-teal-50/50 p-3 rounded-xl border border-teal-100 shadow-2xs">
            <span className="text-teal-700 font-semibold block text-[11px]">4. Actual Remitted Received</span>
            <span className="text-base font-extrabold text-teal-800">LKR {claim.paymentReceivedAmount.toLocaleString()}</span>
            <span className="text-[10px] text-teal-600 block font-medium">
              {claim.paymentReconciliationStatus} ({claim.payerPaymentReference || 'Pending EFT'})
            </span>
          </div>
        </div>

        {/* Rejection Alert if applicable */}
        {(claim.status === 'Rejected' || claim.status === 'Partially Approved' || claim.status === 'Denied') && (
          <div className="mx-6 mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Payer Adjudication Notice / Disallowance Reason</span>
            </div>
            <p className="text-rose-800 font-medium pl-5">{claim.rejectionReason}</p>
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
        )}

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 flex items-center gap-4 border-b border-slate-200 text-xs font-bold">
          <button
            onClick={() => setActiveTab('lines')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'lines' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Service Lines ({claim.serviceLines.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'history' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Resubmission & Appeal History ({claim.resubmissionHistory?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('attachments')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'attachments' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Paperclip className="w-3.5 h-3.5" />
            <span>Attachments ({claim.attachments?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('payload')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'payload' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>EDI / Electronic Payload</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 max-h-[50vh] overflow-y-auto">
          {activeTab === 'lines' && (
            <div className="space-y-4">
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Procedure</th>
                      <th className="py-2.5 px-2 text-center">Tooth/Surf</th>
                      <th className="py-2.5 px-3 text-right">Billed Fee</th>
                      <th className="py-2.5 px-3 text-right">Allowed</th>
                      <th className="py-2.5 px-3 text-right">Approved</th>
                      <th className="py-2.5 px-3 text-right">Patient Resp</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {claim.serviceLines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono font-bold text-indigo-700">{line.procedureCode}</td>
                        <td className="p-3 font-semibold text-slate-800">{line.procedureName}</td>
                        <td className="p-3 text-center font-medium text-slate-600">
                          {line.toothNumber ? `#${line.toothNumber}` : '-'} {line.toothSurfaces ? `(${line.toothSurfaces})` : ''}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900">LKR {line.billedFee.toLocaleString()}</td>
                        <td className="p-3 text-right font-medium text-slate-600">
                          {line.allowedAmount > 0 ? `LKR ${line.allowedAmount.toLocaleString()}` : '-'}
                        </td>
                        <td className="p-3 text-right font-extrabold text-emerald-700">
                          {line.approvedAmount > 0 ? `LKR ${line.approvedAmount.toLocaleString()}` : '-'}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-800">
                          LKR {line.patientResponsibility.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            line.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                            line.status === 'Partially Approved' ? 'bg-teal-100 text-teal-800' :
                            line.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {line.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Metadata strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Clearinghouse Trace ID:</span>
                  <span className="font-mono font-bold text-slate-700 truncate block">{claim.clearinghouseTraceId || 'Not submitted'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Payer Claim Control #:</span>
                  <span className="font-mono font-bold text-slate-700 truncate block">{claim.payerClaimControlNumber || 'Awaiting EOB'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Submission Mode:</span>
                  <span className="font-bold text-indigo-700">{claim.submissionMode}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Submitted Date:</span>
                  <span className="font-medium text-slate-700">{claim.submissionDate || '-'}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {claim.resubmissionHistory && claim.resubmissionHistory.length > 0 ? (
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {claim.resubmissionHistory.map((h, i) => (
                    <div key={i} className="relative">
                      <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                        {h.iteration}
                      </div>
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            Appeal Iteration #{h.iteration} (via {h.submissionMode})
                          </span>
                          <span className="text-[11px] text-slate-400">{h.submittedAt}</span>
                        </div>
                        <p className="text-indigo-900 font-medium">
                          <span className="font-semibold text-slate-600">Corrections Made: </span>
                          {h.changesSummary}
                        </p>
                        {h.payerResponseNotes && (
                          <p className="text-rose-700 text-[11px]">
                            <span className="font-semibold text-slate-600">Prior Payer Notice: </span>
                            {h.payerResponseNotes}
                          </p>
                        )}
                        <div className="text-[10px] text-slate-400 pt-1">
                          Operator: {h.submittedBy} | Prior Status: {h.priorStatus}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No appeal or resubmission history logged for this claim.
                </div>
              )}
            </div>
          )}

          {activeTab === 'attachments' && (
            <div className="space-y-3">
              {claim.attachments && claim.attachments.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {claim.attachments.map((att, i) => (
                    <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs shrink-0">
                        IMG
                      </div>
                      <div className="truncate grow text-xs">
                        <span className="font-bold text-slate-900 block truncate">{att.title}</span>
                        <span className="text-[11px] text-slate-500 block">{att.imageType}</span>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        Attached
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No attachments associated with this claim.
                </div>
              )}
            </div>
          )}

          {activeTab === 'payload' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Formatted Stream ({exportPayload?.formatType || claim.submissionMode})
                </span>
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied!' : 'Copy Raw Payload'}</span>
                </button>
              </div>

              {loadingPayload ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading formatted stream...</div>
              ) : (
                <pre className="p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl overflow-x-auto max-h-64 border border-slate-800">
                  {exportPayload?.payloadData || 'Click to generate export payload.'}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {claim.status === 'Draft' && (
              <button
                onClick={handleTransmit}
                disabled={isSubmitting}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Transmitting...' : 'Transmit to Insurer'}</span>
              </button>
            )}

            {(claim.status === 'Submitted' || claim.status === 'Acknowledged' || claim.status === 'Under Review' || claim.status === 'Appealed') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAdjudicate(claim);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Record EOB Adjudication</span>
              </button>
            )}

            {(claim.status === 'Rejected' || claim.status === 'Partially Approved' || claim.status === 'Denied') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenResubmit(claim);
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Appeal / Resubmit Claim</span>
              </button>
            )}

            {(claim.status === 'Approved' || claim.status === 'Partially Approved') && claim.paymentReconciliationStatus !== 'Reconciled' && (
              <button
                onClick={() => {
                  onClose();
                  onOpenReconcile(claim);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Reconcile Payment (ERA)</span>
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
