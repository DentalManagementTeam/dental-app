import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  Calendar,
  User,
  Stethoscope,
  Clock,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Plus,
} from 'lucide-react';
import {
  RecallRecord,
  RecallType,
  Patient,
  User as Clinician,
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface CreateRecallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecallCreated: (recall: RecallRecord) => void;
  patients?: Patient[];
  dentists?: Clinician[];
  currentUser?: Clinician;
  activeBranchId?: string;
  preselectedPatientId?: string;
}

const INTERVAL_PRESETS: { label: string; days: number; desc: string }[] = [
  { label: '24 Hours', days: 1, desc: 'Immediate post-op bleeding/pain check' },
  { label: '48 Hours', days: 2, desc: 'Post-surgical swelling/recovery review' },
  { label: '1 Week', days: 7, desc: 'Suture removal & wound healing check' },
  { label: '2 Weeks', days: 14, desc: 'Biopsy / tissue healing / crown delivery' },
  { label: '1 Month', days: 30, desc: 'Restoration review or endo follow-up' },
  { label: '3 Months', days: 90, desc: 'Periodontal maintenance & deep scaling' },
  { label: '4 Months', days: 120, desc: 'High-risk periodontal maintenance' },
  { label: '6 Months', days: 180, desc: 'Routine periodic exam & dental cleaning' },
  { label: '12 Months', days: 365, desc: 'Annual recall & low-risk examination' },
];

