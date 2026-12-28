import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Stethoscope,
  Calendar,
  CreditCard,
  FileText,
  AlertTriangle,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
  Clock,
  Layers,
  Image,
  RotateCcw,
  Plus,
  CheckCircle,
  Maximize2,
  Minimize2,
  User as UserIcon,
  HeartPulse,
  Sparkles,
  FlaskConical,
  ShieldCheck,
  Printer,
  History,
  MessageSquare,
  FileCheck2,
  Send,
  Download,
  ExternalLink,
  ChevronRight,
  Eye,
  AlertCircle,
  Lock,
  UserCheck,
  Activity,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Shield,
  FileCheck,
  Save,
  Pencil,
  ArrowLeft,
  LayoutDashboard,
} from 'lucide-react';
import {
  Patient,
  ToothRecord,
  Appointment,
  TreatmentPlan,
  ClinicalEncounter,
  Prescription,
  Invoice,
  ClinicalDocument,
  RecallRecord,
  DentalLabCase,
  Payment,
  Branch,
  User,
  PatientCommunicationLog,
  PatientProcedure,
  AuditLog,
  AllergyItem,
  MedicationItem,
  PatientMedicalHistory,
  ClinicalEncounterAmendment,
} from '../../types/dental';
import { api } from '../../services/api';
import { InteractiveOdontogram } from '../../components/odontogram/InteractiveOdontogram';
import { DentalImageViewerModal } from '../imaging/DentalImageViewerModal';
import { UploadDocumentModal } from '../imaging/UploadDocumentModal';
import { PatientSummaryOverview } from './PatientSummaryOverview';
import { VisitsEncountersPanel } from './summary/VisitsEncountersPanel';
import { PrescriptionsPanel } from './summary/PrescriptionsPanel';
import { InsurancePanel } from './summary/InsurancePanel';
import { hasRouteAccess } from '../../components/guards/ProtectedRoute';
import { getErrorMessage } from '../../lib/errors';


export type PatientProfileTab =
  | 'overview'
  | 'personal'
  | 'medical-history'
  | 'dental-history'
  | 'chart'
  | 'clinical-notes'
  | 'appointments'
  | 'plans'
  | 'procedures'
  | 'prescriptions'
  | 'imaging'
  | 'lab-orders'
  | 'billing'
  | 'insurance'
  | 'documents'
  | 'consents'
  | 'recalls'
  | 'communication'
  | 'audit';

