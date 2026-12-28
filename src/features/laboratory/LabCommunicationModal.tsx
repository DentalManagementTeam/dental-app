import React, { useState, useEffect, useRef } from 'react';
import { X, MessageSquare, Send, Paperclip, Building2, User, Clock, CheckCheck } from 'lucide-react';
import { DentalLabCase, LabCaseCommunication } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface LabCommunicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  labCase: DentalLabCase;
  currentUserName?: string;
}

export const LabCommunicationModal: React.FC<LabCommunicationModalProps> = ({
  isOpen,
  onClose,
  labCase,
  currentUserName = 'Dr. Kasun Rajapaksha',
}) => {
  const [messages, setMessages] = useState<LabCaseCommunication[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [senderType, setSenderType] = useState<'Clinic' | 'Laboratory'>('Clinic');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchCommunications = async () => {
    try {
      setLoading(true);
      const data = await api.getLabCommunications(labCase.id);
      setMessages(data);
    } catch (err) {
      console.error('Error fetching communications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCommunications();
    }
  }, [isOpen, labCase.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    try {
      setSending(true);
      const senderName = senderType === 'Clinic' ? currentUserName : `${labCase.laboratoryName} Technician`;
      const added = await api.addLabCommunication(
        labCase.id,
        inputMessage.trim(),
        senderType,
        senderName,
        attachmentUrl.trim() || undefined
      );

      setMessages((prev) => [...prev, added]);
      setInputMessage('');
      setAttachmentUrl('');
    } catch (err: unknown) {
      alert(`Failed to send communication: ${getErrorMessage(err)}`);
    } finally {
      setSending(false);
    }
  };

  const handlePreset = (text: string) => {
    setInputMessage((prev) => (prev ? `${prev} ${text}` : text));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full h-[650px] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                Laboratory Direct Channel
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border">
                  #{labCase.caseNumber}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {labCase.laboratoryName} &bull; {labCase.applianceType} for {labCase.patientName}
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

        {/* Sender Toggle */}
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Post as:</span>
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setSenderType('Clinic')}
              className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-colors ${
                senderType === 'Clinic'
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Clinic Doctor
            </button>
            <button
              type="button"
              onClick={() => setSenderType('Laboratory')}
              className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-colors ${
                senderType === 'Laboratory'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lab Ceramist
            </button>
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50 text-xs">
          {loading && messages.length === 0 ? (
            <div className="py-12 text-center text-slate-400">Loading communication history...</div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              No messages logged yet. Use this channel to coordinate margin placement, shade photos, or expedite requests.
            </div>
          ) : (
            messages.map((m) => {
              const isClinic = m.senderType === 'Clinic';

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isClinic ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400">
                    {isClinic ? (
                      <>
                        <span className="font-semibold text-teal-800">{m.senderName}</span>
                        <span>&bull;</span>
                        <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </>
                    ) : (
                      <>
                        <Building2 className="w-3 h-3 text-purple-600" />
                        <span className="font-semibold text-purple-800">{m.senderName}</span>
                        <span>&bull;</span>
                        <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl p-3 shadow-2xs leading-relaxed ${
                      isClinic
                        ? 'bg-teal-700 text-white rounded-tr-xs'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.message}</p>
                    {m.attachmentUrl && (
                      <div className="mt-2 pt-1.5 border-t border-white/20 flex items-center gap-1 font-mono text-[10px]">
                        <Paperclip className="w-3 h-3" />
                        <span className="truncate">{m.attachmentUrl}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick presets */}
        <div className="px-4 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5 text-[11px]">
          <span className="text-[10px] text-slate-400 self-center">Presets:</span>
          <button
            type="button"
            onClick={() => handlePreset('Please confirm margin clearance on prep scan.')}
            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            Margin clearance?
          </button>
          <button
            type="button"
            onClick={() => handlePreset('Patient requested expedited delivery prior to wedding date.')}
            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            Expedite request
          </button>
          <button
            type="button"
            onClick={() => handlePreset('HD shade photography uploaded to digital imaging tab.')}
            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            Shade photo added
          </button>
        </div>

        {/* Message Input Form */}
        <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={`Write message to ${senderType === 'Clinic' ? labCase.laboratoryName : 'Clinic Doctor'}...`}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !inputMessage.trim()}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs disabled:bg-slate-300 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="Optional file/attachment URL (e.g. /uploads/photos/margin_check.jpg)..."
              className="flex-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[11px] text-slate-600 font-mono"
            />
          </div>
        </form>
      </div>
    </div>
  );
};
