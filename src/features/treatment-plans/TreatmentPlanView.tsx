import React, { useState, useMemo } from 'react';
import {
  Layers,
  Plus,
  CheckCircle2,
  Trash2,
  FileSignature,
  DollarSign,
  ShieldCheck,
  Search,
  Filter,
  History,
  Printer,
  Calendar,
  AlertCircle,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Stethoscope,
  Info,
  Check,
  X,
  FileText,
  BadgeAlert,
  ArrowRight,
  ShieldAlert,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  Patient,
  TreatmentPlan,
  TreatmentPlanItem,
  TreatmentPlanStatus,
  TreatmentPlanItemStatus,
  TreatmentPlanPhase,
  TreatmentPlanVersionSnapshot,
  ApproveTreatmentPlanPayload,
  RecordProcedurePerformedPayload,
  User as UserType,
  ToothSurface,
} from '../../types/dental';

interface TreatmentPlanViewProps {
  treatmentPlans: TreatmentPlan[];
  patients: Patient[];
  dentists: UserType[];
  onCreatePlan: (plan: Omit<TreatmentPlan, 'id' | 'planNumber'>) => Promise<void>;
  onApprovePlan: (id: string, payload: ApproveTreatmentPlanPayload | string) => Promise<void>;
  onUpdatePlan?: (id: string, updates: Partial<TreatmentPlan>, changeReason?: string) => Promise<void>;
  onRecordProcedure?: (planId: string, itemId: string, payload: RecordProcedurePerformedPayload) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
}

const COMMON_PROCEDURES = [
  { code: 'D0120', name: 'Periodic Oral Evaluation', category: 'Diagnostic', price: 3500, duration: 20 },
  { code: 'D0150', name: 'Comprehensive Oral Evaluation', category: 'Diagnostic', price: 5500, duration: 30 },
  { code: 'D0220', name: 'Intraoral Periapical X-Ray (Single Film)', category: 'Diagnostic', price: 1800, duration: 10 },
  { code: 'D0330', name: 'Panoramic Dental Radiograph (OPG)', category: 'Diagnostic', price: 6500, duration: 15 },
  { code: 'D1110', name: 'Adult Prophylaxis / Ultrasonic Scaling', category: 'Preventive', price: 8500, duration: 30 },
  { code: 'D1206', name: 'Topical Fluoride Varnish Application', category: 'Preventive', price: 3200, duration: 15 },
  { code: 'D1351', name: 'Pit and Fissure Sealant (Per Tooth)', category: 'Preventive', price: 4200, duration: 20 },
  { code: 'D2391', name: 'Resin Composite — One Surface Posterior', category: 'Restorative', price: 9500, duration: 35 },
  { code: 'D2392', name: 'Resin Composite — Two Surfaces Posterior (MO/DO)', category: 'Restorative', price: 12500, duration: 45 },
  { code: 'D2393', name: 'Resin Composite — Three Surfaces Posterior (MOD)', category: 'Restorative', price: 15500, duration: 55 },
  { code: 'D2332', name: 'Resin Composite — Two Surfaces Anterior', category: 'Restorative', price: 11000, duration: 40 },
  { code: 'D3330', name: 'Molar Endodontic Therapy (Root Canal)', category: 'Endodontics', price: 32000, duration: 75 },
  { code: 'D3320', name: 'Bicuspid Endodontic Therapy (Root Canal)', category: 'Endodontics', price: 26000, duration: 60 },
  { code: 'D2740', name: 'Crown — Porcelain / Ceramic Substrate (Zirconia)', category: 'Prosthodontics', price: 42000, duration: 60 },
  { code: 'D2750', name: 'Crown — Porcelain Fused to High Noble Metal (PFM)', category: 'Prosthodontics', price: 38000, duration: 60 },
  { code: 'D6240', name: 'Pontic — Porcelain Fused to High Noble Metal', category: 'Prosthodontics', price: 36000, duration: 45 },
  { code: 'D4341', name: 'Periodontal Scaling & Root Planing (Per Quadrant)', category: 'Periodontics', price: 14000, duration: 45 },
  { code: 'D7140', name: 'Extraction, Erupted Tooth or Exposed Root', category: 'Oral Surgery', price: 7500, duration: 30 },
  { code: 'D7210', name: 'Surgical Removal of Impacted Tooth', category: 'Oral Surgery', price: 28000, duration: 60 },
  { code: 'D6010', name: 'Surgical Placement of Implant Body (Titanium)', category: 'Implantology', price: 145000, duration: 90 },
  { code: 'D6056', name: 'Prefabricated Implant Abutment', category: 'Implantology', price: 45000, duration: 45 },
];

const STANDARD_PHASES = [
  'Phase 1: Emergency & Pain Relief',
  'Phase 2: Disease Control & Endodontics',
  'Phase 3: Definitive Restorative & Prosthodontics',
  'Phase 4: Maintenance & Prevention',
];

const ALTERNATIVE_OPTIONS = [
  'Option A: Ideal Comprehensive / Implant-Supported',
  'Option B: Conservative / Direct Resin & Bridges',
  'Option C: Minimal Intervention / Staged Maintenance',
];

const ALL_STATUSES: TreatmentPlanStatus[] = [
  'Draft',
  'Awaiting review',
  'Presented to patient',
  'Awaiting consent',
  'Approved',
  'Partially approved',
  'Scheduled',
  'In progress',
  'Completed',
  'On hold',
  'Cancelled',
  'Declined',
];

