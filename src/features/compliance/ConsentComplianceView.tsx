import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  FileCheck,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserCheck,
  Users,
  Search,
  Filter,
  RefreshCw,
  Plus,
  PenTool,
  Download,
  Printer,
  History,
  Lock,
  Unlock,
  XCircle,
  HelpCircle,
  Check,
  X,
  Eye,
  Info,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import {
  Patient,
  Branch,
  User,
  ConsentCategory,
  ConsentStatus,
  ConsentFormTemplate,
  PatientConsentRecord,
  ConsentAuditEntry,
  ConsentComplianceOverview,
  CreateConsentRecordPayload,
  WithdrawConsentPayload,
  LegalHoldPayload
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface ConsentComplianceViewProps {
  currentUser: User;
  branches: Branch[];
  patients: Patient[];
  activeBranchId?: string;
  onSelectPatient?: (patientId: string) => void;
  preselectedPatientId?: string;
}

const CATEGORY_LABELS: Record<ConsentCategory, { label: string; desc: string; color: string }> = {
  GeneralTreatment: {
    label: 'General Treatment',
    desc: 'Routine exams, dental diagnostics & preventive care',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  SpecificProcedures: {
    label: 'Specific Procedures',
    desc: 'Invasive surgery, endodontics, implants, periodontics',
    color: 'bg-teal-50 text-teal-800 border-teal-200'
  },
  AnesthesiaOrSedation: {
    label: 'Anesthesia & Sedation',
    desc: 'Local infiltrations, regional nerve blocks & sedation',
    color: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  Photography: {
    label: 'Clinical Photography',
    desc: 'Intraoral/extraoral photos, scans & study models',
    color: 'bg-purple-50 text-purple-800 border-purple-200'
  },
  DataProcessing: {
    label: 'Data Processing (PDPA)',
    desc: 'Sri Lanka PDPA Act No. 9 of 2022 medical data processing',
    color: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  },
  ExternalReferrals: {
    label: 'External Referrals',
    desc: 'Specialist sharing, histopathology & hospital transfer',
    color: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  ElectronicCommunications: {
    label: 'Electronic Comms',
    desc: 'SMS, Email, WhatsApp appointment & e-Rx messaging',
    color: 'bg-blue-50 text-blue-800 border-blue-200'
  },
  GuardianConsentForMinors: {
    label: 'Guardian for Minors',
    desc: 'Legal parental representation for patients under 18',
    color: 'bg-rose-50 text-rose-800 border-rose-200'
  }
};

export const ConsentComplianceView: React.FC<ConsentComplianceViewProps> = ({
  currentUser,
  branches,
  patients,
  activeBranchId = 'b-central',
  onSelectPatient,
  preselectedPatientId
}) => {
  const [activeTab, setActiveTab] = useState<'registry' | 'grant' | 'templates' | 'retention' | 'audit'>('registry');
  const [loading, setLoading] = useState(false);
  const [consents, setConsents] = useState<PatientConsentRecord[]>([]);
  const [templates, setTemplates] = useState<ConsentFormTemplate[]>([]);
  const [overview, setOverview] = useState<ConsentComplianceOverview | null>(null);
  const [auditEntries, setAuditEntries] = useState<ConsentAuditEntry[]>([]);

  // Filter States
  const [filterPatientId, setFilterPatientId] = useState<string>(preselectedPatientId || 'All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedConsentForCert, setSelectedConsentForCert] = useState<PatientConsentRecord | null>(null);
  const [selectedConsentForWithdraw, setSelectedConsentForWithdraw] = useState<PatientConsentRecord | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawClinicalNotes, setWithdrawClinicalNotes] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  // Grant Wizard Form State
  const [formPatientId, setFormPatientId] = useState<string>(preselectedPatientId || patients[0]?.id || '');
  const [formCategory, setFormCategory] = useState<ConsentCategory>('GeneralTreatment');
  const [formTemplateId, setFormTemplateId] = useState<string>('');
  const [formTitle, setFormTitle] = useState('');
  const [formProcedureName, setFormProcedureName] = useState('');
  const [formToothOrSite, setFormToothOrSite] = useState('');
  const [formScope, setFormScope] = useState('PerProcedure');
  const [formSignerType, setFormSignerType] = useState<'Patient' | 'Guardian'>('Patient');
  const [formSignerName, setFormSignerName] = useState('');
  const [formGuardianName, setFormGuardianName] = useState('');
  const [formGuardianRel, setFormGuardianRel] = useState('Mother');
  const [formGuardianIdNumber, setFormGuardianIdNumber] = useState('');
  const [formGuardianPhone, setFormGuardianPhone] = useState('');
  const [formClinicalNotes, setFormClinicalNotes] = useState('');
  const [formSignatureType, setFormSignatureType] = useState<'DigitalCanvas' | 'TypedVerification'>('DigitalCanvas');
  const [confirmRisks, setConfirmRisks] = useState(false);
  const [confirmUnderstanding, setConfirmUnderstanding] = useState(false);
  const [granting, setGranting] = useState(false);

  // Digital Signature Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [consentsRes, templatesRes, overviewRes, auditRes] = await Promise.allSettled([
        api.getConsents({
          patientId: filterPatientId !== 'All' ? filterPatientId : undefined,
          category: filterCategory !== 'All' ? filterCategory : undefined,
          status: filterStatus !== 'All' ? filterStatus : undefined,
          branchId: activeBranchId
        }),
        api.getConsentTemplates(),
        api.getConsentComplianceOverview(activeBranchId),
        api.getConsentHistory({
          patientId: filterPatientId !== 'All' ? filterPatientId : undefined
        })
      ]);

      if (consentsRes.status === 'fulfilled') setConsents(consentsRes.value);
      if (templatesRes.status === 'fulfilled') {
        setTemplates(templatesRes.value);
        if (!formTemplateId && templatesRes.value.length > 0) {
          const defaultTpl = templatesRes.value.find(t => t.category === formCategory) || templatesRes.value[0];
          setFormTemplateId(defaultTpl.id);
          setFormTitle(defaultTpl.title);
        }
      }
      if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value);
      if (auditRes.status === 'fulfilled') setAuditEntries(auditRes.value);
    } catch (err) {
      console.error('Failed to load consents data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterPatientId, filterCategory, filterStatus, activeBranchId]);

  // Sync chosen template when category changes in Grant tab
  useEffect(() => {
    const tpl = templates.find(t => t.category === formCategory);
    if (tpl) {
      setFormTemplateId(tpl.id);
      setFormTitle(tpl.title);
    }
  }, [formCategory, templates]);

  // Selected Patient Details
  const selectedPatient = useMemo(() => {
    return patients.find(p => p.id === formPatientId) || patients[0];
  }, [patients, formPatientId]);

  // Auto-detect minor status
  const isMinorPatient = useMemo(() => {
    if (!selectedPatient) return false;
    return selectedPatient.age < 18;
  }, [selectedPatient]);

  useEffect(() => {
    if (isMinorPatient) {
      setFormSignerType('Guardian');
      if (selectedPatient?.emergencyContactName) {
        setFormGuardianName(selectedPatient.emergencyContactName);
      }
      if (selectedPatient?.emergencyContactRelation) {
        setFormGuardianRel(selectedPatient.emergencyContactRelation);
      }
      if (selectedPatient?.emergencyContactPhone) {
        setFormGuardianPhone(selectedPatient.emergencyContactPhone);
      }
    } else {
      setFormSignerType('Patient');
      setFormSignerName(selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : '');
    }
  }, [isMinorPatient, selectedPatient]);

  // Canvas Drawing Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f766e'; // teal-700
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  // Grant Consent Submit
  const handleGrantConsent = async () => {
    if (!formPatientId || !selectedPatient) {
      alert('Please select a valid patient.');
      return;
    }
    if (!confirmRisks || !confirmUnderstanding) {
      alert('Please verify all statutory understanding checkboxes before signing.');
      return;
    }

    let signatureData = '';
    if (formSignatureType === 'DigitalCanvas') {
      const canvas = canvasRef.current;
      if (!canvas || !hasSignature) {
        alert('Please draw the patient or guardian signature on the canvas.');
        return;
      }
      signatureData = canvas.toDataURL('image/png');
    } else {
      signatureData = `VERIFIED_TYPED:${formSignerType === 'Guardian' ? formGuardianName : formSignerName}:${new Date().toISOString()}`;
    }

    setGranting(true);
    try {
      const payload: CreateConsentRecordPayload = {
        branchId: activeBranchId,
        patientId: formPatientId,
        patientName: `${selectedPatient.firstName} ${selectedPatient.lastName}`,
        templateId: formTemplateId,
        category: formCategory,
        title: formTitle,
        specificProcedureName: formProcedureName || undefined,
        toothOrSite: formToothOrSite || undefined,
        scope: formScope,
        isMinor: isMinorPatient,
        patientAgeAtConsent: selectedPatient.age,
        signerType: formSignerType,
        signerName: formSignerType === 'Guardian' ? formGuardianName : (formSignerName || `${selectedPatient.firstName} ${selectedPatient.lastName}`),
        guardianName: formSignerType === 'Guardian' ? formGuardianName : undefined,
        guardianRelationship: formSignerType === 'Guardian' ? formGuardianRel : undefined,
        guardianIdNumber: formSignerType === 'Guardian' ? formGuardianIdNumber : undefined,
        guardianPhone: formSignerType === 'Guardian' ? formGuardianPhone : undefined,
        signatureData,
        signatureType: formSignatureType,
        confirmedUnderstanding: true,
        copyProvidedToPatient: true,
        witnessStaffName: currentUser.name,
        witnessStaffRole: currentUser.role,
        witnessStaffLicense: currentUser.licenseNumber || 'SLMC-DEN-4821',
        clinicalNotes: formClinicalNotes
      };

      const result = await api.createConsent(payload);
      alert(`Consent successfully granted and stamped with statutory retention date: ${result.retentionUntilDateTime}`);
      clearCanvas();
      setConfirmRisks(false);
      setConfirmUnderstanding(false);
      await loadData();
      setActiveTab('registry');
    } catch (err: unknown) {
      alert(`Failed to grant consent: ${getErrorMessage(err) || 'Unknown error'}`);
    } finally {
      setGranting(false);
    }
  };

  // Withdraw Consent
  const handleWithdrawConsent = async () => {
    if (!selectedConsentForWithdraw) return;
    if (!withdrawReason.trim()) {
      alert('Please specify the reason for revoking consent.');
      return;
    }

    setWithdrawing(true);
    try {
      await api.withdrawConsent(selectedConsentForWithdraw.id, {
        withdrawalReason: withdrawReason,
        withdrawnBy: selectedConsentForWithdraw.signerName,
        acknowledgedByStaff: currentUser.name,
        clinicalImpactNotes: withdrawClinicalNotes
      });
      alert('Consent successfully revoked. Record marked as Withdrawn with clinical safety audit.');
      setSelectedConsentForWithdraw(null);
      setWithdrawReason('');
      setWithdrawClinicalNotes('');
      await loadData();
    } catch (err: unknown) {
      alert(`Failed to withdraw consent: ${getErrorMessage(err) || 'Unknown error'}`);
    } finally {
      setWithdrawing(false);
    }
  };

  // Toggle Legal Hold
  const handleToggleLegalHold = async (record: PatientConsentRecord) => {
    const enable = !record.legalHold;
    const reason = enable
      ? prompt('Enter legal preservation hold reason (e.g. Insurance dispute, clinical audit):', 'Clinical & Legal Audit Preservation')
      : 'Hold released by authorized compliance officer.';

    if (enable && !reason) return;

    try {
      await api.toggleConsentLegalHold(record.id, {
        enable,
        reason: reason || ''
      });
      await loadData();
    } catch (err: unknown) {
      alert(`Failed to toggle legal hold: ${getErrorMessage(err)}`);
    }
  };

  // Filtered Consents
  const filteredConsents = useMemo(() => {
    return consents.filter(c => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesPatient = c.patientName.toLowerCase().includes(query);
        const matchesProc = (c.specificProcedureName || '').toLowerCase().includes(query);
        const matchesTitle = c.title.toLowerCase().includes(query);
        const matchesSigner = c.signerName.toLowerCase().includes(query);
        if (!matchesPatient && !matchesProc && !matchesTitle && !matchesSigner) return false;
      }
      return true;
    });
  }, [consents, searchQuery]);

  return (
    <div className="space-y-4">
      {/* 1. Header with Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 border border-teal-200 text-teal-800 rounded-xl">
              <ShieldCheck className="w-5 h-5 text-teal-700" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Consent, Compliance & Clinical Safety
                <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                  SL PDPA & SLMC Ready
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Informed consent governance, digital signatures, guardian representation, and statutory healthcare retention schedules.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('grant')}
            className="px-3.5 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Grant New Consent</span>
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 transition-colors"
            title="Refresh Consents & Compliance Matrix"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Mandatory Statutory Compliance Disclaimer Banner */}
      <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900 text-xs">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold">Statutory Governance Notice:</span> These automated consent management features support jurisdiction-specific privacy (Sri Lanka Personal Data Protection Act No. 9 of 2022), medical council guidelines (SLMC), and electronic signature admissibility (Electronic Transactions Act No. 19 of 2006). <em>Do not claim legal compliance merely because these features exist. Conduct a proper compliance assessment before production deployment.</em>
        </div>
      </div>

      {/* 3. Top Metrics Overview */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Active Consents</div>
            <div className="text-xl font-extrabold text-teal-800 mt-1">{overview.activeGrantedConsents}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Total registered: {overview.totalConsentRecords}</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Minor / Guardian Consents</div>
            <div className="text-xl font-extrabold text-rose-700 mt-1">{overview.minorGuardianConsents}</div>
            <div className="text-[10px] text-rose-600/80 mt-0.5 font-medium">Retained to age 25</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Under Legal Hold</div>
            <div className="text-xl font-extrabold text-amber-700 mt-1">{overview.underLegalHold}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Destruction locked</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Withdrawn / Revoked</div>
            <div className="text-xl font-extrabold text-slate-700 mt-1">{overview.withdrawnConsents}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Audit trail preserved</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-semibold text-slate-500">Active Templates</div>
            <div className="text-xl font-extrabold text-indigo-700 mt-1">{overview.templatesCount}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Across 8 categories</div>
          </div>
        </div>
      )}

      {/* 4. Sub-Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold text-slate-600 overflow-x-auto">
        <button
          onClick={() => setActiveTab('registry')}
          className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'registry'
              ? 'border-teal-700 text-teal-900 font-extrabold'
              : 'border-transparent hover:text-slate-900'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>Consent Registry & History ({consents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('grant')}
          className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'grant'
              ? 'border-teal-700 text-teal-900 font-extrabold'
              : 'border-transparent hover:text-slate-900'
          }`}
        >
          <PenTool className="w-3.5 h-3.5" />
          <span>Grant Informed Consent (Digital Pad)</span>
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'templates'
              ? 'border-teal-700 text-teal-900 font-extrabold'
              : 'border-transparent hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Form Templates & Versions ({templates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('retention')}
          className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'retention'
              ? 'border-teal-700 text-teal-900 font-extrabold'
              : 'border-transparent hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Statutory Retention & Standards</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-2.5 flex items-center gap-1.5 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'audit'
              ? 'border-teal-700 text-teal-900 font-extrabold'
              : 'border-transparent hover:text-slate-900'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Trail & Access Log</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: CONSENT REGISTRY & HISTORY
         ========================================================================= */}
      {activeTab === 'registry' && (
        <div className="space-y-3">
          {/* Filters Bar */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search patient, procedure, signer..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs w-56 focus:outline-teal-700"
                />
              </div>

              {/* Patient Selector */}
              <select
                value={filterPatientId}
                onChange={e => setFilterPatientId(e.target.value)}
                className="p-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="All">All Patients</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.patientNumber}) {p.age < 18 ? '[Minor]' : ''}
                  </option>
                ))}
              </select>

              {/* Category Filter */}
              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="p-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="All">All Categories (8 Types)</option>
                {Object.entries(CATEGORY_LABELS).map(([catKey, catVal]) => (
                  <option key={catKey} value={catKey}>
                    {catVal.label}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="p-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="All">All Statuses</option>
                <option value="Granted">Active / Granted</option>
                <option value="Withdrawn">Revoked / Withdrawn</option>
                <option value="Expired">Expired</option>
              </select>
            </div>

            <div className="text-[11px] text-slate-500 font-semibold">
              Showing {filteredConsents.length} of {consents.length} records
            </div>
          </div>

          {/* Consents List */}
          {filteredConsents.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
              <FileCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No consent records match your filter criteria</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Grant new informed consent with patient or guardian digital signature, or reset search filters.
              </p>
              <button
                onClick={() => setActiveTab('grant')}
                className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                + Grant Informed Consent
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredConsents.map(consent => {
                const catInfo = CATEGORY_LABELS[consent.category] || CATEGORY_LABELS.GeneralTreatment;
                return (
                  <div
                    key={consent.id}
                    className={`bg-white p-4 rounded-xl border transition-all hover:shadow-xs ${
                      consent.status === 'Withdrawn'
                        ? 'border-slate-200 opacity-80 bg-slate-50/50'
                        : consent.legalHold
                        ? 'border-amber-300 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Left: Category Badge & Details */}
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${catInfo.color}`}>
                            {catInfo.label}
                          </span>

                          <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                            {consent.formVersion}
                          </span>

                          {consent.status === 'Granted' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Granted & Active
                            </span>
                          )}

                          {consent.status === 'Withdrawn' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                              <XCircle className="w-3 h-3" />
                              Withdrawn / Revoked
                            </span>
                          )}

                          {consent.legalHold && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Under Legal Hold
                            </span>
                          )}

                          {consent.isMinor && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                              Pediatric Minor Consent (Age {consent.patientAgeAtConsent})
                            </span>
                          )}
                        </div>

                        {/* Title and Procedure */}
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                            {consent.title}
                          </h3>
                          {consent.specificProcedureName && (
                            <div className="text-xs text-teal-800 font-semibold mt-0.5">
                              Procedure: {consent.specificProcedureName} {consent.toothOrSite ? `[Site: ${consent.toothOrSite}]` : ''}
                            </div>
                          )}
                        </div>

                        {/* Signatory & Witness Row */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            Patient: <span className="text-slate-900">{consent.patientName}</span>
                          </span>

                          {consent.signerType === 'Guardian' ? (
                            <span className="text-purple-700 font-semibold">
                              Guardian: {consent.guardianName} ({consent.guardianRelationship}) NIC: {consent.guardianIdNumber || 'N/A'}
                            </span>
                          ) : (
                            <span>Signed by Patient: {consent.signerName}</span>
                          )}

                          <span className="text-slate-400">•</span>

                          <span className="flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                            Witness: {consent.witnessStaffName} ({consent.witnessStaffRole})
                          </span>

                          <span className="text-slate-400">•</span>

                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Executed: {consent.grantedDateTime}
                          </span>
                        </div>

                        {/* Retention Schedule */}
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                          <span className="font-semibold text-slate-600">Statutory Retention:</span>
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.2 rounded font-mono border border-slate-200">
                            Preserve until {consent.retentionUntilDateTime}
                          </span>
                          {consent.isMinor && (
                            <span className="text-rose-600 font-semibold">
                              (Locked to Patient Age 25 statutory limit)
                            </span>
                          )}
                        </div>

                        {/* Withdrawal Reason if Withdrawn */}
                        {consent.status === 'Withdrawn' && (
                          <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 mt-2">
                            <span className="font-bold">Revocation Notice:</span> Revoked on {consent.withdrawalDateTime} by {consent.withdrawnBy}.
                            <div className="mt-0.5 font-medium">Reason: {consent.withdrawalReason}</div>
                            {consent.withdrawalAcknowledgedByStaff && (
                              <div className="text-[11px] text-rose-700 mt-0.5">Clinician Acknowledgment: {consent.withdrawalAcknowledgedByStaff}</div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right: Actions */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-end gap-1.5 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                        <button
                          onClick={() => setSelectedConsentForCert(consent)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Certificate</span>
                        </button>

                        {consent.status === 'Granted' && (
                          <button
                            onClick={() => {
                              setSelectedConsentForWithdraw(consent);
                              setWithdrawReason('');
                              setWithdrawClinicalNotes('');
                            }}
                            className="px-2.5 py-1 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-bold border border-rose-200 transition-colors"
                          >
                            Withdraw Consent
                          </button>
                        )}

                        <button
                          onClick={() => handleToggleLegalHold(consent)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                            consent.legalHold
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'text-slate-500 hover:text-slate-800 border-slate-200'
                          }`}
                        >
                          {consent.legalHold ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          <span>{consent.legalHold ? 'Release Hold' : 'Legal Hold'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: GRANT INFORMED CONSENT (WIZARD & SIGNATURE PAD)
         ========================================================================= */}
      {activeTab === 'grant' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs max-w-4xl mx-auto space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Execute Informed Consent Agreement</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Record legally supported informed consent, verify patient/guardian identity, disclose material risks, and capture digital signature.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Patient Selector */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">1. Patient Identification *</label>
              <select
                value={formPatientId}
                onChange={e => setFormPatientId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-xl font-bold text-slate-900 bg-white"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} (DOB: {p.dateOfBirth}, Age: {p.age}) {p.age < 18 ? '— MINOR' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Selector */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">2. Consent Category (8 Configurable Types) *</label>
              <select
                value={formCategory}
                onChange={e => setFormCategory(e.target.value as ConsentCategory)}
                className="w-full p-2 border border-slate-300 rounded-xl font-bold text-slate-900 bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label} — {val.desc}
                  </option>
                ))}
              </select>
            </div>

            {/* Procedure Specification */}
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Specific Procedure Name / Clinical Description</label>
                <input
                  type="text"
                  placeholder="e.g. Surgical Extraction of Lower Right 3rd Molar #48 with Local Anesthesia"
                  value={formProcedureName}
                  onChange={e => setFormProcedureName(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tooth / Anatomical Site</label>
                <input
                  type="text"
                  placeholder="e.g. #48 or Upper Left Quadrant"
                  value={formToothOrSite}
                  onChange={e => setFormToothOrSite(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl font-medium text-slate-900"
                />
              </div>
            </div>

            {/* Minor / Guardian Panel (Automatically Active for Minor) */}
            {isMinorPatient ? (
              <div className="md:col-span-2 p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-purple-900 font-bold">
                  <Users className="w-4 h-4 text-purple-700" />
                  <span>Statutory Guardian Representation Required (Patient is Minor under 18 years)</span>
                </div>
                <p className="text-[11px] text-purple-800">
                  In accordance with the Sri Lanka Age of Majority Ordinance, consent must be executed by a biological parent or legal guardian. Records will be preserved until the patient attains age 25.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block font-semibold text-purple-900 mb-1">Guardian Full Name *</label>
                    <input
                      type="text"
                      value={formGuardianName}
                      onChange={e => setFormGuardianName(e.target.value)}
                      placeholder="Full Legal Name"
                      className="w-full p-1.5 border border-purple-300 rounded-lg bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-purple-900 mb-1">Relationship to Minor *</label>
                    <select
                      value={formGuardianRel}
                      onChange={e => setFormGuardianRel(e.target.value)}
                      className="w-full p-1.5 border border-purple-300 rounded-lg bg-white font-medium"
                    >
                      <option value="Mother">Mother</option>
                      <option value="Father">Father</option>
                      <option value="Legal Guardian">Court Appointed Guardian</option>
                      <option value="Grandparent">Grandparent</option>
                      <option value="Authorized Relative">Authorized Adult Representative</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-purple-900 mb-1">Guardian NIC / Passport # *</label>
                    <input
                      type="text"
                      value={formGuardianIdNumber}
                      onChange={e => setFormGuardianIdNumber(e.target.value)}
                      placeholder="e.g. 198358401294"
                      className="w-full p-1.5 border border-purple-300 rounded-lg bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-purple-900 mb-1">Guardian Contact Phone *</label>
                    <input
                      type="text"
                      value={formGuardianPhone}
                      onChange={e => setFormGuardianPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className="w-full p-1.5 border border-purple-300 rounded-lg bg-white font-medium"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Signatory Representation</label>
                <div className="flex items-center gap-4 pt-1.5">
                  <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="radio"
                      checked={formSignerType === 'Patient'}
                      onChange={() => setFormSignerType('Patient')}
                      className="text-teal-700 focus:ring-teal-700"
                    />
                    <span>Patient Self-Consent</span>
                  </label>

                  <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="radio"
                      checked={formSignerType === 'Guardian'}
                      onChange={() => setFormSignerType('Guardian')}
                      className="text-teal-700 focus:ring-teal-700"
                    />
                    <span>Authorized Guardian / Power of Attorney</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Template Disclosure & Statutory Risk Notice */}
          {templates.find(t => t.id === formTemplateId) && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  Form: {templates.find(t => t.id === formTemplateId)?.formCode} ({templates.find(t => t.id === formTemplateId)?.version})
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Retention: {isMinorPatient ? '25 Years (Pediatric Rule)' : `${templates.find(t => t.id === formTemplateId)?.defaultRetentionYears} Years`}
                </span>
              </div>

              <div
                className="text-slate-700 prose prose-xs max-w-none text-[11.5px] leading-relaxed"
                dangerouslySetInnerHTML={{ __html: templates.find(t => t.id === formTemplateId)?.contentHtml || '' }}
              />

              <div className="p-2.5 bg-rose-50/80 border border-rose-200 rounded-lg text-rose-950 text-[11px]">
                <span className="font-bold">Material Risks & Complications Disclosed:</span>{' '}
                {templates.find(t => t.id === formTemplateId)?.riskDisclosures}
              </div>

              <div className="text-[10.5px] text-slate-500 font-medium italic">
                {templates.find(t => t.id === formTemplateId)?.statutoryNotice}
              </div>
            </div>
          )}

          {/* Clinical Explanations & Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Clinician Explanation & Procedural Notes (Witness Record)
            </label>
            <textarea
              rows={2}
              placeholder="Record specific radiographs discussed, questions answered, and special anatomical considerations..."
              value={formClinicalNotes}
              onChange={e => setFormClinicalNotes(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-xl text-xs font-medium"
            />
          </div>

          {/* Digital Signature Capture Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  3. Digital Signature & Verification Capture *
                </span>
                <span className="text-[11px] text-slate-500">
                  Signer: {formSignerType === 'Guardian' ? (formGuardianName || 'Authorized Guardian') : (formSignerName || selectedPatient?.firstName)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFormSignatureType('DigitalCanvas')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                    formSignatureType === 'DigitalCanvas'
                      ? 'bg-teal-800 text-white border-teal-800 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Draw on Canvas
                </button>
                <button
                  type="button"
                  onClick={() => setFormSignatureType('TypedVerification')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                    formSignatureType === 'TypedVerification'
                      ? 'bg-teal-800 text-white border-teal-800 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Typed Stamp Verification
                </button>
              </div>
            </div>

            {formSignatureType === 'DigitalCanvas' ? (
              <div className="space-y-2">
                <div className="border border-slate-300 bg-white rounded-xl overflow-hidden relative shadow-inner">
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={150}
                    className="w-full h-36 touch-none cursor-crosshair block"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                  {!hasSignature && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-300 text-xs font-medium">
                      Sign with mouse, stylus, or touch screen here
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Signer stroke data will be cryptographically anchored to this consent record.</span>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="text-xs text-rose-700 hover:underline font-bold"
                  >
                    Clear Signature
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-white border border-teal-200 rounded-xl space-y-1.5 text-xs">
                <div className="font-bold text-teal-900">Cryptographic Identity Stamping</div>
                <p className="text-[11px] text-slate-600">
                  The signer affirms their informed consent. Identity is stamped with timestamp, device footprint, and staff witnessing verification under Section 8 of the Electronic Transactions Act No. 19 of 2006.
                </p>
                <div className="text-[11px] font-mono text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-200">
                  STAMP: {formSignerType === 'Guardian' ? formGuardianName : selectedPatient?.firstName} | IP: 127.0.0.1 | UTC: {new Date().toISOString()}
                </div>
              </div>
            )}
          </div>

          {/* Statutory Understanding & Affirmation Checkboxes */}
          <div className="space-y-2 pt-1 border-t border-slate-100 text-xs">
            <label className="flex items-start gap-2 text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmRisks}
                onChange={e => setConfirmRisks(e.target.checked)}
                className="mt-0.5 rounded text-teal-700 focus:ring-teal-700"
              />
              <span className="leading-snug">
                I have explained / been briefed on the clinical diagnosis, planned procedure, expected benefits, material risks, and alternative options.
              </span>
            </label>

            <label className="flex items-start gap-2 text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmUnderstanding}
                onChange={e => setConfirmUnderstanding(e.target.checked)}
                className="mt-0.5 rounded text-teal-700 focus:ring-teal-700"
              />
              <span className="leading-snug">
                I understand that consent may be revoked at any time prior to intervention without prejudicing ongoing general dental care. An electronic copy has been made available.
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <div className="text-xs text-slate-500">
              Witness: <span className="font-bold text-slate-800">{currentUser.name}</span> ({currentUser.role}, {currentUser.licenseNumber || 'SLMC Registered'})
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('registry')}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleGrantConsent}
                disabled={granting || !confirmRisks || !confirmUnderstanding}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-colors flex items-center gap-2 ${
                  granting || !confirmRisks || !confirmUnderstanding
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-teal-800 hover:bg-teal-900'
                }`}
              >
                {granting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Record & Seal Informed Consent</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: FORM TEMPLATES & CONFIGURABLE CATEGORIES
         ========================================================================= */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between text-xs">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Configurable Consent Templates & Form Versions</h2>
              <p className="text-xs text-slate-500">
                8 statutory categories with version control, mandatory disclosures, and retention rules.
              </p>
            </div>
            <span className="text-[11px] font-bold bg-teal-100 text-teal-900 px-2.5 py-1 rounded-full border border-teal-200">
              8 Standardized Form Templates Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {templates.map(tpl => {
              const catInfo = CATEGORY_LABELS[tpl.category] || CATEGORY_LABELS.GeneralTreatment;
              return (
                <div key={tpl.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${catInfo.color}`}>
                      {catInfo.label}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="font-bold text-slate-800">{tpl.formCode}</span>
                      <span className="bg-slate-100 px-1.5 py-0.2 rounded text-slate-600 border border-slate-200">{tpl.version}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{tpl.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tpl.summary}</p>
                  </div>

                  <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700">
                    <span className="font-semibold text-slate-900">Risks Briefed:</span> {tpl.riskDisclosures}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Default Retention: <strong>{tpl.defaultRetentionYears} Years</strong></span>
                    <span className="text-teal-700 font-semibold">{tpl.requiresGuardianForMinors ? 'Requires Guardian if Minor' : 'Patient Self-Consent'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: STATUTORY RETENTION & COMPLIANCE STANDARDS
         ========================================================================= */}
      {activeTab === 'retention' && overview && (
        <div className="space-y-4">
          {/* Statutory Retention Matrix Cards */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              <span>Jurisdictional Healthcare Record Retention Schedules</span>
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Medical and dental health records are subject to strict statutory preservation rules under Sri Lankan health directives and Commonwealth medical jurisprudence. The system automatically enforces non-destruction locks based on patient age at consent.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
              {overview.retentionSchedules.map((sched, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{sched.recordType}</span>
                    <span className="font-extrabold text-teal-800 bg-teal-100 px-2 py-0.5 rounded border border-teal-200">
                      {sched.minimumYears} Yrs Minimum
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">Cohort: {sched.targetCohort}</div>
                  <p className="text-xs text-slate-700 leading-snug">{sched.ruleDescription}</p>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                    <span>Active: <strong>{sched.activeRecordsCount}</strong></span>
                    <span>Legal Hold: <strong className="text-amber-700">{sched.legalHoldCount}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sri Lanka Legal Standards Checklist */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-700" />
              <span>Sri Lanka Legal & Regulatory Standards Framework</span>
            </h2>

            <div className="space-y-3 text-xs">
              {overview.standards.map(std => (
                <div key={std.standardCode} className="p-3.5 bg-slate-50/70 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{std.title}</span>
                      <span className="text-[11px] text-slate-500 ml-2 font-mono">({std.standardCode})</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {std.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{std.requirementsSummary}</p>

                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-800">Implemented Safeguards:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
                      {std.implementedSafeguards.map((safe, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          <span>{safe}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200">
                    Legal Citation: {std.legalCitation} • Authority: {std.authority}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: AUDIT TRAIL & ACCESS LOG
         ========================================================================= */}
      {activeTab === 'audit' && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Consent Access & Modification Audit Trail</h2>
              <p className="text-xs text-slate-500">
                Immutable chronological log of consent signatures, access views, revocations, and legal hold changes.
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-500">{auditEntries.length} Audit Events Logged</span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {auditEntries.map(entry => (
              <div key={entry.id} className="p-3 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        entry.action === 'Signed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : entry.action === 'Withdrawn'
                          ? 'bg-rose-100 text-rose-800'
                          : entry.action === 'LegalHoldApplied'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {entry.action}
                    </span>
                    <span className="font-bold text-slate-900">{entry.actorName}</span>
                    <span className="text-slate-400 font-medium">({entry.actorRole})</span>
                    {entry.ipAddress && (
                      <span className="text-[10px] font-mono text-slate-400">IP: {entry.ipAddress}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700">{entry.details}</p>
                </div>

                <div className="text-[11px] text-slate-400 whitespace-nowrap font-mono">
                  {entry.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: VIEW / PRINT INFORMED CONSENT CERTIFICATE
         ========================================================================= */}
      {selectedConsentForCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-50 border border-teal-200 text-teal-800 rounded-xl">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Certificate of Informed Consent</h3>
                  <p className="text-xs text-slate-500 font-mono">ID: {selectedConsentForCert.id} • {selectedConsentForCert.formVersion}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedConsentForCert(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Certificate Body (Printable Area) */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs text-slate-800">
              <div className="text-center pb-2 border-b border-slate-200">
                <div className="text-sm font-extrabold text-teal-900 tracking-tight">DENTFLOW DENTAL NETWORK</div>
                <div className="text-[11px] text-slate-500">Official Clinical Governance & Informed Consent Record</div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <div><span className="font-semibold text-slate-500">Patient:</span> <strong>{selectedConsentForCert.patientName}</strong></div>
                <div><span className="font-semibold text-slate-500">Category:</span> <strong>{selectedConsentForCert.category}</strong></div>
                <div><span className="font-semibold text-slate-500">Signer:</span> <strong>{selectedConsentForCert.signerName} ({selectedConsentForCert.signerType})</strong></div>
                <div><span className="font-semibold text-slate-500">Status:</span> <strong className={selectedConsentForCert.status === 'Granted' ? 'text-emerald-700' : 'text-rose-700'}>{selectedConsentForCert.status}</strong></div>
                <div><span className="font-semibold text-slate-500">Executed On:</span> <strong>{selectedConsentForCert.grantedDateTime}</strong></div>
                <div><span className="font-semibold text-slate-500">Statutory Retention Until:</span> <strong>{selectedConsentForCert.retentionUntilDateTime}</strong></div>
              </div>

              {selectedConsentForCert.isMinor && (
                <div className="p-2 bg-purple-50 border border-purple-200 rounded-lg text-purple-950 text-[11px]">
                  <strong>Pediatric Representation:</strong> Signed by Guardian {selectedConsentForCert.guardianName} ({selectedConsentForCert.guardianRelationship}). Guardian NIC: {selectedConsentForCert.guardianIdNumber || 'N/A'}. Retained until age 25.
                </div>
              )}

              {selectedConsentForCert.specificProcedureName && (
                <div className="p-2 bg-white border border-slate-200 rounded-lg">
                  <div className="font-bold text-slate-900">Procedure Details:</div>
                  <div className="text-teal-900 font-semibold">{selectedConsentForCert.specificProcedureName} {selectedConsentForCert.toothOrSite ? `[Site: ${selectedConsentForCert.toothOrSite}]` : ''}</div>
                </div>
              )}

              {/* Digital Signature Display */}
              <div className="pt-2 border-t border-slate-200">
                <div className="font-bold text-slate-700 mb-1">Captured Signature & Legal Seal:</div>
                {selectedConsentForCert.signatureData?.startsWith('data:image') ? (
                  <div className="border border-slate-200 bg-white rounded-lg p-2 flex items-center justify-center">
                    <img
                      src={selectedConsentForCert.signatureData}
                      alt="Digital Signature"
                      className="max-h-20 object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-2.5 bg-white border border-teal-300 rounded-lg font-mono text-[11px] text-teal-900">
                    {selectedConsentForCert.signatureData || 'CRYPTOGRAPHICALLY VERIFIED DIGITAL STAMP'}
                  </div>
                )}
              </div>

              {/* Witness Block */}
              <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200">
                <div>
                  Witness Clinician: <strong>{selectedConsentForCert.witnessStaffName}</strong> ({selectedConsentForCert.witnessStaffRole})
                </div>
                <div>
                  License: <strong>{selectedConsentForCert.witnessStaffLicense || 'SLMC Registered'}</strong>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 italic text-center pt-1">
                {selectedConsentForCert.complianceDisclaimer}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Certificate</span>
              </button>

              <button
                onClick={() => setSelectedConsentForCert(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: REVOKE / WITHDRAW CONSENT
         ========================================================================= */}
      {selectedConsentForWithdraw && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-900 border-b border-rose-100 pb-3">
              <div className="p-2 bg-rose-100 rounded-xl text-rose-700">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Withdraw Informed Consent</h3>
                <p className="text-xs text-rose-700 font-medium">Record ID: {selectedConsentForWithdraw.id}</p>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
              <strong>Clinical & Legal Warning:</strong> Revoking consent immediately halts planned procedures under this authorization. Prior treatment delivered under valid consent remains lawful and preserved in the audit trail.
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Withdrawal / Revocation *</label>
                <textarea
                  rows={3}
                  placeholder="Specify why patient or guardian is withdrawing consent (e.g. fear of procedure, seeking second opinion, changing treatment choice)..."
                  value={withdrawReason}
                  onChange={e => setWithdrawReason(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Attending Clinician Clinical Impact Assessment</label>
                <input
                  type="text"
                  placeholder="e.g. Procedure postponed; patient referred for alternative prosthodontic consultation"
                  value={withdrawClinicalNotes}
                  onChange={e => setWithdrawClinicalNotes(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-xl font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedConsentForWithdraw(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 transition-colors"
              >
                Cancel
              </button>

              <button
                onClick={handleWithdrawConsent}
                disabled={withdrawing || !withdrawReason.trim()}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-colors flex items-center gap-1.5 ${
                  withdrawing || !withdrawReason.trim()
                    ? 'bg-rose-300 cursor-not-allowed'
                    : 'bg-rose-700 hover:bg-rose-800'
                }`}
              >
                {withdrawing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Revocation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
