import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  MessageSquare,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  User,
} from 'lucide-react';
import {
  RecallRecord,
  RecallTemplate,
  RecallCommunicationLog,
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface SendRecallReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  recall: RecallRecord;
  onReminderSent: (log: RecallCommunicationLog) => void;
  currentUser?: { name?: string };
}

export const SendRecallReminderModal: React.FC<SendRecallReminderModalProps> = ({
  isOpen,
  onClose,
  recall,
  onReminderSent,
  currentUser,
}) => {
  const [templates, setTemplates] = useState<RecallTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [channel, setChannel] = useState<'SMS' | 'WhatsApp' | 'Email' | 'Phone Call'>('SMS');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  const loadTemplates = async () => {
    try {
      const list = await api.getRecallTemplates();
      setTemplates(list || []);

      // Auto-select template matching recall type
      const match = list.find((t) => t.recallType === recall.recallType);
      if (match) {
        setSelectedTemplateId(match.id);
        setChannel(match.defaultChannel as any || 'SMS');
        interpolateMessage(match.bodyTemplate);
      } else if (list.length > 0) {
        setSelectedTemplateId(list[0].id);
        setChannel(list[0].defaultChannel as any || 'SMS');
        interpolateMessage(list[0].bodyTemplate);
      }
    } catch (err) {
      console.error('Failed to load templates:', err);
    }
  };

  const interpolateMessage = (bodyTemplate: string) => {
    const interpolated = bodyTemplate
      .replace('{PatientName}', recall.patientName)
      .replace('{ClinicName}', 'DentFlow Premier Dental')
      .replace('{DoctorName}', recall.dentistName || 'your dentist')
      .replace('{ProcedureName}', recall.recallType)
      .replace('{DueDate}', recall.dueDate)
      .replace('{RecallType}', recall.recallType)
      .replace('{BookingLink}', 'https://dentflow.clinic/book')
      .replace('{ClinicPhone}', '+94 11 258 9000');
    setCustomMessage(interpolated);
  };

  const handleTemplateChange = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setChannel(tpl.defaultChannel as any || 'SMS');
      interpolateMessage(tpl.bodyTemplate);
    }
  };

  const isOptedOut = recall.patientOptOutBlocked;
  const isEssential = recall.isEssentialCare;
  const isStrictlyBlocked = isOptedOut && !isEssential;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMessage.trim()) return;

    try {
      setIsSending(true);
      setError(null);
      const log = await api.sendRecallReminder(recall.id, {
        channel,
        templateId: selectedTemplateId || undefined,
        customMessage: customMessage.trim(),
        operatorName: currentUser?.name || api.getOperator(),
      });

      onReminderSent(log);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to dispatch reminder:', err);
      setError(getErrorMessage(err) || 'Failed to dispatch reminder.');
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Dispatch Recall Outreach Reminder
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                To: <span className="font-semibold text-slate-800 dark:text-slate-200">{recall.patientName}</span> ({recall.phone || 'No phone'}) | Due: {recall.dueDate}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSend} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Consent Preference Verification Card */}
          {isStrictlyBlocked ? (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs text-red-800 dark:text-red-300">
                <span className="font-bold block text-sm mb-0.5">
                  Patient Opted Out of Non-Essential Communications
                </span>
                This patient has revoked consent for non-essential recall notifications. In accordance with patient privacy regulations and clinic policy, non-essential reminders are suppressed. Attempting to dispatch will record an opt-out blocked audit log.
              </div>
            </div>
          ) : isEssential && isOptedOut ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-800 dark:text-amber-300">
                <span className="font-bold block text-sm mb-0.5">
                  Essential Post-Operative Clinical Care (Duty-of-Care Authorized)
                </span>
                Although general routine promotional alerts are disabled for this patient, this is classified as an <strong>essential post-surgical / high-risk follow-up</strong>. Direct clinical safety outreach is permitted under practitioner duty-of-care.
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Patient has actively consented to clinical recall reminders.</span>
              </div>
              <span className="font-bold">Preferred: {recall.patientPreferredChannel || 'SMS'}</span>
            </div>
          )}

          {/* Template Selection & Channel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Communication Template
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium"
              >
                <option value="">-- Choose Template --</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.defaultChannel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Delivery Channel
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as any)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium"
              >
                <option value="SMS">SMS Message</option>
                <option value="WhatsApp">WhatsApp Business</option>
                <option value="Email">Email Notification</option>
                <option value="Phone Call">Phone Call / Verbal Outreach</option>
              </select>
            </div>
          </div>

          {/* Custom Message Content */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Message Body (Placeholders resolved)
              </label>
              <span className="text-[11px] text-slate-400">
                {customMessage.length} characters
              </span>
            </div>
            <textarea
              rows={5}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
              required
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending || isStrictlyBlocked}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md ${
                isStrictlyBlocked
                  ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
              }`}
            >
              {isSending ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Sending...
                </>
              ) : isStrictlyBlocked ? (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  Blocked by Opt-Out
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Dispatch Reminder via {channel}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
