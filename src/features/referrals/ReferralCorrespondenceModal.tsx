import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Send,
  Paperclip,
  Clock,
  User,
  Building,
  AlertCircle,
  FileText,
  CheckCircle,
} from 'lucide-react';
import { DentalReferral, ReferralCommunication } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface ReferralCorrespondenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  referral: DentalReferral;
  currentUser?: { name?: string };
}

export const ReferralCorrespondenceModal: React.FC<ReferralCorrespondenceModalProps> = ({
  isOpen,
  onClose,
  referral,
  currentUser,
}) => {
  const [communications, setCommunications] = useState<ReferralCommunication[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form
  const [senderType, setSenderType] = useState<'Referring Clinic' | 'Receiving Specialist' | 'Patient'>('Referring Clinic');
  const [senderName, setSenderName] = useState<string>(
    currentUser?.name || 'Dr. Rohan Wickramasinghe'
  );
  const [messageType, setMessageType] = useState<
    'Letter Dispatched' | 'Acknowledgement' | 'Appointment Booked' | 'Interim Update' | 'Final Specialist Report' | 'General Note'
  >('Interim Update');
  const [messageText, setMessageText] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');

  useEffect(() => {
    if (isOpen && referral?.id) {
      loadCommunications();
    }
  }, [isOpen, referral?.id]);

  // Adjust default sender name when sender type changes
  const handleSenderTypeChange = (type: 'Referring Clinic' | 'Receiving Specialist' | 'Patient') => {
    setSenderType(type);
    if (type === 'Referring Clinic') {
      setSenderName(currentUser?.name || referral.referringDentistName || 'Clinic Staff');
      setMessageType('Interim Update');
    } else if (type === 'Receiving Specialist') {
      setSenderName(referral.receivingSpecialistName || 'Specialist Consultant');
      setMessageType('Acknowledgement');
    } else {
      setSenderName(referral.patientName || 'Patient');
      setMessageType('General Note');
    }
  };

  const loadCommunications = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const list = await api.getReferralCommunications(referral.id);
      setCommunications(list || []);
    } catch (err: unknown) {
      console.error('Failed to load communications:', err);
      setError('Unable to fetch correspondence history.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    try {
      setIsSending(true);
      setError(null);
      const newComm = await api.addReferralCommunication(referral.id, {
        message: messageText.trim(),
        messageType,
        senderType,
        senderName: senderName.trim(),
        attachmentUrl: attachmentUrl.trim() || undefined,
      });

      setCommunications((prev) => [...prev, newComm]);
      setMessageText('');
      setAttachmentUrl('');
    } catch (err: unknown) {
      console.error('Failed to log correspondence:', err);
      setError(getErrorMessage(err) || 'Failed to post message.');
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Specialist Correspondence & Notes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ref: <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.referralNumber}</span> | Specialist: <span className="font-semibold text-slate-800 dark:text-slate-200">{referral.receivingSpecialistName}</span>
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

        {/* Correspondence Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading correspondence thread...
            </div>
          ) : communications.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <MessageSquare className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              No correspondence logged yet for this referral.
            </div>
          ) : (
            communications.map((comm) => {
              const isClinic = comm.senderType === 'Referring Clinic';
              const isSpecialist = comm.senderType === 'Receiving Specialist';
              return (
                <div
                  key={comm.id}
                  className={`flex flex-col p-4 rounded-xl border transition ${
                    isSpecialist
                      ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-200 dark:border-purple-900/50'
                      : isClinic
                      ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      : 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isSpecialist
                            ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                            : isClinic
                            ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                            : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {comm.senderType}
                      </span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {comm.senderName}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded font-medium">
                        {comm.messageType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3" />
                      {new Date(comm.timestamp).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {comm.message}
                  </p>

                  {comm.attachmentUrl && (
                    <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Attachment:</span>
                      <a
                        href={comm.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-blue-700 break-all"
                      >
                        {comm.attachmentUrl}
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Input Form Footer */}
        <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Sender Channel
              </label>
              <select
                value={senderType}
                onChange={(e) => handleSenderTypeChange(e.target.value as any)}
                className="w-full py-1.5 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Referring Clinic">Referring Clinic</option>
                <option value="Receiving Specialist">Receiving Specialist</option>
                <option value="Patient">Patient</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Sender Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full py-1.5 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={messageType}
                onChange={(e) => setMessageType(e.target.value as any)}
                className="w-full py-1.5 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Interim Update">Interim Update</option>
                <option value="Acknowledgement">Acknowledgement</option>
                <option value="Appointment Booked">Appointment Booked</option>
                <option value="Final Specialist Report">Final Specialist Report</option>
                <option value="Letter Dispatched">Letter Dispatched</option>
                <option value="General Note">General Note</option>
              </select>
            </div>
          </div>

          <div>
            <textarea
              rows={2}
              placeholder="Type message, report extract, or update details..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-1">
              <Paperclip className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Optional attachment reference or URL..."
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                className="w-full max-w-sm py-1 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={isSending || !messageText.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              {isSending ? (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              Log Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
