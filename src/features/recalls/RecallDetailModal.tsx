import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  Calendar,
  Clock,
  User,
  Stethoscope,
  Send,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  FileText,
  MessageSquare,
  Edit,
  Building,
} from 'lucide-react';
import {
  RecallRecord,
  RecallCommunicationLog,
} from '../../types/dental';
import { api } from '../../services/api';

interface RecallDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  recall: RecallRecord;
  onOpenSendReminder?: () => void;
  onStatusUpdated?: (updated: RecallRecord) => void;
  currentUser?: { name?: string };
}

export const RecallDetailModal: React.FC<RecallDetailModalProps> = ({
  isOpen,
  onClose,
  recall,
  onOpenSendReminder,
  onStatusUpdated,
  currentUser,
}) => {
  const [communications, setCommunications] = useState<RecallCommunicationLog[]>([]);
  const [isLoadingComms, setIsLoadingComms] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showStatusSelect, setShowStatusSelect] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>(recall.status);
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [apptDate, setApptDate] = useState<string>(recall.bookedAppointmentDate || '');

  useEffect(() => {
    if (isOpen && recall?.id) {
      loadCommunications();
    }
  }, [isOpen, recall?.id]);

  const loadCommunications = async () => {
    try {
      setIsLoadingComms(true);
      const logs = await api.getRecallCommunications(recall.id);
      setCommunications(logs || []);
    } catch (err) {
      console.error('Failed to load recall communications:', err);
    } finally {
      setIsLoadingComms(false);
    }
  };

  const handleUpdateStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsUpdatingStatus(true);
      const updated = await api.updateRecallStatus(recall.id, {
        status: selectedStatus,
        bookedAppointmentDate: apptDate.trim() || undefined,
        clinicalNotes: statusNotes.trim() || undefined,
        operatorName: currentUser?.name || api.getOperator(),
      });
      if (onStatusUpdated) onStatusUpdated(updated);
      setShowStatusSelect(false);
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!isOpen) return null;

  const isOverdue = recall.isOverdue;
  const isOptedOut = recall.patientOptOutBlocked;
  const isEssential = recall.isEssentialCare;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {recall.recallNumber || 'Recall Record'}
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                  {recall.recallType}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {recall.intervalDescription || '6 Months'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Patient: <span className="font-semibold text-slate-800 dark:text-slate-200">{recall.patientName}</span> | Due Date: <span className="font-semibold text-slate-800 dark:text-slate-200">{recall.dueDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenSendReminder && (
              <button
                onClick={onOpenSendReminder}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <Send className="w-3.5 h-3.5" /> Send Reminder
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Strip */}
        <div className="px-6 py-2.5 bg-slate-100 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Current Status:</span>
            <span className="px-2.5 py-0.5 rounded-full font-bold bg-emerald-600 text-white text-[11px]">
              {recall.status}
            </span>
            {isOverdue && (
              <span className="flex items-center gap-1 text-red-600 dark:text-red-400 font-bold text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5" />
                Overdue by {Math.abs(recall.daysUntilDue || 0)} days
              </span>
            )}
            {recall.contactCount ? (
              <span className="text-slate-500 text-[11px]">
                Reminded {recall.contactCount} time{recall.contactCount > 1 ? 's' : ''} (Last: {recall.lastContactDate})
              </span>
            ) : null}
          </div>

          <button
            onClick={() => setShowStatusSelect(!showStatusSelect)}
            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg flex items-center gap-1 transition"
          >
            <Edit className="w-3.5 h-3.5" /> Update Status
          </button>
        </div>

        {/* Quick Status Update Drawer */}
        {showStatusSelect && (
          <form onSubmit={handleUpdateStatusSubmit} className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border-b border-emerald-200 dark:border-emerald-900/50 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  New Status
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Due Soon">Due Soon</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Booked">Booked</option>
                  <option value="Completed">Completed</option>
                  <option value="Dismissed">Dismissed</option>
                </select>
              </div>

              {selectedStatus === 'Booked' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Booked Appointment Date & Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2026-11-10 10:30 AM"
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Clinical / Progression Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Patient contacted by phone; booked for suture check."
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  className="w-full py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStatusSelect(false)}
                className="px-3 py-1 text-xs text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdatingStatus}
                className="px-4 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                Save Status
              </button>
            </div>
          </form>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Patient Details & Consent Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                <User className="w-4 h-4 text-emerald-600" /> Patient Profile
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {recall.patientName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                <div>Phone: {recall.phone || 'No phone recorded'}</div>
                <div>Email: {recall.patientEmail || 'No email recorded'}</div>
                <div>Patient ID: {recall.patientId}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                <Stethoscope className="w-4 h-4 text-blue-600" /> Clinical Supervisor & Care Type
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {recall.dentistName || 'Clinic Dental Practitioner'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-1">
                <div>Risk Category: <span className="font-semibold text-slate-800 dark:text-slate-200">{recall.clinicalRiskLevel || 'Routine Risk'}</span></div>
                <div>
                  Communication Class:{' '}
                  {isEssential ? (
                    <span className="font-bold text-emerald-600">Essential Clinical Safety Follow-Up</span>
                  ) : (
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Routine Preventive Care</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Consent Status Notification */}
          {isOptedOut && !isEssential ? (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-xl flex items-center gap-2 text-xs text-red-800 dark:text-red-300">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                <strong>Opt-Out Active:</strong> Patient opted out of non-essential recall notifications. Non-essential reminders are suppressed.
              </span>
            </div>
          ) : (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Patient consent verified for recall communications.</span>
              </div>
              <span className="font-semibold">Channel: {recall.patientPreferredChannel || 'SMS'}</span>
            </div>
          )}

          {/* Clinical Rationale & Notes */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-600" />
              Clinical Notes & Follow-Up Objectives
            </h4>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {recall.clinicalNotes || (
                <span className="text-slate-400 italic">No specific clinical instructions recorded.</span>
              )}
            </div>
          </div>

          {/* Communication Logs / Outreach History */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Outreach History & Patient Responses
              </h4>
              <span className="text-[11px] font-semibold text-slate-500">
                {communications.length} attempt{communications.length !== 1 ? 's' : ''}
              </span>
            </div>

            {isLoadingComms ? (
              <div className="py-8 text-center text-xs text-slate-400">
                <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading correspondence history...
              </div>
            ) : communications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No reminder messages dispatched yet.
              </div>
            ) : (
              <div className="space-y-3">
                {communications.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                      c.isOptOutBlocked
                        ? 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold px-2 py-0.5 rounded ${
                            c.isOptOutBlocked
                              ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                              : 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {c.channel}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {c.deliveryStatus}
                        </span>
                        <span className="text-slate-400">by {c.staffName}</span>
                      </div>
                      <span className="text-slate-400">
                        {new Date(c.sentAt).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>

                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {c.message}
                    </p>

                    {c.patientResponse && (
                      <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                        Patient Response: {c.patientResponse}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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
