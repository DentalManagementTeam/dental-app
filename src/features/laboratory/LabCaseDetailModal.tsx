import React, { useState, useEffect } from 'react';
import {
  X,
  FlaskConical,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  Calendar,
  Building2,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  AlertOctagon,
  DollarSign,
  Paperclip,
  Edit,
  History,
} from 'lucide-react';
import { DentalLabCase, LabCaseStatusHistory, LabCaseWorkflowStatus } from '../../types/dental';
import { api } from '../../services/api';

interface LabCaseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  labCase: DentalLabCase;
  onOpenStatusModal: () => void;
  onOpenChatModal: () => void;
  onOpenEditModal: () => void;
}

const ALL_WORKFLOW_STEPS: LabCaseWorkflowStatus[] = [
  'Case created',
  'Design or specification confirmed',
  'Sent to laboratory',
  'Received by laboratory',
  'In production',
  'Quality review',
  'Ready for delivery',
  'Received at clinic',
  'Fitted or delivered to patient',
  'Remake or adjustment requested',
  'Closed',
];

export const LabCaseDetailModal: React.FC<LabCaseDetailModalProps> = ({
  isOpen,
  onClose,
  labCase,
  onOpenStatusModal,
  onOpenChatModal,
  onOpenEditModal,
}) => {
  const [history, setHistory] = useState<LabCaseStatusHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoadingHistory(true);
      api.getLabCaseHistory(labCase.id)
        .then((res) => setHistory(res))
        .catch((err) => console.error('Error fetching history:', err))
        .finally(() => setLoadingHistory(false));
    }
  }, [isOpen, labCase.id]);

  if (!isOpen) return null;

  const currentStepIdx = ALL_WORKFLOW_STEPS.indexOf(labCase.status);
  const isRemake = labCase.status === 'Remake or adjustment requested';
  const isClosed = labCase.status === 'Closed' || labCase.status === 'Fitted or delivered to patient';

  const marginRs = (labCase.patientCharge || 0) - labCase.cost;
  const marginPct = labCase.cost > 0 ? Math.round((marginRs / labCase.cost) * 100) : 0;

  const section = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';

  return (
    <div className="fixed inset-0 z-[80] flex bg-white">
      <div className="flex h-full w-full min-w-0 flex-col bg-white">
        <div className="relative flex h-10 shrink-0 items-center gap-2 border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
          <FlaskConical className="relative h-4 w-4 shrink-0" />
          <h2 className="relative min-w-0 truncate text-[15px] font-bold text-white">Case {labCase.caseNumber}</h2>
          <span className="relative hidden truncate text-[11px] text-white/85 md:inline">{labCase.patientName} · {labCase.dentistName}</span>
          <span className={`relative hidden rounded-md px-2 py-0.5 text-[10px] font-bold sm:inline ${isRemake ? 'bg-rose-500 text-white' : 'bg-white/20 text-white'}`}>{labCase.status}</span>
          {labCase.dueUrgency && (
            <span className={`relative hidden rounded-md px-2 py-0.5 text-[10px] font-bold lg:inline ${labCase.dueUrgency === 'Overdue' ? 'bg-rose-500 text-white' : labCase.dueUrgency === 'Due Today' ? 'bg-amber-400 text-[#053824]' : 'bg-white/20 text-white'}`}>{labCase.dueUrgency}</span>
          )}
          <div className="relative ml-auto flex items-center gap-1">
            <button type="button" onClick={onOpenChatModal} title="Open direct communication thread" className="flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#053824]">
              <MessageSquare className="h-3.5 w-3.5" />Lab Chat
            </button>
            <button type="button" onClick={onOpenStatusModal} className="flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D]">
              <ArrowRight className="h-3.5 w-3.5" />Update Status
            </button>
            <button type="button" onClick={onClose} title="Close" className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">

        {/* 11-Step Interactive Stepper */}
        <div className={section}>
          <div className="text-[11px] font-bold text-slate-700 mb-2 uppercase tracking-wider flex items-center justify-between">
            <span>Workflow Progression</span>
            <span className="font-mono text-[10px] text-[#05825D]">
              Step {currentStepIdx + 1} of {ALL_WORKFLOW_STEPS.length}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 text-[10px]">
            {ALL_WORKFLOW_STEPS.slice(0, 9).map((step, idx) => {
              const isPast = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;

              return (
                <div
                  key={step}
                  className={`flex flex-col items-center justify-center rounded-md border p-2 text-center ${
                    isCurrent
                      ? 'border-[#03553c] bg-[#05825D] font-bold text-white'
                      : isPast
                      ? 'border-[#8fd4ae] bg-[#edf7f2] font-medium text-[#053824]'
                      : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  <span className="text-[9px] opacity-70">Step {idx + 1}</span>
                  <span className="truncate max-w-[95px]">{step}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detailed Grid: Specifications & Financials */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs">
          {/* Box 1: Prosthetic Specifications */}
          <div className={`${section} space-y-2`}>
            <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-1.5 flex items-center justify-between">
              <span>Prosthetic Specifications</span>
              <button
                onClick={onOpenEditModal}
                className="flex items-center gap-1 text-[11px] font-semibold text-[#05825D] hover:text-[#03553c]"
              >
                <Edit className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </h4>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Appliance:</span>
                <span className="font-bold text-slate-800">{labCase.applianceType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Material:</span>
                <span className="font-medium text-slate-800">{labCase.material || 'Standard Zirconia'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Tooth Numbers:</span>
                <span className="font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  {labCase.toothNumbers && labCase.toothNumbers.length > 0
                    ? labCase.toothNumbers.join(', ')
                    : 'Arch / Quadrant'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">VITA Shade:</span>
                <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-mono">
                  {labCase.shade}
                </span>
              </div>
              {labCase.treatmentPlanTitle && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Treatment Plan:</span>
                  <span className="font-medium text-slate-700 truncate max-w-[180px]">{labCase.treatmentPlanTitle}</span>
                </div>
              )}
            </div>
          </div>

          {/* Box 2: Laboratory Partner & Timelines */}
          <div className={`${section} space-y-2`}>
            <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-1.5">
              Laboratory & Turnaround Dates
            </h4>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Laboratory Partner:</span>
                <span className="font-bold text-slate-800">{labCase.laboratoryName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Impression / Scan Date:</span>
                <span>{labCase.impressionOrScanDate || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Dispatched Date:</span>
                <span>{labCase.dispatchDate || labCase.sentDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Expected Due Date:</span>
                <span className="font-bold text-teal-800 font-mono">
                  {labCase.expectedCompletionDate || labCase.expectedDate}
                </span>
              </div>
              {labCase.actualCompletionDate && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Actual Delivery Date:</span>
                  <span className="font-bold text-emerald-700 font-mono">{labCase.actualCompletionDate}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Box 3: Cost Tracking & Financial Margin */}
        <div className={`${section} text-xs`}>
          <h4 className="font-bold text-slate-900 mb-2 flex items-center justify-between">
            <span>Cost Tracking & Clinic Revenue</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
              labCase.labPaymentStatus === 'Paid'
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-amber-100 text-amber-800 border-amber-300'
            }`}>
              Lab Invoice: {labCase.labPaymentStatus || 'Pending'}
            </span>
          </h4>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-none border border-slate-300 bg-[#f7fff9] p-2.5">
              <span className="text-[10px] text-slate-400 block">Laboratory Cost</span>
              <span className="text-sm font-bold text-slate-800 font-mono">
                Rs {labCase.cost.toLocaleString()}
              </span>
            </div>
            <div className="rounded-none border border-slate-300 bg-[#f7fff9] p-2.5">
              <span className="text-[10px] text-slate-400 block">Patient Fee Billed</span>
              <span className="text-sm font-bold text-teal-700 font-mono">
                Rs {(labCase.patientCharge || labCase.cost * 1.5).toLocaleString()}
              </span>
            </div>
            <div className="rounded-none border border-slate-300 bg-[#f7fff9] p-2.5">
              <span className="text-[10px] text-slate-400 block">Gross Profit Margin</span>
              <span className="text-sm font-bold text-emerald-600 font-mono">
                Rs {marginRs > 0 ? marginRs.toLocaleString() : (labCase.cost * 0.5).toLocaleString()}
              </span>
            </div>
            <div className="rounded-none border border-slate-300 bg-[#f7fff9] p-2.5">
              <span className="text-[10px] text-slate-400 block">Markup</span>
              <span className="text-sm font-bold text-indigo-600 font-mono">
                +{marginPct > 0 ? marginPct : 50}%
              </span>
            </div>
          </div>
        </div>

        {/* Clinical Instructions & Attachments */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className={`${section} space-y-1.5 text-xs`}>
            <span className="font-semibold text-slate-700 block">Clinical & Occlusal Notes:</span>
            <p className="text-slate-600 font-mono bg-slate-50 p-2.5 rounded-lg border leading-relaxed whitespace-pre-wrap text-[11px]">
              {labCase.notes || 'No special instructions recorded.'}
            </p>
          </div>

          <div className={`${section} space-y-1.5 text-xs`}>
            <span className="font-semibold text-slate-700 block">Digital Attachments & STL Scans:</span>
            {labCase.attachments && labCase.attachments.length > 0 ? (
              <div className="space-y-1">
                {labCase.attachments.map((file, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-1.5 bg-slate-50 border rounded-lg font-mono text-[11px] text-slate-700">
                    <Paperclip className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span className="truncate">{file}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 italic text-[11px]">No digital files attached.</p>
            )}
          </div>
        </div>

        {/* Status Transition Audit History */}
        <div className={`${section} text-xs`}>
          <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
            <History className="w-4 h-4 text-slate-500" />
            <span>Workflow Status & Audit History</span>
          </h4>
          {loadingHistory ? (
            <p className="text-slate-400 py-3">Loading history...</p>
          ) : history.length === 0 ? (
            <p className="text-slate-400 py-3">No previous status transitions recorded.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((h) => (
                <div key={h.id} className="py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-800">{h.newStatus}</span>
                      {h.previousStatus && (
                        <span className="text-[10px] text-slate-400">(from {h.previousStatus})</span>
                      )}
                    </div>
                    {h.notes && <p className="text-[11px] text-slate-500 mt-0.5">{h.notes}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block">
                      {new Date(h.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                    <span className="text-[10px] font-medium text-slate-600">{h.changedBy}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
        <div className="h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
    </div>
  );
};
