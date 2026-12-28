import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Share2,
  Building,
  Printer,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  User,
  Stethoscope,
  Paperclip,
  ShieldAlert,
  MessageSquare,
  Edit,
} from 'lucide-react';
import { DentalReferral } from '../../types/dental';
import { api } from '../../services/api';

interface ReferralDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  referral: DentalReferral;
  onOpenUpdateStatus?: () => void;
  onOpenCorrespondence?: () => void;
}

export const ReferralDetailModal: React.FC<ReferralDetailModalProps> = ({
  isOpen,
  onClose,
  referral,
  onOpenUpdateStatus,
  onOpenCorrespondence,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'outcome' | 'letter' | 'correspondence'>('overview');
  const [letterHtml, setLetterHtml] = useState<string>(referral.referralLetterHtml || '');
  const [isLoadingLetter, setIsLoadingLetter] = useState(false);
  const printIframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (isOpen && referral?.id && !letterHtml) {
      loadLetter();
    }
  }, [isOpen, referral?.id]);

  const loadLetter = async () => {
    try {
      setIsLoadingLetter(true);
      const res = await api.getReferralLetterHtml(referral.id);
      setLetterHtml(res.letterHtml);
    } catch (err: unknown) {
      console.error('Failed to load referral letter HTML:', err);
    } finally {
      setIsLoadingLetter(false);
    }
  };

  const handlePrintLetter = () => {
    if (!printIframeRef.current) return;
    const iframeDoc = printIframeRef.current.contentDocument || printIframeRef.current.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(letterHtml || referral.referralLetterHtml || '<p>No letter content generated.</p>');
      iframeDoc.close();
      setTimeout(() => {
        printIframeRef.current?.contentWindow?.focus();
        printIframeRef.current?.contentWindow?.print();
      }, 250);
    }
  };

  if (!isOpen) return null;

  const isOutstanding = referral.isOutstanding ?? (
    referral.status !== 'Treatment Completed' &&
    referral.status !== 'Declined' &&
    referral.status !== 'Closed'
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[90vh]">
        {/* Hidden iframe for printing */}
        <iframe ref={printIframeRef} className="hidden" title="Print Referral Letter" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-md ${
                referral.referralType === 'Internal'
                  ? 'bg-blue-600 text-white shadow-blue-500/20'
                  : 'bg-indigo-600 text-white shadow-indigo-500/20'
              }`}
            >
              {referral.referralType === 'Internal' ? (
                <Building className="w-5 h-5" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Referral: {referral.referralNumber}
                </h2>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    referral.referralType === 'Internal'
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                      : 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  {referral.referralType}
                </span>

                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    referral.priority === 'Emergency'
                      ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                      : referral.priority === 'Two-Week Wait'
                      ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                      : referral.priority === 'Urgent'
                      ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {referral.priority}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Patient: <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.patientName}</span> | Date: {new Date(referral.referralDate).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintLetter}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Official Letter
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status banner */}
        <div className="px-6 py-2.5 bg-slate-100 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Current Status:</span>
            <span className="px-2.5 py-0.5 rounded-full font-bold bg-blue-600 text-white text-[11px]">
              {referral.status}
            </span>
            {isOutstanding && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold text-[11px]">
                <Clock className="w-3.5 h-3.5" />
                Outstanding ({referral.daysOutstanding ?? 0} days active)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onOpenUpdateStatus && (
              <button
                onClick={onOpenUpdateStatus}
                className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg flex items-center gap-1 transition"
              >
                <Edit className="w-3.5 h-3.5" /> Update Status
              </button>
            )}
            {onOpenCorrespondence && (
              <button
                onClick={onOpenCorrespondence}
                className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg flex items-center gap-1 transition"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Correspondence Log
              </button>
            )}
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 bg-white dark:bg-slate-900">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === 'overview'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Clinical Overview
          </button>
          <button
            onClick={() => setActiveTab('outcome')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === 'outcome'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Specialist Outcome & Report
          </button>
          <button
            onClick={() => setActiveTab('letter')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === 'letter'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Official Referral Letter
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Patient & Referring Dentist Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                    <User className="w-4 h-4 text-blue-600" /> Patient Details
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {referral.patientName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                    <div>Phone: {referral.patientPhone || 'Not recorded'}</div>
                    <div>Email: {referral.patientEmail || 'Not recorded'}</div>
                    <div>Patient ID: {referral.patientId}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                    <Stethoscope className="w-4 h-4 text-indigo-600" /> Referring Clinician
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {referral.referringDentistName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                    <div>Clinic: DentFlow Dental Care</div>
                    <div>Referral Date: {new Date(referral.referralDate).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>

              {/* Receiving Specialist Details */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                    <Building className="w-4 h-4 text-blue-600" /> Receiving Specialist & Facility
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded">
                    {referral.receivingSpecialistSpecialty}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Specialist Name:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.receivingSpecialistName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Hospital / Facility:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.receivingProviderFacility || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Contact Phone & Email:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {referral.receivingProviderPhone || 'N/A'} | {referral.receivingProviderEmail || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Address:</span>
                    <span className="text-slate-800 dark:text-slate-200">{referral.receivingProviderAddress || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Clinical Narrative */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Reason for Referral
                  </h4>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 font-medium">
                    {referral.reasonForReferral}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Relevant Clinical Diagnosis
                  </h4>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 font-medium">
                    {referral.relevantDiagnosis}
                  </div>
                </div>

                {/* Teeth & Details */}
                <div className="p-3 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-900 dark:text-blue-300">Teeth Involved:</span>
                    {referral.toothNumbers && referral.toothNumbers.length > 0 ? (
                      <div className="flex gap-1">
                        {referral.toothNumbers.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 bg-blue-600 text-white font-bold text-[11px] rounded"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 italic">None specified</span>
                    )}
                  </div>
                  {referral.toothDetails && (
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">Details: </span>
                      {referral.toothDetails}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Requested Service / Surgical Consultation
                  </h4>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 font-medium">
                    {referral.requestedService}
                  </div>
                </div>

                {referral.supportingDocuments && referral.supportingDocuments.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Supporting Documents Attached
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {referral.supportingDocuments.map((doc, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        >
                          <Paperclip className="w-3.5 h-3.5 text-blue-500" />
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'outcome' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    Specialist Appointment Details
                  </h3>
                  {referral.appointmentDate && (
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                      Scheduled: {new Date(referral.appointmentDate).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Appointment Outcome / Attendance:
                  </span>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                    {referral.appointmentOutcome || (
                      <span className="text-slate-400 italic">No appointment outcome recorded yet. Click 'Update Status' to log attendance.</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  Specialist Clinical Report & Findings
                </h3>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {referral.specialistReport || (
                    <span className="text-slate-400 italic">No specialist report received yet.</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Follow-up Recommendations
                </h3>
                <div className="p-4 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs text-emerald-900 dark:text-emerald-200 whitespace-pre-wrap leading-relaxed">
                  {referral.followUpRecommendations || (
                    <span className="text-slate-400 italic">No follow-up recommendations specified.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'letter' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Official Clinical Referral Letter Preview:</span>
                <button
                  onClick={handlePrintLetter}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Letter
                </button>
              </div>

              {isLoadingLetter ? (
                <div className="py-20 text-center text-xs text-slate-400">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Rendering referral letter...
                </div>
              ) : (
                <div className="border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm bg-white">
                  <div
                    className="p-8 prose prose-sm max-w-none text-slate-800"
                    dangerouslySetInnerHTML={{ __html: letterHtml || referral.referralLetterHtml || '<p>No letter generated.</p>' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
