import React, { useState, useMemo } from 'react';
import {
  Stethoscope,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  FileSignature,
  FileText,
  Printer,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  Pill,
  Layers,
  ArrowRight,
  BadgeAlert,
  Sparkles,
  HelpCircle,
  Eye,
  Check,
  X,
  History,
  Lock,
} from 'lucide-react';
import {
  ClinicalEncounter,
  EncounterStatus,
  Patient,
  User as UserType,
  Branch,
  Appointment,
} from '../../types/dental';

interface ClinicalEncountersViewProps {
  encounters: ClinicalEncounter[];
  patients: Patient[];
  dentists: UserType[];
  branches: Branch[];
  activeBranchId: string;
  currentUser: UserType;
  onOpenEncounter: (patientId: string, encounter?: ClinicalEncounter) => void;
  onUpdateStatus: (id: string, status: EncounterStatus) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
  onNavigateToTab?: (tab: string) => void;
}

const ALL_ENCOUNTER_STATUSES: EncounterStatus[] = [
  'Scheduled',
  'Checked in',
  'Waiting',
  'In consultation',
  'Treatment in progress',
  'Awaiting completion',
  'Completed',
  'Cancelled or no-show',
];

export const ClinicalEncountersView: React.FC<ClinicalEncountersViewProps> = ({
  encounters,
  patients,
  dentists,
  branches,
  activeBranchId,
  currentUser,
  onOpenEncounter,
  onUpdateStatus,
  onSelectPatient,
  onNavigateToTab,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedDentistId, setSelectedDentistId] = useState<string>('All');
  const [selectedVisitType, setSelectedVisitType] = useState<string>('All');
  const [selectedEncounterForPrint, setSelectedEncounterForPrint] = useState<ClinicalEncounter | null>(null);

  // Status Badge Colors (all 8 lifecycle statuses)
  const getStatusBadgeClass = (status: EncounterStatus) => {
    switch (status) {
      case 'Scheduled':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Checked in':
        return 'bg-cyan-50 text-cyan-800 border-cyan-200';
      case 'Waiting':
        return 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse';
      case 'In consultation':
        return 'bg-indigo-50 text-indigo-800 border-indigo-300 font-bold';
      case 'Treatment in progress':
        return 'bg-purple-100 text-purple-900 border-purple-300 font-bold';
      case 'Awaiting completion':
        return 'bg-orange-50 text-orange-800 border-orange-300';
      case 'Completed':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold';
      case 'Cancelled or no-show':
        return 'bg-rose-50 text-rose-800 border-rose-300 line-through';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Filtered Encounters
  const filteredEncounters = useMemo(() => {
    return encounters.filter(enc => {
      const patient = patients.find(p => p.id === enc.patientId);
      const q = searchTerm.toLowerCase();

      const matchesSearch =
        q === '' ||
        enc.encounterNumber.toLowerCase().includes(q) ||
        (enc.patientName && enc.patientName.toLowerCase().includes(q)) ||
        (patient && `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(q)) ||
        enc.chiefComplaint.toLowerCase().includes(q) ||
        enc.diagnoses.some(d => d.toLowerCase().includes(q)) ||
        enc.proceduresPerformed.some(p => p.toLowerCase().includes(q));

      const matchesStatus = selectedStatus === 'All' || enc.status === selectedStatus;
      const matchesDentist = selectedDentistId === 'All' || enc.dentistId === selectedDentistId;
      const matchesVisitType = selectedVisitType === 'All' || enc.visitType === selectedVisitType;

      return matchesSearch && matchesStatus && matchesDentist && matchesVisitType;
    });
  }, [encounters, patients, searchTerm, selectedStatus, selectedDentistId, selectedVisitType]);

  // Statistics across the lifecycle
  const stats = useMemo(() => {
    return {
      total: encounters.length,
      waiting: encounters.filter(e => e.status === 'Waiting' || e.status === 'Checked in').length,
      inChair: encounters.filter(e => e.status === 'In consultation' || e.status === 'Treatment in progress').length,
      awaitingCompletion: encounters.filter(e => e.status === 'Awaiting completion').length,
      completedToday: encounters.filter(e => e.status === 'Completed').length,
      signed: encounters.filter(e => e.isSigned).length,
    };
  }, [encounters]);

  const handleQuickStatus = async (encId: string, newStatus: EncounterStatus) => {
    await onUpdateStatus(encId, newStatus);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Analytical Overview */}
      <div className="bg-gradient-to-r from-teal-950 via-teal-900 to-emerald-950 text-white rounded-2xl p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 backdrop-blur-md">
                <Stethoscope className="w-6 h-6 text-emerald-300" />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Clinical Encounters & Chairside Treatment Records
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-teal-100 mt-1 max-w-3xl leading-relaxed">
              Every patient visit has a dedicated clinical encounter tracking the full lifecycle from check-in to digital sign-off, with procedure templates, anesthesia records, and cross-module linkages.
            </p>
          </div>

          <button
            onClick={() => onOpenEncounter(patients[0]?.id || '')}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 text-xs sm:text-sm font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Start Clinical Encounter</span>
          </button>
        </div>

        {/* Lifecycle Stepper Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-5 border-t border-teal-800/50 text-xs font-mono">
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Total Encounters</span>
            <span className="text-base font-bold text-white">{stats.total}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-amber-200 block font-sans uppercase">Waiting Queue</span>
            <span className="text-base font-bold text-amber-300">{stats.waiting}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-purple-200 block font-sans uppercase">In Chair / Treatment</span>
            <span className="text-base font-bold text-purple-300">{stats.inChair}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-orange-200 block font-sans uppercase">Awaiting Completion</span>
            <span className="text-base font-bold text-orange-300">{stats.awaitingCompletion}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-emerald-200 block font-sans uppercase">Completed Visits</span>
            <span className="text-base font-bold text-emerald-300">{stats.completedToday}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-cyan-200 block font-sans uppercase">Digitally Sealed</span>
            <span className="text-base font-bold text-cyan-200">{stats.signed}</span>
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[300px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search encounter #, patient, complaint, diagnosis, procedure..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 text-xs"
            />
          </div>

          {/* Lifecycle Status Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Lifecycle:</span>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="p-1.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
            >
              <option value="All">All Lifecycle Statuses (8)</option>
              {ALL_ENCOUNTER_STATUSES.map(st => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Dentist Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Clinician:</span>
            <select
              value={selectedDentistId}
              onChange={e => setSelectedDentistId(e.target.value)}
              className="p-1.5 border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Clinicians</option>
              {dentists.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Showing <strong>{filteredEncounters.length}</strong> of <strong>{encounters.length}</strong> clinical encounters
        </div>
      </div>

      {/* Main List of Clinical Encounters */}
      <div className="space-y-4">
        {filteredEncounters.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            <Stethoscope className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-600">No clinical encounters match your criteria.</p>
            <p className="text-slate-400 mt-1">Start a chairside encounter or adjust your search filters.</p>
          </div>
        ) : (
          filteredEncounters.map(enc => {
            const patient = patients.find(p => p.id === enc.patientId);
            const dentist = dentists.find(d => d.id === enc.dentistId);

            return (
              <div
                key={enc.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow p-5 space-y-4"
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-900 text-white shadow-2xs">
                        {enc.encounterNumber}
                      </span>
                      <span className="font-bold text-sm sm:text-base text-slate-900">
                        {enc.visitType}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(enc.status)}`}>
                        {enc.status}
                      </span>
                      {enc.isSigned ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] font-bold flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Signed & Sealed</span>
                        </span>
                      ) : enc.isDraft ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium">
                          Autosaved Draft
                        </span>
                      ) : null}
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 sm:gap-4 pt-0.5">
                      {patient && (
                        <button
                          onClick={() => onSelectPatient(patient.id)}
                          className="font-bold text-teal-800 hover:text-teal-900 hover:underline flex items-center gap-1"
                        >
                          <User className="w-3.5 h-3.5 text-teal-600" />
                          <span>
                            {patient.firstName} {patient.lastName} ({patient.patientNumber})
                          </span>
                        </button>
                      )}
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
                        <span>Doctor: {enc.dentistName || dentist?.name || 'Treating Clinician'}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Date: {enc.date} {enc.startTime ? `(${enc.startTime})` : ''}</span>
                      </span>
                      {enc.appointmentNumber && (
                        <>
                          <span>·</span>
                          <span className="text-slate-600 font-mono">Appt: {enc.appointmentNumber}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions & Lifecycle Status Transition */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Lifecycle Status Quick Switcher */}
                    <select
                      value={enc.status}
                      onChange={e => handleQuickStatus(enc.id, e.target.value as EncounterStatus)}
                      className="text-xs p-1.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
                      title="Update encounter lifecycle status"
                    >
                      {ALL_ENCOUNTER_STATUSES.map(st => (
                        <option key={st} value={st}>
                          Status: {st}
                        </option>
                      ))}
                    </select>

                    {/* Print Button */}
                    <button
                      onClick={() => setSelectedEncounterForPrint(enc)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                      title="Print official encounter report"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>

                    {/* Chairside Editor Launcher */}
                    <button
                      onClick={() => onOpenEncounter(enc.patientId, enc)}
                      className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>{enc.isSigned ? 'View Sealed Record' : 'Open Chairside Record'}</span>
                    </button>
                  </div>
                </div>

                {/* Patient Safety Flags (Allergies / Bleeding / Cardiac) */}
                {patient && (patient.allergies.length > 0 || patient.medicalAlerts.length > 0) && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start gap-2">
                    <BadgeAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold">Medical Alerts & Allergies Flagged: </strong>
                      {patient.allergies.length > 0 && (
                        <span>Allergies: <strong>{patient.allergies.join(', ')}</strong>. </span>
                      )}
                      {patient.medicalAlerts.length > 0 && (
                        <span>Alerts: <strong>{patient.medicalAlerts.join(', ')}</strong>. </span>
                      )}
                      <span className="text-[11px] text-rose-700 block mt-0.5">
                        {enc.medicalHistoryReviewed ? '✓ Medical history confirmed reviewed at chairside.' : '⚠️ Chairside review pending.'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Clinical Substance: Chief Complaint, Diagnoses, Procedures */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Col 1: Chief Complaint & Vitals */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Chief Complaint & Vitals
                    </span>
                    <p className="font-medium text-slate-800 italic">"{enc.chiefComplaint}"</p>
                    {enc.vitals && (enc.vitals.bloodPressure || enc.vitals.pulse) && (
                      <div className="text-[11px] font-mono text-slate-600 pt-1 border-t border-slate-200">
                        {enc.vitals.bloodPressure && <span>BP: <strong>{enc.vitals.bloodPressure}</strong> </span>}
                        {enc.vitals.pulse && <span>Pulse: <strong>{enc.vitals.pulse} bpm</strong> </span>}
                        {enc.vitals.bloodGlucoseMgDl && <span>Glucose: <strong>{enc.vitals.bloodGlucoseMgDl} mg/dL</strong></span>}
                      </div>
                    )}
                  </div>

                  {/* Col 2: Diagnoses & Anesthesia */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Clinical Diagnoses & Local Anesthesia
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {enc.diagnoses.map((d, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-950 font-bold text-[11px]">
                          {d}
                        </span>
                      ))}
                    </div>
                    {enc.anesthesiaDetails && enc.anesthesiaDetails.type !== 'None' && (
                      <div className="text-[11px] text-slate-700 pt-1 border-t border-slate-200">
                        <span className="font-semibold text-slate-900">Anesthesia: </span>
                        <span>{enc.anesthesiaDetails.type} ({enc.anesthesiaDetails.agent}, {enc.anesthesiaDetails.carpulesOrVolume})</span>
                      </div>
                    )}
                  </div>

                  {/* Col 3: Procedures & Operative Notes */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Procedures Performed
                    </span>
                    <div className="space-y-1">
                      {enc.proceduresPerformed.length > 0 ? (
                        enc.proceduresPerformed.map((p, i) => (
                          <div key={i} className="font-medium text-slate-900 flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span>{p}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-slate-400">Examination / Assessment only</span>
                      )}
                    </div>
                    {enc.procedureNotes && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 pt-1 border-t border-slate-200">
                        {enc.procedureNotes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Cross-Module Linkages Bar */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Linked Records:</span>

                    {/* Treatment Plan Link */}
                    {enc.treatmentPlanId ? (
                      <span className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[11px] font-semibold flex items-center gap-1">
                        <Layers className="w-3 h-3 text-teal-600" />
                        <span>Plan: {enc.treatmentPlanId}</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onNavigateToTab && onNavigateToTab('treatment-plans')}
                        className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-teal-800 hover:bg-slate-200 transition-colors"
                      >
                        + Link Plan
                      </button>
                    )}

                    {/* Invoice Link */}
                    {enc.invoiceId ? (
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px] font-semibold flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>Invoice: {enc.invoiceId}</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onNavigateToTab && onNavigateToTab('billing')}
                        className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-emerald-800 hover:bg-slate-200 transition-colors"
                      >
                        + Dispatch Bill
                      </button>
                    )}

                    {/* Prescription Link */}
                    {enc.prescriptionId || (enc.prescriptionsIssued && enc.prescriptionsIssued.length > 0) ? (
                      <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-mono text-[11px] font-semibold flex items-center gap-1">
                        <Pill className="w-3 h-3 text-blue-600" />
                        <span>Rx Issued</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onNavigateToTab && onNavigateToTab('prescriptions')}
                        className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-blue-800 hover:bg-slate-200 transition-colors"
                      >
                        + Issue Rx
                      </button>
                    )}

                    {/* Follow-up Appointment Link */}
                    {enc.nextFollowUpDate || enc.followUpRecommendations ? (
                      <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-mono text-[11px] font-semibold flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-purple-600" />
                        <span>Recall: {enc.nextFollowUpDate || `${enc.recallIntervalMonths || 6} Months`}</span>
                      </span>
                    ) : null}

                    {/* Consent Reference */}
                    {enc.consentReference ? (
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-900 border border-emerald-300 font-medium text-[11px] flex items-center gap-1">
                        <FileSignature className="w-3 h-3 text-emerald-600" />
                        <span>Consent Verified</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Sign-off Information */}
                  {enc.isSigned && (
                    <div className="text-[11px] text-slate-500 font-mono">
                      Cryptographic Seal: <strong>{enc.signatureHash || 'SEALED'}</strong> · {enc.signedAt ? new Date(enc.signedAt).toLocaleDateString() : ''}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* PRINT ENCOUNTER RECORD MODAL */}
      {selectedEncounterForPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <span className="font-bold text-sm flex items-center gap-2">
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Clinical Encounter & Operative Record Summary</span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Document</span>
                </button>
                <button
                  onClick={() => setSelectedEncounterForPrint(null)}
                  className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto space-y-6 text-xs text-slate-800 font-sans print:p-0">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-teal-800 pb-4">
                <div>
                  <h1 className="text-xl font-black text-teal-950 tracking-tight">DENTFLOW CLINICAL DENTAL PRACTICE</h1>
                  <p className="text-[11px] text-slate-500">Official Clinical Encounter & Chairside Treatment Record</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">SLMC Licensed Practice · Colombo, Sri Lanka</p>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-bold text-slate-900">ENCOUNTER #{selectedEncounterForPrint.encounterNumber}</div>
                  <div className="text-slate-500">Date: {selectedEncounterForPrint.date}</div>
                  <div className="text-teal-800 font-semibold">Status: {selectedEncounterForPrint.status}</div>
                </div>
              </div>

              {/* Patient and Dentist info */}
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Patient</span>
                  <div className="font-bold text-sm text-slate-900">
                    {patients.find(p => p.id === selectedEncounterForPrint.patientId)?.firstName}{' '}
                    {patients.find(p => p.id === selectedEncounterForPrint.patientId)?.lastName}
                  </div>
                  <div className="text-slate-600">
                    Patient #{patients.find(p => p.id === selectedEncounterForPrint.patientId)?.patientNumber}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Attending Clinician</span>
                  <div className="font-bold text-sm text-slate-900">
                    {selectedEncounterForPrint.dentistName || 'Dr. Rohan Wickramasinghe'}
                  </div>
                  <div className="text-slate-600">
                    License: {selectedEncounterForPrint.dentistLicenseNumber || 'SLMC-DENT-8841'}
                  </div>
                </div>
              </div>

              {/* Subjective & Objective */}
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="font-bold text-slate-700 block mb-1">Chief Complaint & History:</span>
                  <p className="text-slate-800 italic">"{selectedEncounterForPrint.chiefComplaint}"</p>
                  {selectedEncounterForPrint.historyOfPresentIllness && (
                    <p className="text-slate-600 mt-1">{selectedEncounterForPrint.historyOfPresentIllness}</p>
                  )}
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="font-bold text-slate-700 block mb-1">Clinical Examination & Diagnoses:</span>
                  <p className="text-slate-700">{selectedEncounterForPrint.examinationNotes}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selectedEncounterForPrint.diagnoses.map((d, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-950 font-bold text-[10px]">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="font-bold text-slate-700 block mb-1">Procedures Executed & Operative Notes:</span>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {selectedEncounterForPrint.proceduresPerformed.map((p, i) => (
                      <li key={i} className="font-semibold text-slate-900">{p}</li>
                    ))}
                  </ul>
                  {selectedEncounterForPrint.procedureNotes && (
                    <p className="text-slate-700 mt-2 whitespace-pre-line">{selectedEncounterForPrint.procedureNotes}</p>
                  )}
                </div>

                {selectedEncounterForPrint.postOpInstructions && (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="font-bold text-slate-700 block mb-1">Post-Operative Instructions Given:</span>
                    <p className="text-slate-700">{selectedEncounterForPrint.postOpInstructions}</p>
                  </div>
                )}
              </div>

              {/* Signature Block */}
              <div className="border-t border-slate-300 pt-4 flex justify-between items-end">
                <div>
                  <span className="text-[10px] text-slate-500 block">Digital Verification Hash:</span>
                  <span className="font-mono text-slate-700">{selectedEncounterForPrint.signatureHash || 'AUTHENTICATED-RECORD'}</span>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sm text-slate-900">
                    {selectedEncounterForPrint.signedBy || selectedEncounterForPrint.dentistName}
                  </div>
                  <span className="text-[10px] text-slate-500 block">Registered Dental Surgeon</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