interface PatientProfileModalProps {
  patient: Patient;
  toothRecords: ToothRecord[];
  appointments: Appointment[];
  treatmentPlans: TreatmentPlan[];
  encounters: ClinicalEncounter[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  documents: ClinicalDocument[];
  recalls: RecallRecord[];
  labCases?: DentalLabCase[];
  payments?: Payment[];
  branches?: Branch[];
  dentists?: User[];
  currentUser?: User;
  auditLogs?: AuditLog[];
  onClose: () => void;
  onUpdateFinding: (
    toothNumber: number,
    surface: any,
    condition: any,
    generalCondition: any,
    notes: string,
    finding?: any
  ) => void;
  onDeleteFinding?: (toothNumber: number, findingId: string) => void;
  onUpdatePeriodontal: (toothNumber: number, depths: any) => void;
  onBookAppointment: (patientId: string) => void;
  onNewEncounter: (patientId: string, existingEncounter?: ClinicalEncounter) => void;
  onNewTreatmentPlan: (patientId: string) => void;
  onUpdatePatient?: (id: string, updates: Partial<Patient>) => Promise<void>;
  onUpdateMedicalHistory?: (patientId: string, history: Partial<PatientMedicalHistory>) => Promise<void>;
  onSignEncounter?: (id: string, licenseNumber?: string) => Promise<void>;
  onAmendEncounter?: (id: string, reason: string, text: string, licenseNumber?: string) => Promise<void>;
  onPrintRegistrationForm?: (patient: Patient) => void;
  onPrintIdCard?: (patient: Patient) => void;
  onNavigateToCompliance?: (patientId: string) => void;
}

export const PatientProfileModal: React.FC<PatientProfileModalProps> = ({
  patient,
  toothRecords,
  appointments,
  treatmentPlans,
  encounters,
  prescriptions,
  invoices,
  documents,
  recalls,
  labCases = [],
  payments = [],
  branches = [],
  dentists = [],
  currentUser,
  auditLogs = [],
  onClose,
  onUpdateFinding,
  onDeleteFinding,
  onUpdatePeriodontal,
  onBookAppointment,
  onNewEncounter,
  onNewTreatmentPlan,
  onUpdatePatient,
  onUpdateMedicalHistory,
  onSignEncounter,
  onAmendEncounter,
  onPrintRegistrationForm,
  onPrintIdCard,
  onNavigateToCompliance,
}) => {
  const [activeTab, setActiveTab] = useState<PatientProfileTab>('overview');
  const [summarySubTab, setSummarySubTab] = useState<'overview' | 'visits' | 'prescriptions' | 'insurance'>('overview');
  const openPatientTab = (tab: PatientProfileTab) => {
    const summaryTabs: Partial<Record<PatientProfileTab, typeof summarySubTab>> = {
      appointments: 'visits',
      prescriptions: 'prescriptions',
      insurance: 'insurance',
    };
    const summaryTab = summaryTabs[tab];
    if (summaryTab) {
      setActiveTab('overview');
      setSummarySubTab(summaryTab);
      return;
    }
    setActiveTab(tab);
    if (tab === 'overview') setSummarySubTab('overview');
  };
  const [appointmentUpdates, setAppointmentUpdates] = useState<Record<string, Appointment>>({});
  const localAppointments = useMemo(() => appointments.map(a => appointmentUpdates[a.id] ?? a), [appointments, appointmentUpdates]);
  const [insurancePolicyCount, setInsurancePolicyCount] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    api.getPatientPolicies(patient.id)
      .then(rows => { if (!cancelled) setInsurancePolicyCount(rows.filter(p => p.patientId === patient.id).length); })
      .catch(() => { if (!cancelled) setInsurancePolicyCount(null); });
    return () => { cancelled = true; };
  }, [patient.id]);
  const todayKey = new Date().toLocaleDateString('en-CA');
  const upcomingVisitCount = localAppointments.filter(a => a.date >= todayKey && !['Completed', 'Cancelled', 'No Show'].includes(a.status)).length;
  const canManageAppointments = !currentUser || hasRouteAccess('appointments', currentUser.role);
  const canManageInsurance = !currentUser || hasRouteAccess('insurance', currentUser.role);
  const [isFullScreen, setIsFullScreen] = useState(true);

  // Communication Log Form State
  const [showLogCommModal, setShowLogCommModal] = useState(false);
  const [commChannel, setCommChannel] = useState<'SMS' | 'WhatsApp' | 'Email' | 'Phone Call'>('WhatsApp');
  const [commType, setCommType] = useState<PatientCommunicationLog['type']>('Appointment Reminder');
  const [commSubject, setCommSubject] = useState('Dental hygiene checkup follow-up');
  const [commMessage, setCommMessage] = useState('');
  const [commHistory, setCommHistory] = useState<PatientCommunicationLog[]>(
    patient.communicationLogs || [
      {
        id: 'comm-1',
        patientId: patient.id,
        date: '2026-10-27',
        time: '10:30 AM',
        channel: 'WhatsApp',
        type: 'Appointment Reminder',
        subject: 'Tomorrow Appointment Confirmation',
        message: 'Dear Nuwan, reminder for your appointment tomorrow at 10:00 AM with Dr. Ananya Sharma.',
        staffName: 'Chamari Perera',
        status: 'Read',
      },
      {
        id: 'comm-2',
        patientId: patient.id,
        date: '2026-10-20',
        time: '02:15 PM',
        channel: 'SMS',
        type: 'Post-Op Follow-up',
        subject: 'Post-operative Root Canal Check',
        message: 'How is the tooth feeling after your endodontic dressing? Please call if pain persists.',
        staffName: 'Dr. Ananya Sharma',
        status: 'Delivered',
      },
    ]
  );

  // New Clinical Note State
  const [newNoteSubject, setNewNoteSubject] = useState('');
  const [newNoteObjective, setNewNoteObjective] = useState('');
  const [newNoteAssessment, setNewNoteAssessment] = useState('');
  const [newNotePlan, setNewNotePlan] = useState('');
  const [localEncounters, setLocalEncounters] = useState<ClinicalEncounter[]>(encounters);

  // Medical History Interactive Questionnaire State
  const [medHistory, setMedHistory] = useState<PatientMedicalHistory>(() => {
    return patient.medicalHistory || {
      hypertension: false,
      diabetes: false,
      cardiacDisease: false,
      bleedingDisorders: false,
      asthmaOrRespiratory: false,
      hepatitisOrHIV: false,
      epilepsy: false,
      cancerOrChemo: false,
      pregnantOrNursing: false,
      anesthesiaComplications: false,
      smokerOrTobacco: false,
      alcoholConsumption: 'None',
      allergiesList: (patient.allergies || []).map(a => ({
        id: `all-${Math.random().toString(36).substring(2, 7)}`,
        allergen: a,
        reaction: 'Documented sensitivity / allergic reaction',
        severity: 'Moderate',
        category: 'Drug',
      })),
      medicationsList: (patient.medications || []).map(m => ({
        id: `med-${Math.random().toString(36).substring(2, 7)}`,
        name: m,
        dosage: 'As prescribed',
        frequency: 'Daily',
        prescribedFor: 'Systemic maintenance',
      })),
    };
  });

  const [savingMedHistory, setSavingMedHistory] = useState(false);
  const [medHistorySuccess, setMedHistorySuccess] = useState(false);
  const [medHistoryError, setMedHistoryError] = useState<string | null>(null);

  // New Allergy form modal / inline state
  const [showAddAllergy, setShowAddAllergy] = useState(false);
  const [newAllergen, setNewAllergen] = useState('');
  const [newAllergyCategory, setNewAllergyCategory] = useState<'Drug' | 'Latex / Material' | 'Food' | 'Environmental' | 'Other'>('Drug');
  const [newAllergyReaction, setNewAllergyReaction] = useState('');
  const [newAllergySeverity, setNewAllergySeverity] = useState<'Mild' | 'Moderate' | 'Severe / Life-Threatening'>('Moderate');

  // New Medication form modal / inline state
  const [showAddMedication, setShowAddMedication] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');
  const [newMedFreq, setNewMedFreq] = useState('');
  const [newMedReason, setNewMedReason] = useState('');
  const [newMedAnticoagulant, setNewMedAnticoagulant] = useState(false);

  // Encounter Amendment Dialog state
  const [amendingEncounter, setAmendingEncounter] = useState<ClinicalEncounter | null>(null);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [amendmentText, setAmendmentText] = useState('');
  const [amendmentLicense, setAmendmentLicense] = useState(currentUser?.id || 'SLMC-DEN-4892');
  const [isSubmittingAmendment, setIsSubmittingAmendment] = useState(false);

  // Imaging & Radiographs State
  const [patientViewerDoc, setPatientViewerDoc] = useState<ClinicalDocument | null>(null);
  const [showPatientUploadDoc, setShowPatientUploadDoc] = useState<boolean>(false);
  const [localDocuments, setLocalDocuments] = useState<ClinicalDocument[]>(documents);

  useEffect(() => {
    setLocalDocuments(documents);
  }, [documents]);

  // Keep state synchronized with props
  useEffect(() => {
    setLocalEncounters(encounters);
  }, [encounters]);


  useEffect(() => {
    if (patient.medicalHistory) {
      setMedHistory(patient.medicalHistory);
    }
  }, [patient]);

  // Dynamically calculate critical clinical flags and alerts
  const calculatedClinicalFlags = useMemo(() => {
    const flags: Array<{ type: 'danger' | 'warning' | 'info'; title: string; message: string; badge: string }> = [];

    // Allergies
    const allergiesList = medHistory.allergiesList || [];
    allergiesList.forEach(a => {
      const lower = a.allergen.toLowerCase();
      if (lower.includes('penicillin') || lower.includes('amoxicillin') || lower.includes('ampicillin') || lower.includes('beta-lactam')) {
        flags.push({
          type: 'danger',
          title: 'PENICILLIN / BETA-LACTAM ALLERGY',
          message: 'Contraindicated: Amoxicillin, Augmentin, Penicillin V. Safe alternatives: Clindamycin, Azithromycin, Erythromycin.',
          badge: 'High Drug Alert',
        });
      } else if (lower.includes('latex')) {
        flags.push({
          type: 'danger',
          title: 'LATEX ALLERGY',
          message: 'Strict latex-free protocol: Use nitrile gloves, non-latex dental dam, and latex-free prophy cups.',
          badge: 'Material Alert',
        });
      } else if (a.severity === 'Severe / Life-Threatening') {
        flags.push({
          type: 'danger',
          title: `CRITICAL ALLERGY: ${a.allergen.toUpperCase()}`,
          message: `Documented anaphylactic risk: ${a.reaction || 'Severe adverse reaction'}. Chairside emergency kit verified.`,
          badge: 'Critical Alert',
        });
      }
    });

    // Bleeding / Anticoagulants
    const hasAnticoagulantMed = (medHistory.medicationsList || []).some(
      m => m.isAnticoagulantOrAntiplatelet || /warfarin|aspirin|clopidogrel|plavix|eliquis|xarelto|pradaxa|heparin/i.test(m.name)
    );
    if (medHistory.bleedingDisorders || medHistory.bleedingDetails?.onAnticoagulants || hasAnticoagulantMed) {
      flags.push({
        type: 'danger',
        title: 'BLEEDING RISK & ANTICOAGULANT THERAPY',
        message: `Patient on anticoagulant/antiplatelet therapy (${medHistory.bleedingDetails?.medicationName || 'Blood thinners'}). Check latest INR (target 2.0-3.0) prior to surgical extractions. Prepare local hemostatics (Surgicel, sutures, tranexamic gauze).`,
        badge: 'Bleeding Risk',
      });
    }

    // Cardiac Pacemaker
    if (medHistory.cardiacDetails?.hasPacemaker) {
      flags.push({
        type: 'warning',
        title: 'CARDIAC PACEMAKER DETECTED',
        message: 'Electromagnetic interference contraindication: Do NOT use magnetostrictive ultrasonic scalers or electrosurgical scalpels. Piezoelectric scalers or manual instrumentation recommended.',
        badge: 'Device Precaution',
      });
    }

    // Infective Endocarditis
    if (medHistory.cardiacDetails?.requiresAntibioticProphylaxis || medHistory.cardiacDetails?.hasArtificialValve) {
      flags.push({
        type: 'danger',
        title: 'INFECTIVE ENDOCARDITIS (IE) PROPHYLAXIS REQUIRED',
        message: 'AHA / NICE Guidelines: Administer 2g Amoxicillin orally (or 600mg Clindamycin if penicillin allergic) 30-60 minutes prior to invasive gingival/periodontal procedures or extractions.',
        badge: 'IE Prophylaxis',
      });
    }

    // MRONJ (Bisphosphonates / Radiation)
    if (medHistory.cancerDetails?.bisphosphonateTherapy || medHistory.cancerDetails?.headAndNeckRadiation) {
      flags.push({
        type: 'danger',
        title: 'MRONJ RISK: BISPHOSPHONATE / RADIATION THERAPY',
        message: 'Extreme caution for extractions or periodontal surgery due to risk of Medication-Related Osteonecrosis of the Jaw (MRONJ). Conservative endodontics preferred over extraction.',
        badge: 'MRONJ Precaution',
      });
    }

    // Uncontrolled Diabetes
    if (medHistory.diabetes && (medHistory.diabetesDetails?.status === 'Poorly Controlled' || (medHistory.diabetesDetails?.hbA1c && medHistory.diabetesDetails.hbA1c > 8.0))) {
      flags.push({
        type: 'warning',
        title: 'UNCONTROLLED / SUB-OPTIMAL DIABETES',
        message: `HbA1c: ${medHistory.diabetesDetails?.hbA1c || '>8'}%, Status: ${medHistory.diabetesDetails?.status || 'Poor'}. High risk of post-operative infection, periodontal breakdown, and delayed wound healing.`,
        badge: 'Metabolic Alert',
      });
    }

    // Local Anesthesia Complications
    if (medHistory.anesthesiaComplications || medHistory.anesthesiaDetails?.epinephrineReaction || medHistory.anesthesiaDetails?.difficultyGettingNumb) {
      flags.push({
        type: 'warning',
        title: 'LOCAL ANESTHESIA COMPLICATIONS',
        message: 'History of adverse epinephrine reaction (tachycardia/syncope) or difficulty achieving anesthesia. Recommend 3% Mepivacaine plain or 4% Articaine infiltration.',
        badge: 'Anesthetic Alert',
      });
    }

    // Pregnancy
    if (medHistory.pregnancyDetails?.isPregnant) {
      flags.push({
        type: 'info',
        title: `PREGNANCY (${medHistory.pregnancyDetails.trimester || 'Active'})`,
        message: `Estimated due date: ${medHistory.pregnancyDetails.dueDate || 'Unspecified'}. Avoid elective radiographs; avoid NSAIDs (Ibuprofen) and Tetracyclines. Paracetamol and 2% Lidocaine with 1:100,000 epinephrine are clinically safe.`,
        badge: 'Obstetric Precaution',
      });
    }

    return flags;
  }, [medHistory]);

  const handleSaveMedicalHistory = async () => {
    setSavingMedHistory(true);
    setMedHistoryError(null);
    try {
      const stringFlags = calculatedClinicalFlags.map(f => `${f.title}: ${f.message}`);
      const updated: PatientMedicalHistory = {
        ...medHistory,
        clinicalReviewDate: new Date().toISOString().split('T')[0],
        reviewedByDentist: currentUser?.name || 'Dr. Rohan Wickramasinghe',
        flaggedAlerts: stringFlags,
      };

      if (onUpdateMedicalHistory) {
        await onUpdateMedicalHistory(patient.id, updated);
      } else {
        await api.updateMedicalHistory(patient.id, updated);
      }

      setMedHistory(updated);
      setMedHistorySuccess(true);
      setTimeout(() => setMedHistorySuccess(false), 4000);
    } catch (err: unknown) {
      setMedHistoryError(getErrorMessage(err) || 'Failed to update medical history');
    } finally {
      setSavingMedHistory(false);
    }
  };

  const handlePerformAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendingEncounter || !amendmentText.trim() || !amendmentReason.trim()) return;

    setIsSubmittingAmendment(true);
    try {
      if (onAmendEncounter) {
        await onAmendEncounter(amendingEncounter.id, amendmentReason, amendmentText, amendmentLicense);
      } else {
        await api.amendEncounter(amendingEncounter.id, amendmentReason, amendmentText, amendmentLicense);
      }

      const newAmendment: ClinicalEncounterAmendment = {
        id: `amd-${Date.now()}`,
        amendedAt: new Date().toISOString(),
        amendedBy: currentUser?.name || 'Dr. Rohan Wickramasinghe',
        licenseNumber: amendmentLicense,
        reasonForAmendment: amendmentReason,
        amendedText: amendmentText,
      };

      setLocalEncounters(prev =>
        prev.map(enc =>
          enc.id === amendingEncounter.id
            ? { ...enc, amendments: [...(enc.amendments || []), newAmendment] }
            : enc
        )
      );

      setAmendingEncounter(null);
      setAmendmentReason('');
      setAmendmentText('');
    } catch (err: unknown) {
      alert(`Failed to append amendment: ${getErrorMessage(err) || 'Unknown error'}`);
    } finally {
      setIsSubmittingAmendment(false);
    }
  };

  // Upcoming appointment computation
  const upcomingAppointments = appointments
    .filter(a => a.status === 'Confirmed' || a.status === 'Scheduled' || a.status === 'Checked In')
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  const nextAppointment = upcomingAppointments[0];

  // Assigned dentist & branch objects
  const assignedDentist = dentists.find(d => d.id === patient.assignedDentistId) || dentists[0];
  const assignedBranch = branches.find(b => b.id === patient.preferredBranchId) || branches[0];

  // Procedures history
  const patientProcedures: PatientProcedure[] = patient.procedures || [
    {
      id: 'pr-1',
      date: '2026-10-15',
      code: 'D3330',
      description: 'Endodontic Therapy, Molar Tooth (Root Canal)',
      toothNumber: 46,
      surface: 'Occlusal',
      dentistName: 'Dr. Ananya Sharma',
      fee: 25000,
      status: 'In Progress',
    },
    {
      id: 'pr-2',
      date: '2026-09-02',
      code: 'D1110',
      description: 'Prophylaxis - Adult Dental Scaling & Polishing',
      dentistName: 'Dr. Marcus Lee',
      fee: 8500,
      status: 'Completed',
    },
    {
      id: 'pr-3',
      date: '2026-06-18',
      code: 'D2391',
      description: 'Resin-based Composite - One Surface, Posterior',
      toothNumber: 36,
      surface: 'MOD',
      dentistName: 'Dr. Rohan Wickramasinghe',
      fee: 12000,
      status: 'Completed',
    },
  ];

  // Consent forms list
  const consentForms = [
    {
      id: 'cs-1',
      title: 'General Dental Examination & Diagnostic Consent',
      category: 'Informed Consent',
      signedDate: patient.registrationDate,
      status: 'Signed & Valid',
      signedBy: `${patient.firstName} ${patient.lastName}`,
    },
    {
      id: 'cs-2',
      title: 'Local Anesthesia Administration Authorization',
      category: 'Anesthetic',
      signedDate: '2026-09-02',
      status: 'Signed & Valid',
      signedBy: `${patient.firstName} ${patient.lastName}`,
    },
    {
      id: 'cs-3',
      title: 'Endodontic / Root Canal Treatment Informed Consent',
      category: 'Specialized Procedure',
      signedDate: '2026-10-15',
      status: 'Signed & Valid',
      signedBy: `${patient.firstName} ${patient.lastName}`,
    },
    {
      id: 'cs-4',
      title: 'Digital Radiographs & CBCT Diagnostic Imaging Consent',
      category: 'Radiology',
      signedDate: patient.registrationDate,
      status: 'Signed & Valid',
      signedBy: `${patient.firstName} ${patient.lastName}`,
    },
  ];

  const handleSendCommunication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commMessage.trim()) return;

    const newLog: PatientCommunicationLog = {
      id: `comm-${Date.now()}`,
      patientId: patient.id,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      channel: commChannel,
      type: commType,
      subject: commSubject || `${commChannel} notification`,
      message: commMessage.trim(),
      staffName: currentUser?.name || 'Reception Staff',
      status: 'Sent',
    };

    const updated = [newLog, ...commHistory];
    setCommHistory(updated);
    if (onUpdatePatient) {
      onUpdatePatient(patient.id, { communicationLogs: updated });
    }
    setCommMessage('');
    setShowLogCommModal(false);
  };

  const handleAddSoapNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteAssessment.trim()) return;

    try {
      const newEncounterData: Partial<ClinicalEncounter> = {
        encounterNumber: `ENC-${new Date().getFullYear()}-${String(localEncounters.length + 1).padStart(4, '0')}`,
        patientId: patient.id,
        dentistId: currentUser?.id || 'u-admin',
        dentistName: currentUser?.name || 'Dr. Rohan Wickramasinghe',
        branchId: patient.preferredBranchId,
        date: new Date().toISOString().split('T')[0],
        chiefComplaint: newNoteSubject || 'Routine clinical progress review',
        vitals: { bloodPressure: '120/80 mmHg', pulse: 72 },
        examinationNotes: `Objective: ${newNoteObjective || 'Intraoral tissues pink, no suppuration.'}`,
        diagnoses: [newNoteAssessment],
        proceduresPerformed: [newNotePlan || 'Treatment carried out as planned.'],
        materialsUsed: [],
        prescriptionsIssued: [],
        postOpInstructions: 'Standard post-op care provided.',
        isDraft: false,
        isSigned: true,
        signedAt: new Date().toISOString(),
        signedBy: currentUser?.name || 'Dr. Rohan Wickramasinghe',
        dentistLicenseNumber: currentUser?.id || 'SLMC-DEN-4892',
        signatureHash: `SHA256-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      };

      const res = await api.createEncounter(newEncounterData);
      setLocalEncounters([res, ...localEncounters]);
      setNewNoteSubject('');
      setNewNoteObjective('');
      setNewNoteAssessment('');
      setNewNotePlan('');
    } catch (err: unknown) {
      console.error('Failed to create quick soap note:', err);
    }
  };

  // 19 Complete Tabs definitions
  const tabsList = [
    { id: 'overview', label: 'Overview', icon: Stethoscope },
    { id: 'personal', label: 'Personal Information', icon: UserIcon },
    { id: 'medical-history', label: 'Medical History', icon: HeartPulse },
    { id: 'dental-history', label: 'Dental History', icon: Sparkles },
    { id: 'chart', label: 'Dental Chart', icon: Stethoscope },
    { id: 'clinical-notes', label: `Clinical Notes (${localEncounters.length})`, icon: FileText },
    { id: 'appointments', label: `Appointments (${appointments.length})`, icon: Calendar },
    { id: 'plans', label: `Treatment Plans (${treatmentPlans.length})`, icon: Layers },
    { id: 'procedures', label: `Procedures (${patientProcedures.length})`, icon: CheckCircle },
    { id: 'prescriptions', label: `Prescriptions (${prescriptions.length})`, icon: FileCheck2 },
    { id: 'imaging', label: `Imaging & X-rays (${documents.length})`, icon: Image },
    { id: 'lab-orders', label: `Lab Orders (${labCases.length})`, icon: FlaskConical },
    { id: 'billing', label: `Billing & Payments (${invoices.length})`, icon: CreditCard },
    { id: 'insurance', label: 'Insurance', icon: ShieldCheck },
    { id: 'documents', label: `Documents (${documents.length})`, icon: FileText },
    { id: 'consents', label: `Consent Forms (${consentForms.length})`, icon: FileCheck2 },
    { id: 'recalls', label: `Recalls (${recalls.length})`, icon: RotateCcw },
    { id: 'communication', label: `Communication (${commHistory.length})`, icon: MessageSquare },
    { id: 'audit', label: 'Audit History', icon: History },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop for side-drawer mode */}
      {!isFullScreen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
          onClick={onClose}
        />
      )}

      <div
        className={
          isFullScreen
            ? 'fixed inset-0 w-screen h-screen bg-white flex flex-col overflow-hidden animate-fadeIn'
            : 'fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10 pointer-events-none'
        }
      >
        <div
          className={
            isFullScreen
              ? 'w-full h-full flex flex-col bg-white overflow-hidden'
              : 'w-screen max-w-6xl bg-white shadow-2xl border-l border-slate-200 flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full'
          }
        >
          <div className="relative mx-3 mt-2 shrink-0 overflow-hidden rounded-sm border border-white/70 bg-gradient-to-r from-[#b7ebcf] via-[#8fd4ae] to-[#5fbf8c] text-[#053824] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_8px_18px_rgba(15,23,42,0.14)]">
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/55 via-white/10 to-transparent" />
            <div className="relative flex h-8 items-center justify-between gap-2 px-2.5">
              <div className="flex min-w-0 items-center gap-2 text-[11px] font-semibold">
                <span className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-white/80 ${patient.status === 'Active' ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                <h2 className="truncate text-[13px] font-semibold leading-none">{patient.firstName} {patient.middleName ? `${patient.middleName} ` : ''}{patient.lastName}</h2>
                <span className="shrink-0 rounded-sm border border-white/70 bg-white/70 px-1.5 font-mono text-[10px] font-bold">{patient.patientNumber}</span>
                <span className="shrink-0 rounded-sm bg-white/45 px-1.5 text-[11px] font-semibold">{patient.bloodGroup || '—'} · {patient.age}y · {patient.gender}</span>
                <span className="hidden min-w-0 items-center gap-1 truncate md:flex">
                  <Stethoscope className="h-3 w-3 shrink-0" />
                  {assignedDentist?.name || 'Unassigned'}
                </span>
                <span className="hidden items-center gap-1 lg:flex">
                  <Phone className="h-3 w-3 shrink-0" />
                  {patient.phone}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => setIsFullScreen(!isFullScreen)} className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/80 bg-white/50" title={isFullScreen ? 'Restore side drawer' : 'Full Screen'}>
                  {isFullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button type="button" onClick={onClose} className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-rose-500 text-white" title="Close">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="mx-3 mt-2 flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-sm border border-slate-200 bg-white px-3 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_8px_18px_rgba(15,23,42,0.14)]">
            <div className="flex flex-wrap items-center gap-1">
              <button type="button" onClick={onClose} className="mr-0.5 flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#edf7f2] hover:text-[#053824]" title="Return to patient list">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Patients</span>
              </button>
              <span className="mx-0.5 h-5 w-px shrink-0 bg-slate-200" />
              {([
                ['overview', 'Patient Summary', LayoutDashboard],
                ['clinical-notes', 'Clinical Timeline', Clock],
                ['medical-history', '1. Medical Background', HeartPulse],
                ['chart', '2. Dental Chart', Stethoscope],
                ['imaging', '3. Lab & Imaging', Image],
                ['billing', '4. Billing & Payments', CreditCard],
                ['procedures', '5. Procedures', CheckCircle],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => openPatientTab(id)}
                  className={`flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${activeTab === id ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
              {tabsList.filter(tab => !['overview', 'clinical-notes', 'medical-history', 'chart', 'imaging', 'billing', 'procedures', 'appointments', 'prescriptions', 'insurance'].includes(tab.id)).map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => openPatientTab(tab.id as PatientProfileTab)}
                    className={`flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${activeTab === tab.id ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => setActiveTab('medical-history')} className={`flex h-6 items-center gap-1 rounded-md border px-2 text-[10px] font-bold ${patient.allergies.length ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-[#8fd4ae] bg-[#edf7f2] text-[#05825D]'}`}>
                {patient.allergies.length ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                <span className="max-w-[140px] truncate">{patient.allergies.length ? patient.allergies[0] : 'NKDA'}</span>
              </button>
              {onPrintRegistrationForm && (
                <button type="button" onClick={() => onPrintRegistrationForm(patient)} className="relative inline-flex h-6 items-center gap-1 overflow-hidden rounded-md border border-white/80 bg-gradient-to-b from-white via-[#e7f8ef] to-[#8fd4ae] px-2 text-[10px] font-semibold text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]" title="Print registration form">
                  <Printer className="h-3 w-3" />
                  Print
                </button>
              )}
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="mx-3 mt-2 flex shrink-0 flex-col gap-2 rounded-sm border border-slate-200 bg-white px-3 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_8px_18px_rgba(15,23,42,0.14)] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={() => setSummarySubTab('overview')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ${summarySubTab === 'overview' ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}>
                  <LayoutDashboard className="h-4 w-4" />
                  Summary Overview
                </button>
                <button type="button" onClick={() => setSummarySubTab('visits')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ${summarySubTab === 'visits' ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}>
                  <Calendar className="h-4 w-4" />
                  Visits & Encounters
                  {upcomingVisitCount > 0 && <span className={`rounded-full px-1.5 text-[10px] font-black ${summarySubTab === 'visits' ? 'bg-white/70 text-[#053824]' : 'bg-[#edf7f2] text-[#053824]'}`}>{upcomingVisitCount}</span>}
                </button>
                <button type="button" onClick={() => setSummarySubTab('prescriptions')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ${summarySubTab === 'prescriptions' ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}>
                  <FileText className="h-4 w-4" />
                  Prescriptions
                  {prescriptions.length > 0 && <span className={`rounded-full px-1.5 text-[10px] font-black ${summarySubTab === 'prescriptions' ? 'bg-white/70 text-[#053824]' : 'bg-[#edf7f2] text-[#053824]'}`}>{prescriptions.length}</span>}
                </button>
                <button type="button" onClick={() => setSummarySubTab('insurance')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ${summarySubTab === 'insurance' ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'border border-slate-200 bg-white text-slate-700 hover:bg-[#edf7f2]'}`}>
                  <ShieldCheck className="h-4 w-4" />
                  Insurance
                  {(insurancePolicyCount ?? 0) > 0 && <span className={`rounded-full px-1.5 text-[10px] font-black ${summarySubTab === 'insurance' ? 'bg-white/70 text-[#053824]' : 'bg-[#edf7f2] text-[#053824]'}`}>{insurancePolicyCount}</span>}
                </button>
              </div>
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200/60 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500 sm:flex">
                <span>MRN: <strong className="font-mono text-slate-800">{patient.patientNumber}</strong></span>
                <span className="text-slate-300">•</span>
                <span>{patient.firstName} {patient.lastName}</span>
              </div>
            </div>
          )}

          {/* 4. TAB CONTENT VIEWPORT */}

          <div className="flex-1 overflow-y-auto bg-white p-3">
            
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && summarySubTab === 'overview' && (
              <PatientSummaryOverview
                patient={patient}
                dentistName={assignedDentist?.name || 'Unassigned'}
                appointments={localAppointments}
                encounters={localEncounters}
                prescriptions={prescriptions}
                invoices={invoices}
                labCases={labCases}
                onOpenTab={openPatientTab}
              />
            )}

            {/* TAB 2: PERSONAL INFORMATION */}
            {activeTab === 'personal' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-md max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Complete Patient Demographics & Registration</h3>
                    <p className="text-xs text-slate-500">Official medical record demographics and legal identification</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onPrintRegistrationForm && (
                      <button
                        onClick={() => onPrintRegistrationForm(patient)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Registration Form</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">First Name</label>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{patient.firstName}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Middle Name</label>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{patient.middleName || '—'}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Last Name</label>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{patient.lastName}</div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Preferred Name</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.preferredName || patient.firstName}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Date of Birth</label>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{patient.dateOfBirth}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Calculated Age</label>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{patient.age} years old</div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Gender / Sex</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.gender}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Nationality</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.nationality || 'Sri Lankan'}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">National ID / Passport</label>
                    <div className="text-sm font-mono font-bold text-slate-900 mt-0.5">{patient.nationalId || 'Not Recorded'}</div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Primary Phone</label>
                    <div className="text-sm font-mono font-bold text-slate-900 mt-0.5">{patient.phone}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Secondary / Alternative Phone</label>
                    <div className="text-sm font-mono text-slate-800 mt-0.5">{patient.secondaryPhone || 'None'}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Email Address</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.email || 'None'}</div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Residential Address</label>
                    <div className="text-sm text-slate-900 mt-0.5">{patient.address}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">City, District, Postal Code</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.city || 'Colombo'} {patient.postalCode || ''}</div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Preferred Language</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.preferredLanguage || 'English'}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Referral Source</label>
                    <div className="text-sm text-slate-800 mt-0.5">{patient.referralSource || 'Walk-in'}</div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Patient Category</label>
                    <div className="text-sm font-bold text-emerald-700 mt-0.5">{patient.patientCategory || 'Regular'}</div>
                  </div>
                </div>

                {/* Minor Guardian Info */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800 uppercase">Guardian Information (Minors & Dependents)</div>
                  {patient.guardian ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Guardian Name:</span>
                        <span className="font-bold text-slate-900">{patient.guardian.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Relationship:</span>
                        <span className="font-medium text-slate-900">{patient.guardian.relationship}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Contact Phone:</span>
                        <span className="font-mono text-slate-900">{patient.guardian.phone}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic">No legal guardian required (Adult patient).</div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: MEDICAL HISTORY */}
            {activeTab === 'medical-history' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-md max-w-5xl mx-auto space-y-6">
                {/* Header & Certification Actions */}
                <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <HeartPulse className="w-5 h-5 text-rose-600" />
                      <span>Systemic Medical History Questionnaire & Risk Evaluation</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Comprehensive clinical health review, conditional systemic flags, and verified drug allergies
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {medHistory.clinicalReviewDate && (
                      <div className="text-right text-[11px] text-slate-500 hidden sm:block">
                        <div>Last Certified: <strong className="text-slate-800">{medHistory.clinicalReviewDate}</strong></div>
                        <div>By: <strong className="text-slate-800">{medHistory.reviewedByDentist || 'Attending Dentist'}</strong></div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveMedicalHistory}
                      disabled={savingMedHistory}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 transition-all"
                    >
                      {savingMedHistory ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Certifying...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>Save & Certify Medical History</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {medHistorySuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-2 animate-fadeIn">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Medical history saved and certified with today's clinical timestamp. Systemic alerts updated.</span>
                  </div>
                )}

                {medHistoryError && (
                  <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs font-bold text-rose-900 flex items-center gap-2 animate-fadeIn">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{medHistoryError}</span>
                  </div>
                )}

                {/* 1. HIGH-RISK CLINICAL FLAGS BANNER */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Clinically Significant Alerts & Contraindications (Auto-Evaluated)</span>
                  </div>

                  {calculatedClinicalFlags.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {calculatedClinicalFlags.map((flag, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border flex items-start gap-3 shadow-2xs ${
                            flag.type === 'danger'
                              ? 'bg-rose-50/80 border-rose-300 text-rose-950'
                              : flag.type === 'warning'
                              ? 'bg-amber-50/80 border-amber-300 text-amber-950'
                              : 'bg-blue-50/80 border-blue-300 text-blue-950'
                          }`}
                        >
                          <div className="mt-0.5">
                            {flag.type === 'danger' ? (
                              <ShieldAlert className="w-5 h-5 text-rose-600 animate-pulse" />
                            ) : flag.type === 'warning' ? (
                              <AlertTriangle className="w-5 h-5 text-amber-600" />
                            ) : (
                              <Activity className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-xs">{flag.title}</span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${
                                  flag.type === 'danger'
                                    ? 'bg-rose-200 text-rose-900'
                                    : flag.type === 'warning'
                                    ? 'bg-amber-200 text-amber-900'
                                    : 'bg-blue-200 text-blue-900'
                                }`}
                              >
                                {flag.badge}
                              </span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-90">{flag.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>No critical systemic contraindications flagged. Standard clinical dental protocols apply.</span>
                    </div>
                  )}
                </div>

                {/* 2. STRUCTURED ALLERGIES TABLE */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        <span>Documented Medication & Dental Material Allergies</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">Record specific allergic reactions, allergens, and severity</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddAllergy(!showAddAllergy)}
                      className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-rose-600" />
                      <span>{showAddAllergy ? 'Close Form' : '+ Add Allergy'}</span>
                    </button>
                  </div>

                  {/* Add Allergy Inline Form */}
                  {showAddAllergy && (
                    <div className="bg-white p-3.5 rounded-lg border border-rose-200 shadow-sm space-y-3 text-xs">
                      <div className="font-bold text-slate-900 text-xs">Record New Confirmed Allergy:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Allergen / Drug *</label>
                          <input
                            type="text"
                            placeholder="e.g. Penicillin, Latex, NSAIDs"
                            value={newAllergen}
                            onChange={e => setNewAllergen(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Category</label>
                          <select
                            value={newAllergyCategory}
                            onChange={e => setNewAllergyCategory(e.target.value as any)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          >
                            <option value="Drug">Medication / Antibiotic</option>
                            <option value="Latex / Material">Dental Material / Latex</option>
                            <option value="Food">Food Allergy</option>
                            <option value="Environmental">Environmental</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Reaction Description</label>
                          <input
                            type="text"
                            placeholder="e.g. Anaphylaxis, Urticaria, Swelling"
                            value={newAllergyReaction}
                            onChange={e => setNewAllergyReaction(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Severity</label>
                          <select
                            value={newAllergySeverity}
                            onChange={e => setNewAllergySeverity(e.target.value as any)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          >
                            <option value="Mild">Mild (Rash, itching)</option>
                            <option value="Moderate">Moderate (Angioedema, GI distress)</option>
                            <option value="Severe / Life-Threatening">Severe (Anaphylaxis, bronchospasm)</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!newAllergen.trim()) return;
                            const newEntry: AllergyItem = {
                              id: `all-${Date.now()}`,
                              allergen: newAllergen.trim(),
                              category: newAllergyCategory,
                              reaction: newAllergyReaction.trim() || 'Documented allergic reaction',
                              severity: newAllergySeverity,
                            };
                            setMedHistory(prev => ({
                              ...prev,
                              allergiesList: [...(prev.allergiesList || []), newEntry],
                            }));
                            setNewAllergen('');
                            setNewAllergyReaction('');
                            setShowAddAllergy(false);
                          }}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-md shadow-2xs"
                        >
                          Confirm & Add Allergy
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Allergies List Table */}
                  <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Allergen</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Documented Reaction</th>
                          <th className="p-2.5">Severity</th>
                          <th className="p-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(medHistory.allergiesList || []).length > 0 ? (
                          medHistory.allergiesList!.map(a => (
                            <tr key={a.id || a.allergen} className="hover:bg-slate-50">
                              <td className="p-2.5 font-bold text-rose-950 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-rose-600" />
                                <span>{a.allergen}</span>
                              </td>
                              <td className="p-2.5 text-slate-600">{a.category || 'Drug'}</td>
                              <td className="p-2.5 text-slate-700">{a.reaction || 'Hypersensitivity'}</td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    a.severity === 'Severe / Life-Threatening'
                                      ? 'bg-rose-200 text-rose-950'
                                      : a.severity === 'Moderate'
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {a.severity}
                                </span>
                              </td>
                              <td className="p-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMedHistory(prev => ({
                                      ...prev,
                                      allergiesList: (prev.allergiesList || []).filter(item => item !== a),
                                    }));
                                  }}
                                  className="text-slate-400 hover:text-rose-600 p-1"
                                  title="Remove allergy"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-slate-400 text-xs italic">
                              No drug or material allergies recorded. (NKDA - No Known Drug Allergies)
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. STRUCTURED MEDICATIONS TABLE */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-teal-600" />
                        <span>Current Systemic Medications</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">Document active prescriptions, dosages, and antiplatelet/anticoagulant drugs</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddMedication(!showAddMedication)}
                      className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-600" />
                      <span>{showAddMedication ? 'Close Form' : '+ Add Medication'}</span>
                    </button>
                  </div>

                  {/* Add Medication Form */}
                  {showAddMedication && (
                    <div className="bg-white p-3.5 rounded-lg border border-teal-200 shadow-sm space-y-3 text-xs">
                      <div className="font-bold text-slate-900 text-xs">Record Active Medication:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Medication Name *</label>
                          <input
                            type="text"
                            placeholder="e.g. Warfarin, Metformin, Amlodipine"
                            value={newMedName}
                            onChange={e => setNewMedName(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Dosage</label>
                          <input
                            type="text"
                            placeholder="e.g. 5mg, 500mg"
                            value={newMedDosage}
                            onChange={e => setNewMedDosage(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Frequency</label>
                          <input
                            type="text"
                            placeholder="e.g. Once daily, Twice daily"
                            value={newMedFreq}
                            onChange={e => setNewMedFreq(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Prescribed For / Indication</label>
                          <input
                            type="text"
                            placeholder="e.g. Atrial fibrillation, Type 2 DM"
                            value={newMedReason}
                            onChange={e => setNewMedReason(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-rose-800">
                          <input
                            type="checkbox"
                            checked={newMedAnticoagulant}
                            onChange={e => setNewMedAnticoagulant(e.target.checked)}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>This is a blood thinner / anticoagulant / antiplatelet drug (Flag Bleeding Risk)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            if (!newMedName.trim()) return;
                            const newEntry: MedicationItem = {
                              id: `med-${Date.now()}`,
                              name: newMedName.trim(),
                              dosage: newMedDosage.trim() || 'As prescribed',
                              frequency: newMedFreq.trim() || 'Daily',
                              prescribedFor: newMedReason.trim() || 'Systemic condition',
                              isAnticoagulantOrAntiplatelet: newMedAnticoagulant,
                            };
                            setMedHistory(prev => ({
                              ...prev,
                              medicationsList: [...(prev.medicationsList || []), newEntry],
                            }));
                            setNewMedName('');
                            setNewMedDosage('');
                            setNewMedFreq('');
                            setNewMedReason('');
                            setNewMedAnticoagulant(false);
                            setShowAddMedication(false);
                          }}
                          className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-md shadow-2xs"
                        >
                          Confirm & Add Medication
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Medications Table */}
                  <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Medication Name</th>
                          <th className="p-2.5">Dosage</th>
                          <th className="p-2.5">Frequency</th>
                          <th className="p-2.5">Clinical Indication</th>
                          <th className="p-2.5">Blood Thinner</th>
                          <th className="p-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(medHistory.medicationsList || []).length > 0 ? (
                          medHistory.medicationsList!.map(m => (
                            <tr key={m.id || m.name} className="hover:bg-slate-50">
                              <td className="p-2.5 font-bold text-slate-900">{m.name}</td>
                              <td className="p-2.5 text-slate-700">{m.dosage || '—'}</td>
                              <td className="p-2.5 text-slate-700">{m.frequency || 'Daily'}</td>
                              <td className="p-2.5 text-slate-600">{m.prescribedFor || 'General'}</td>
                              <td className="p-2.5">
                                {m.isAnticoagulantOrAntiplatelet ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                                    YES (Bleeding Risk)
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">No</span>
                                )}
                              </td>
                              <td className="p-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMedHistory(prev => ({
                                      ...prev,
                                      medicationsList: (prev.medicationsList || []).filter(item => item !== m),
                                    }));
                                  }}
                                  className="text-slate-400 hover:text-rose-600 p-1"
                                  title="Remove medication"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="p-4 text-center text-slate-400 text-xs italic">
                              No regular long-term medications recorded.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. SYSTEMIC MEDICAL CONDITIONS QUESTIONNAIRE WITH CONDITIONAL FIELDS */}
                <div className="space-y-4">
                  <div className="border-b border-slate-200 pb-2">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <HeartPulse className="w-4 h-4 text-rose-600" />
                      <span>Configurable Systemic Medical Questionnaire & Conditional Clinical Fields</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Toggle affirmative conditions to review and document granular clinical parameters and dental precautions
                    </p>
                  </div>

                  <div className="space-y-3">
                    {/* 1. Hypertension */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.hypertension ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.hypertension}
                            onChange={e => setMedHistory(prev => ({ ...prev, hypertension: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Hypertension (High Blood Pressure)</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.hypertension ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.hypertension ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.hypertension && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Hypertension Control Stage</label>
                            <select
                              value={medHistory.hypertensionDetails?.stage || 'Controlled'}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                hypertensionDetails: { ...prev.hypertensionDetails, stage: e.target.value as any }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            >
                              <option value="Controlled">Controlled (&lt;130/80 mmHg)</option>
                              <option value="Stage 1">Stage 1 (130-139 / 80-89 mmHg)</option>
                              <option value="Stage 2">Stage 2 (≥140 / ≥90 mmHg)</option>
                              <option value="Uncontrolled">Uncontrolled / Hypertensive Crisis (&gt;180/120)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Most Recent BP Reading</label>
                            <input
                              type="text"
                              placeholder="e.g. 132/84 mmHg"
                              value={medHistory.hypertensionDetails?.lastReading || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                hypertensionDetails: { ...prev.hypertensionDetails, lastReading: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. Diabetes Mellitus */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.diabetes ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.diabetes}
                            onChange={e => setMedHistory(prev => ({ ...prev, diabetes: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Diabetes Mellitus (Type 1 / Type 2 / Gestational)</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.diabetes ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.diabetes ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.diabetes && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Diabetes Classification</label>
                            <select
                              value={medHistory.diabetesDetails?.type || 'Type 2'}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                diabetesDetails: { ...(prev.diabetesDetails || { management: 'Oral Hypoglycemics', status: 'Well Controlled' }), type: e.target.value as any }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            >
                              <option value="Type 2">Type 2 Diabetes Mellitus</option>
                              <option value="Type 1">Type 1 Diabetes Mellitus (Insulin-dependent)</option>
                              <option value="Gestational">Gestational Diabetes</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Glycemic Control Status</label>
                            <select
                              value={medHistory.diabetesDetails?.status || 'Well Controlled'}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                diabetesDetails: { ...(prev.diabetesDetails || { type: 'Type 2', management: 'Oral Hypoglycemics' }), status: e.target.value as any }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            >
                              <option value="Well Controlled">Well Controlled (HbA1c &lt; 7.0%)</option>
                              <option value="Sub-optimally Controlled">Sub-optimally Controlled (7.0 - 8.0%)</option>
                              <option value="Poorly Controlled">Poorly Controlled (&gt; 8.0% - Infection Risk)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Management Modality</label>
                            <select
                              value={medHistory.diabetesDetails?.management || 'Oral Hypoglycemics'}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                diabetesDetails: { ...(prev.diabetesDetails || { type: 'Type 2', status: 'Well Controlled' }), management: e.target.value as any }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            >
                              <option value="Oral Hypoglycemics">Oral Hypoglycemics (Metformin, etc.)</option>
                              <option value="Insulin">Subcutaneous Insulin Therapy</option>
                              <option value="Diet Controlled">Diet & Lifestyle Controlled</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Latest HbA1c (%)</label>
                            <input
                              type="number"
                              step="0.1"
                              placeholder="e.g. 6.8"
                              value={medHistory.diabetesDetails?.hbA1c || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                diabetesDetails: { ...(prev.diabetesDetails || { type: 'Type 2', management: 'Oral Hypoglycemics', status: 'Well Controlled' }), hbA1c: parseFloat(e.target.value) || undefined }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Fasting Blood Sugar (mg/dL)</label>
                            <input
                              type="number"
                              placeholder="e.g. 110"
                              value={medHistory.diabetesDetails?.fastingBloodSugar || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                diabetesDetails: { ...(prev.diabetesDetails || { type: 'Type 2', management: 'Oral Hypoglycemics', status: 'Well Controlled' }), fastingBloodSugar: parseInt(e.target.value) || undefined }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. Cardiovascular Disease */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.cardiacDisease ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.cardiacDisease}
                            onChange={e => setMedHistory(prev => ({ ...prev, cardiacDisease: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Cardiovascular Disease / Heart Conditions / Surgery</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.cardiacDisease ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.cardiacDisease ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.cardiacDisease && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-3 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cardiacDetails?.hasPacemaker || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cardiacDetails: { ...prev.cardiacDetails, hasPacemaker: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <div>
                                <strong className="text-slate-800">Cardiac Pacemaker Installed</strong>
                                <p className="text-[10px] text-rose-700">Contraindicates ultrasonic magnetostrictive scalers</p>
                              </div>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cardiacDetails?.hasArtificialValve || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cardiacDetails: { ...prev.cardiacDetails, hasArtificialValve: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <div>
                                <strong className="text-slate-800">Prosthetic / Mechanical Heart Valve</strong>
                                <p className="text-[10px] text-rose-700">High risk of infective endocarditis</p>
                              </div>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cardiacDetails?.requiresAntibioticProphylaxis || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cardiacDetails: { ...prev.cardiacDetails, requiresAntibioticProphylaxis: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <div>
                                <strong className="text-slate-800">Requires Antibiotic Prophylaxis</strong>
                                <p className="text-[10px] text-amber-700">2g Amoxicillin or 600mg Clindamycin prior to invasive care</p>
                              </div>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cardiacDetails?.historyOfAnginaOrMI || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cardiacDetails: { ...prev.cardiacDetails, historyOfAnginaOrMI: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <div>
                                <strong className="text-slate-800">History of Angina / Heart Attack / Stent</strong>
                                <p className="text-[10px] text-slate-500">Keep GTN spray chairside; stress reduction protocol</p>
                              </div>
                            </label>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Cardiologist Details & Clinical Notes</label>
                            <input
                              type="text"
                              placeholder="e.g. Stent placed in LAD (2024), cardiologist Dr. K. Silva cleared for dental extraction under local anesthesia"
                              value={medHistory.cardiacDetails?.details || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                cardiacDetails: { ...prev.cardiacDetails, details: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. Bleeding Disorders & Anticoagulant Therapy */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.bleedingDisorders ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.bleedingDisorders}
                            onChange={e => setMedHistory(prev => ({ ...prev, bleedingDisorders: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Bleeding Disorders / Anticoagulant & Antiplatelet Therapy</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.bleedingDisorders ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.bleedingDisorders ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.bleedingDisorders && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bleeding Condition / Diathesis</label>
                            <input
                              type="text"
                              placeholder="e.g. Hemophilia A, Von Willebrand, Thrombocytopenia"
                              value={medHistory.bleedingDetails?.conditionName || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                bleedingDetails: { ...prev.bleedingDetails, conditionName: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Anticoagulant Drug Name</label>
                            <input
                              type="text"
                              placeholder="e.g. Warfarin, Apixaban (Eliquis), Clopidogrel"
                              value={medHistory.bleedingDetails?.medicationName || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                bleedingDetails: { ...prev.bleedingDetails, medicationName: e.target.value, onAnticoagulants: true }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Latest INR Reading / Target</label>
                            <div className="flex gap-2">
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Last INR (e.g. 2.4)"
                                value={medHistory.bleedingDetails?.lastINR || ''}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  bleedingDetails: { ...prev.bleedingDetails, lastINR: parseFloat(e.target.value) || undefined }
                                }))}
                                className="w-1/2 p-2 border border-slate-300 rounded-md text-xs bg-white"
                              />
                              <input
                                type="text"
                                placeholder="Target (2.0-3.0)"
                                value={medHistory.bleedingDetails?.targetINR || ''}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  bleedingDetails: { ...prev.bleedingDetails, targetINR: e.target.value }
                                }))}
                                className="w-1/2 p-2 border border-slate-300 rounded-md text-xs bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 5. Asthma & Respiratory */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.asthmaOrRespiratory ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.asthmaOrRespiratory}
                            onChange={e => setMedHistory(prev => ({ ...prev, asthmaOrRespiratory: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Asthma / Chronic Obstructive Pulmonary Disease (COPD)</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.asthmaOrRespiratory ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.asthmaOrRespiratory ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.asthmaOrRespiratory && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Inhaler Type & Medication</label>
                            <input
                              type="text"
                              placeholder="e.g. Salbutamol / Ventolin blue inhaler 100mcg"
                              value={medHistory.respiratoryDetails?.inhalerType || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                respiratoryDetails: { ...prev.respiratoryDetails, inhalerType: e.target.value, usesInhaler: true }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                          <div className="flex items-center">
                            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                              <input
                                type="checkbox"
                                checked={medHistory.respiratoryDetails?.bringsInhalerToVisits || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  respiratoryDetails: { ...prev.respiratoryDetails, bringsInhalerToVisits: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-emerald-600"
                              />
                              <span>Patient brings bronchodilator inhaler to each dental visit</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 6. Infectious Diseases */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.hepatitisOrHIV ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.hepatitisOrHIV}
                            onChange={e => setMedHistory(prev => ({ ...prev, hepatitisOrHIV: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Infectious Diseases (Hepatitis B / C, HIV, Tuberculosis)</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.hepatitisOrHIV ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.hepatitisOrHIV ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.hepatitisOrHIV && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-2 text-xs">
                          <div className="flex flex-wrap gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.infectiousDiseaseDetails?.hepatitisB || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  infectiousDiseaseDetails: { ...prev.infectiousDiseaseDetails, hepatitisB: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Hepatitis B</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.infectiousDiseaseDetails?.hepatitisC || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  infectiousDiseaseDetails: { ...prev.infectiousDiseaseDetails, hepatitisC: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Hepatitis C</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.infectiousDiseaseDetails?.hiv || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  infectiousDiseaseDetails: { ...prev.infectiousDiseaseDetails, hiv: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>HIV / AIDS (Confidential)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.infectiousDiseaseDetails?.tuberculosis || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  infectiousDiseaseDetails: { ...prev.infectiousDiseaseDetails, tuberculosis: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Tuberculosis (Active/Past)</span>
                            </label>
                          </div>
                          <div>
                            <input
                              type="text"
                              placeholder="Confidential infection control notes & viral load / treatment status"
                              value={medHistory.infectiousDiseaseDetails?.notes || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                infectiousDiseaseDetails: { ...prev.infectiousDiseaseDetails, notes: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 7. Oncology & Bisphosphonate Therapy (MRONJ Risk) */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.cancerOrChemo ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.cancerOrChemo}
                            onChange={e => setMedHistory(prev => ({ ...prev, cancerOrChemo: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Oncology / Cancer / Radiation / Chemotherapy / Bisphosphonates</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.cancerOrChemo ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.cancerOrChemo ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.cancerOrChemo && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-2.5 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-rose-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cancerDetails?.bisphosphonateTherapy || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cancerDetails: { ...prev.cancerDetails, bisphosphonateTherapy: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <div>
                                <strong className="text-rose-950">Bisphosphonate / Antiresorptive Therapy</strong>
                                <p className="text-[10px] text-rose-700">Fosamax, Zometa, Prolia (High MRONJ Risk)</p>
                              </div>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-amber-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.cancerDetails?.headAndNeckRadiation || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  cancerDetails: { ...prev.cancerDetails, headAndNeckRadiation: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-amber-600"
                              />
                              <div>
                                <strong className="text-amber-950">Head & Neck Radiation Therapy</strong>
                                <p className="text-[10px] text-amber-700">Osteoradionecrosis risk / Xerostomia</p>
                              </div>
                            </label>
                          </div>
                          <div>
                            <input
                              type="text"
                              placeholder="Cancer history, oncologist contact, and treatment timeline"
                              value={medHistory.cancerDetails?.notes || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                cancerDetails: { ...prev.cancerDetails, notes: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 8. Pregnancy & Nursing */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.pregnantOrNursing ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.pregnantOrNursing}
                            onChange={e => setMedHistory(prev => ({ ...prev, pregnantOrNursing: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Currently Pregnant or Nursing / Lactating</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.pregnantOrNursing ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.pregnantOrNursing ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.pregnantOrNursing && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Trimester</label>
                            <select
                              value={medHistory.pregnancyDetails?.trimester || '2nd Trimester'}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                pregnancyDetails: { ...prev.pregnancyDetails, isPregnant: true, trimester: e.target.value as any }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            >
                              <option value="1st Trimester">1st Trimester (Organogenesis - Avoid X-rays/elective care)</option>
                              <option value="2nd Trimester">2nd Trimester (Safest for routine dental care)</option>
                              <option value="3rd Trimester">3rd Trimester (Supine hypotensive syndrome caution)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Estimated Due Date</label>
                            <input
                              type="date"
                              value={medHistory.pregnancyDetails?.dueDate || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                pregnancyDetails: { ...prev.pregnancyDetails, isPregnant: true, dueDate: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                          <div className="flex items-center">
                            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                              <input
                                type="checkbox"
                                checked={medHistory.pregnancyDetails?.isNursing || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  pregnancyDetails: { ...prev.pregnancyDetails, isNursing: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-blue-600"
                              />
                              <span>Currently Nursing / Lactating</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 9. Anesthesia & Sedation History */}
                    <div className={`p-4 rounded-xl border transition-all ${medHistory.anesthesiaComplications ? 'bg-amber-50/50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-slate-900">
                          <input
                            type="checkbox"
                            checked={medHistory.anesthesiaComplications}
                            onChange={e => setMedHistory(prev => ({ ...prev, anesthesiaComplications: e.target.checked }))}
                            className="w-4 h-4 rounded text-rose-600 border-slate-300"
                          />
                          <span>Previous Local Anesthesia / Sedation Complications</span>
                        </label>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${medHistory.anesthesiaComplications ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-600'}`}>
                          {medHistory.anesthesiaComplications ? 'AFFIRMATIVE' : 'NO'}
                        </span>
                      </div>

                      {medHistory.anesthesiaComplications && (
                        <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-2 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.anesthesiaDetails?.difficultyGettingNumb || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  anesthesiaDetails: { ...prev.anesthesiaDetails, difficultyGettingNumb: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Difficulty achieving profound local anesthesia (Needs articaine / block)</span>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.anesthesiaDetails?.epinephrineReaction || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  anesthesiaDetails: { ...prev.anesthesiaDetails, epinephrineReaction: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Adverse reaction / tachycardia / palpitation from Epinephrine</span>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.anesthesiaDetails?.syncopeOrFainting || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  anesthesiaDetails: { ...prev.anesthesiaDetails, syncopeOrFainting: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>History of vasovagal syncope / fainting during injections</span>
                            </label>

                            <label className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.anesthesiaDetails?.allergyToLocalAnesthetic || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  anesthesiaDetails: { ...prev.anesthesiaDetails, allergyToLocalAnesthetic: e.target.checked }
                                }))}
                                className="w-4 h-4 rounded text-rose-600"
                              />
                              <span>Documented allergy to Amide or Ester Local Anesthetics</span>
                            </label>
                          </div>

                          <div>
                            <input
                              type="text"
                              placeholder="Anesthesia precautions, preferred anesthetic solution (e.g. 3% Mepivacaine plain)"
                              value={medHistory.anesthesiaDetails?.notes || ''}
                              onChange={e => setMedHistory(prev => ({
                                ...prev,
                                anesthesiaDetails: { ...prev.anesthesiaDetails, notes: e.target.value }
                              }))}
                              className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 10. Social & Substance Habits (Tobacco & Alcohol) */}
                    <div className="p-4 rounded-xl border bg-slate-50 border-slate-200 space-y-3 text-xs">
                      <div className="font-bold text-xs text-slate-900 uppercase">Social & Lifestyle Assessment (Tobacco & Alcohol)</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                            <input
                              type="checkbox"
                              checked={medHistory.smokerOrTobacco}
                              onChange={e => setMedHistory(prev => ({ ...prev, smokerOrTobacco: e.target.checked }))}
                              className="w-4 h-4 rounded text-amber-600"
                            />
                            <span>Tobacco / Smoking / Betel Quid Habit</span>
                          </label>

                          {medHistory.smokerOrTobacco && (
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                              <select
                                value={medHistory.tobaccoDetails?.type || 'Cigarettes'}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  tobaccoDetails: { ...prev.tobaccoDetails, type: e.target.value as any }
                                }))}
                                className="w-full p-1.5 border border-slate-300 rounded text-xs"
                              >
                                <option value="Cigarettes">Cigarettes</option>
                                <option value="Betel Quid / Chewing Tobacco">Betel Quid / Chewing Tobacco (Oral Cancer Risk)</option>
                                <option value="Vape / E-Cig">Vape / Electronic Cigarette</option>
                                <option value="Cigar / Pipe">Cigar / Pipe</option>
                              </select>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Frequency (e.g. 10 / day)"
                                  value={medHistory.tobaccoDetails?.frequency || ''}
                                  onChange={e => setMedHistory(prev => ({
                                    ...prev,
                                    tobaccoDetails: { ...prev.tobaccoDetails, type: prev.tobaccoDetails?.type || 'Cigarettes', frequency: e.target.value }
                                  }))}
                                  className="w-1/2 p-1.5 border border-slate-300 rounded text-xs"
                                />
                                <input
                                  type="number"
                                  placeholder="Years (e.g. 8)"
                                  value={medHistory.tobaccoDetails?.durationYears || ''}
                                  onChange={e => setMedHistory(prev => ({
                                    ...prev,
                                    tobaccoDetails: { ...prev.tobaccoDetails, type: prev.tobaccoDetails?.type || 'Cigarettes', durationYears: parseInt(e.target.value) || undefined }
                                  }))}
                                  className="w-1/2 p-1.5 border border-slate-300 rounded text-xs"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                          <label className="block font-bold text-slate-800">Alcohol Consumption</label>
                          <select
                            value={medHistory.alcoholConsumption || 'None'}
                            onChange={e => setMedHistory(prev => ({ ...prev, alcoholConsumption: e.target.value as any }))}
                            className="w-full p-1.5 border border-slate-300 rounded text-xs"
                          >
                            <option value="None">None (Non-drinker)</option>
                            <option value="Occasional">Occasional (Socially &lt; 2 units/week)</option>
                            <option value="Moderate">Moderate (3-14 units/week)</option>
                            <option value="Heavy">Heavy (&gt; 14 units/week - Liver enzyme risk)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 11. Previous Dental Complications & Surgeries */}
                    <div className="p-4 rounded-xl border bg-slate-50 border-slate-200 space-y-3 text-xs">
                      <div className="font-bold text-xs text-slate-900 uppercase">Previous Dental Complications & Surgical History</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-[11px] font-semibold text-slate-700">Past Dental Complications</label>
                          <div className="space-y-1.5">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.previousDentalComplications?.drySocket || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  previousDentalComplications: { ...prev.previousDentalComplications, drySocket: e.target.checked }
                                }))}
                                className="w-3.5 h-3.5 rounded text-amber-600"
                              />
                              <span>History of Dry Socket (Alveolar Osteitis)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.previousDentalComplications?.prolongedBleeding || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  previousDentalComplications: { ...prev.previousDentalComplications, prolongedBleeding: e.target.checked }
                                }))}
                                className="w-3.5 h-3.5 rounded text-rose-600"
                              />
                              <span>Prolonged bleeding post extraction</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={medHistory.previousDentalComplications?.severeDentalPhobia || false}
                                onChange={e => setMedHistory(prev => ({
                                  ...prev,
                                  previousDentalComplications: { ...prev.previousDentalComplications, severeDentalPhobia: e.target.checked }
                                }))}
                                className="w-3.5 h-3.5 rounded text-purple-600"
                              />
                              <span>Severe Dental Phobia / High Anxiety</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Previous Major Surgeries & Hospitalizations</label>
                          <textarea
                            rows={3}
                            placeholder="e.g. Appendectomy (2018), Knee arthroscopy (2022) with general anesthesia uneventful"
                            value={medHistory.previousSurgeries || ''}
                            onChange={e => setMedHistory(prev => ({ ...prev, previousSurgeries: e.target.value }))}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 12. Primary Care Physician & Hospital Contact */}
                    <div className="p-4 rounded-xl border bg-slate-50 border-slate-200 text-xs space-y-2">
                      <div className="font-bold text-xs text-slate-900 uppercase">Primary Care Physician & Emergency Hospital</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Attending Physician Name</label>
                          <input
                            type="text"
                            placeholder="Dr. Samantha Perera"
                            value={medHistory.physicianName || ''}
                            onChange={e => setMedHistory(prev => ({ ...prev, physicianName: e.target.value }))}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Physician Contact Phone</label>
                          <input
                            type="text"
                            placeholder="+94 77 123 4567"
                            value={medHistory.physicianPhone || ''}
                            onChange={e => setMedHistory(prev => ({ ...prev, physicianPhone: e.target.value }))}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Preferred Hospital / Clinic</label>
                          <input
                            type="text"
                            placeholder="National Hospital Colombo"
                            value={medHistory.preferredHospital || ''}
                            onChange={e => setMedHistory(prev => ({ ...prev, preferredHospital: e.target.value }))}
                            className="w-full p-2 border border-slate-300 rounded-md text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Save Action */}
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    All certified medical entries are cryptographically stamped and synchronized with chairside dental encounter records.
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveMedicalHistory}
                    disabled={savingMedHistory}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save & Certify Medical History</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: DENTAL HISTORY */}
            {activeTab === 'dental-history' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-md max-w-4xl mx-auto space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-600" />
                    <span>Dental History & Oral Hygiene Practices</span>
                  </h3>
                  <p className="text-xs text-slate-500">Past dental experiences, habits, and anxiety assessment</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Brushing & Flossing Habit</div>
                    <div className="text-sm font-bold text-slate-900">
                      {patient.dentalHistory?.brushingFrequency || 'Twice daily with fluoride toothpaste'}
                    </div>
                    <div className="text-xs text-slate-600">
                      Flossing: {patient.dentalHistory?.flossingFrequency || 'Occasionally (2-3 times per week)'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Dental Anxiety Level</div>
                    <div className="text-sm font-bold text-emerald-700 flex items-center gap-2">
                      <span>{patient.dentalHistory?.dentalAnxietyLevel || 'Mild Anxiety'}</span>
                      <span className="text-[10px] bg-emerald-100 px-2 py-0.5 rounded text-emerald-800 font-semibold">
                        Score: 3 / 10
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">Requires gentle chairside communication & topical spray.</div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Bruxism & TMJ Clicking</div>
                    <div className="text-sm font-semibold text-slate-800">
                      Teeth Clenching: {patient.dentalHistory?.teethGrindingOrClenching ? 'Yes (Nocturnal)' : 'No'}
                    </div>
                    <div className="text-xs text-slate-500">
                      TMJ: {patient.dentalHistory?.clickingOrPoppingJaw ? 'Clicking detected on right condyle' : 'Normal range of motion'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Orthodontic History</div>
                    <div className="text-sm font-semibold text-slate-800">
                      {patient.dentalHistory?.orthodonticHistory ? 'Previous fixed braces treatment' : 'No previous orthodontic treatment'}
                    </div>
                    <div className="text-xs text-slate-500">Retainers: Removable Hawley retainer.</div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: DENTAL CHART */}
            {activeTab === 'chart' && (
              <InteractiveOdontogram
                patientId={patient.id}
                patientName={`${patient.firstName} ${patient.lastName}`}
                patientNumber={patient.patientNumber}
                patientDob={patient.dateOfBirth}
                patientGender={patient.gender}
                toothRecords={toothRecords}
                treatmentPlans={treatmentPlans}
                currentUser={currentUser}
                onUpdateFinding={onUpdateFinding}
                onDeleteFinding={onDeleteFinding}
                onUpdatePeriodontal={onUpdatePeriodontal}
              />
            )}

            {/* TAB 6: CLINICAL NOTES & DENTAL EXAMINATIONS */}
            {activeTab === 'clinical-notes' && (
              <div className="space-y-6 max-w-5xl mx-auto">
                {/* Header Action Bar */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-md flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Stethoscope className="w-5 h-5 text-emerald-700" />
                      <span>Comprehensive Dental Examinations & Chairside Records</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Multi-systemic clinical examination, pain VAS charting, intraoral/extraoral findings, and signed auditable records
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs text-slate-500 hidden sm:block">
                      <div>Total Encounters: <strong className="text-slate-800">{localEncounters.length}</strong></div>
                      <div>Signed & Sealed: <strong className="text-emerald-700">{localEncounters.filter(e => e.isSigned).length}</strong></div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNewEncounter(patient.id)}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-2 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Start Comprehensive Dental Examination</span>
                    </button>
                  </div>
                </div>

                {/* Quick Chairside SOAP Note Accordion */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-md space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <FileText className="w-4 h-4 text-emerald-700" />
                      <span>Quick Chairside Progress / SOAP Note Entry</span>
                    </h4>
                    <span className="text-[11px] text-slate-500">Fast chairside documentation for routine checkups</span>
                  </div>

                  <form onSubmit={handleAddSoapNote} className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subjective (Chief Complaint & Patient Report)</label>
                        <input
                          type="text"
                          placeholder="e.g. Patient reports pain on chewing on lower right molar"
                          value={newNoteSubject}
                          onChange={e => setNewNoteSubject(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Objective (Clinical Findings & Probing)</label>
                        <input
                          type="text"
                          placeholder="e.g. Percussion positive on 46, cold test delayed response"
                          value={newNoteObjective}
                          onChange={e => setNewNoteObjective(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Assessment (Diagnosis) *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Symptomatic irreversible pulpitis 46"
                          value={newNoteAssessment}
                          onChange={e => setNewNoteAssessment(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Plan / Treatment Rendered</label>
                        <input
                          type="text"
                          placeholder="e.g. Access cavity prepared, chemo-mechanical debridement, Cavit temp dressing"
                          value={newNotePlan}
                          onChange={e => setNewNotePlan(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save & Certify Quick Note</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Comprehensive Encounters Feed */}
                <div className="space-y-4">
                  {localEncounters.length > 0 ? (
                    localEncounters.map(enc => (
                      <div
                        key={enc.id}
                        className={`bg-white rounded-xl border shadow-md overflow-hidden transition-all ${
                          enc.isDraft
                            ? 'border-amber-300 ring-2 ring-amber-100'
                            : enc.isSigned
                            ? 'border-slate-200 hover:border-emerald-300'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* Encounter Header Bar */}
                        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
                              <Stethoscope className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-slate-900 text-sm font-mono">{enc.encounterNumber}</span>
                                <span className="text-xs text-slate-500">· {enc.date}</span>
                                {enc.visitType && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                                    {enc.visitType}
                                  </span>
                                )}
                                {enc.status && (
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px] border border-slate-300">
                                    {enc.status}
                                  </span>
                                )}
                                {enc.vitals?.bloodPressure && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">
                                    BP: {enc.vitals.bloodPressure}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-600">
                                Attending: <strong className="text-slate-800">{enc.dentistName}</strong>
                                {enc.dentistLicenseNumber && (
                                  <span className="ml-1 text-slate-400 font-mono text-[10px]">
                                    (Lic: {enc.dentistLicenseNumber})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Status Badges & Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2">
                            {enc.isDraft ? (
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                                  <span>Autosaved Draft</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onNewEncounter(patient.id, enc)}
                                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Complete Draft</span>
                                </button>
                              </div>
                            ) : enc.isSigned ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5">
                                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>Signed & Sealed</span>
                                </span>
                                {enc.signatureHash && (
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] border border-slate-200 hidden sm:inline" title="Digital signature verification hash">
                                    {enc.signatureHash.substring(0, 16)}...
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setAmendingEncounter(enc)}
                                  className="px-3 py-1 bg-white hover:bg-slate-100 text-purple-800 hover:text-purple-900 border border-purple-300 rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs"
                                  title="Append legal auditable amendment"
                                >
                                  <Shield className="w-3.5 h-3.5 text-purple-600" />
                                  <span>+ Add Amendment</span>
                                </button>
                              </div>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                                Open Note
                              </span>
                            )}

                            {enc.amendments && enc.amendments.length > 0 && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-100 text-purple-900 border border-purple-200">
                                {enc.amendments.length} Addenda
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Encounter Body Content */}
                        <div className="p-5 space-y-4 text-xs">
                          {/* 1. Chief Complaint & History of Present Illness */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                Chief Complaint
                              </span>
                              <p className="text-slate-900 font-bold text-xs">{enc.chiefComplaint}</p>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                History of Present Illness (HPI)
                              </span>
                              <p className="text-slate-700 text-xs">{enc.historyOfPresentIllness || 'Patient presented with symptoms as stated in chief complaint.'}</p>
                            </div>
                          </div>

                          {/* 2. Pain Assessment (VAS 0-10) */}
                          {enc.painAssessment && (
                            <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-extrabold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                                  <Activity className="w-3.5 h-3.5 text-rose-600" />
                                  <span>Visual Analog Pain Scale (VAS): {enc.painAssessment.severity} / 10</span>
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                    enc.painAssessment.severity >= 7
                                      ? 'bg-rose-200 text-rose-950'
                                      : enc.painAssessment.severity >= 4
                                      ? 'bg-amber-200 text-amber-950'
                                      : 'bg-emerald-200 text-emerald-950'
                                  }`}
                                >
                                  {enc.painAssessment.severity >= 7
                                    ? 'Severe Pain'
                                    : enc.painAssessment.severity >= 4
                                    ? 'Moderate Pain'
                                    : 'Mild / Discomfort'}
                                </span>
                              </div>

                              {/* VAS Meter Bar */}
                              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    enc.painAssessment.severity >= 7
                                      ? 'bg-rose-600'
                                      : enc.painAssessment.severity >= 4
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${Math.min(100, enc.painAssessment.severity * 10)}%` }}
                                />
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-slate-700">
                                <div>Location: <strong className="text-slate-900">{enc.painAssessment.location || 'Posterior arch'}</strong></div>
                                <div>Character: <strong className="text-slate-900">{enc.painAssessment.character || 'Throbbing'}</strong></div>
                                <div>Duration: <strong className="text-slate-900">{enc.painAssessment.duration || 'Constant'}</strong></div>
                                <div>Aggravating: <strong className="text-slate-900">{enc.painAssessment.aggravatingFactors || 'Thermal / mastication'}</strong></div>
                              </div>
                            </div>
                          )}

                          {/* 3. Extraoral & Intraoral Findings */}
                          {(enc.extraoral || enc.intraoral) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Extraoral Findings */}
                              {enc.extraoral && (
                                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                                  <div className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                                    Extraoral & TMJ Examination
                                  </div>
                                  <div className="space-y-1 text-[11px] text-slate-700">
                                    <div>Symmetry: <strong className="text-slate-900">{enc.extraoral.facialSymmetry}</strong></div>
                                    <div>Lymph Nodes: <strong className="text-slate-900">{enc.extraoral.lymphNodes}</strong></div>
                                    <div>Lips / Perioral: <strong className="text-slate-900">{enc.extraoral.lipsAndPerioral}</strong></div>
                                    <div>
                                      TMJ: <strong className="text-slate-900">{enc.extraoral.tmj.clickingOrCrepitus}</strong>
                                      {enc.extraoral.tmj.maximumOpeningMm && ` · Max Opening: ${enc.extraoral.tmj.maximumOpeningMm}mm`}
                                      {enc.extraoral.tmj.tenderness && ' · Tender to palpation'}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Intraoral Findings */}
                              {enc.intraoral && (
                                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                                      Intraoral & Periodontal Examination
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                      Hygiene: {enc.intraoral.oralHygieneStatus}
                                    </span>
                                  </div>
                                  <div className="space-y-1 text-[11px] text-slate-700">
                                    <div>Periodontal: <strong className="text-slate-900">{enc.intraoral.periodontalAssessment.gingivalCondition}</strong></div>
                                    <div>BOP: <strong className="text-slate-900">{enc.intraoral.periodontalAssessment.bleedingOnProbing}</strong> · Mobility: <strong className="text-slate-900">{enc.intraoral.periodontalAssessment.generalMobility}</strong></div>
                                    <div>Occlusion: <strong className="text-slate-900">{enc.intraoral.occlusion.molarRelation}</strong> · Overjet: {enc.intraoral.occlusion.overjetMm}mm · Overbite: {enc.intraoral.occlusion.overbiteMm}mm</div>
                                    <div>Caries Risk: <strong className="text-slate-900">{enc.intraoral.toothSpecificFindings.cariesRisk}</strong></div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 4. Diagnoses & Recommended Investigations */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                Clinical Diagnoses
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {enc.diagnoses.map((d, i) => (
                                  <span key={i} className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-950 font-bold text-xs border border-emerald-200">
                                    {d}
                                  </span>
                                ))}
                                {enc.differentialDiagnoses && enc.differentialDiagnoses.map((dd, i) => (
                                  <span key={i} className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 font-semibold text-[11px] border border-amber-200">
                                    Diff: {dd}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {enc.recommendedInvestigations && enc.recommendedInvestigations.length > 0 && (
                              <div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                  Recommended Investigations
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {enc.recommendedInvestigations.map((inv, i) => (
                                    <span key={i} className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-medium text-[11px] border border-blue-200">
                                      {inv}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* 5. Procedures Performed & Clinical Notes */}
                          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                Treatment Rendered / Procedures Performed
                              </span>
                              <p className="text-slate-800 font-medium mt-0.5">
                                {enc.proceduresPerformed?.join(', ') || 'Comprehensive clinical examination performed.'}
                              </p>
                            </div>

                            {enc.examinationNotes && (
                              <div className="pt-2 border-t border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Examination Notes
                                </span>
                                <p className="text-slate-700 mt-0.5">{enc.examinationNotes}</p>
                              </div>
                            )}

                            {enc.dentistAssessment && (
                              <div className="pt-2 border-t border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Dentist Assessment & Prognosis
                                </span>
                                <p className="text-slate-700 mt-0.5">{enc.dentistAssessment}</p>
                              </div>
                            )}

                            {enc.postOpInstructions && (
                              <div className="pt-2 border-t border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Post-Operative Instructions & Recall
                                </span>
                                <p className="text-slate-700 mt-0.5">
                                  {enc.postOpInstructions}
                                  {enc.recallIntervalMonths && ` (Recommended Recall: ${enc.recallIntervalMonths} Months)`}
                                </p>
                              </div>
                            )}

                            {/* Local Anesthesia Record */}
                            {enc.anesthesiaDetails && enc.anesthesiaDetails.type && enc.anesthesiaDetails.type !== 'None' && (
                              <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Local Anesthesia Administered
                                  </span>
                                  <p className="text-slate-800 font-medium">
                                    {enc.anesthesiaDetails.type} · {enc.anesthesiaDetails.agent} ({enc.anesthesiaDetails.volume})
                                  </p>
                                </div>
                                {enc.anesthesiaDetails.negativeAspirationVerified && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                                    ✓ Negative Aspiration Verified
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Operative Notes */}
                            {enc.procedureNotes && (
                              <div className="pt-2 border-t border-slate-200/60">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Operative Procedure Notes
                                </span>
                                <p className="text-slate-800 font-mono text-[11px] mt-0.5 leading-relaxed bg-white p-2 rounded border border-slate-200">
                                  {enc.procedureNotes}
                                </p>
                              </div>
                            )}

                            {/* Cross-Module Linked Records */}
                            {(enc.treatmentPlanId || enc.invoiceId || enc.prescriptionId || enc.followUpAppointmentId) && (
                              <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-1.5 text-xs">
                                <span className="text-[10px] font-bold text-indigo-900 uppercase">Linked:</span>
                                {enc.treatmentPlanId && (
                                  <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 rounded font-mono text-[10px] text-indigo-800">
                                    Plan #{enc.treatmentPlanId}
                                  </span>
                                )}
                                {enc.invoiceId && (
                                  <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded font-mono text-[10px] text-emerald-800">
                                    Invoice #{enc.invoiceId}
                                  </span>
                                )}
                                {enc.prescriptionId && (
                                  <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 rounded font-mono text-[10px] text-amber-800">
                                    Rx #{enc.prescriptionId}
                                  </span>
                                )}
                                {enc.followUpAppointmentId && (
                                  <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded font-mono text-[10px] text-blue-800">
                                    Recall #{enc.followUpAppointmentId}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* 6. Auditable Legal Amendments Timeline */}
                          {enc.amendments && enc.amendments.length > 0 && (
                            <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-200 space-y-2.5">
                              <div className="flex items-center gap-2 text-xs font-bold text-purple-950 uppercase tracking-wider">
                                <Shield className="w-4 h-4 text-purple-700" />
                                <span>Auditable Amendments & Legal Addenda ({enc.amendments.length})</span>
                              </div>

                              <div className="space-y-2 divide-y divide-purple-100">
                                {enc.amendments.map((amd, idx) => (
                                  <div key={amd.id || idx} className="pt-2 first:pt-0 space-y-1 text-xs">
                                    <div className="flex items-center justify-between text-[11px] text-purple-900 font-semibold">
                                      <span>
                                        Amendment #{idx + 1} by <strong>{amd.amendedBy}</strong> (License: {amd.licenseNumber})
                                      </span>
                                      <span className="font-mono text-slate-500">{new Date(amd.amendedAt).toLocaleString()}</span>
                                    </div>
                                    <div className="text-[11px] text-purple-800">
                                      Reason: <em className="font-medium">{amd.reasonForAmendment}</em>
                                    </div>
                                    <div className="p-2 bg-white rounded border border-purple-200 text-slate-800 font-medium">
                                      {amd.amendedText}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Signed Legal Protection Notice */}
                          {enc.isSigned && (
                            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                              <span className="flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Certified Electronic Clinical Record · Direct modifications locked</span>
                              </span>
                              <span className="font-mono text-slate-400">
                                Signed: {new Date(enc.signedAt || enc.date).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white p-12 rounded-xl border border-slate-200 text-center space-y-3">
                      <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-bold text-slate-700">No Clinical Encounters Recorded Yet</div>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Start a comprehensive dental examination to capture patient chief complaints, pain VAS assessment, extraoral/intraoral findings, and digitally signed SOAP notes.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNewEncounter(patient.id)}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm"
                      >
                        + Start Comprehensive Dental Examination
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PATIENT SUMMARY: VISITS & ENCOUNTERS */}
            {activeTab === 'overview' && summarySubTab === 'visits' && (
              <div className="mx-auto max-w-6xl space-y-3">
                <div className="flex h-[33px] items-center justify-between rounded-sm border border-slate-200 bg-white px-3 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
                  <span className="text-[13px] font-semibold">Visits & Clinical Consultations</span>
                  <span className="text-[11px] font-semibold text-slate-500">{upcomingVisitCount} upcoming Â· {localAppointments.length} recorded Â· {localEncounters.length} encounters</span>
                </div>
                <VisitsEncountersPanel
                  patient={patient}
                  appointments={localAppointments}
                  encounters={localEncounters}
                  branches={branches}
                  canManageAppointments={canManageAppointments}
                  onBookAppointment={() => onBookAppointment(patient.id)}
                  onAppointmentChanged={updated => setAppointmentUpdates(prev => ({ ...prev, [updated.id]: updated }))}
                  onOpenEncounter={enc => onNewEncounter(patient.id, enc)}
                />
              </div>
            )}

            {/* TAB 8: TREATMENT PLANS */}
            {activeTab === 'plans' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Structured Treatment Plans</h3>
                  <button
                    onClick={() => onNewTreatmentPlan(patient.id)}
                    className="px-3.5 py-1.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Treatment Plan</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {treatmentPlans.length > 0 ? (
                    treatmentPlans.map(plan => (
                      <div key={plan.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-md space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm">{plan.title}</span>
                              <span className="text-xs font-mono text-slate-500">({plan.planNumber})</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-50 text-teal-800 border border-teal-200">
                                v{plan.version || '1.0'}
                              </span>
                            </div>
                            {plan.diagnosis && (
                              <p className="text-[11px] text-slate-600">
                                <strong>Diagnosis:</strong> {plan.diagnosis}
                              </p>
                            )}
                            {plan.alternativeOption && (
                              <p className="text-[10px] text-amber-800 font-medium">
                                Modality: {plan.alternativeOption}
                              </p>
                            )}
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            plan.status === 'Completed' ? 'bg-emerald-100 text-emerald-900' :
                            plan.status === 'Approved' ? 'bg-teal-100 text-teal-800' :
                            plan.status === 'Partially approved' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                            plan.status === 'In progress' ? 'bg-purple-100 text-purple-800' :
                            plan.status === 'Declined' ? 'bg-rose-100 text-rose-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {plan.status}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {plan.items.map(item => (
                            <div key={item.id} className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-lg hover:bg-slate-100/70 transition-colors">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-slate-500 font-semibold">{item.procedureCode}</span>
                                  <span className="font-semibold text-slate-800">{item.procedureName}</span>
                                  {item.toothNumber && (
                                    <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-slate-200 text-slate-800">
                                      #{item.toothNumber}{item.surfaces && item.surfaces.length > 0 ? ` (${Array.isArray(item.surfaces) ? item.surfaces.join('') : item.surfaces})` : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {item.phase} · Priority: {item.priority}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono font-bold text-slate-900">
                                  LKR {(item.estimatedTotal || item.unitPrice).toLocaleString()}
                                </div>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                                  item.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                                  item.status === 'Approved' ? 'bg-teal-100 text-teal-800' :
                                  item.status === 'Declined' ? 'bg-rose-100 text-rose-800 line-through' :
                                  'bg-slate-200 text-slate-700'
                                }`}>
                                  {item.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-100 text-xs font-bold gap-3">
                          <div className="flex items-center gap-4 text-slate-600 font-mono text-[11px]">
                            <span>Insurance: LKR {plan.totalInsurance?.toLocaleString() || 0}</span>
                            <span>Patient Due: LKR {plan.totalPatientDue?.toLocaleString() || plan.totalCost.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500">Total Care Value:</span>
                            <span className="text-emerald-700 font-mono text-sm">LKR {plan.totalCost.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                      No treatment plans generated yet.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 9: PROCEDURES AND TREATMENTS */}
            {activeTab === 'procedures' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <h3 className="text-sm font-bold text-slate-900">Completed & Rendered Clinical Procedures</h3>
                <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Date</th>
                        <th className="p-3">ADA Code</th>
                        <th className="p-3">Procedure Description</th>
                        <th className="p-3">Tooth / Surface</th>
                        <th className="p-3">Clinician</th>
                        <th className="p-3 text-right">Fee (LKR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {patientProcedures.map(p => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-slate-900">{p.date}</td>
                          <td className="p-3 font-mono font-bold text-emerald-700">{p.code}</td>
                          <td className="p-3 font-medium text-slate-800">{p.description}</td>
                          <td className="p-3 text-slate-600">{p.toothNumber ? `#${p.toothNumber} (${p.surface || 'Whole'})` : 'Full Mouth'}</td>
                          <td className="p-3 text-slate-600">{p.dentistName}</td>
                          <td className="p-3 font-mono font-bold text-right text-slate-900">{p.fee.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PATIENT SUMMARY: PRESCRIPTIONS & PHARMACY ORDERS */}
            {activeTab === 'overview' && summarySubTab === 'prescriptions' && (
              <div className="mx-auto max-w-6xl space-y-3">
                <div className="flex h-[33px] items-center justify-between rounded-sm border border-slate-200 bg-white px-3 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
                  <span className="text-[13px] font-semibold">Prescriptions & Pharmacy Orders</span>
                  <span className="text-[11px] font-semibold text-slate-500">{prescriptions.filter(rx => rx.status !== 'Cancelled' && rx.dispensedStatus !== 'Dispensed').length} active Â· {prescriptions.length} on file</span>
                </div>
                <PrescriptionsPanel patient={patient} prescriptions={prescriptions} />
              </div>
            )}

            {/* TAB 11: IMAGING & X-RAYS */}
            {activeTab === 'imaging' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Radiographic & Photographic Imaging Studio</h3>
                    <p className="text-xs text-slate-500">Periapical (IOPA), bitewings, panoramic (OPG), CBCT 3D volume, and clinical photos</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPatientUploadDoc(true)}
                    className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Radiograph / Scan</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {localDocuments.length > 0 ? (
                    localDocuments.map(doc => {
                      const imgUrl = doc.url.startsWith('http') || doc.url.startsWith('/') ? doc.url : `/${doc.url}`;
                      return (
                        <div
                          key={doc.id}
                          className="bg-white rounded-xl border border-slate-200 hover:border-teal-300 hover:shadow-lg transition-all overflow-hidden flex flex-col group cursor-pointer"
                          onClick={() => setPatientViewerDoc(doc)}
                        >
                          <div className="h-44 bg-slate-900 relative flex items-center justify-center overflow-hidden">
                            <img
                              src={imgUrl}
                              alt={doc.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100"
                              onError={(e) => {
                                const target = e.currentTarget;
                                target.style.display = 'none';
                                if (target.parentElement) {
                                  const fb = document.createElement('div');
                                  fb.className = 'w-full h-full flex flex-col items-center justify-center bg-slate-900 text-teal-400 p-4';
                                  fb.innerHTML = `
                                    <div class="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center font-bold mb-1">${doc.modality || 'DX'}</div>
                                    <span class="text-xs text-slate-400 font-medium">${doc.category}</span>
                                  `;
                                  target.parentElement.appendChild(fb);
                                }
                              }}
                            />
                            <span className="absolute top-2 left-2 text-[10px] font-bold font-mono bg-black/75 text-teal-400 border border-teal-500/30 px-2 py-0.5 rounded">
                              {doc.modality || 'DX'}
                            </span>
                            {doc.toothNumber && (
                              <span className="absolute top-2 right-2 text-[10px] font-bold bg-blue-900/80 text-blue-300 border border-blue-400/30 px-2 py-0.5 rounded">
                                Tooth #{doc.toothNumber}
                              </span>
                            )}
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="px-3 py-1 bg-teal-500 text-white rounded-lg text-xs font-bold shadow-md flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" />
                                Inspect Scan
                              </span>
                            </div>
                          </div>
                          <div className="p-3 text-xs space-y-1.5 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="font-bold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
                                {doc.title}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center justify-between mt-1">
                                <span>{doc.category}</span>
                                <span>{doc.captureDate || doc.date}</span>
                              </div>
                            </div>
                            {doc.notes && (
                              <p className="text-[10px] text-slate-500 italic bg-slate-50 p-1.5 rounded border border-slate-100 line-clamp-2">
                                "{doc.notes}"
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="col-span-3 bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                      No radiographic scans or clinical documents uploaded for this patient.
                    </div>
                  )}
                </div>
              </div>
            )}


            {/* TAB 12: LABORATORY ORDERS */}
            {activeTab === 'lab-orders' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <h3 className="text-sm font-bold text-slate-900">Prosthetic & Orthodontic Laboratory Orders</h3>
                <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Case Number</th>
                        <th className="p-3">Appliance Type</th>
                        <th className="p-3">Shade</th>
                        <th className="p-3">Laboratory</th>
                        <th className="p-3">Expected Date</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {labCases.length > 0 ? (
                        labCases.map(lc => (
                          <tr key={lc.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-slate-900">{lc.caseNumber}</td>
                            <td className="p-3 font-semibold text-slate-800">{lc.applianceType}</td>
                            <td className="p-3 font-bold text-amber-700">{lc.shade}</td>
                            <td className="p-3 text-slate-600">{lc.laboratoryName}</td>
                            <td className="p-3 text-slate-600">{lc.expectedDate}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                {lc.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-400">
                            No laboratory cases linked to this patient.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 13: BILLING & PAYMENTS */}
            {activeTab === 'billing' && (
              <div className="space-y-6 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Invoices & Financial Ledger</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Balance:</span>
                    <span className="text-sm font-bold font-mono text-rose-600">
                      LKR {patient.balanceDue.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Invoice #</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Total Amount</th>
                        <th className="p-3">Amount Paid</th>
                        <th className="p-3">Balance Due</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.length > 0 ? (
                        invoices.map(inv => (
                          <tr key={inv.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                            <td className="p-3 text-slate-600">{inv.date}</td>
                            <td className="p-3 font-mono text-slate-900">LKR {inv.total.toLocaleString()}</td>
                            <td className="p-3 font-mono text-emerald-700 font-semibold">LKR {inv.amountPaid.toLocaleString()}</td>
                            <td className="p-3 font-mono font-bold text-rose-600">LKR {inv.balanceDue.toLocaleString()}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                  inv.status === 'Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : inv.status === 'Partially Paid'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-400">
                            No invoices generated.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PATIENT SUMMARY: INSURANCE */}
            {activeTab === 'overview' && summarySubTab === 'insurance' && (
              <div className="mx-auto max-w-6xl space-y-3">
                <div className="flex h-[33px] items-center justify-between rounded-sm border border-slate-200 bg-white px-3 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
                  <span className="text-[13px] font-semibold">Insurance Policies & Benefits</span>
                  <span className="text-[11px] font-semibold text-slate-500">{insurancePolicyCount ?? 0} {insurancePolicyCount === 1 ? 'policy' : 'policies'}</span>
                </div>
                <InsurancePanel patient={patient} canManage={canManageInsurance} onPoliciesLoaded={setInsurancePolicyCount} />
              </div>
            )}

            {/* TAB 15: DOCUMENTS */}
            {activeTab === 'documents' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Patient Clinical Documents & Attachments</h3>
                  <button className="px-3.5 py-1.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Attachment</span>
                  </button>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-md divide-y divide-slate-100">
                  {documents.length > 0 ? (
                    documents.map(doc => (
                      <div key={doc.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
                          <div>
                            <div className="font-bold text-slate-900">{doc.title}</div>
                            <div className="text-[11px] text-slate-500">{doc.category} · {doc.date}</div>
                          </div>
                        </div>
                        <button className="p-2 text-slate-500 hover:text-emerald-700">
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">No documents uploaded.</div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 16: CONSENT FORMS */}
            {activeTab === 'consents' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Signed Informed Consent Forms</h3>
                    <p className="text-xs text-slate-500">Legal medical-dental treatment consent agreements & statutory retention</p>
                  </div>
                  {onNavigateToCompliance && (
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToCompliance(patient.id);
                      }}
                      className="px-3.5 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Manage Consents & Compliance</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {consentForms.map(form => (
                    <div key={form.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-md flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <FileCheck2 className="w-5 h-5 text-emerald-700 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900">{form.title}</div>
                          <div className="text-[11px] text-slate-500">
                            Signed on {form.signedDate} by {form.signedBy} · Category: {form.category}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{form.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 17: FOLLOW-UPS AND RECALLS */}
            {activeTab === 'recalls' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <h3 className="text-sm font-bold text-slate-900">Preventive Dental Recalls & Follow-ups</h3>
                <div className="space-y-3">
                  {recalls.length > 0 ? (
                    recalls.map(r => (
                      <div key={r.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-md flex items-center justify-between text-xs">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 text-sm">{r.recallType}</div>
                          <div className="text-slate-500 text-[11px]">Due Date: <strong>{r.dueDate}</strong> · Last Visit: {r.lastVisitDate}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">
                            {r.status}
                          </span>
                          <button
                            onClick={() => {
                              setActiveTab('communication');
                              setCommType('Recall Notice');
                              setCommSubject(`Reminder: Due for your ${r.recallType}`);
                              setCommMessage(`Dear ${patient.firstName}, you are due for your ${r.recallType}. Please call us at ${assignedBranch?.phone} to book your visit.`);
                            }}
                            className="px-3 py-1 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold rounded-lg text-xs"
                          >
                            Send Recall Reminder
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                      No pending recalls.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 18: COMMUNICATION HISTORY */}
            {activeTab === 'communication' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Communication History & Logs</h3>
                    <p className="text-xs text-slate-500">Record and track SMS, WhatsApp, Phone Calls, and Emails</p>
                  </div>
                  <button
                    onClick={() => setShowLogCommModal(true)}
                    className="px-3.5 py-1.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Communication</span>
                  </button>
                </div>

                {/* Log Communication Dialog */}
                {showLogCommModal && (
                  <form onSubmit={handleSendCommunication} className="bg-white p-5 rounded-xl border border-emerald-300 shadow-lg space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-900">Log New Patient Communication</span>
                      <button type="button" onClick={() => setShowLogCommModal(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Channel</label>
                        <select
                          value={commChannel}
                          onChange={e => setCommChannel(e.target.value as any)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs font-semibold"
                        >
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="SMS">SMS Text</option>
                          <option value="Phone Call">Phone Call Note</option>
                          <option value="Email">Email</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Message Type</label>
                        <select
                          value={commType}
                          onChange={e => setCommType(e.target.value as any)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                        >
                          <option value="Appointment Reminder">Appointment Reminder</option>
                          <option value="Recall Notice">Recall Notice</option>
                          <option value="Post-Op Follow-up">Post-Op Follow-up</option>
                          <option value="Billing Query">Billing Query</option>
                          <option value="Treatment Discussion">Treatment Discussion</option>
                          <option value="General">General Inquiry</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Subject</label>
                        <input
                          type="text"
                          value={commSubject}
                          onChange={e => setCommSubject(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Message Body / Call Summary</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Type message content or call notes..."
                        value={commMessage}
                        onChange={e => setCommMessage(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowLogCommModal(false)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Save & Log</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Timeline */}
                <div className="space-y-3">
                  {commHistory.map(comm => (
                    <div key={comm.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-md space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{comm.subject}</span>
                          <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                            {comm.channel}
                          </span>
                        </div>
                        <span className="text-slate-500 text-[11px] font-mono">
                          {comm.date} at {comm.time}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{comm.message}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <span>Staff: <strong>{comm.staffName}</strong></span>
                        <span className="text-emerald-700 font-semibold">{comm.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 19: AUDIT HISTORY */}
            {activeTab === 'audit' && (
              <div className="space-y-4 max-w-5xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Patient Audit & Modification Trail</h3>
                    <p className="text-xs text-slate-500">Immutable trace of registrations, clinical updates, and access logs</p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-md divide-y divide-slate-100 text-xs">
                  {[
                    {
                      id: 'aud-1',
                      action: 'REGISTRATION_FORM_PRINTED',
                      user: currentUser?.name || 'Dr. Rohan Wickramasinghe',
                      date: '2026-10-29 11:00 AM',
                      details: `Official patient admission record generated for ${patient.firstName} ${patient.lastName}`,
                    },
                    {
                      id: 'aud-2',
                      action: 'PATIENT_RECORD_UPDATED',
                      user: 'Chamari Perera',
                      date: '2026-10-20 03:30 PM',
                      details: 'Updated contact numbers and emergency contact relationship',
                    },
                    {
                      id: 'aud-3',
                      action: 'ODONTOGRAM_FINDING_RECORDED',
                      user: 'Dr. Ananya Sharma',
                      date: '2026-10-15 10:45 AM',
                      details: 'Recorded endodontic therapy finding on tooth #46',
                    },
                    {
                      id: 'aud-4',
                      action: 'PATIENT_REGISTERED',
                      user: 'Chamari Perera',
                      date: `${patient.registrationDate} 08:30 AM`,
                      details: `Patient #${patient.patientNumber} registered into DentFlow OS`,
                    },
                  ].map(log => (
                    <div key={log.id} className="p-3.5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span className="font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                            {log.action}
                          </span>
                          <span>{log.details}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Performed by: <strong>{log.user}</strong>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">{log.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Auditable Clinical Amendment Dialog */}
      {amendingEncounter && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-scaleIn">
            <div className="p-5 bg-linear-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-xl">
                  <Shield className="w-5 h-5 text-purple-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Append Auditable Clinical Amendment</h3>
                  <p className="text-xs text-purple-200">
                    Encounter: <strong className="text-white font-mono">{amendingEncounter.encounterNumber}</strong> · {amendingEncounter.date}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAmendingEncounter(null)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePerformAmendment} className="p-6 space-y-4 text-xs">
              {/* Legal Notice */}
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex items-start gap-2.5 text-purple-950">
                <ShieldAlert className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Clinical Record Immutability:</strong> Original signed notes cannot be deleted or overwritten. This addendum will be permanently appended to the encounter audit log along with your legal clinical license.
                </p>
              </div>

              {/* Reason for Amendment */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Reason for Legal Amendment *
                </label>
                <select
                  value={amendmentReason}
                  onChange={e => setAmendmentReason(e.target.value)}
                  required
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs bg-white font-medium"
                >
                  <option value="">-- Select standard clinical reason --</option>
                  <option value="Post-operative review & telephonic follow-up note">Post-operative review & telephonic follow-up note</option>
                  <option value="Radiographic diagnostic finding clarification">Radiographic diagnostic finding clarification</option>
                  <option value="Medication dosage adjustment / clarification">Medication dosage adjustment / clarification</option>
                  <option value="Detailed procedure clarification / materials recorded">Detailed procedure clarification / materials recorded</option>
                  <option value="Patient symptom status update">Patient symptom status update</option>
                  <option value="Administrative / Clinical transcription correction">Administrative / Clinical transcription correction</option>
                  <option value="Other legal clinical addendum">Other legal clinical addendum</option>
                </select>
              </div>

              {/* Amended Text */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Amended Clinical Notes / Addendum Statement *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="State the clinical clarification or addendum in full detail..."
                  value={amendmentText}
                  onChange={e => setAmendmentText(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Clinician License Number */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Dentist Medical License Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SLMC-DEN-4892"
                  value={amendmentLicense}
                  onChange={e => setAmendmentLicense(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAmendingEncounter(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAmendment}
                  className="px-5 py-2 bg-purple-800 hover:bg-purple-900 disabled:opacity-50 text-white rounded-lg font-bold text-xs shadow-sm flex items-center gap-2"
                >
                  {isSubmittingAmendment ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Sealing Amendment...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Certify & Append Amendment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Radiograph & Document Imaging Studio Modal */}

      {patientViewerDoc && (
        <DentalImageViewerModal
          document={patientViewerDoc}
          allDocuments={localDocuments}
          onClose={() => setPatientViewerDoc(null)}
          onDocumentUpdated={(updated) => {
            setLocalDocuments(prev => prev.map(d => d.id === updated.id ? updated : d));
            setPatientViewerDoc(updated);
          }}
          onDeleteDocument={(id) => {
            setLocalDocuments(prev => prev.filter(d => d.id !== id));
            setPatientViewerDoc(null);
          }}
        />
      )}

      {/* Upload Document Modal */}
      {showPatientUploadDoc && (
        <UploadDocumentModal
          patientId={patient.id}
          patients={[patient]}
          onClose={() => setShowPatientUploadDoc(false)}
          onUploaded={(newDoc) => {
            setLocalDocuments(prev => [newDoc, ...prev]);
            setPatientViewerDoc(newDoc);
          }}
        />
      )}
    </div>
  );
};

