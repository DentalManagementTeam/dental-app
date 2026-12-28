import React, { useState } from 'react';
import { X, ArrowRight, CheckCircle2, AlertOctagon, ShieldCheck, Wrench, UserCheck } from 'lucide-react';
import { DentalLabCase, LabCaseWorkflowStatus } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface UpdateLabCaseStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (payload: {
    status: LabCaseWorkflowStatus;
    notes?: string;
    remakeReason?: string;
    qualityReviewPassed?: boolean;
    qualityReviewNotes?: string;
    operatorName?: string;
  }) => Promise<void>;
  labCase: DentalLabCase;
  defaultOperator?: string;
}

const WORKFLOW_STEPS: LabCaseWorkflowStatus[] = [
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

const REMAKE_REASONS = [
  'Open marginal gap / Poor marginal fit (> 50um)',
  'Shade mismatch against adjacent natural dentition',
  'Overcontoured / Bulky anatomy causing food impaction',
  'Occlusion significantly high / Inadequate interocclusal space',
  'Tight interproximal contact preventing complete seating',
  'Fractured ceramic / Porosity detected during try-in',
  'Patient aesthetic dissatisfaction / Desires different shape',
  'Distorted impression / Scan discrepancy discovered chairside',
  'Implant abutment indexing discrepancy',
];

export const UpdateLabCaseStatusModal: React.FC<UpdateLabCaseStatusModalProps> = ({
  isOpen,
  onClose,
  onUpdateStatus,
  labCase,
  defaultOperator = 'Dr. Kasun Rajapaksha',
}) => {
  // Determine sensible next status default
  const currentIndex = WORKFLOW_STEPS.indexOf(labCase.status);
  const defaultNext = currentIndex >= 0 && currentIndex < WORKFLOW_STEPS.length - 1
    ? WORKFLOW_STEPS[currentIndex + 1]
    : labCase.status;

  const [selectedStatus, setSelectedStatus] = useState<LabCaseWorkflowStatus>(defaultNext);
  const [notes, setNotes] = useState('');
  const [operatorName, setOperatorName] = useState(defaultOperator);

  // Quality Review specific
  const [qualityReviewPassed, setQualityReviewPassed] = useState(true);
  const [checkMarginalFit, setCheckMarginalFit] = useState(true);
  const [checkOcclusion, setCheckOcclusion] = useState(true);
  const [checkShade, setCheckShade] = useState(true);
  const [checkGlaze, setCheckGlaze] = useState(true);
  const [qualityNotes, setQualityNotes] = useState(
    'Marginal integrity verified under magnification. VITA shade match compliant with natural dentition.'
  );

  // Remake specific
  const [remakeReason, setRemakeReason] = useState(REMAKE_REASONS[0]);

  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      await onUpdateStatus({
        status: selectedStatus,
        notes: notes.trim() || undefined,
        remakeReason: selectedStatus === 'Remake or adjustment requested' ? remakeReason : undefined,
        qualityReviewPassed: selectedStatus === 'Quality review' ? qualityReviewPassed : undefined,
        qualityReviewNotes: selectedStatus === 'Quality review' ? qualityNotes : undefined,
        operatorName,
      });

      onClose();
    } catch (err: unknown) {
      alert(`Error updating status: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200">
              <ArrowRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Advance Workflow Status</h3>
              <p className="text-xs text-slate-500 font-mono">
                {labCase.caseNumber} &bull; {labCase.patientName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Current vs Next */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Current Status</span>
              <span className="font-bold text-slate-800">{labCase.status}</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">New Target Status</span>
              <span className="font-bold text-indigo-700">{selectedStatus}</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select New Workflow Status *</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-white"
              required
            >
              {WORKFLOW_STEPS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Special UI if Quality review */}
          {selectedStatus === 'Quality review' && (
            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>Laboratory Quality Control Verification</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkMarginalFit}
                    onChange={(e) => setCheckMarginalFit(e.target.checked)}
                    className="w-3.5 h-3.5 text-amber-600 rounded"
                  />
                  <span>Marginal fit &lt; 30&mu;m</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkOcclusion}
                    onChange={(e) => setCheckOcclusion(e.target.checked)}
                    className="w-3.5 h-3.5 text-amber-600 rounded"
                  />
                  <span>Occlusal contact verified</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkShade}
                    onChange={(e) => setCheckShade(e.target.checked)}
                    className="w-3.5 h-3.5 text-amber-600 rounded"
                  />
                  <span>VITA shade compliance</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkGlaze}
                    onChange={(e) => setCheckGlaze(e.target.checked)}
                    className="w-3.5 h-3.5 text-amber-600 rounded"
                  />
                  <span>Surface glaze & polish</span>
                </label>
              </div>
              <div className="pt-1">
                <label className="block text-[10px] font-semibold text-slate-700 mb-1">Quality Inspection Notes</label>
                <input
                  type="text"
                  value={qualityNotes}
                  onChange={(e) => setQualityNotes(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
          )}

          {/* Special UI if Remake or adjustment requested */}
          {selectedStatus === 'Remake or adjustment requested' && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-rose-900">
                <AlertOctagon className="w-4 h-4 text-rose-600" />
                <span>Remake or Clinical Adjustment Protocol</span>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Failure Reason *</label>
                <select
                  value={remakeReason}
                  onChange={(e) => setRemakeReason(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  {REMAKE_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Transition Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Transition Comments / Audit Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via courier package #COL-8821. Fit confirmed on working cast."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Operator / Clinician Authorizing Transition</label>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 font-medium text-slate-600 hover:text-slate-800 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              {saving ? 'Updating...' : 'Confirm Status Transition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