export const CreateRecallModal: React.FC<CreateRecallModalProps> = ({
  isOpen,
  onClose,
  onRecallCreated,
  patients = [],
  dentists = [],
  currentUser,
  activeBranchId,
  preselectedPatientId,
}) => {
  const [patientId, setPatientId] = useState<string>(preselectedPatientId || '');
  const [patientSearch, setPatientSearch] = useState<string>('');
  const [recallType, setRecallType] = useState<RecallType>('Routine Checkup');
  const [intervalDays, setIntervalDays] = useState<number>(180);
  const [intervalDescription, setIntervalDescription] = useState<string>('6 Months');
  const [dueDate, setDueDate] = useState<string>('');
  const [dentistName, setDentistName] = useState<string>(
    currentUser?.name || 'Dr. Rohan Wickramasinghe'
  );
  const [clinicalRiskLevel, setClinicalRiskLevel] = useState<
    'Routine Risk' | 'Moderate Risk' | 'High Risk' | 'Post-Surgical Essential'
  >('Routine Risk');
  const [isEssentialCare, setIsEssentialCare] = useState<boolean>(false);
  const [clinicalNotes, setClinicalNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize patient and due date
  useEffect(() => {
    if (isOpen) {
      if (preselectedPatientId) {
        setPatientId(preselectedPatientId);
      }
      recomputeDueDate(intervalDays);
    }
  }, [isOpen, preselectedPatientId]);

  const recomputeDueDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDueDate(d.toISOString().split('T')[0]);
  };

  const handlePresetSelect = (preset: { label: string; days: number }) => {
    setIntervalDays(preset.days);
    setIntervalDescription(preset.label);
    recomputeDueDate(preset.days);
  };

  const handleTypeChange = (type: RecallType) => {
    setRecallType(type);
    if (type === 'Post-Operative Follow-Up') {
      setIntervalDays(2);
      setIntervalDescription('48 Hours');
      recomputeDueDate(2);
      setClinicalRiskLevel('Post-Surgical Essential');
      setIsEssentialCare(true);
      if (!clinicalNotes) {
        setClinicalNotes('Monitor post-surgical healing, assess pain, swelling, and check for signs of infection.');
      }
    } else if (type === 'Periodontal Maintenance') {
      setIntervalDays(90);
      setIntervalDescription('3 Months');
      recomputeDueDate(90);
      setClinicalRiskLevel('Moderate Risk');
      setIsEssentialCare(false);
      if (!clinicalNotes) {
        setClinicalNotes('Periodontal pocket depth reassessment and supportive periodontal debridement.');
      }
    } else if (type === 'Orthodontic Adjustment') {
      setIntervalDays(30);
      setIntervalDescription('1 Month');
      recomputeDueDate(30);
      setClinicalRiskLevel('Routine Risk');
      setIsEssentialCare(false);
    } else if (type === 'Implant Follow-Up') {
      setIntervalDays(14);
      setIntervalDescription('2 Weeks');
      recomputeDueDate(14);
      setClinicalRiskLevel('High Risk');
      setIsEssentialCare(true);
      if (!clinicalNotes) {
        setClinicalNotes('Implant site tissue maturation check and crestal bone radiograph assessment.');
      }
    } else if (type === 'Missed Appointment Recovery') {
      setIntervalDays(2);
      setIntervalDescription('48 Hours');
      recomputeDueDate(2);
      setClinicalRiskLevel('Moderate Risk');
      setIsEssentialCare(false);
    } else if (type === 'Overdue Treatment Alert') {
      setIntervalDays(7);
      setIntervalDescription('1 Week');
      recomputeDueDate(7);
      setClinicalRiskLevel('High Risk');
      setIsEssentialCare(true);
    } else {
      setIntervalDays(180);
      setIntervalDescription('6 Months');
      recomputeDueDate(180);
      setClinicalRiskLevel('Routine Risk');
      setIsEssentialCare(false);
    }
  };

  const selectedPatient = patients.find((p) => p.id === patientId);

  // Check consent preferences
  const patientRecallAlertsDisabled =
    selectedPatient?.communicationPreferences?.recallAlerts === false ||
    selectedPatient?.consentPreferences?.marketingConsent === false;

  const filteredPatients = patients.filter((p) => {
    if (!patientSearch.trim()) return true;
    const q = patientSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!patientId && !selectedPatient) {
      setError('Please select a valid patient.');
      return;
    }
    if (!dueDate) {
      setError('Due date is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: Partial<RecallRecord> = {
        patientId: patientId || selectedPatient?.id || '',
        patientName: selectedPatient?.name || 'Patient',
        phone: selectedPatient?.phone || '',
        patientEmail: selectedPatient?.email || '',
        recallType,
        intervalDescription,
        intervalDays,
        dueDate,
        lastVisitDate: new Date().toISOString().split('T')[0],
        dentistName: dentistName.trim(),
        branchId: activeBranchId,
        clinicalRiskLevel,
        isEssentialCare,
        clinicalNotes: clinicalNotes.trim(),
        status: 'Scheduled',
      };

      const created = await api.saveRecall(payload);
      onRecallCreated(created);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to create recall record:', err);
      setError(getErrorMessage(err) || 'Failed to save recall. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-50 to-teal-50/40 dark:from-slate-800/80 dark:to-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Schedule Clinical Recall & Follow-Up
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure patient preventive recalls, post-op safety checks, and interval schedules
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
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-700 dark:text-red-300 font-medium">{error}</div>
            </div>
          )}

          {/* Patient Selection & Live Consent Status */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Patient Selection <span className="text-red-500">*</span>
              </label>
              {selectedPatient && (
                <div className="flex items-center gap-1.5">
                  {patientRecallAlertsDisabled ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 rounded-full text-[11px] font-bold">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                      Opted Out of Non-Essential Alerts
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 rounded-full text-[11px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Recall Alerts Consented ({selectedPatient.communicationPreferences?.preferredChannel || 'SMS'})
                    </span>
                  )}
                </div>
              )}
            </div>

            {patients.length > 5 ? (
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Search patient by name, phone, or email..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="">-- Choose Patient --</option>
                  {filteredPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone || p.email || 'No contact'})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                <option value="">-- Choose Patient --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.phone || 'No phone'})
                  </option>
                ))}
              </select>
            )}

            {patientRecallAlertsDisabled && !isEssentialCare && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded-lg text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  <strong>Notice:</strong> This patient has opted out of non-essential recall communications. Routine reminder messages will be automatically suppressed to respect patient consent.
                </span>
              </div>
            )}
          </div>

          {/* Recall Category / Type */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Clinical Recall Category <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { type: 'Routine Checkup', label: 'Routine Checkup', icon: '🦷' },
                { type: 'Post-Operative Follow-Up', label: 'Post-Op Follow-Up', icon: '🩺' },
                { type: 'Periodontal Maintenance', label: 'Perio Maintenance', icon: '🌿' },
                { type: 'Orthodontic Adjustment', label: 'Ortho Adjustment', icon: '📐' },
                { type: 'Implant Follow-Up', label: 'Implant Follow-Up', icon: '🔩' },
                { type: 'Treatment Follow-Up', label: 'Treatment Review', icon: '📋' },
                { type: 'Missed Appointment Recovery', label: 'Missed Appt Recovery', icon: '⏱️' },
                { type: 'Overdue Treatment Alert', label: 'Overdue Plan Alert', icon: '⚠️' },
              ].map((item) => {
                const isSelected = recallType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleTypeChange(item.type as RecallType)}
                    className={`p-3 rounded-xl border text-xs text-left font-medium flex flex-col justify-between transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20 font-bold'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base">{item.icon}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <span className="mt-2 text-xs leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dentist Configurable Follow-Up Interval */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" />
                Dentist Configured Follow-up Interval
              </label>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Active: {intervalDescription} ({intervalDays} days)
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {INTERVAL_PRESETS.map((preset) => {
                const isSelected = intervalDays === preset.days && intervalDescription === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                    title={preset.desc}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Custom Interval Days
                </label>
                <input
                  type="number"
                  min={1}
                  max={730}
                  value={intervalDays}
                  onChange={(e) => {
                    const days = parseInt(e.target.value, 10) || 1;
                    setIntervalDays(days);
                    setIntervalDescription(`${days} Days`);
                    recomputeDueDate(days);
                  }}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Due Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* Clinician, Clinical Risk Level & Essential Care Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Supervising Dentist / Practitioner
              </label>
              {dentists.length > 0 ? (
                <select
                  value={dentistName}
                  onChange={(e) => setDentistName(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                >
                  {dentists.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.role || 'Dentist'})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={dentistName}
                  onChange={(e) => setDentistName(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  required
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Clinical Risk Level
              </label>
              <select
                value={clinicalRiskLevel}
                onChange={(e) => setClinicalRiskLevel(e.target.value as any)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium"
              >
                <option value="Routine Risk">Routine Risk (Standard maintenance)</option>
                <option value="Moderate Risk">Moderate Risk (Perio / missed appt monitoring)</option>
                <option value="High Risk">High Risk (Incomplete urgent treatment / implant)</option>
                <option value="Post-Surgical Essential">Post-Surgical Essential (Surgical safety)</option>
              </select>
            </div>
          </div>

          {/* Essential Care Flag */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
            <input
              type="checkbox"
              id="essentialCareToggle"
              checked={isEssentialCare}
              onChange={(e) => setIsEssentialCare(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 mt-0.5"
            />
            <label htmlFor="essentialCareToggle" className="cursor-pointer text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                Essential Post-Operative / Clinical Safety Communication
              </span>
              <span className="text-slate-500 dark:text-slate-400 block mt-0.5">
                Check this for post-surgical recovery monitoring, infection risk, or critical medical follow-ups. Essential clinical communications are permitted under clinical duty-of-care even if general non-essential alerts are disabled.
              </span>
            </label>
          </div>

          {/* Clinical Instructions / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Clinical Instructions & Recall Rationale
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Follow up on tooth #48 extraction site. Check for dry socket signs, trim sutures, evaluate healing."
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Scheduling Recall...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Schedule Recall & Follow-Up
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
