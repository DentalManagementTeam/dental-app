import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Edit,
  Tag,
} from 'lucide-react';
import { RecallTemplate } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface RecallTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplatesUpdated?: () => void;
}

const COMMON_RECALL_TYPES = [
  'Routine Checkup',
  'Post-Operative Follow-Up',
  'Treatment Follow-Up',
  'Periodontal Maintenance',
  'Orthodontic Adjustment',
  'Implant Follow-Up',
  'Missed Appointment Recovery',
  'Overdue Treatment Alert',
];

export const RecallTemplatesModal: React.FC<RecallTemplatesModalProps> = ({
  isOpen,
  onClose,
  onTemplatesUpdated,
}) => {
  const [templates, setTemplates] = useState<RecallTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form mode
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [recallType, setRecallType] = useState('Routine Checkup');
  const [defaultChannel, setDefaultChannel] = useState<'SMS' | 'WhatsApp' | 'Email'>('SMS');
  const [subject, setSubject] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [isEssential, setIsEssential] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  const loadTemplates = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const list = await api.getRecallTemplates();
      setTemplates(list || []);
    } catch (err: unknown) {
      console.error('Failed to load templates:', err);
      setError('Failed to fetch templates.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setName('');
    setRecallType('Routine Checkup');
    setDefaultChannel('SMS');
    setSubject('DentFlow Recall Reminder');
    setBodyTemplate('Dear {PatientName}, your {RecallType} is due on {DueDate}. Please call {ClinicPhone} to book with {DoctorName}.');
    setIsEssential(false);
  };

  const handleStartEdit = (tpl: RecallTemplate) => {
    setIsAdding(false);
    setEditingId(tpl.id);
    setName(tpl.name);
    setRecallType(tpl.recallType);
    setDefaultChannel(tpl.defaultChannel as any || 'SMS');
    setSubject(tpl.subject);
    setBodyTemplate(tpl.bodyTemplate);
    setIsEssential(tpl.isEssential);
  };

  const handleCancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
  };

  const handleInsertToken = (token: string) => {
    setBodyTemplate((prev) => prev + token);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !bodyTemplate.trim()) return;

    try {
      setIsSubmitting(true);
      setError(null);
      await api.saveRecallTemplate({
        id: editingId || undefined,
        name: name.trim(),
        recallType,
        defaultChannel,
        subject: subject.trim(),
        bodyTemplate: bodyTemplate.trim(),
        isEssential,
        isActive: true,
      });

      await loadTemplates();
      setIsAdding(false);
      setEditingId(null);
      if (onTemplatesUpdated) onTemplatesUpdated();
    } catch (err: unknown) {
      console.error('Failed to save template:', err);
      setError(getErrorMessage(err) || 'Failed to save template.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Communication Templates & Notification Placeholders
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize automated messages, placeholders, and clinical channels
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isAdding && !editingId && (
              <button
                onClick={handleStartAdd}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" /> New Template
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form Mode */}
          {(isAdding || editingId) ? (
            <form onSubmit={handleSave} className="p-5 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/20 dark:bg-slate-800/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {isAdding ? 'Create Communication Template' : 'Edit Template'}
                </h3>
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Template Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 6-Month Routine Exam & Clean"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Recall Category
                  </label>
                  <select
                    value={recallType}
                    onChange={(e) => setRecallType(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  >
                    {COMMON_RECALL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Default Channel
                  </label>
                  <select
                    value={defaultChannel}
                    onChange={(e) => setDefaultChannel(e.target.value as any)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  >
                    <option value="SMS">SMS Message</option>
                    <option value="WhatsApp">WhatsApp Business</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subject Line / Header
                </label>
                <input
                  type="text"
                  placeholder="e.g. DentFlow Dental Care: Reminder"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  required
                />
              </div>

              {/* Dynamic Tokens Quick Insertion */}
              <div>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Insert Placeholder Tokens:
                </span>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    '{PatientName}',
                    '{DoctorName}',
                    '{DueDate}',
                    '{RecallType}',
                    '{ClinicPhone}',
                    '{BookingLink}',
                    '{ClinicName}',
                  ].map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => handleInsertToken(token)}
                      className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded text-[11px] font-mono transition"
                    >
                      + {token}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={4}
                  value={bodyTemplate}
                  onChange={(e) => setBodyTemplate(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs leading-relaxed"
                  required
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isEssential}
                    onChange={(e) => setIsEssential(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Essential clinical safety template (Permitted under duty of care)</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelForm}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                  >
                    {isSubmitting ? (
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Save Template
                  </button>
                </div>
              </div>
            </form>
          ) : null}

          {/* Templates Grid */}
          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">
              <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading templates...
            </div>
          ) : templates.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-400">
              No communication templates configured yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tpl.name}
                        </h4>
                        <div className="text-xs text-purple-600 dark:text-purple-400 font-semibold mt-0.5">
                          {tpl.recallType}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {tpl.defaultChannel}
                        </span>
                        {tpl.isEssential && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            Essential
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed mb-3">
                      {tpl.bodyTemplate}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      Subject: <span className="font-medium text-slate-700 dark:text-slate-300">{tpl.subject}</span>
                    </span>

                    <button
                      onClick={() => handleStartEdit(tpl)}
                      className="px-2.5 py-1 text-xs font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition flex items-center gap-1"
                    >
                      <Edit className="w-3 h-3" /> Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition"
          >
            Close Templates
          </button>
        </div>
      </div>
    </div>
  );
};
