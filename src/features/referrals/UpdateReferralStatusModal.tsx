import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  CheckCircle2,
  Calendar,
  FileText,
  Clock,
  Sparkles,
  ClipboardList,
} from 'lucide-react';
import { DentalReferral, ReferralStatus } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface UpdateReferralStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  referral: DentalReferral;
  onStatusUpdated: (updated: DentalReferral) => void;
  currentUser?: { name?: string };
}

const ALL_STATUSES: { value: ReferralStatus; label: string; desc: string }[] = [
  { value: 'Draft', label: 'Draft', desc: 'Referral letter prepared but not yet submitted' },
  { value: 'Submitted', label: 'Submitted / Dispatched', desc: 'Referral dispatched to specialist/hospital' },
  { value: 'Acknowledged', label: 'Acknowledged', desc: 'Receiving specialist acknowledged receipt of referral' },
  { value: 'Appointment Scheduled', label: 'Appointment Scheduled', desc: 'Specialist consultation appointment booked' },
  { value: 'Consultation Completed', label: 'Consultation Completed', desc: 'Patient attended specialist consultation' },
  { value: 'Report Received', label: 'Report Received', desc: 'Specialist clinical report received & reviewed' },
  { value: 'Treatment Completed', label: 'Treatment Completed', desc: 'Specialist care / surgery completed' },
  { value: 'Declined', label: 'Declined', desc: 'Referral declined or cancelled' },
  { value: 'Closed', label: 'Closed', desc: 'Discharged and referral case closed' },
];

export const UpdateReferralStatusModal: React.FC<UpdateReferralStatusModalProps> = ({
  isOpen,
  onClose,
  referral,
  onStatusUpdated,
  currentUser,
}) => {
  const [status, setStatus] = useState<ReferralStatus>(referral.status);
  const [appointmentDate, setAppointmentDate] = useState<string>(
    referral.appointmentDate ? referral.appointmentDate.split('T')[0] : ''
  );
  const [appointmentOutcome, setAppointmentOutcome] = useState<string>(
    referral.appointmentOutcome || ''
  );
  const [specialistReport, setSpecialistReport] = useState<string>(
    referral.specialistReport || ''
  );
  const [followUpRecommendations, setFollowUpRecommendations] = useState<string>(
    referral.followUpRecommendations || ''
  );
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setIsSubmitting(true);
      const updated = await api.updateReferralStatus(referral.id, {
        status,
        appointmentDate: appointmentDate ? new Date(appointmentDate).toISOString() : undefined,
        appointmentOutcome: appointmentOutcome.trim() || undefined,
        specialistReport: specialistReport.trim() || undefined,
        followUpRecommendations: followUpRecommendations.trim() || undefined,
        notes: notes.trim() || undefined,
        operatorName: currentUser?.name || api.getOperator(),
      });

      onStatusUpdated(updated);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to update referral status:', err);
      setError(getErrorMessage(err) || 'Failed to update referral status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-blue-600" />
              Update Referral Status & Clinical Outcome
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ref: <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.referralNumber}</span> | Patient: <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.patientName}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-700 dark:text-red-300 font-medium">{error}</div>
            </div>
          )}

          {/* Status Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
              Referral Status Stage <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ALL_STATUSES.map((s) => {
                const isSelected = status === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatus(s.value)}
                    className={`text-left p-2.5 rounded-xl border text-xs transition flex flex-col justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20 font-bold'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{s.label}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal mt-1 leading-tight">
                      {s.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional / Supplemental details */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-indigo-600" />
              Specialist Consultation & Report Findings
            </h3>

            {/* Appointment Date */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Specialist Appointment Date
              </label>
              <input
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full sm:w-60 py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
              />
            </div>

            {/* Appointment Outcome */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Appointment Outcome / Consultation Notes
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Patient attended consultation. CBCT reviewed, discussed surgical risk of inferior alveolar nerve paresthesia..."
                value={appointmentOutcome}
                onChange={(e) => setAppointmentOutcome(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Specialist Report */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Specialist Report (Findings, Pathology, or Surgical Summary)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Surgical extraction of 38 performed under local anesthesia with buccal guttering and odontosection. Inferior alveolar bundle inspected and intact..."
                value={specialistReport}
                onChange={(e) => setSpecialistReport(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Follow-up Recommendations */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Follow-up Recommendations for Referring Clinic
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Remove sutures in 7 days. Advise warm saline mouthwashes. Patient may resume routine dental hygiene after 48 hours."
                value={followUpRecommendations}
                onChange={(e) => setFollowUpRecommendations(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Audit / Operator Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transition Note (Optional audit trail comment)
            </label>
            <input
              type="text"
              placeholder="e.g. Received specialist report via secure email; filed in clinical notes."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving Status...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Update Status & Outcome
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