export const TreatmentPlanView: React.FC<TreatmentPlanViewProps> = ({
  treatmentPlans,
  patients,
  dentists,
  onCreatePlan,
  onApprovePlan,
  onUpdatePlan,
  onRecordProcedure,
  onSelectPatient,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [phaseFilter, setPhaseFilter] = useState<string>('All');
  const [alternativeFilter, setAlternativeFilter] = useState<string>('All');

  // Modal / Drawer states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPlanForConsent, setSelectedPlanForConsent] = useState<TreatmentPlan | null>(null);
  const [selectedPlanForHistory, setSelectedPlanForHistory] = useState<TreatmentPlan | null>(null);
  const [selectedPlanForPrint, setSelectedPlanForPrint] = useState<TreatmentPlan | null>(null);
  const [procedureToRecord, setProcedureToRecord] = useState<{ plan: TreatmentPlan; item: TreatmentPlanItem } | null>(null);

  // Consent modal state
  const [consentSignature, setConsentSignature] = useState('');
  const [consentNotes, setConsentNotes] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [isDeclining, setIsDeclining] = useState(false);
  const [acceptedItemIds, setAcceptedItemIds] = useState<string[]>([]);

  // Record Procedure Performed modal state
  const [procDatePerformed, setProcDatePerformed] = useState(new Date().toISOString().split('T')[0]);
  const [procDentistName, setProcDentistName] = useState(dentists[0]?.name || 'Dr. Rohan Wickramasinghe');
  const [procToothNumber, setProcToothNumber] = useState<number | undefined>(undefined);
  const [procSurfaces, setProcSurfaces] = useState<string[]>([]);
  const [procMaterials, setProcMaterials] = useState<string>('Filtek Z250 Composite Shade A2, 3M Scotchbond Universal Adhesive');
  const [procClinicalNotes, setProcClinicalNotes] = useState('');
  const [procCreateInvoice, setProcCreateInvoice] = useState(true);
  const [procScheduleFollowUp, setProcScheduleFollowUp] = useState(false);
  const [procFollowUpDays, setProcFollowUpDays] = useState(14);
  const [isSubmittingProc, setIsSubmittingProc] = useState(false);

  // Create Plan Form state
  const [isCreateFullScreen, setIsCreateFullScreen] = useState(true);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('All');
  const [selectedToothForAssignment, setSelectedToothForAssignment] = useState<number | null>(16);
  const [selectedSurfacesForAssignment, setSelectedSurfacesForAssignment] = useState<string[]>(['M', 'O']);
  const [activePlanPhaseTab, setActivePlanPhaseTab] = useState<string>('All');

  const [newPatientId, setNewPatientId] = useState(patients[0]?.id || '');
  const [newDentistId, setNewDentistId] = useState(dentists[0]?.id || '');
  const [newTitle, setNewTitle] = useState('Phased Comprehensive Oral Rehabilitation');
  const [newDiagnosis, setNewDiagnosis] = useState('Generalized Chronic Periodontitis, Recurrent Caries on #16 MO & #26 DO');
  const [newAlternativeOption, setNewAlternativeOption] = useState(ALTERNATIVE_OPTIONS[0]);
  const [newRelatedEncounter, setNewRelatedEncounter] = useState('ENC-2026-0042');
  const [newPlanItems, setNewPlanItems] = useState<Array<Omit<TreatmentPlanItem, 'id'>>>([
    {
      procedureCode: 'D1110',
      procedureName: 'Adult Prophylaxis / Ultrasonic Scaling',
      description: 'Full mouth supra and subgingival ultrasonic debridement',
      category: 'Preventive',
      phase: 'Phase 1: Emergency & Pain Relief',
      priority: 'Urgent / Immediate',
      unitPrice: 8500,
      quantity: 1,
      discount: 0,
      tax: 0,
      estimatedTotal: 8500,
      insuranceEstimate: 4000,
      patientResponsibilityEstimate: 4500,
      status: 'Proposed',
      estimatedDurationMinutes: 30,
    },
    {
      procedureCode: 'D2392',
      procedureName: 'Resin Composite — Two Surfaces Posterior (MO/DO)',
      toothNumber: 16,
      surfaces: ['M', 'O'],
      description: 'Direct light-cured nanohybrid composite restoration',
      category: 'Restorative',
      phase: 'Phase 2: Disease Control & Endodontics',
      priority: 'High',
      unitPrice: 12500,
      quantity: 1,
      discount: 0,
      tax: 0,
      estimatedTotal: 12500,
      insuranceEstimate: 6000,
      patientResponsibilityEstimate: 6500,
      status: 'Proposed',
      estimatedDurationMinutes: 45,
    },
    {
      procedureCode: 'D2740',
      procedureName: 'Crown — Porcelain / Ceramic Substrate (Zirconia)',
      toothNumber: 16,
      description: 'Monolithic high-translucency multi-layered zirconia crown',
      category: 'Prosthodontics',
      phase: 'Phase 3: Definitive Restorative & Prosthodontics',
      priority: 'Medium',
      unitPrice: 42000,
      quantity: 1,
      discount: 2000,
      tax: 0,
      estimatedTotal: 40000,
      insuranceEstimate: 16000,
      patientResponsibilityEstimate: 24000,
      status: 'Proposed',
      estimatedDurationMinutes: 60,
    },
  ]);

  // Quick Adder
  const handleQuickAdd = (proc: typeof COMMON_PROCEDURES[0]) => {
    const insurance = Math.round(proc.price * 0.4);
    const patientDue = proc.price - insurance;

    // Auto-detect phase from category
    let phase = STANDARD_PHASES[1];
    if (proc.category === 'Diagnostic' || proc.category === 'Preventive') {
      phase = STANDARD_PHASES[0];
    } else if (proc.category === 'Prosthodontics' || proc.category === 'Implantology') {
      phase = STANDARD_PHASES[2];
    }

    const needsTooth = ['Restorative', 'Endodontics', 'Prosthodontics', 'Periodontics', 'Oral Surgery', 'Implantology'].includes(proc.category);

    setNewPlanItems([
      ...newPlanItems,
      {
        procedureCode: proc.code,
        procedureName: proc.name,
        category: proc.category,
        phase,
        priority: 'High',
        toothNumber: needsTooth ? (selectedToothForAssignment || undefined) : undefined,
        surfaces: proc.category === 'Restorative' && selectedSurfacesForAssignment.length > 0 ? (selectedSurfacesForAssignment as any) : undefined,
        unitPrice: proc.price,
        quantity: 1,
        discount: 0,
        tax: 0,
        estimatedTotal: proc.price,
        insuranceEstimate: insurance,
        patientResponsibilityEstimate: patientDue,
        status: 'Proposed',
        estimatedDurationMinutes: proc.duration,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setNewPlanItems(newPlanItems.filter((_, i) => i !== index));
  };

  const calculateItemTotals = (idx: number, updates: Partial<Omit<TreatmentPlanItem, 'id'>>) => {
    const updated = [...newPlanItems];
    const current = { ...updated[idx], ...updates };

    const unitPrice = current.unitPrice || 0;
    const qty = current.quantity || 1;
    const discount = current.discount || 0;
    const tax = current.tax || 0;

    const total = Math.max(0, unitPrice * qty - discount + tax);
    const insurance = current.insuranceEstimate !== undefined ? current.insuranceEstimate : Math.round(total * 0.4);
    const patientDue = Math.max(0, total - insurance);

    updated[idx] = {
      ...current,
      estimatedTotal: total,
      insuranceEstimate: insurance,
      patientResponsibilityEstimate: patientDue,
    };

    setNewPlanItems(updated);
  };

  // Aggregated totals for new plan
  const newSubtotal = newPlanItems.reduce((sum, item) => sum + (item.unitPrice * (item.quantity || 1)), 0);
  const newDiscount = newPlanItems.reduce((sum, item) => sum + (item.discount || 0), 0);
  const newTax = newPlanItems.reduce((sum, item) => sum + (item.tax || 0), 0);
  const newTotalCost = newPlanItems.reduce((sum, item) => sum + item.estimatedTotal, 0);
  const newTotalInsurance = newPlanItems.reduce((sum, item) => sum + item.insuranceEstimate, 0);
  const newTotalPatientDue = newPlanItems.reduce((sum, item) => sum + item.patientResponsibilityEstimate, 0);

  // Form submit for new treatment plan
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPlanItems.length === 0) return;

    const patient = patients.find(p => p.id === newPatientId);
    const dentist = dentists.find(d => d.id === newDentistId);

    // Auto-generate phases summary
    const phasesMap = new Map<string, TreatmentPlanPhase>();
    newPlanItems.forEach(item => {
      if (!phasesMap.has(item.phase)) {
        phasesMap.set(item.phase, {
          id: `phase-${phasesMap.size + 1}`,
          phaseNumber: phasesMap.size + 1,
          name: item.phase,
          estimatedCost: 0,
          status: 'Pending',
        });
      }
      const p = phasesMap.get(item.phase)!;
      p.estimatedCost += item.estimatedTotal;
    });

    await onCreatePlan({
      patientId: newPatientId,
      patientName: patient ? `${patient.firstName} ${patient.lastName}` : undefined,
      patientNumber: patient?.patientNumber,
      dentistId: newDentistId,
      dentistName: dentist?.name,
      title: newTitle,
      diagnosis: newDiagnosis,
      alternativeOption: newAlternativeOption,
      relatedEncounterId: newRelatedEncounter,
      version: '1.0',
      createdDate: new Date().toISOString().split('T')[0],
      items: newPlanItems.map((item, idx) => ({
        ...item,
        id: `tpi-${Date.now()}-${idx}`,
      })),
      phases: Array.from(phasesMap.values()),
      subtotal: newSubtotal,
      totalDiscount: newDiscount,
      totalTax: newTax,
      totalCost: newTotalCost,
      totalInsurance: newTotalInsurance,
      totalPatientDue: newTotalPatientDue,
      status: 'Draft',
    });

    setShowCreateModal(false);
  };

  // Open Consent Modal
  const handleOpenConsentModal = (plan: TreatmentPlan) => {
    setSelectedPlanForConsent(plan);
    const patient = patients.find(p => p.id === plan.patientId);
    setConsentSignature(patient ? `${patient.firstName} ${patient.lastName}` : '');
    setConsentNotes('');
    setDeclineReason('');
    setIsDeclining(false);
    // By default, preselect all proposed/awaiting items
    setAcceptedItemIds(plan.items.map(i => i.id));
  };

  // Submit Informed Consent or Decline
  const handleSubmitConsent = async () => {
    if (!selectedPlanForConsent) return;

    if (isDeclining) {
      if (!declineReason.trim()) return;
      if (onUpdatePlan) {
        await onUpdatePlan(selectedPlanForConsent.id, {
          status: 'Declined',
          declinedReason: declineReason.trim(),
        }, `Patient declined proposed treatment plan: ${declineReason.trim()}`);
      } else {
        await onApprovePlan(selectedPlanForConsent.id, {
          signature: consentSignature || 'Patient Declined',
          declinedReason: declineReason.trim(),
          declinedItemIds: selectedPlanForConsent.items.map(i => i.id),
        });
      }
    } else {
      if (!consentSignature.trim()) return;
      const declinedIds = selectedPlanForConsent.items
        .map(i => i.id)
        .filter(id => !acceptedItemIds.includes(id));

      await onApprovePlan(selectedPlanForConsent.id, {
        signature: consentSignature.trim(),
        acceptedItemIds,
        declinedItemIds: declinedIds,
        consentNotes: consentNotes.trim() || undefined,
      });
    }

    setSelectedPlanForConsent(null);
  };

  // Open Record Procedure Modal
  const handleOpenRecordProcedure = (plan: TreatmentPlan, item: TreatmentPlanItem) => {
    setProcedureToRecord({ plan, item });
    setProcDatePerformed(new Date().toISOString().split('T')[0]);
    setProcDentistName(plan.dentistName || dentists[0]?.name || 'Dr. Rohan Wickramasinghe');
    setProcToothNumber(item.toothNumber);
    setProcSurfaces(Array.isArray(item.surfaces) ? item.surfaces.map(String) : []);
    setProcMaterials('Filtek Z250 Composite Shade A2, 3M Scotchbond Universal Adhesive');
    setProcClinicalNotes(`Completed procedure ${item.procedureName}. Good isolation maintained under rubber dam. No adverse reactions observed.`);
    setProcCreateInvoice(true);
    setProcScheduleFollowUp(false);
  };

  // Submit Recorded Procedure Performed
  const handleSubmitRecordProcedure = async () => {
    if (!procedureToRecord || !onRecordProcedure) return;
    setIsSubmittingProc(true);

    try {
      await onRecordProcedure(
        procedureToRecord.plan.id,
        procedureToRecord.item.id,
        {
          datePerformed: procDatePerformed,
          dentistName: procDentistName,
          toothNumber: procToothNumber,
          surfaces: procSurfaces,
          materialsUsed: procMaterials.split(',').map(m => m.trim()).filter(Boolean),
          clinicalNotes: procClinicalNotes,
          createBillableInvoice: procCreateInvoice,
          scheduleFollowUp: procScheduleFollowUp,
          followUpIntervalDays: procFollowUpDays,
        }
      );
      setProcedureToRecord(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingProc(false);
    }
  };

  // Quick Status Transition
  const handleQuickStatusChange = async (plan: TreatmentPlan, newStatus: TreatmentPlanStatus) => {
    if (!onUpdatePlan) return;
    await onUpdatePlan(plan.id, { status: newStatus }, `Status updated to ${newStatus}`);
  };

  // Filtering
  const filteredPlans = useMemo(() => {
    return treatmentPlans.filter(tp => {
      const patient = patients.find(p => p.id === tp.patientId);
      const q = searchTerm.toLowerCase();

      const matchesSearch =
        q === '' ||
        tp.title.toLowerCase().includes(q) ||
        tp.planNumber.toLowerCase().includes(q) ||
        (tp.diagnosis && tp.diagnosis.toLowerCase().includes(q)) ||
        (patient && `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(q)) ||
        tp.items.some(
          i =>
            i.procedureName.toLowerCase().includes(q) ||
            i.procedureCode.toLowerCase().includes(q) ||
            (i.toothNumber && String(i.toothNumber) === q)
        );

      const matchesStatus = statusFilter === 'All' || tp.status === statusFilter;
      const matchesAlternative = alternativeFilter === 'All' || tp.alternativeOption === alternativeFilter;
      const matchesPhase =
        phaseFilter === 'All' || tp.items.some(i => i.phase.toLowerCase().includes(phaseFilter.toLowerCase()));

      return matchesSearch && matchesStatus && matchesAlternative && matchesPhase;
    });
  }, [treatmentPlans, patients, searchTerm, statusFilter, phaseFilter, alternativeFilter]);

  // Overall Statistics
  const stats = useMemo(() => {
    const total = treatmentPlans.length;
    const approved = treatmentPlans.filter(p => p.status === 'Approved' || p.status === 'Partially approved').length;
    const inProgress = treatmentPlans.filter(p => p.status === 'In progress' || p.status === 'Scheduled').length;
    const completed = treatmentPlans.filter(p => p.status === 'Completed').length;
    const totalValue = treatmentPlans.reduce((sum, p) => sum + (p.totalCost || 0), 0);
    const totalInsurance = treatmentPlans.reduce((sum, p) => sum + (p.totalInsurance || 0), 0);
    const totalPatientDue = treatmentPlans.reduce((sum, p) => sum + (p.totalPatientDue || 0), 0);

    return { total, approved, inProgress, completed, totalValue, totalInsurance, totalPatientDue };
  }, [treatmentPlans]);

  // Status Badge Helper
  const getStatusBadge = (status: TreatmentPlanStatus) => {
    switch (status) {
      case 'Draft':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Awaiting review':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Presented to patient':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Awaiting consent':
        return 'bg-amber-50 text-amber-700 border-amber-300';
      case 'Approved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Partially approved':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'Scheduled':
        return 'bg-cyan-50 text-cyan-800 border-cyan-300';
      case 'In progress':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Completed':
        return 'bg-green-100 text-green-900 border-green-300 font-extrabold';
      case 'On hold':
        return 'bg-orange-50 text-orange-800 border-orange-300';
      case 'Cancelled':
        return 'bg-zinc-100 text-zinc-600 border-zinc-300';
      case 'Declined':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getItemStatusBadge = (status: TreatmentPlanItemStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-100 text-emerald-900 font-bold border border-emerald-300';
      case 'In progress':
        return 'bg-purple-100 text-purple-800 font-semibold border border-purple-300';
      case 'Scheduled':
        return 'bg-cyan-100 text-cyan-800 border border-cyan-200';
      case 'Approved':
        return 'bg-teal-100 text-teal-800 font-semibold border border-teal-200';
      case 'Declined':
        return 'bg-rose-100 text-rose-800 border border-rose-200 line-through';
      case 'On hold':
        return 'bg-amber-100 text-amber-800 border border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Analytical Overview */}
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-900 text-white rounded-2xl p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 backdrop-blur-md">
                <Layers className="w-6 h-6 text-emerald-300" />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Treatment Planning & Clinical Procedure Management
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-teal-100 mt-1 max-w-3xl leading-relaxed">
              Multi-option phased clinical treatment pathways, patient responsibility transparent estimates, informed consent sign-off, and strict clinician-recorded procedure verification.
            </p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 text-xs sm:text-sm font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Treatment Plan</span>
          </button>
        </div>

        {/* Quick Clinical Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-6 pt-5 border-t border-teal-700/50 text-xs font-mono">
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Total Plans</span>
            <span className="text-base font-bold text-white">{stats.total}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Approved / Consented</span>
            <span className="text-base font-bold text-emerald-300">{stats.approved}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">In Progress / Active</span>
            <span className="text-base font-bold text-cyan-300">{stats.inProgress}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Fully Completed</span>
            <span className="text-base font-bold text-teal-300">{stats.completed}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Total Care Value</span>
            <span className="text-sm font-bold text-white">LKR {stats.totalValue.toLocaleString()}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Est. Insurance</span>
            <span className="text-sm font-bold text-teal-200">LKR {stats.totalInsurance.toLocaleString()}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-2.5 rounded-xl">
            <span className="text-[10px] text-teal-200 block font-sans uppercase">Patient Out-of-Pocket</span>
            <span className="text-sm font-bold text-amber-300">LKR {stats.totalPatientDue.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Safety Notice: Clinical Completion Rule */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900 shadow-xs">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold">Strict Clinical Safety Verification:</strong> A proposed dental procedure is{' '}
          <strong>never automatically marked as completed</strong> simply because it was approved, scheduled, or billed.
          Each procedure requires explicit confirmation by the treating clinician via{' '}
          <span className="font-semibold underline">"Record Procedure Performed"</span>, ensuring clinical charts, patient records, and invoicing stay synchronized with authentic clinical reality.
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
              placeholder="Search plan #, patient, tooth #, procedure, diagnosis..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 text-xs"
            />
          </div>

          {/* Status Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="p-1.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
            >
              <option value="All">All Statuses (12)</option>
              {ALL_STATUSES.map(st => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Alternative Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Alternative:</span>
            <select
              value={alternativeFilter}
              onChange={e => setAlternativeFilter(e.target.value)}
              className="p-1.5 border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Treatment Alternatives</option>
              {ALTERNATIVE_OPTIONS.map(opt => (
                <option key={opt} value={opt}>
                  {opt.split(':')[0]}
                </option>
              ))}
            </select>
          </div>

          {/* Phase Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-500">Phase:</span>
            <select
              value={phaseFilter}
              onChange={e => setPhaseFilter(e.target.value)}
              className="p-1.5 border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="All">All Clinical Phases</option>
              <option value="Phase 1">Phase 1 (Urgent / Relief)</option>
              <option value="Phase 2">Phase 2 (Disease Control)</option>
              <option value="Phase 3">Phase 3 (Definitive Restorative)</option>
              <option value="Phase 4">Phase 4 (Maintenance)</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Showing <strong>{filteredPlans.length}</strong> of <strong>{treatmentPlans.length}</strong> plans
        </div>
      </div>

      {/* Main List of Treatment Plans */}
      <div className="space-y-6">
        {filteredPlans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-600">No treatment plans match your criteria.</p>
            <p className="text-slate-400 mt-1">Try resetting the filters or create a new treatment plan proposal.</p>
          </div>
        ) : (
          filteredPlans.map(tp => {
            const patient = patients.find(p => p.id === tp.patientId);
            const dentist = dentists.find(d => d.id === tp.dentistId);

            // Group items by Phase for structured clinical display
            const phases = STANDARD_PHASES;
            const itemsByPhase = phases.map(phaseName => {
              const phaseItems = tp.items.filter(i => (i.phase || '').toLowerCase().includes(phaseName.split(':')[0].toLowerCase()));
              const totalCost = phaseItems.reduce((sum, i) => sum + (i.estimatedTotal || 0), 0);
              const completedCount = phaseItems.filter(i => i.status === 'Completed').length;
              return { phaseName, items: phaseItems, totalCost, completedCount };
            }).filter(group => group.items.length > 0);

            // Fallback if items don't have standard phase names
            const unphasedItems = tp.items.filter(i => !phases.some(p => (i.phase || '').toLowerCase().includes(p.split(':')[0].toLowerCase())));
            if (unphasedItems.length > 0) {
              itemsByPhase.push({
                phaseName: 'General Clinical Procedures',
                items: unphasedItems,
                totalCost: unphasedItems.reduce((sum, i) => sum + (i.estimatedTotal || 0), 0),
                completedCount: unphasedItems.filter(i => i.status === 'Completed').length,
              });
            }

            return (
              <div
                key={tp.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Plan Header */}
                <div className="p-5 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                        {tp.planNumber}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">{tp.title}</h2>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(tp.status)}`}>
                        {tp.status}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                        v{tp.version || '1.0'}
                      </span>
                      {tp.alternativeOption && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {tp.alternativeOption}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 sm:gap-4 pt-1">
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
                        <span>Doctor: {tp.dentistName || dentist?.name || 'Treating Clinician'}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Created: {tp.createdDate}</span>
                      </span>
                      {tp.relatedEncounterId && (
                        <>
                          <span>·</span>
                          <span className="text-slate-600 font-mono">Encounter: {tp.relatedEncounterId}</span>
                        </>
                      )}
                    </div>

                    {tp.diagnosis && (
                      <div className="text-xs text-slate-700 bg-slate-100/70 px-2.5 py-1 rounded-md inline-block mt-1 font-medium">
                        <span className="text-slate-500 font-semibold">Clinical Diagnosis:</span> {tp.diagnosis}
                      </div>
                    )}
                  </div>

                  {/* Header Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Quick Status Dropdown */}
                    {onUpdatePlan && (
                      <select
                        value={tp.status}
                        onChange={e => handleQuickStatusChange(tp, e.target.value as TreatmentPlanStatus)}
                        className="text-xs p-1.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-700 hover:border-slate-400"
                        title="Change plan status"
                      >
                        {ALL_STATUSES.map(st => (
                          <option key={st} value={st}>
                            Status: {st}
                          </option>
                        ))}
                      </select>
                    )}

                    {/* Version History Button */}
                    {tp.versionHistory && tp.versionHistory.length > 0 && (
                      <button
                        onClick={() => setSelectedPlanForHistory(tp)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                      >
                        <History className="w-3.5 h-3.5 text-slate-600" />
                        <span>Revisions ({tp.versionHistory.length})</span>
                      </button>
                    )}

                    {/* Print / Odontogram Sheet Button */}
                    <button
                      onClick={() => setSelectedPlanForPrint(tp)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      <span>Print Proposal</span>
                    </button>

                    {/* Patient Consent Button */}
                    {tp.status !== 'Approved' && tp.status !== 'Completed' && (
                      <button
                        onClick={() => handleOpenConsentModal(tp)}
                        className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                      >
                        <FileSignature className="w-3.5 h-3.5" />
                        <span>Record Consent / Approval</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Phased Procedure Groups */}
                <div className="p-5 space-y-6">
                  {itemsByPhase.map((phaseGroup, pIdx) => {
                    const isAllPhaseCompleted =
                      phaseGroup.items.length > 0 && phaseGroup.items.every(i => i.status === 'Completed');

                    return (
                      <div key={pIdx} className="space-y-3">
                        {/* Phase Header */}
                        <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center">
                              {pIdx + 1}
                            </span>
                            <span className="font-bold text-xs sm:text-sm text-slate-800">{phaseGroup.phaseName}</span>
                            <span className="text-[11px] text-slate-500">
                              ({phaseGroup.completedCount} of {phaseGroup.items.length} procedures completed)
                            </span>
                          </div>

                          <div className="flex items-center gap-4 text-xs font-mono">
                            <span className="text-slate-600">
                              Phase Subtotal: <strong>LKR {phaseGroup.totalCost.toLocaleString()}</strong>
                            </span>
                            {isAllPhaseCompleted ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Phase Complete</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold text-[10px]">
                                In Progress
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Procedure Items Table */}
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-xs text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-100/70 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                                <th className="p-2.5">Code</th>
                                <th className="p-2.5">Procedure & Clinical Scope</th>
                                <th className="p-2.5">Tooth / Surfaces</th>
                                <th className="p-2.5">Priority & Time</th>
                                <th className="p-2.5 text-right">Fee (LKR)</th>
                                <th className="p-2.5 text-right">Insurance Est.</th>
                                <th className="p-2.5 text-right">Patient Due</th>
                                <th className="p-2.5 text-center">Status</th>
                                <th className="p-2.5 text-center">Clinician Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {phaseGroup.items.map(item => {
                                const surfacesStr = Array.isArray(item.surfaces)
                                  ? item.surfaces.join(', ')
                                  : item.surfaces || 'None';

                                return (
                                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                    <td className="p-2.5 font-mono font-bold text-slate-600">{item.procedureCode}</td>
                                    <td className="p-2.5">
                                      <div className="font-semibold text-slate-900">{item.procedureName}</div>
                                      {item.description && (
                                        <div className="text-[11px] text-slate-500 line-clamp-1">{item.description}</div>
                                      )}
                                      {item.clinicalNotes && (
                                        <div className="text-[10px] text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded mt-0.5 font-mono">
                                          Notes: {item.clinicalNotes}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-2.5">
                                      {item.toothNumber ? (
                                        <div className="font-mono text-slate-800 font-semibold">
                                          Tooth #{item.toothNumber}
                                          {item.surfaces && item.surfaces.length > 0 && (
                                            <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 font-sans">
                                              [{surfacesStr}]
                                            </span>
                                          )}
                                        </div>
                                      ) : item.teethInvolved && item.teethInvolved.length > 0 ? (
                                        <div className="font-mono text-slate-800">
                                          Teeth: #{item.teethInvolved.join(', #')}
                                        </div>
                                      ) : (
                                        <span className="text-slate-400">Full Arch / General</span>
                                      )}
                                    </td>
                                    <td className="p-2.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                          {item.priority}
                                        </span>
                                        {item.estimatedDurationMinutes && (
                                          <span className="text-[10px] text-slate-500 font-mono">
                                            {item.estimatedDurationMinutes}m
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-2.5 text-right font-mono text-slate-700">
                                      {item.estimatedTotal ? item.estimatedTotal.toLocaleString() : item.unitPrice.toLocaleString()}
                                    </td>
                                    <td className="p-2.5 text-right font-mono text-teal-700">
                                      {item.insuranceEstimate ? item.insuranceEstimate.toLocaleString() : 0}
                                    </td>
                                    <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                                      {item.patientResponsibilityEstimate
                                        ? item.patientResponsibilityEstimate.toLocaleString()
                                        : item.estimatedTotal.toLocaleString()}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      <span className={`text-[10px] px-2 py-0.5 rounded ${getItemStatusBadge(item.status)}`}>
                                        {item.status}
                                      </span>
                                      {item.completedDate && (
                                        <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                                          {item.completedDate}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      {item.status === 'Completed' ? (
                                        <div className="text-[10px] font-semibold text-emerald-800 flex items-center justify-center gap-1">
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span>Verified</span>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleOpenRecordProcedure(tp, item)}
                                          className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-900 text-[11px] font-bold rounded-md border border-teal-300 transition-colors flex items-center gap-1 mx-auto"
                                          title="Record clinician execution of this procedure"
                                        >
                                          <Stethoscope className="w-3 h-3 text-teal-700" />
                                          <span>Record Performed</span>
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Financial Breakdown & Consent Signature Bar */}
                <div className="bg-slate-50/80 p-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">SUBTOTAL</span>
                      <span className="font-bold text-slate-800 text-sm">
                        LKR {(tp.subtotal || tp.totalCost).toLocaleString()}
                      </span>
                    </div>
                    {tp.totalDiscount > 0 && (
                      <div>
                        <span className="text-[10px] text-rose-500 block font-sans">DISCOUNT</span>
                        <span className="font-bold text-rose-600 text-sm">- LKR {tp.totalDiscount.toLocaleString()}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">NET CARE TOTAL</span>
                      <span className="font-bold text-slate-900 text-sm">LKR {tp.totalCost.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-teal-700 block font-sans">EST. INSURANCE COVER</span>
                      <span className="font-bold text-teal-800 text-sm">LKR {tp.totalInsurance.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 block font-sans font-bold">PATIENT DUE</span>
                      <span className="font-bold text-amber-900 text-sm">LKR {tp.totalPatientDue.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Consent or Decline Footprint */}
                  {tp.patientConsentSignature ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-300">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span>
                          Patient Consent Affixed: <strong>{tp.patientConsentSignature}</strong> on {tp.approvedDate}
                        </span>
                        {tp.consentNotes && <p className="text-[10px] text-emerald-800 mt-0.5">Notes: {tp.consentNotes}</p>}
                      </div>
                    </div>
                  ) : tp.status === 'Declined' ? (
                    <div className="flex items-center gap-2 text-xs text-rose-800 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-300">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Patient Declined: <strong>{tp.declinedReason || 'Treatment option rejected by patient'}</strong>
                      </span>
                    </div>
                  ) : (
                    <div className="text-slate-400 text-xs italic">Awaiting patient informed consent signature</div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE COMPREHENSIVE CLINICAL TREATMENT PLAN (Full-Screen / Right Slide-Over) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setShowCreateModal(false)}
          />

          <div
            className={`fixed inset-y-0 right-0 flex pointer-events-none transition-all duration-300 ${
              isCreateFullScreen ? 'w-full' : 'max-w-6xl w-full pl-6 sm:pl-10'
            }`}
          >
            <div className="w-full bg-slate-50 shadow-2xl border-l-2 border-[#05825D] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
              
              {/* DRAWER TOP HEADER */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#047152] via-[#05825D] to-[#09966A] text-white flex items-center justify-between shrink-0 shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shadow-xs">
                    <Layers className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                        Create Comprehensive Clinical Treatment Plan
                      </h2>
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white rounded-full border border-white/30 backdrop-blur-xs">
                        FDI Phased Pathway
                      </span>
                    </div>
                    <p className="text-xs text-emerald-100">
                      Multi-phase procedure builder with interactive odontogram, clinical alternatives, and automated fee ledger
                    </p>
                  </div>
                </div>

                {/* View Controls: Full Screen toggle & Close */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateFullScreen(!isCreateFullScreen)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                    title={isCreateFullScreen ? "Restore to Side Drawer View" : "Expand to Full Screen"}
                  >
                    {isCreateFullScreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Side View</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Full Screen</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="p-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* DRAWER BODY (SCROLLABLE CLINICAL WORKSPACE) */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                <form onSubmit={handleCreateSubmit} className="space-y-5 text-xs">
                  
                  {/* PATIENT CLINICAL DOSSIER & SAFETY ALERTS BANNER */}
                  {(() => {
                    const activePatient = patients.find(p => p.id === newPatientId);
                    if (!activePatient) return null;

                    let alerts: string[] = [];
                    try {
                      if (Array.isArray(activePatient.medicalAlerts)) {
                        alerts = activePatient.medicalAlerts;
                      } else if (typeof activePatient.medicalAlertsJson === 'string') {
                        alerts = JSON.parse(activePatient.medicalAlertsJson);
                      }
                    } catch {}

                    let allergiesList: string[] = [];
                    try {
                      if (Array.isArray(activePatient.allergies)) {
                        allergiesList = activePatient.allergies;
                      } else if (typeof activePatient.allergiesJson === 'string') {
                        allergiesList = JSON.parse(activePatient.allergiesJson);
                      }
                    } catch {}

                    return (
                      <div className="bg-white border border-[#c6eadc] rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#e8f6f0] border border-[#bce5d5] text-[#05825D] font-bold text-sm flex items-center justify-center shrink-0">
                            {activePatient.photoUrl ? (
                              <img src={activePatient.photoUrl} alt="" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                              `${activePatient.firstName[0]}${activePatient.lastName[0]}`
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {activePatient.firstName} {activePatient.lastName}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold border border-slate-200">
                                {activePatient.patientNumber}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {activePatient.age || 38}y • {activePatient.gender || 'Patient'} • Blood: {activePatient.bloodGroup || 'O+'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {alerts.length > 0 ? (
                                alerts.map((al, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                                    <AlertCircle className="w-3 h-3 text-rose-600" />
                                    {al}
                                  </span>
                                ))
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  No Medical Contraindications Recorded
                                </span>
                              )}
                              {allergiesList.length > 0 && (
                                <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                                  Allergies: {allergiesList.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Insurance & Ledger Snapshot */}
                        <div className="flex items-center gap-4 text-[11px] pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                            <span className="text-[10px] text-slate-400 block font-medium">INSURANCE POLICY</span>
                            <span className="font-semibold text-slate-800">
                              {activePatient.insuranceProvider || 'Private Self-Pay'} {activePatient.insurancePolicyNumber ? `(#${activePatient.insurancePolicyNumber})` : ''}
                            </span>
                          </div>
                          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-right">
                            <span className="text-[10px] text-slate-400 block font-medium">OUTSTANDING BALANCE</span>
                            <span className={`font-mono font-bold ${(activePatient.balanceDue || 0) > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                              LKR {(activePatient.balanceDue || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* CLINICAL CASE SETUP GRID */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
                      <Stethoscope className="w-4 h-4 text-[#05825D]" />
                      Clinical Case Metadata & Strategy
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                        <select
                          value={newPatientId}
                          onChange={e => setNewPatientId(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                        >
                          {patients.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.firstName} {p.lastName} ({p.patientNumber})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Treating Clinician *</label>
                        <select
                          value={newDentistId}
                          onChange={e => setNewDentistId(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                        >
                          {dentists.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name} {d.specialization ? `(${d.specialization.split(',')[0]})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Related Clinical Encounter</label>
                        <input
                          type="text"
                          placeholder="e.g. ENC-2026-0042"
                          value={newRelatedEncounter}
                          onChange={e => setNewRelatedEncounter(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Treatment Plan Title *</label>
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            required
                            value={newTitle}
                            onChange={e => setNewTitle(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                          />
                          <div className="flex flex-wrap gap-1">
                            {[
                              'Phased Comprehensive Oral Rehabilitation',
                              'Aesthetic Anterior Direct Composite Restorations',
                              'Full Arch Implant-Supported Fixed Prosthetics',
                              'Endodontic Stabilization & Crown Pathway'
                            ].map(preset => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setNewTitle(preset)}
                                className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Clinical Alternative Option *</label>
                        <select
                          value={newAlternativeOption}
                          onChange={e => setNewAlternativeOption(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                        >
                          {ALTERNATIVE_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Clinical Diagnoses & Indications</label>
                      <input
                        type="text"
                        value={newDiagnosis}
                        onChange={e => setNewDiagnosis(e.target.value)}
                        placeholder="e.g. Recurrent secondary caries, Symptomatic irreversible pulpitis, Periodontitis Stage II"
                        className="w-full p-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                      />
                    </div>
                  </div>

                  {/* INTERACTIVE FDI 2-DIGIT ODONTOGRAM & SURFACE SELECTOR */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div>
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#05825D]" />
                          Interactive FDI Odontogram & Tooth Surface Matrix
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Click a tooth number to assign to upcoming procedure. Teeth already included in plan are marked with badges.
                        </p>
                      </div>

                      {/* Active Selection Chip */}
                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <span className="text-[11px] font-semibold text-slate-600">Active Focus:</span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#e8f6f0] text-[#05825D] font-mono font-bold text-xs border border-[#bce5d5]">
                          Tooth #{selectedToothForAssignment || 'None Selected'}
                        </span>
                        {selectedSurfacesForAssignment.length > 0 && (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
                            {selectedSurfacesForAssignment.join('')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* UPPER DENTAL ARCH */}
                    <div className="space-y-1.5 bg-[#f6fbf8] p-3 rounded-xl border border-[#d6f0e4]">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase px-1">
                        <span>Maxillary Right (Q1)</span>
                        <span className="text-slate-400 font-mono">UPPER ARCH</span>
                        <span>Maxillary Left (Q2)</span>
                      </div>
                      <div className="flex items-center justify-center gap-1 sm:gap-1.5 overflow-x-auto py-1">
                        {[18, 17, 16, 15, 14, 13, 12, 11].map(t => {
                          const isAssigned = newPlanItems.some(i => i.toothNumber === t);
                          const isSelected = selectedToothForAssignment === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSelectedToothForAssignment(isSelected ? null : t)}
                              className={`w-8 h-9 rounded-lg font-mono text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                                isSelected
                                  ? 'bg-[#05825D] text-white shadow-md scale-105 ring-2 ring-[#05825D]/40'
                                  : isAssigned
                                  ? 'bg-emerald-100 text-[#05825D] border border-emerald-300 font-extrabold'
                                  : 'bg-white text-slate-700 border border-slate-200 hover:border-[#05825D] hover:bg-slate-50'
                              }`}
                            >
                              <span>{t}</span>
                              {isAssigned && !isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#05825D]" />
                              )}
                            </button>
                          );
                        })}
                        <div className="w-px h-8 bg-slate-300 mx-1" />
                        {[21, 22, 23, 24, 25, 26, 27, 28].map(t => {
                          const isAssigned = newPlanItems.some(i => i.toothNumber === t);
                          const isSelected = selectedToothForAssignment === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSelectedToothForAssignment(isSelected ? null : t)}
                              className={`w-8 h-9 rounded-lg font-mono text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                                isSelected
                                  ? 'bg-[#05825D] text-white shadow-md scale-105 ring-2 ring-[#05825D]/40'
                                  : isAssigned
                                  ? 'bg-emerald-100 text-[#05825D] border border-emerald-300 font-extrabold'
                                  : 'bg-white text-slate-700 border border-slate-200 hover:border-[#05825D] hover:bg-slate-50'
                              }`}
                            >
                              <span>{t}</span>
                              {isAssigned && !isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#05825D]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* LOWER DENTAL ARCH */}
                    <div className="space-y-1.5 bg-[#f6fbf8] p-3 rounded-xl border border-[#d6f0e4]">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase px-1">
                        <span>Mandibular Right (Q4)</span>
                        <span className="text-slate-400 font-mono">LOWER ARCH</span>
                        <span>Mandibular Left (Q3)</span>
                      </div>
                      <div className="flex items-center justify-center gap-1 sm:gap-1.5 overflow-x-auto py-1">
                        {[48, 47, 46, 45, 44, 43, 42, 41].map(t => {
                          const isAssigned = newPlanItems.some(i => i.toothNumber === t);
                          const isSelected = selectedToothForAssignment === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSelectedToothForAssignment(isSelected ? null : t)}
                              className={`w-8 h-9 rounded-lg font-mono text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                                isSelected
                                  ? 'bg-[#05825D] text-white shadow-md scale-105 ring-2 ring-[#05825D]/40'
                                  : isAssigned
                                  ? 'bg-emerald-100 text-[#05825D] border border-emerald-300 font-extrabold'
                                  : 'bg-white text-slate-700 border border-slate-200 hover:border-[#05825D] hover:bg-slate-50'
                              }`}
                            >
                              <span>{t}</span>
                              {isAssigned && !isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#05825D]" />
                              )}
                            </button>
                          );
                        })}
                        <div className="w-px h-8 bg-slate-300 mx-1" />
                        {[31, 32, 33, 34, 35, 36, 37, 38].map(t => {
                          const isAssigned = newPlanItems.some(i => i.toothNumber === t);
                          const isSelected = selectedToothForAssignment === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSelectedToothForAssignment(isSelected ? null : t)}
                              className={`w-8 h-9 rounded-lg font-mono text-xs font-bold flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                                isSelected
                                  ? 'bg-[#05825D] text-white shadow-md scale-105 ring-2 ring-[#05825D]/40'
                                  : isAssigned
                                  ? 'bg-emerald-100 text-[#05825D] border border-emerald-300 font-extrabold'
                                  : 'bg-white text-slate-700 border border-slate-200 hover:border-[#05825D] hover:bg-slate-50'
                              }`}
                            >
                              <span>{t}</span>
                              {isAssigned && !isSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#05825D]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* SURFACES SELECTOR MATRIX */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-600">Surfaces for Restorations:</span>
                        {(['M', 'O', 'D', 'B', 'L'] as const).map(surf => {
                          const isSel = selectedSurfacesForAssignment.includes(surf);
                          return (
                            <button
                              key={surf}
                              type="button"
                              onClick={() => {
                                if (isSel) {
                                  setSelectedSurfacesForAssignment(selectedSurfacesForAssignment.filter(s => s !== surf));
                                } else {
                                  setSelectedSurfacesForAssignment([...selectedSurfacesForAssignment, surf]);
                                }
                              }}
                              className={`w-7 h-7 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                                isSel
                                  ? 'bg-[#05825D] text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title={
                                surf === 'M' ? 'Mesial' :
                                surf === 'O' ? 'Occlusal / Incisal' :
                                surf === 'D' ? 'Distal' :
                                surf === 'B' ? 'Buccal / Facial' : 'Lingual / Palatal'
                              }
                            >
                              {surf}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedToothForAssignment(null);
                          setSelectedSurfacesForAssignment([]);
                        }}
                        className="text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        Reset Tooth Focus
                      </button>
                    </div>
                  </div>

                  {/* PROCEDURE CATALOG BROWSER & QUICK ADDER */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
                      <div>
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Plus className="w-4 h-4 text-[#05825D]" />
                          CDT Procedure Catalog & Fee Schedule
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Search by procedure name or CDT code. Click to add directly to proposed treatment plan.
                        </p>
                      </div>

                      {/* Search Input */}
                      <div className="relative min-w-[220px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search code or procedure..."
                          value={catalogSearch}
                          onChange={e => setCatalogSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#05825D]/30 focus:border-[#05825D]"
                        />
                      </div>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'All',
                        'Diagnostic',
                        'Preventive',
                        'Restorative',
                        'Endodontics',
                        'Periodontics',
                        'Prosthodontics',
                        'Oral Surgery',
                        'Implantology'
                      ].map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCatalogCategory(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                            catalogCategory === cat
                              ? 'bg-[#05825D] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Catalog Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                      {COMMON_PROCEDURES
                        .filter(proc => {
                          const matchesCat = catalogCategory === 'All' || proc.category === catalogCategory;
                          const matchesSearch = !catalogSearch.trim() || 
                            proc.name.toLowerCase().includes(catalogSearch.toLowerCase()) || 
                            proc.code.toLowerCase().includes(catalogSearch.toLowerCase());
                          return matchesCat && matchesSearch;
                        })
                        .map(proc => (
                          <button
                            key={proc.code}
                            type="button"
                            onClick={() => handleQuickAdd(proc)}
                            className="text-left p-2 rounded-xl bg-slate-50 hover:bg-[#e8f6f0] border border-slate-200 hover:border-[#05825D] transition-all group cursor-pointer flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-mono font-bold text-[#05825D] text-[11px]">
                                  {proc.code}
                                </span>
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-white text-slate-600 border border-slate-200">
                                  {proc.duration}m
                                </span>
                              </div>
                              <p className="text-slate-800 font-medium text-[11px] line-clamp-1 group-hover:text-[#05825D]">
                                {proc.name}
                              </p>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between pt-1 border-t border-slate-200/60 text-[10px]">
                              <span className="text-slate-500">{proc.category}</span>
                              <span className="font-mono font-bold text-slate-900">
                                LKR {proc.price.toLocaleString()}
                              </span>
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* PROPOSED PROCEDURES & PHASES BUILDER TABLE */}
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                    <div className="p-4 bg-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 uppercase text-xs">
                          Proposed Procedures & Phased Schedule ({newPlanItems.length})
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Total Duration: ~{newPlanItems.reduce((acc, i) => acc + (i.estimatedDurationMinutes || 30), 0)} mins
                        </span>
                      </div>

                      {/* Phase Filter Tabs */}
                      <div className="flex items-center gap-1 overflow-x-auto">
                        {['All', ...STANDARD_PHASES.map(p => p.split(':')[0])].map(tab => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setActivePlanPhaseTab(tab)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                              activePlanPhaseTab === tab
                                ? 'bg-slate-800 text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] uppercase border-b border-slate-200">
                          <tr>
                            <th className="p-2.5">Code</th>
                            <th className="p-2.5 min-w-[200px]">Procedure & Description</th>
                            <th className="p-2.5 text-center">Tooth #</th>
                            <th className="p-2.5 text-center">Surfaces</th>
                            <th className="p-2.5 min-w-[140px]">Treatment Phase</th>
                            <th className="p-2.5">Priority</th>
                            <th className="p-2.5 text-right">Fee (LKR)</th>
                            <th className="p-2.5 text-right">Discount</th>
                            <th className="p-2.5 text-right">Est. Total</th>
                            <th className="p-2.5 text-right">Insurance</th>
                            <th className="p-2.5 text-right">Patient Due</th>
                            <th className="p-2.5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {newPlanItems
                            .filter(item => {
                              if (activePlanPhaseTab === 'All') return true;
                              return item.phase.startsWith(activePlanPhaseTab);
                            })
                            .map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                                <td className="p-2.5 font-mono font-bold text-[#05825D]">
                                  {item.procedureCode}
                                </td>
                                <td className="p-2.5">
                                  <input
                                    type="text"
                                    value={item.procedureName}
                                    onChange={e => {
                                      const updated = [...newPlanItems];
                                      updated[idx].procedureName = e.target.value;
                                      setNewPlanItems(updated);
                                    }}
                                    className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:ring-1 focus:ring-[#05825D]"
                                  />
                                </td>
                                <td className="p-2.5 text-center">
                                  <input
                                    type="number"
                                    min={1}
                                    max={48}
                                    placeholder="None"
                                    value={item.toothNumber || ''}
                                    onChange={e => {
                                      const updated = [...newPlanItems];
                                      updated[idx].toothNumber = e.target.value ? Number(e.target.value) : undefined;
                                      setNewPlanItems(updated);
                                    }}
                                    className="w-14 p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-center font-bold"
                                  />
                                </td>
                                <td className="p-2.5 text-center">
                                  <input
                                    type="text"
                                    placeholder="MODBL"
                                    value={Array.isArray(item.surfaces) ? item.surfaces.join('') : item.surfaces || ''}
                                    onChange={e => {
                                      const updated = [...newPlanItems];
                                      const val = e.target.value.toUpperCase();
                                      updated[idx].surfaces = val ? (val.split('') as any) : undefined;
                                      setNewPlanItems(updated);
                                    }}
                                    className="w-16 p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-center uppercase font-bold"
                                  />
                                </td>
                                <td className="p-2.5">
                                  <select
                                    value={item.phase}
                                    onChange={e => {
                                      const updated = [...newPlanItems];
                                      updated[idx].phase = e.target.value;
                                      setNewPlanItems(updated);
                                    }}
                                    className="p-1.5 border border-slate-200 rounded-lg text-[11px] bg-white w-full font-medium"
                                  >
                                    {STANDARD_PHASES.map(p => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="p-2.5">
                                  <select
                                    value={item.priority}
                                    onChange={e => {
                                      const updated = [...newPlanItems];
                                      updated[idx].priority = e.target.value as any;
                                      setNewPlanItems(updated);
                                    }}
                                    className="p-1.5 border border-slate-200 rounded-lg text-[11px] bg-white font-medium"
                                  >
                                    <option value="Urgent / Immediate">Urgent</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Elective / Optional">Elective</option>
                                  </select>
                                </td>
                                <td className="p-2.5 text-right">
                                  <input
                                    type="number"
                                    value={item.unitPrice}
                                    onChange={e => calculateItemTotals(idx, { unitPrice: Number(e.target.value) })}
                                    className="w-20 p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-right"
                                  />
                                </td>
                                <td className="p-2.5 text-right">
                                  <input
                                    type="number"
                                    value={item.discount || 0}
                                    onChange={e => calculateItemTotals(idx, { discount: Number(e.target.value) })}
                                    className="w-16 p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-right text-rose-600"
                                  />
                                </td>
                                <td className="p-2.5 text-right font-mono font-bold text-slate-800">
                                  {item.estimatedTotal.toLocaleString()}
                                </td>
                                <td className="p-2.5 text-right">
                                  <input
                                    type="number"
                                    value={item.insuranceEstimate}
                                    onChange={e => calculateItemTotals(idx, { insuranceEstimate: Number(e.target.value) })}
                                    className="w-20 p-1.5 border border-slate-200 rounded-lg text-xs font-mono text-right text-teal-700 font-semibold"
                                  />
                                </td>
                                <td className="p-2.5 text-right font-mono font-bold text-[#05825D]">
                                  {item.patientResponsibilityEstimate.toLocaleString()}
                                </td>
                                <td className="p-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(idx)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Remove Procedure"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* FINANCIAL TOTALS LEDGER STRIP */}
                  <div className="bg-white p-5 rounded-2xl border border-[#c6eadc] shadow-sm flex flex-wrap items-center justify-between gap-6">
                    <div className="flex items-center gap-6 text-xs text-slate-600">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">TOTAL PROCEDURES</span>
                        <span className="font-bold text-slate-900 text-sm">{newPlanItems.length} Items</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">CHAIRSIDE DURATION</span>
                        <span className="font-bold text-slate-900 text-sm">
                          ~{Math.floor(newPlanItems.reduce((acc, i) => acc + (i.estimatedDurationMinutes || 30), 0) / 60)}h {newPlanItems.reduce((acc, i) => acc + (i.estimatedDurationMinutes || 30), 0) % 60}m
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">ESTIMATED VISITS</span>
                        <span className="font-bold text-slate-900 text-sm">
                          {Math.max(1, Math.ceil(newPlanItems.length / 2))} Appointments
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-right font-mono text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-sans">SUBTOTAL</span>
                        <span className="font-bold text-slate-800">LKR {newSubtotal.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-rose-500 block font-sans">DISCOUNT</span>
                        <span className="font-bold text-rose-600">- LKR {newDiscount.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-700 block font-sans font-bold">TOTAL GROSS</span>
                        <span className="font-bold text-slate-900 text-sm">LKR {newTotalCost.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-teal-600 block font-sans font-bold">INSURANCE COVERAGE</span>
                        <span className="font-bold text-teal-700 text-sm">LKR {newTotalInsurance.toLocaleString()}</span>
                      </div>
                      <div className="bg-[#e8f6f0] border border-[#c6eadc] px-3.5 py-1.5 rounded-xl">
                        <span className="text-[10px] text-[#05825D] block font-sans font-bold">PATIENT OUT-OF-POCKET</span>
                        <span className="font-bold text-[#05825D] text-base">LKR {newTotalPatientDue.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* DRAWER ACTION FOOTER */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                    >
                      Cancel & Exit
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateModal(false);
                        }}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Save Draft
                      </button>

                      <button
                        type="submit"
                        disabled={newPlanItems.length === 0}
                        className="px-6 py-2.5 bg-[#05825D] hover:bg-[#047152] text-white font-semibold text-xs rounded-xl shadow-md shadow-[#05825D]/25 disabled:opacity-50 flex items-center gap-2 cursor-pointer transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Save & Propose Treatment Plan</span>
                      </button>
                    </div>
                  </div>

                </form>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* RECORD PATIENT CONSENT / PARTIAL APPROVAL MODAL */}
      {selectedPlanForConsent && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setSelectedPlanForConsent(null)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <div className="w-screen max-w-xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right h-full overflow-hidden">
              <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <FileSignature className="w-5 h-5 text-emerald-200" />
                    <span>Informed Consent & Treatment Plan Approval</span>
                  </h3>
                  <p className="text-xs text-emerald-100">Plan #{selectedPlanForConsent.planNumber} · Supports Full & Partial Approvals</p>
                </div>
                <button
                  onClick={() => setSelectedPlanForConsent(null)}
                  className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 flex flex-col flex-1 overflow-y-auto space-y-4 text-xs">
                {/* Decision Toggle: Approve vs Decline */}
                <div className="flex p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setIsDeclining(false)}
                    className={`flex-1 py-2 font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 ${
                      !isDeclining ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Approve Treatment Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDeclining(true)}
                    className={`flex-1 py-2 font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 ${
                      isDeclining ? 'bg-white text-rose-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <X className="w-4 h-4 text-rose-600" />
                    <span>Patient Declines / Rejects Plan</span>
                  </button>
                </div>

                {!isDeclining ? (
                  <>
                    <p className="text-slate-600 leading-relaxed">
                      Please select the procedures the patient consents to execute. Patients may accept select phases/procedures
                      (resulting in a <strong>Partially Approved</strong> plan), while declining or placing others on hold.
                    </p>

                    {/* Quick Selection Buttons */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-bold text-slate-700">Procedures Selection:</span>
                      <div className="flex gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setAcceptedItemIds(selectedPlanForConsent.items.map(i => i.id))}
                          className="text-teal-700 hover:underline font-semibold"
                        >
                          Select All ({selectedPlanForConsent.items.length})
                        </button>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAcceptedItemIds(
                              selectedPlanForConsent.items
                                .filter(i => (i.phase || '').includes('Phase 1') || i.priority.includes('Urgent'))
                                .map(i => i.id)
                            )
                          }
                          className="text-teal-700 hover:underline font-semibold"
                        >
                          Phase 1 Only
                        </button>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => setAcceptedItemIds([])}
                          className="text-slate-500 hover:underline"
                        >
                          Deselect All
                        </button>
                      </div>
                    </div>

                    {/* Checklist of Items */}
                    <div className="space-y-2 border border-slate-200 rounded-xl p-3 max-h-56 overflow-y-auto bg-slate-50">
                      {selectedPlanForConsent.items.map(item => {
                        const isChecked = acceptedItemIds.includes(item.id);

                        return (
                          <label
                            key={item.id}
                            className={`flex items-start gap-3 p-2.5 rounded-lg border transition-all cursor-pointer ${
                              isChecked
                                ? 'bg-white border-teal-300 shadow-xs'
                                : 'bg-slate-100/50 border-slate-200 opacity-70'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => {
                                if (e.target.checked) {
                                  setAcceptedItemIds([...acceptedItemIds, item.id]);
                                } else {
                                  setAcceptedItemIds(acceptedItemIds.filter(id => id !== item.id));
                                }
                              }}
                              className="mt-0.5 rounded text-teal-700 focus:ring-teal-500"
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-900">{item.procedureName}</span>
                                <span className="font-mono font-bold text-slate-800">
                                  LKR {item.estimatedTotal.toLocaleString()}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                                <span>Code: {item.procedureCode}</span>
                                {item.toothNumber && <span>· Tooth #{item.toothNumber}</span>}
                                <span>· {item.phase}</span>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {/* Dynamic Consent Status Summary */}
                    <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 text-teal-900 font-mono text-xs flex justify-between">
                      <span>
                        Resulting Status:{' '}
                        <strong>
                          {acceptedItemIds.length === selectedPlanForConsent.items.length
                            ? 'Approved (Full)'
                            : acceptedItemIds.length > 0
                            ? 'Partially approved'
                            : 'On hold / Pending'}
                        </strong>
                      </span>
                      <span>
                        Approved Total: LKR{' '}
                        {selectedPlanForConsent.items
                          .filter(i => acceptedItemIds.includes(i.id))
                          .reduce((s, i) => s + i.estimatedTotal, 0)
                          .toLocaleString()}
                      </span>
                    </div>

                    {/* Signature Input */}
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Patient / Legal Guardian Full Legal Name *
                      </label>
                      <input
                        type="text"
                        value={consentSignature}
                        onChange={e => setConsentSignature(e.target.value)}
                        placeholder="e.g. S. A. Nuwan Bandara"
                        className="w-full p-2.5 border border-slate-300 rounded-lg font-medium text-slate-900"
                      />
                    </div>

                    {/* Consent Notes */}
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Consent Notes & Clinical Stipulations</label>
                      <textarea
                        rows={2}
                        value={consentNotes}
                        onChange={e => setConsentNotes(e.target.value)}
                        placeholder="e.g. Patient agreed to begin Phase 1 immediately; deferring Phase 3 crown to following month."
                        className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <p className="text-slate-600 leading-relaxed">
                      Document the clinical reason for patient's rejection or postponement of the proposed treatment plan.
                    </p>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Reason for Decline / Cancellation *</label>
                      <select
                        value={declineReason}
                        onChange={e => setDeclineReason(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium"
                      >
                        <option value="">-- Select primary reason --</option>
                        <option value="Financial constraints / Cost considerations">Financial constraints / Cost considerations</option>
                        <option value="Dental fear / Procedure anxiety">Dental fear / Procedure anxiety</option>
                        <option value="Seeking second opinion / External consultation">Seeking second opinion / External consultation</option>
                        <option value="Time constraints / Travel or relocation">Time constraints / Travel or relocation</option>
                        <option value="Opted for alternative treatment modality">Opted for alternative treatment modality</option>
                        <option value="Deferred to future date">Deferred to future date</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Detailed Clinician Notes</label>
                      <textarea
                        rows={3}
                        value={consentNotes}
                        onChange={e => setConsentNotes(e.target.value)}
                        placeholder="Provide chairside notes on discussion and patient decision..."
                        className="w-full p-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setSelectedPlanForConsent(null)}
                    className="px-4 py-2 border rounded-lg text-slate-700 text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitConsent}
                    disabled={isDeclining ? !declineReason : (!consentSignature.trim() || acceptedItemIds.length === 0)}
                    className={`px-5 py-2 font-semibold rounded-lg shadow-sm text-xs text-white transition-all ${
                      isDeclining
                        ? 'bg-rose-700 hover:bg-rose-800 disabled:opacity-50'
                        : 'drawer-btn-gradient disabled:opacity-50'
                    }`}
                  >
                    {isDeclining ? 'Confirm Treatment Plan Decline' : 'Affix Informed Consent & Update Plan'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RECORD PROCEDURE PERFORMED CLINICAL MODAL */}
      {procedureToRecord && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setProcedureToRecord(null)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <div className="w-screen max-w-xl bg-white shadow-2xl border-l-2 border-emerald-700 flex flex-col pointer-events-auto animate-slide-in-right h-full overflow-hidden">
              <div className="p-5 bg-gradient-to-r from-emerald-900 to-teal-800 text-white flex items-center justify-between shrink-0 shadow-sm">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-emerald-200" />
                    <span>Record Procedure Performed (Clinician Action)</span>
                  </h3>
                  <p className="text-xs text-emerald-100">
                    {procedureToRecord.item.procedureCode} - {procedureToRecord.item.procedureName}
                  </p>
                </div>
                <button
                  onClick={() => setProcedureToRecord(null)}
                  className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 flex flex-col flex-1 overflow-y-auto space-y-4 text-xs">
                {/* Clinical Safety Alert */}
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Recording this procedure will mark the item as <strong>Completed</strong>, update the patient's official
                    procedure record, update the odontogram finding, and dispatch the billable procedure to Billing.
                  </p>
                </div>

                {/* Date & Dentist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Date Performed *</label>
                    <input
                      type="date"
                      value={procDatePerformed}
                      onChange={e => setProcDatePerformed(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Attending Clinician *</label>
                    <select
                      value={procDentistName}
                      onChange={e => setProcDentistName(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium"
                    >
                      {dentists.map(d => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Tooth Number & Surfaces */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Tooth Number</label>
                    <input
                      type="number"
                      min={1}
                      max={48}
                      placeholder="e.g. 16"
                      value={procToothNumber || ''}
                      onChange={e => setProcToothNumber(e.target.value ? Number(e.target.value) : undefined)}
                      className="w-full p-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Surfaces Treated</label>
                    <div className="flex gap-1">
                      {['M', 'O', 'D', 'B', 'L', 'I'].map(s => {
                        const isSelected = procSurfaces.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setProcSurfaces(procSurfaces.filter(surf => surf !== s));
                              } else {
                                setProcSurfaces([...procSurfaces, s]);
                              }
                            }}
                            className={`flex-1 py-1.5 rounded font-mono font-bold text-xs border ${
                              isSelected
                                ? 'bg-teal-700 text-white border-teal-800'
                                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Materials Used */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Biomaterials & Consumables Used</label>
                  <input
                    type="text"
                    value={procMaterials}
                    onChange={e => setProcMaterials(e.target.value)}
                    placeholder="e.g. Z250 Composite, AH Plus sealer, Gutta-percha, Lidocaine 2% with 1:100k epi"
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Clinical Notes */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Operative Observations & Clinical Notes *</label>
                  <textarea
                    rows={3}
                    required
                    value={procClinicalNotes}
                    onChange={e => setProcClinicalNotes(e.target.value)}
                    placeholder="Detailed description of isolation, preparation, pulp status, restoration, post-op advice..."
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Automated Integration Options */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={procCreateInvoice}
                      onChange={e => setProcCreateInvoice(e.target.checked)}
                      className="rounded text-teal-700 focus:ring-teal-500"
                    />
                    <span className="font-semibold text-slate-800">
                      Generate Billable Invoice automatically (Send to Billing module)
                    </span>
                  </label>

                  <div className="pl-6 text-[11px] text-slate-500">
                    Dispatches billable fee (LKR {procedureToRecord.item.estimatedTotal.toLocaleString()}) to patient billing ledger.
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer pt-2 border-t border-slate-200/60">
                    <input
                      type="checkbox"
                      checked={procScheduleFollowUp}
                      onChange={e => setProcScheduleFollowUp(e.target.checked)}
                      className="rounded text-teal-700 focus:ring-teal-500"
                    />
                    <span className="font-semibold text-slate-800">
                      Flag for Follow-up Appointment / Clinical Recall
                    </span>
                  </label>

                  {procScheduleFollowUp && (
                    <div className="pl-6 flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-slate-600">Recall Interval:</span>
                      <select
                        value={procFollowUpDays}
                        onChange={e => setProcFollowUpDays(Number(e.target.value))}
                        className="p-1 border border-slate-300 rounded bg-white text-xs"
                      >
                        <option value={7}>7 Days (Suture Removal / Post-Op)</option>
                        <option value={14}>14 Days (Prosthodontics Delivery / Review)</option>
                        <option value={30}>1 Month (Endodontic Review)</option>
                        <option value={180}>6 Months (Routine Prophylaxis Recall)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setProcedureToRecord(null)}
                    className="px-4 py-2 border rounded-lg text-slate-700 text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!procClinicalNotes.trim() || isSubmittingProc}
                    onClick={handleSubmitRecordProcedure}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg shadow-sm text-xs disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSubmittingProc ? 'Recording...' : 'Confirm Procedure Completed'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL (Revisions Timeline) */}
      {selectedPlanForHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-scale-up">
            <div className="p-5 drawer-header-gradient flex items-center justify-between text-white">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-emerald-200" />
                  <span>Treatment Plan Version & Revision History</span>
                </h3>
                <p className="text-xs text-emerald-100">
                  Plan #{selectedPlanForHistory.planNumber} · Audit-sealed historical snapshots
                </p>
              </div>
              <button
                onClick={() => setSelectedPlanForHistory(null)}
                className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20"
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4 text-xs">
              <div className="border-l-2 border-teal-500 pl-4 space-y-6">
                {/* Current Active Version */}
                <div className="relative">
                  <span className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                  <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-900 text-sm">
                        v{selectedPlanForHistory.version || '1.0'} (Active Version)
                      </span>
                      <span className="font-mono text-emerald-800 font-bold">
                        LKR {selectedPlanForHistory.totalCost.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-1">
                      Status: <strong>{selectedPlanForHistory.status}</strong> · {selectedPlanForHistory.items.length} items
                    </div>
                  </div>
                </div>

                {/* Prior Snapshots */}
                {selectedPlanForHistory.versionHistory?.map((snap, sIdx) => (
                  <div key={sIdx} className="relative">
                    <span className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-slate-300 ring-4 ring-slate-100" />
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{snap.version}</span>
                        <span className="font-mono text-slate-700 font-semibold">
                          LKR {snap.totalCost.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center justify-between">
                        <span>Modified: {new Date(snap.snapshotDate).toLocaleString()}</span>
                        <span>Author: {snap.author}</span>
                      </div>
                      <p className="text-slate-700 italic bg-white p-2 rounded border border-slate-100 mt-1">
                        Reason: "{snap.changeReason}"
                      </p>
                      <div className="text-[10px] text-slate-500 font-mono pt-1">
                        Snapshot captured {snap.itemsCount} procedure items at that clinical milestone.
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedPlanForHistory(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold rounded-lg text-xs"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT-READY TREATMENT PLAN PROPOSAL MODAL */}
      {selectedPlanForPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <span className="font-bold text-sm flex items-center gap-2">
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Print-Ready Dental Treatment Plan Proposal</span>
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
                  onClick={() => setSelectedPlanForPrint(null)}
                  className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto space-y-6 text-xs text-slate-800 font-sans print:p-0">
              {/* Clinic Letterhead */}
              <div className="flex items-start justify-between border-b-2 border-teal-800 pb-4">
                <div>
                  <h1 className="text-xl font-black text-teal-950 tracking-tight">DENTFLOW CLINICAL DENTAL NETWORK</h1>
                  <p className="text-[11px] text-slate-500">Comprehensive Dental Rehabilitation & Maxillofacial Care</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">SLMC Licensed Clinical Dental Practice · Colombo, Sri Lanka</p>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-bold text-slate-900">PLAN #{selectedPlanForPrint.planNumber}</div>
                  <div className="text-slate-500">Date: {selectedPlanForPrint.createdDate}</div>
                  <div className="text-teal-800 font-semibold">Version: v{selectedPlanForPrint.version || '1.0'}</div>
                </div>
              </div>

              {/* Patient & Doctor Box */}
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Patient Details</span>
                  <div className="font-bold text-sm text-slate-900">
                    {patients.find(p => p.id === selectedPlanForPrint.patientId)?.firstName}{' '}
                    {patients.find(p => p.id === selectedPlanForPrint.patientId)?.lastName}
                  </div>
                  <div className="text-slate-600">
                    Patient #{patients.find(p => p.id === selectedPlanForPrint.patientId)?.patientNumber} · Phone:{' '}
                    {patients.find(p => p.id === selectedPlanForPrint.patientId)?.phone}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Attending Clinician</span>
                  <div className="font-bold text-sm text-slate-900">
                    {selectedPlanForPrint.dentistName || 'Dr. Rohan Wickramasinghe'}
                  </div>
                  <div className="text-slate-600">Senior Dental Surgeon · BDS, MS, SLMC Registered</div>
                </div>
              </div>

              {/* Treatment Proposal Outline */}
              <div>
                <h3 className="font-bold text-sm text-slate-900 mb-1">{selectedPlanForPrint.title}</h3>
                {selectedPlanForPrint.diagnosis && (
                  <p className="text-slate-600 italic">
                    <strong>Diagnosis:</strong> {selectedPlanForPrint.diagnosis}
                  </p>
                )}
                {selectedPlanForPrint.alternativeOption && (
                  <p className="text-teal-800 text-[11px] font-semibold mt-0.5">
                    Modality: {selectedPlanForPrint.alternativeOption}
                  </p>
                )}
              </div>

              {/* Phased Breakdown Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border-b">
                    <tr>
                      <th className="p-2">Code</th>
                      <th className="p-2">Procedure Description</th>
                      <th className="p-2">Tooth / Location</th>
                      <th className="p-2">Phase</th>
                      <th className="p-2 text-right">Fee (LKR)</th>
                      <th className="p-2 text-right">Est. Insurance</th>
                      <th className="p-2 text-right">Patient Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedPlanForPrint.items.map(item => (
                      <tr key={item.id}>
                        <td className="p-2 font-mono">{item.procedureCode}</td>
                        <td className="p-2 font-semibold text-slate-900">{item.procedureName}</td>
                        <td className="p-2 font-mono">
                          {item.toothNumber ? `#${item.toothNumber}` : 'Full Mouth'}
                        </td>
                        <td className="p-2 text-[10px] text-slate-600">{item.phase.split(':')[0]}</td>
                        <td className="p-2 text-right font-mono">{item.estimatedTotal.toLocaleString()}</td>
                        <td className="p-2 text-right font-mono text-teal-800">
                          {item.insuranceEstimate ? item.insuranceEstimate.toLocaleString() : 0}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {item.patientResponsibilityEstimate
                            ? item.patientResponsibilityEstimate.toLocaleString()
                            : item.estimatedTotal.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Strip */}
              <div className="bg-slate-100 p-3 rounded-lg flex justify-end gap-6 font-mono text-right text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block font-sans">TOTAL ESTIMATE</span>
                  <span className="font-bold text-slate-900">LKR {selectedPlanForPrint.totalCost.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-teal-700 block font-sans">EST. INSURANCE</span>
                  <span className="font-bold text-teal-800">
                    LKR {selectedPlanForPrint.totalInsurance.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-900 block font-sans font-bold">PATIENT DUE</span>
                  <span className="font-bold text-slate-900 text-sm">
                    LKR {selectedPlanForPrint.totalPatientDue.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Patient Informed Consent Block */}
              <div className="p-4 border border-slate-300 rounded-xl space-y-3 bg-slate-50/50">
                <span className="font-bold text-[11px] text-slate-800 uppercase block tracking-wider">
                  Patient Informed Consent Acknowledgment
                </span>
                <p className="text-[10px] text-slate-600 leading-relaxed">
                  I understand the nature of the proposed dental procedures, expected outcomes, potential risks, and financial
                  responsibility. Fees quoted are based on standard clinical execution; unforeseen complications may necessitate
                  clinical modifications upon consultation.
                </p>

                <div className="grid grid-cols-2 gap-8 pt-4">
                  <div className="border-t border-slate-400 pt-1 text-[11px]">
                    <span className="block text-slate-500">Patient / Legal Guardian Signature:</span>
                    <strong className="text-slate-900 text-sm">
                      {selectedPlanForPrint.patientConsentSignature || '______________________________'}
                    </strong>
                    {selectedPlanForPrint.approvedDate && (
                      <span className="block text-slate-500 text-[10px]">
                        Affixed: {selectedPlanForPrint.approvedDate}
                      </span>
                    )}
                  </div>

                  <div className="border-t border-slate-400 pt-1 text-[11px]">
                    <span className="block text-slate-500">Attending Dental Clinician:</span>
                    <strong className="text-slate-900 text-sm">
                      {selectedPlanForPrint.dentistName || 'Dr. Rohan Wickramasinghe'}
                    </strong>
                    <span className="block text-slate-500 text-[10px]">Dental Registration SLMC-DENT-8841</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
