import React, { useState, useEffect, useMemo } from 'react';
import {
  Stethoscope,
  X,
  FileCheck,
  AlertTriangle,
  Plus,
  ShieldCheck,
  Activity,
  Save,
  Clock,
  Lock,
  History,
  FileText,
  Sparkles,
  HelpCircle,
  Eye,
  CheckCircle2,
  Syringe,
  Package,
  Calendar,
  CreditCard,
  Pill,
  Link as LinkIcon,
  ChevronDown,
  UserCheck,
  UserCog,
  Trash2,
  ClipboardList,
  Check,
  FileSignature,
  HeartPulse,
} from 'lucide-react';
import {
  ClinicalEncounter,
  ClinicalEncounterAmendment,
  ExtraoralExamination,
  IntraoralExamination,
  PainAssessment,
  Patient,
  User,
  EncounterStatus,
  AnesthesiaDetails,
  ConsentReference,
} from '../../types/dental';
import { CLINICAL_PROCEDURE_TEMPLATES } from '../../data/procedureTemplates';

interface ClinicalEncounterModalProps {
  patient: Patient;
  dentists: User[];
  currentDentist: User;
  existingEncounter?: ClinicalEncounter | null;
  onClose: () => void;
  onSubmitEncounter: (encounterData: Partial<ClinicalEncounter>) => Promise<void>;
  onSignEncounter?: (id: string, licenseNumber?: string) => Promise<void>;
  onAmendEncounter?: (id: string, reason: string, text: string, licenseNumber?: string) => Promise<void>;
}

const COMMON_CHIEF_COMPLAINTS = [
  'Severe throbbing toothache radiating to jaw and ear',
  'Sharp sensitivity to hot and cold liquids lingering > 30s',
  'Pain on biting and chewing food',
  'Broken or chipped cusp on posterior tooth',
  'Bleeding and swollen gums during brushing and flossing',
  'Dislodged or loose dental crown / restoration',
  'Routine comprehensive dental examination & oral prophylaxis',
  'Dull continuous jaw ache and clicking in TMJ joint',
  'Cosmetic concern regarding anterior tooth spacing / discoloration',
  'Wisdom tooth pain with pericoronitis and localized swelling',
];

const COMMON_DIAGNOSES = [
  'Dental Caries (Enamel / Dentin)',
  'Symptomatic Irreversible Pulpitis',
  'Asymptomatic Irreversible Pulpitis',
  'Acute Apical Periodontitis',
  'Acute Periapical Abscess',
  'Chronic Generalized Periodontitis (Stage II/III)',
  'Plaque-Induced Generalized Gingivitis',
  'Partially Erupted Impacted Third Molar (Pericoronitis)',
  'Cracked Tooth Syndrome / Cusp Fracture',
  'Severe Attrition & Bruxism Wear',
  'Gingival Recession with Dentin Hypersensitivity',
  'Temporomandibular Joint Disorder (TMD / Disc Displacement)',
];

const COMMON_INVESTIGATIONS = [
  'Periapical Radiograph (IOPA)',
  'Bitewing Radiographs (Bilateral)',
  'Panoramic Radiograph (OPG)',
  'Cone Beam Computed Tomography (CBCT)',
  'Thermal Cold Pulp Vitality Test',
  'Electric Pulp Test (EPT)',
  'Diagnostic Percussion & Palpation',
  'Tooth Sleuth Occlusal Bite Test',
  'Fasting Blood Glucose / HbA1c Test',
  'Coagulation Screen (PT / INR)',
];

const COMMON_PROCEDURES = [
  'Comprehensive Dental Examination & Diagnosis',
  'Diagnostic Periapical Radiograph Taken & Interpreted',
  'Biomechanical Canal Preparation & Pulpectomy',
  'Endodontic Canal Obturation (Warm Vertical Gutta-Percha)',
  'Direct Composite Resin Restoration (Light-Cured)',
  'Full Ultrasonic Scaling & Subgingival Root Planing',
  'Simple Dental Extraction under Local Anesthesia',
  'Surgical Tooth Removal & Suture Placement',
  'Full Porcelain-Fused-to-Zirconia Crown Preparation',
  'Occlusal Night Guard Impression & Bite Registration',
];

const VISIT_TYPES = [
  'Comprehensive Oral Examination',
  'Routine Recall & Prophylaxis',
  'Emergency / Acute Pain Consultation',
  'Direct Restorative / Filling',
  'Endodontic Therapy',
  'Surgical Extraction / Impaction',
  'Crown & Bridge Prosthodontics',
  'Periodontal Therapy / SRP',
  'Orthodontic Evaluation / Adjustment',
  'Dental Implant Consultation',
];

const ENCOUNTER_STATUSES: EncounterStatus[] = [
  'Scheduled',
  'Checked in',
  'Waiting',
  'In consultation',
  'Treatment in progress',
  'Awaiting completion',
  'Completed',
  'Cancelled or no-show',
];

const ANESTHESIA_TYPES = [
  'Infiltration',
  'Inferior Alveolar Nerve Block',
  'Mental Nerve Block',
  'Intraligamentary',
  'Palatal',
  'Sedation / Nitrous Oxide',
  'General Anesthesia',
  'None',
];

const ANESTHESIA_AGENTS = [
  'Lidocaine 2% with 1:80,000 Epinephrine',
  'Lidocaine 2% with 1:100,000 Epinephrine',
  'Articaine 4% with 1:100,000 Epinephrine',
  'Mepivacaine 3% Plain (without vasoconstrictor)',
  'Bupivacaine 0.5% with 1:200,000 Epinephrine',
  'Prilocaine 4% with 1:200,000 Epinephrine',
];

export const ClinicalEncounterModal: React.FC<ClinicalEncounterModalProps> = ({
  patient,
  dentists,
  currentDentist,
  existingEncounter = null,
  onClose,
  onSubmitEncounter,
  onSignEncounter,
  onAmendEncounter,
}) => {
  const isReadOnly = existingEncounter?.isSigned ?? false;

  // Dual Chairside Ergonomic Mode: Dentist Mode vs Assistant Mode
  const [chairsideRole, setChairsideRole] = useState<'dentist' | 'assistant'>('dentist');

  // Navigation tab for Dentist Mode
  const [activeTab, setActiveTab] = useState<'subjective' | 'objective' | 'assessment' | 'operative' | 'plan' | 'amendments'>(
    existingEncounter?.isSigned ? 'assessment' : 'subjective'
  );

  // Administrative & Lifecycle State
  const [encounterStatus, setEncounterStatus] = useState<EncounterStatus>(
    existingEncounter?.status || (existingEncounter?.isSigned ? 'Completed' : 'In consultation')
  );
  const [visitType, setVisitType] = useState<string>(
    existingEncounter?.visitType || 'Comprehensive Oral Examination'
  );
  const [startTime, setStartTime] = useState<string>(existingEncounter?.startTime || '09:30');
  const [endTime, setEndTime] = useState<string>(existingEncounter?.endTime || '10:15');
  const [durationMinutes, setDurationMinutes] = useState<number>(existingEncounter?.durationMinutes || 45);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(existingEncounter?.templateId || '');
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [templateLoadedNotice, setTemplateLoadedNotice] = useState<string | null>(null);

  // Practitioner State
  const [dentistId, setDentistId] = useState(existingEncounter?.dentistId || currentDentist.id || dentists[0]?.id || '');
  const [dentistLicenseNumber, setDentistLicenseNumber] = useState(
    existingEncounter?.dentistLicenseNumber || currentDentist.licenseNumber || 'SLMC-DENT-8492'
  );

  // Section 1: Subjective & HPI & Pain
  const [chiefComplaint, setChiefComplaint] = useState(
    existingEncounter?.chiefComplaint || 'Severe pulsating toothache on chewing'
  );
  const [hpi, setHpi] = useState(
    existingEncounter?.historyOfPresentIllness ||
      'Patient reports spontaneous pain that started 3 days ago. Intensified overnight, exacerbated by thermal stimuli.'
  );

  // Pain Assessment
  const [painLocation, setPainLocation] = useState(existingEncounter?.painAssessment?.location || 'Lower Left Quadrant - Tooth #36');
  const [painSeverity, setPainSeverity] = useState<number>(existingEncounter?.painAssessment?.severity ?? 7);
  const [painCharacter, setPainCharacter] = useState(existingEncounter?.painAssessment?.character || 'Throbbing');
  const [painDuration, setPainDuration] = useState(existingEncounter?.painAssessment?.duration || 'Constant & Lingering');
  const [aggravatingFactors, setAggravatingFactors] = useState(existingEncounter?.painAssessment?.aggravatingFactors || 'Cold liquids, mastication');
  const [relievingFactors, setRelievingFactors] = useState(existingEncounter?.painAssessment?.relievingFactors || 'Temporary relief with Ibuprofen 400mg');

  // Medical History Review
  const [medicalHistoryReviewed, setMedicalHistoryReviewed] = useState<boolean>(
    existingEncounter?.medicalHistoryReviewed ?? true
  );
  const [medicalHistoryReviewNotes, setMedicalHistoryReviewNotes] = useState<string>(
    existingEncounter?.medicalHistoryReviewNotes || 'Medical history reviewed and confirmed verbally with patient. No recent hospitalizations.'
  );
  const [medicalAlertsAcknowledged, setMedicalAlertsAcknowledged] = useState<string[]>(
    existingEncounter?.medicalAlertsAcknowledged || []
  );

  // Vitals
  const [bp, setBp] = useState(existingEncounter?.vitals?.bloodPressure || '120/80');
  const [pulse, setPulse] = useState(existingEncounter?.vitals?.pulse || 72);
  const [temp, setTemp] = useState(existingEncounter?.vitals?.temperature || 36.8);
  const [glucose, setGlucose] = useState(existingEncounter?.vitals?.bloodGlucoseMgDl || 105);

  // Section 2: Objective Examination
  const [oralHygiene, setOralHygiene] = useState<'Excellent' | 'Good' | 'Fair' | 'Poor'>(
    existingEncounter?.oralHygieneStatus || existingEncounter?.intraoral?.oralHygieneStatus || 'Fair'
  );

  // Extraoral
  const [facialSymmetry, setFacialSymmetry] = useState(existingEncounter?.extraoral?.facialSymmetry || 'Symmetrical / Normal');
  const [lymphNodes, setLymphNodes] = useState(existingEncounter?.extraoral?.lymphNodes || 'Normal (Non-tender, non-palpable)');
  const [tmjClick, setTmjClick] = useState(existingEncounter?.extraoral?.tmj?.clickingOrCrepitus || 'None');
  const [tmjTenderness, setTmjTenderness] = useState(existingEncounter?.extraoral?.tmj?.tenderness || false);
  const [tmjOpening, setTmjOpening] = useState(existingEncounter?.extraoral?.tmj?.maximumOpeningMm || 44);

  // Intraoral & Soft Tissue
  const [softTissueFindings, setSoftTissueFindings] = useState(
    existingEncounter?.intraoral?.softTissue?.buccalMucosa || 'Normal pink mucosa, no ulcerations or white patches'
  );
  const [sinusTract, setSinusTract] = useState(existingEncounter?.intraoral?.softTissue?.sinusTractOrFistula || 'No vestibular sinus tract or fluctuant swelling');
  const [gingivalCondition, setGingivalCondition] = useState(
    existingEncounter?.intraoral?.periodontalAssessment?.gingivalCondition || 'Marginal Gingivitis'
  );
  const [bopStatus, setBopStatus] = useState(existingEncounter?.intraoral?.periodontalAssessment?.bleedingOnProbing || 'Localized (<30%)');
  const [plaqueIndex, setPlaqueIndex] = useState(existingEncounter?.intraoral?.periodontalAssessment?.plaqueIndex || 'Moderate');
  const [calculusIndex, setCalculusIndex] = useState(existingEncounter?.intraoral?.periodontalAssessment?.calculusIndex || 'Supragingival');
  const [generalMobility, setGeneralMobility] = useState(existingEncounter?.intraoral?.periodontalAssessment?.generalMobility || 'Grade 0 (Normal)');
  const [molarRelation, setMolarRelation] = useState(existingEncounter?.intraoral?.occlusion?.molarRelation || "Angle's Class I");
  const [overjetMm, setOverjetMm] = useState(existingEncounter?.intraoral?.occlusion?.overjetMm || 2);
  const [overbiteMm, setOverbiteMm] = useState(existingEncounter?.intraoral?.occlusion?.overbiteMm || 2);
  const [attritionBruxism, setAttritionBruxism] = useState(existingEncounter?.intraoral?.toothSpecificFindings?.attritionOrBruxism || false);
  const [cariesRisk, setCariesRisk] = useState<'Low' | 'Moderate' | 'High'>(existingEncounter?.intraoral?.toothSpecificFindings?.cariesRisk || 'Moderate');

  const [examinationNotes, setExaminationNotes] = useState(
    existingEncounter?.examinationNotes ||
      'Intraoral exam reveals deep disto-occlusal cavitated lesion on tooth #36. Tender to vertical percussion (+ve). Lingering severe response to cold test >30s. Tooth #35 and #37 respond normally.'
  );

  // Section 3: Assessment & Diagnoses
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>(
    existingEncounter?.diagnoses || ['Symptomatic Irreversible Pulpitis', 'Acute Apical Periodontitis']
  );
  const [differentialDiagnoses, setDifferentialDiagnoses] = useState<string[]>(
    existingEncounter?.differentialDiagnoses || ['Cracked Tooth Syndrome', 'Reversible Pulpitis']
  );
  const [investigations, setInvestigations] = useState<string[]>(
    existingEncounter?.recommendedInvestigations || ['Periapical Radiograph (IOPA)', 'Thermal Cold Pulp Vitality Test']
  );
  const [dentistAssessment, setDentistAssessment] = useState(
    existingEncounter?.dentistAssessment ||
      'Clinical findings and diagnostic tests confirm pulpal necrosis in progress on tooth #36 secondary to deep carious progression. Favorable endodontic prognosis with biomechanical canal obturation followed by full-coverage crown.'
  );

  // Section 4: Operative, Procedures, Anesthesia & Materials
  const [selectedProcedures, setSelectedProcedures] = useState<string[]>(
    existingEncounter?.proceduresPerformed || ['Biomechanical Canal Preparation & Pulpectomy']
  );
  const [procedureNotes, setProcedureNotes] = useState<string>(
    existingEncounter?.procedureNotes ||
      'Rubber dam isolation placed on tooth #36. Access cavity prepared under local anesthesia. Working lengths determined with electronic apex locator: MB 21mm, ML 21mm, D 20.5mm. Canals shaped to Protaper Gold F2, copiously irrigated with 3% NaOCl and 17% EDTA. Closed with Ca(OH)2 paste and Cavit provisional.'
  );

  // Anesthesia Details
  const [anesthesiaType, setAnesthesiaType] = useState<string>(
    existingEncounter?.anesthesiaDetails?.type || 'Inferior Alveolar Nerve Block'
  );
  const [anesthesiaAgent, setAnesthesiaAgent] = useState<string>(
    existingEncounter?.anesthesiaDetails?.agent || 'Lidocaine 2% with 1:80,000 Epinephrine'
  );
  const [anesthesiaVolume, setAnesthesiaVolume] = useState<string>(
    existingEncounter?.anesthesiaDetails?.volume || '1 carpule (1.8 ml)'
  );
  const [topicalApplied, setTopicalApplied] = useState<string>(
    existingEncounter?.anesthesiaDetails?.topicalApplied || 'Benzocaine 20% gel applied for 60s prior to puncture'
  );
  const [negativeAspiration, setNegativeAspiration] = useState<boolean>(
    existingEncounter?.anesthesiaDetails?.negativeAspirationVerified ?? true
  );
  const [sedationMonitoring, setSedationMonitoring] = useState<string>(
    existingEncounter?.anesthesiaDetails?.sedationMonitoring || ''
  );
  const [anesthesiaComplications, setAnesthesiaComplications] = useState<string>(
    existingEncounter?.anesthesiaDetails?.complications || 'None. Uneventful profound local anesthesia achieved in 4 minutes.'
  );

  // Materials Used
  const [materials, setMaterials] = useState<Array<{ name: string; quantity: number; unit: string; shade?: string; batchNumber?: string }>>(
    existingEncounter?.materialsUsed && existingEncounter.materialsUsed.length > 0
      ? existingEncounter.materialsUsed.map(m => ({
          name: m.name,
          quantity: m.quantity || 1,
          unit: m.unit || 'Units',
          shade: (m as any).shade || '',
          batchNumber: (m as any).batchNumber || '',
        }))
      : [
          { name: 'Protaper Gold Endo File F1/F2', quantity: 1, unit: 'Files', batchNumber: 'LOT-2026-89' },
          { name: 'Lidocaine 2% Cartridge (1:80k)', quantity: 1, unit: 'Cartridges', batchNumber: 'LOT-3849-L' },
          { name: 'Rubber Dam & Hygenic Clamp #W8A', quantity: 1, unit: 'Kit', batchNumber: 'LOT-092-RD' },
        ]
  );
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialQty, setNewMaterialQty] = useState(1);
  const [newMaterialUnit, setNewMaterialUnit] = useState('Pcs');

  // Section 5: Plan, Consent & Disposition
  const [postOpInstructions, setPostOpInstructions] = useState(
    existingEncounter?.postOpInstructions ||
      'Soft diet for 48 hours. Avoid chewing hard items on the left arch. Expect mild tenderness relieved with analgesics. Return immediately if swelling or fever develops.'
  );
  const [followUpRecommendations, setFollowUpRecommendations] = useState(
    existingEncounter?.followUpRecommendations || 'Return in 7 days for root canal obturation and core buildup.'
  );
  const [recallMonths, setRecallMonths] = useState<number>(existingEncounter?.recallIntervalMonths || 6);

  // Consent Reference
  const [consentType, setConsentType] = useState<string>(
    existingEncounter?.consentReference?.consentType || 'Informed Consent for Endodontic Treatment'
  );
  const [consentDocId, setConsentDocId] = useState<string>(
    existingEncounter?.consentReference?.signedDocumentId || `DOC-CONSENT-${new Date().getFullYear()}-0482`
  );
  const [consentVerified, setConsentVerified] = useState<boolean>(
    existingEncounter?.consentReference?.isVerified ?? true
  );

  // Cross-Module Links
  const [treatmentPlanId, setTreatmentPlanId] = useState<string>(existingEncounter?.treatmentPlanId || '');
  const [invoiceId, setInvoiceId] = useState<string>(existingEncounter?.invoiceId || '');
  const [prescriptionId, setPrescriptionId] = useState<string>(existingEncounter?.prescriptionId || '');
  const [followUpAppointmentId, setFollowUpAppointmentId] = useState<string>(existingEncounter?.followUpAppointmentId || '');

  // Autosave and status
  const [lastAutosaved, setLastAutosaved] = useState<string | null>(existingEncounter?.lastAutosavedAt || null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Amendment Dialog State
  const [showAmendmentModal, setShowAmendmentModal] = useState(false);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [amendedText, setAmendedText] = useState('');
  const [amendmentLicense, setAmendmentLicense] = useState(currentDentist.licenseNumber || 'SLMC-DENT-8492');

  // Autosave Draft effect
  useEffect(() => {
    if (isReadOnly) return;
    const timer = setTimeout(() => {
      const now = new Date().toLocaleTimeString();
      setLastAutosaved(now);
      try {
        localStorage.setItem(`dentflow_draft_enc_${patient.id}`, JSON.stringify({
          chiefComplaint,
          hpi,
          painSeverity,
          examinationNotes,
          selectedDiagnoses,
          dentistAssessment,
          procedureNotes,
          timestamp: now,
        }));
      } catch {
        // ignore
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [chiefComplaint, hpi, painSeverity, examinationNotes, selectedDiagnoses, dentistAssessment, procedureNotes, isReadOnly, patient.id]);

  // High-Risk Clinical Alerts Banner
  const highRiskAlerts = useMemo(() => {
    const alerts: string[] = [];
    if (patient.allergies?.some(a => a.toLowerCase().includes('penicillin') || a.toLowerCase().includes('amoxicillin'))) {
      alerts.push('⚠️ ALLERGY: Penicillin / Beta-lactam antibiotic allergy (Contraindicated!)');
    }
    if (patient.allergies?.some(a => a.toLowerCase().includes('latex'))) {
      alerts.push('⚠️ ALLERGY: Latex Allergy (Use Non-Latex Dam & Gloves)');
    }
    if (patient.medicalAlerts?.some(m => m.toLowerCase().includes('anticoagulant') || m.toLowerCase().includes('bleeding') || m.toLowerCase().includes('warfarin'))) {
      alerts.push('⚠️ BLEEDING RISK: Anticoagulant therapy / Coagulopathy (Check INR before surgery)');
    }
    if (patient.medicalAlerts?.some(m => m.toLowerCase().includes('pacemaker'))) {
      alerts.push('⚠️ PACEMAKER ALERT: Avoid electrosurgery & magnetostrictive scalers');
    }
    if (patient.medicalHistory?.cardiacDisease || patient.medicalAlerts?.some(m => m.toLowerCase().includes('valve'))) {
      alerts.push('⚠️ CARDIAC ALERT: Evaluate for antibiotic prophylaxis prior to invasive procedures');
    }
    if (patient.medicalHistory?.diabetes || patient.medicalAlerts?.some(m => m.toLowerCase().includes('diabetes'))) {
      alerts.push('⚠️ DIABETES: Impaired wound healing & infection risk');
    }
    if (patient.medicalHistory?.pregnantOrNursing) {
      alerts.push('⚠️ PREGNANCY / NURSING: Avoid teratogenic medications; use lead apron');
    }
    return alerts;
  }, [patient]);

  // Handle Loading a Procedure Template
  const handleApplyTemplate = (tmpl: (typeof CLINICAL_PROCEDURE_TEMPLATES)[0]) => {
    if (isReadOnly) return;
    setSelectedTemplateId(tmpl.id);
    setVisitType(tmpl.category);
    setChiefComplaint(tmpl.chiefComplaintDefault);
    setHpi(tmpl.hpiDefault);
    setExaminationNotes(tmpl.examinationNotesDefault);
    setSelectedDiagnoses(tmpl.diagnosesDefault);
    setSelectedProcedures(tmpl.proceduresDefault);
    setProcedureNotes(tmpl.operativeNotesDefault);
    setPostOpInstructions(tmpl.postOpInstructionsDefault);
    setFollowUpRecommendations(tmpl.followUpDefault);
    setRecallMonths(tmpl.recallMonthsDefault);

    if (tmpl.anesthesiaDefault) {
      setAnesthesiaType(tmpl.anesthesiaDefault.type);
      setAnesthesiaAgent(tmpl.anesthesiaDefault.agent);
      setAnesthesiaVolume(tmpl.anesthesiaDefault.volume);
      setTopicalApplied(tmpl.anesthesiaDefault.topicalApplied);
      setNegativeAspiration(tmpl.anesthesiaDefault.negativeAspirationVerified);
    }

    if (tmpl.materialsDefault && tmpl.materialsDefault.length > 0) {
      setMaterials(tmpl.materialsDefault.map(m => ({
        name: m.name,
        quantity: m.quantity,
        unit: m.unit,
        shade: m.shade || '',
        batchNumber: m.batchNumber || '',
      })));
    }

    setShowTemplateDropdown(false);
    setTemplateLoadedNotice(`Applied "${tmpl.name}" procedure template.`);
    setTimeout(() => setTemplateLoadedNotice(null), 4000);
  };

  const handleToggleDiagnosis = (diag: string) => {
    if (isReadOnly) return;
    setSelectedDiagnoses(prev =>
      prev.includes(diag) ? prev.filter(d => d !== diag) : [...prev, diag]
    );
  };

  const handleToggleInvestigation = (inv: string) => {
    if (isReadOnly) return;
    setInvestigations(prev =>
      prev.includes(inv) ? prev.filter(i => i !== inv) : [...prev, inv]
    );
  };

  const handleToggleProcedure = (proc: string) => {
    if (isReadOnly) return;
    setSelectedProcedures(prev =>
      prev.includes(proc) ? prev.filter(p => p !== proc) : [...prev, proc]
    );
  };

  const handleAddMaterial = () => {
    if (!newMaterialName.trim()) return;
    setMaterials(prev => [
      ...prev,
      { name: newMaterialName.trim(), quantity: newMaterialQty, unit: newMaterialUnit },
    ]);
    setNewMaterialName('');
    setNewMaterialQty(1);
  };

  const handleRemoveMaterial = (index: number) => {
    if (isReadOnly) return;
    setMaterials(prev => prev.filter((_, i) => i !== index));
  };

  const handleToggleMedicalAlertAck = (alertStr: string) => {
    setMedicalAlertsAcknowledged(prev =>
      prev.includes(alertStr) ? prev.filter(a => a !== alertStr) : [...prev, alertStr]
    );
  };

  const validateForm = (): boolean => {
    if (!chiefComplaint.trim()) {
      setValidationError('Chief Complaint is required.');
      setActiveTab('subjective');
      return false;
    }
    if (selectedDiagnoses.length === 0) {
      setValidationError('At least one clinical diagnosis must be recorded.');
      setActiveTab('assessment');
      return false;
    }
    if (!dentistAssessment.trim()) {
      setValidationError('Dentist Clinical Assessment is required.');
      setActiveTab('assessment');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const assembleEncounterPayload = (isDraft: boolean, isSigned: boolean): Partial<ClinicalEncounter> => {
    const dentist = dentists.find(d => d.id === dentistId) || currentDentist;
    const nowIso = new Date().toISOString();

    const extraoral: ExtraoralExamination = {
      facialSymmetry: facialSymmetry as any,
      lymphNodes: lymphNodes as any,
      lipsAndPerioral: 'Intact, no lesions',
      tmj: {
        clickingOrCrepitus: tmjClick as any,
        tenderness: tmjTenderness,
        maximumOpeningMm: Number(tmjOpening),
        deviation: 'None',
      },
    };

    const intraoral: IntraoralExamination = {
      oralHygieneStatus: oralHygiene,
      softTissue: {
        tongue: 'Normal pink, well-papillated',
        floorOfMouth: 'Supple, clear salivary ducts',
        buccalMucosa: softTissueFindings,
        palate: 'Hard & soft palate normal',
        oropharynx: 'Non-inflamed',
        sinusTractOrFistula: sinusTract,
      },
      periodontalAssessment: {
        gingivalCondition: gingivalCondition as any,
        bleedingOnProbing: bopStatus as any,
        plaqueIndex: plaqueIndex as any,
        calculusIndex: calculusIndex as any,
        generalMobility: generalMobility as any,
      },
      occlusion: {
        molarRelation: molarRelation as any,
        overjetMm: Number(overjetMm),
        overbiteMm: Number(overbiteMm),
        crossbite: 'None',
        openBite: false,
      },
      toothSpecificFindings: {
        attritionOrBruxism: attritionBruxism,
        erosionOrAbfraction: false,
        cariesRisk,
        specificNotes: examinationNotes,
      },
    };

    const pain: PainAssessment = {
      location: painLocation,
      severity: Number(painSeverity),
      character: painCharacter,
      duration: painDuration,
      aggravatingFactors,
      relievingFactors,
    };

    const anesthesia: AnesthesiaDetails = {
      type: anesthesiaType as any,
      agent: anesthesiaAgent,
      volume: anesthesiaVolume,
      topicalApplied,
      negativeAspirationVerified: negativeAspiration,
      sedationMonitoring: sedationMonitoring || undefined,
      complications: anesthesiaComplications || undefined,
    };

    const consent: ConsentReference = {
      consentType,
      signedDocumentId: consentDocId,
      signedDate: new Date().toISOString().split('T')[0],
      isVerified: consentVerified,
    };

    return {
      patientId: patient.id,
      dentistId: dentist.id,
      dentistName: dentist.name,
      dentistLicenseNumber,
      branchId: patient.preferredBranchId,
      date: existingEncounter?.date || new Date().toISOString().split('T')[0],
      startTime,
      endTime,
      durationMinutes: Number(durationMinutes),
      visitType,
      status: isSigned ? 'Completed' : encounterStatus,
      medicalHistoryReviewed,
      medicalHistoryReviewNotes,
      medicalAlertsAcknowledged,
      chiefComplaint,
      historyOfPresentIllness: hpi,
      painAssessment: pain,
      vitals: {
        bloodPressure: bp,
        pulse: Number(pulse),
        temperature: Number(temp),
        bloodGlucoseMgDl: Number(glucose),
      },
      oralHygieneStatus: oralHygiene,
      extraoral,
      intraoral,
      examinationNotes,
      diagnoses: selectedDiagnoses,
      differentialDiagnoses,
      recommendedInvestigations: investigations,
      dentistAssessment,
      procedureNotes,
      anesthesiaDetails: anesthesia,
      consentReference: consent,
      treatmentPlanId: treatmentPlanId || undefined,
      invoiceId: invoiceId || undefined,
      prescriptionId: prescriptionId || undefined,
      followUpAppointmentId: followUpAppointmentId || undefined,
      templateId: selectedTemplateId || undefined,
      followUpRecommendations,
      recallIntervalMonths: Number(recallMonths),
      proceduresPerformed: selectedProcedures,
      materialsUsed: materials.map(m => ({
        itemId: 'inv-gen',
        name: m.name,
        quantity: m.quantity,
        unit: m.unit,
        batchNumber: m.batchNumber,
        shade: m.shade,
      })),
      prescriptionsIssued: [],
      postOpInstructions,
      isDraft,
      isSigned,
      signedAt: isSigned ? nowIso : undefined,
      signedBy: isSigned ? dentist.name : undefined,
      signatureHash: isSigned ? `SIG-${Math.random().toString(36).substring(2, 10).toUpperCase()}` : undefined,
    };
  };

  const handleSaveDraft = async () => {
    const payload = assembleEncounterPayload(true, false);
    await onSubmitEncounter(payload);
    onClose();
  };

  const handleSignEncounter = async () => {
    if (!validateForm()) return;
    const payload = assembleEncounterPayload(false, true);
    await onSubmitEncounter(payload);
    if (existingEncounter?.id && onSignEncounter) {
      await onSignEncounter(existingEncounter.id, dentistLicenseNumber);
    }
    onClose();
  };

  const handleAddAmendment = async () => {
    if (!amendmentReason.trim() || !amendedText.trim()) return;
    if (existingEncounter?.id && onAmendEncounter) {
      await onAmendEncounter(existingEncounter.id, amendmentReason, amendedText, amendmentLicense);
      setShowAmendmentModal(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex bg-white">
      <div className="flex h-full w-full min-w-0 flex-col bg-white">
        <div className="relative flex h-10 shrink-0 items-center gap-2 border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
          <h2 className="relative min-w-0 truncate text-[15px] font-bold text-white">
            {isReadOnly ? `Clinical record ${existingEncounter?.encounterNumber}` : 'Chairside encounter'}
          </h2>
          <span className="relative hidden truncate text-[11px] text-white/85 sm:inline">{patient.firstName} {patient.lastName} · {patient.patientNumber}</span>
          <div className="relative ml-auto flex items-center gap-1">
            <button type="button" onClick={() => setChairsideRole('dentist')} className={`flex h-7 items-center gap-1 rounded-md px-2 text-xs font-bold ${chairsideRole === 'dentist' ? 'bg-white text-[#053824]' : 'text-white hover:bg-white/15'}`} title="Dentist documentation mode">
              <UserCog className="h-3.5 w-3.5" />Dentist
            </button>
            <button type="button" onClick={() => setChairsideRole('assistant')} className={`flex h-7 items-center gap-1 rounded-md px-2 text-xs font-bold ${chairsideRole === 'assistant' ? 'bg-white text-[#053824]' : 'text-white hover:bg-white/15'}`} title="Assistant chairside prep mode">
              <UserCheck className="h-3.5 w-3.5" />Assistant
            </button>

            {/* Template Selector Button */}
            {!isReadOnly && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTemplateDropdown(prev => !prev)}
                  className="relative flex h-7 items-center gap-1 rounded-md bg-white/15 px-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Templates</span>
                  <ChevronDown className="h-3 w-3" />
                </button>

                {showTemplateDropdown && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 animate-fadeIn text-slate-800">
                    <div className="px-3 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Procedure-Specific Templates
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {CLINICAL_PROCEDURE_TEMPLATES.map(tmpl => (
                        <button
                          key={tmpl.id}
                          type="button"
                          onClick={() => handleApplyTemplate(tmpl)}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 hover:text-emerald-900 border-b border-slate-50 last:border-0 transition-colors flex items-center justify-between"
                        >
                          <div>
                            <div className="font-bold">{tmpl.name}</div>
                            <div className="text-[10px] text-slate-500">{tmpl.category} · ~{tmpl.estimatedMinutes}m</div>
                          </div>
                          <ChevronDown className="w-3 h-3 -rotate-90 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isReadOnly && (
              <>
                <button type="button" onClick={handleSaveDraft} className="relative flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D]">
                  <Save className="h-4 w-4" />Save
                </button>
                <button type="button" onClick={handleSignEncounter} className="relative flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#053824]">
                  <ShieldCheck className="h-4 w-4" />Sign
                </button>
              </>
            )}
            {isReadOnly && (
              <button type="button" onClick={() => setShowAmendmentModal(true)} className="relative flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#053824]">
                <Plus className="h-4 w-4" />Amend
              </button>
            )}
            <button type="button" onClick={onClose} title="Close" className="relative flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* HIGH-RISK CLINICAL ALERTS BANNER */}
        {highRiskAlerts.length > 0 && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 flex flex-wrap items-center gap-2 text-xs font-bold text-rose-900 shrink-0">
            <span className="uppercase tracking-wider text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded">
              High-Risk Alerts:
            </span>
            {highRiskAlerts.map((alt, i) => (
              <span key={i} className="bg-white px-2 py-0.5 rounded-md border border-rose-200 shadow-2xs">
                {alt}
              </span>
            ))}
          </div>
        )}

        {/* TEMPLATE LOADED TOAST NOTICE */}
        {templateLoadedNotice && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-900 flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{templateLoadedNotice}</span>
          </div>
        )}

        {/* VALIDATION ALERT */}
        {validationError && (
          <div className="bg-amber-50 border-b border-amber-300 p-3 text-xs font-bold text-amber-900 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Validation Notice: {validationError}</span>
            </div>
            <button onClick={() => setValidationError(null)} className="text-amber-800 text-sm font-bold">
              &times;
            </button>
          </div>
        )}

        {/* METADATA STRIP: LIFECYCLE STATUS & VISIT TYPE */}
        <div className="bg-slate-100/80 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {/* Lifecycle Status Selector */}
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600 text-[11px] uppercase tracking-wider">Status:</span>
              <select
                disabled={isReadOnly}
                value={encounterStatus}
                onChange={e => setEncounterStatus(e.target.value as EncounterStatus)}
                className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800"
              >
                {ENCOUNTER_STATUSES.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Visit Type */}
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600 text-[11px] uppercase tracking-wider">Visit Type:</span>
              <select
                disabled={isReadOnly}
                value={visitType}
                onChange={e => setVisitType(e.target.value)}
                className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800"
              >
                {VISIT_TYPES.map(vt => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>

            {/* Timing */}
            <div className="flex items-center gap-2 text-slate-600 font-mono text-[11px]">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{startTime} - {endTime} ({durationMinutes} min)</span>
            </div>
          </div>

          {!isReadOnly && lastAutosaved && (
            <span className="text-[11px] font-mono text-emerald-700 hidden sm:inline-flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Autosaved draft {lastAutosaved}</span>
            </span>
          )}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* ASSISTANT MODE: FOCUSED VITALS, CHECK-IN & TRAY PREP */}
        {/* ------------------------------------------------------------- */}
        {chairsideRole === 'assistant' ? (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
            <div className="bg-teal-50 border border-teal-200 p-4 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UserCheck className="w-6 h-6 text-teal-700" />
                <div>
                  <h3 className="text-sm font-black text-teal-950">Chairside Assistant Quick Entry Mode</h3>
                  <p className="text-xs text-teal-700">Record chairside vitals, verify allergy alerts, and prepare operative tray & materials before the doctor steps in.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChairsideRole('dentist')}
                className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-2xs"
              >
                Switch to Dentist View
              </button>
            </div>

            {/* Vitals Recording */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <HeartPulse className="w-5 h-5 text-rose-600" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Pre-Procedure Vital Signs</h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Blood Pressure (mmHg)</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={bp}
                    onChange={e => setBp(e.target.value)}
                    placeholder="120/80"
                    className="w-full p-2.5 border rounded-lg bg-slate-50 font-mono text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Pulse (bpm)</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={pulse}
                    onChange={e => setPulse(Number(e.target.value))}
                    className="w-full p-2.5 border rounded-lg bg-slate-50 font-mono text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Temperature (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    disabled={isReadOnly}
                    value={temp}
                    onChange={e => setTemp(Number(e.target.value))}
                    className="w-full p-2.5 border rounded-lg bg-slate-50 font-mono text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Blood Glucose (mg/dL)</label>
                  <input
                    type="number"
                    disabled={isReadOnly}
                    value={glucose}
                    onChange={e => setGlucose(Number(e.target.value))}
                    className="w-full p-2.5 border rounded-lg bg-slate-50 font-mono text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Medical History & Allergy Check */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Medical History & Allergy Verification</h4>
                </div>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-800">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={medicalHistoryReviewed}
                    onChange={e => setMedicalHistoryReviewed(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <span>Medical history confirmed verbally with patient</span>
                </label>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Assistant Medical Check Notes</label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={medicalHistoryReviewNotes}
                  onChange={e => setMedicalHistoryReviewNotes(e.target.value)}
                  placeholder="Note any recent changes in health, medications, or surgical interventions..."
                  className="w-full p-2.5 border rounded-lg text-xs"
                />
              </div>

              {/* Known Allergies checklist */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-2">Acknowledge Active Allergies / Contraindications</label>
                <div className="flex flex-wrap gap-2">
                  {['Penicillin / Amoxicillin', 'Latex', 'NSAIDs / Aspirin', 'Local Anesthetics', 'Sulfa Drugs', 'Codeine'].map(alg => {
                    const isAck = medicalAlertsAcknowledged.includes(alg);
                    return (
                      <button
                        key={alg}
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => handleToggleMedicalAlertAck(alg)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                          isAck
                            ? 'bg-rose-100 text-rose-900 border-rose-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isAck ? <Check className="w-3.5 h-3.5 text-rose-700" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                        <span>{alg}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tray Setup & Materials Preparation */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Chairside Tray Setup & Materials Prepared</h4>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">{materials.length} items staged</span>
              </div>

              {!isReadOnly && (
                <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <input
                    type="text"
                    value={newMaterialName}
                    onChange={e => setNewMaterialName(e.target.value)}
                    placeholder="Item / Material name (e.g. Lidocaine 2% carpule, Etchant, Filtek Z250 A2)"
                    className="flex-1 min-w-[200px] p-2 border rounded-lg bg-white text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newMaterialQty}
                    onChange={e => setNewMaterialQty(Number(e.target.value))}
                    className="w-16 p-2 border rounded-lg bg-white text-xs text-center font-bold"
                  />
                  <input
                    type="text"
                    value={newMaterialUnit}
                    onChange={e => setNewMaterialUnit(e.target.value)}
                    placeholder="Unit"
                    className="w-20 p-2 border rounded-lg bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddMaterial}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {materials.map((mat, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="font-bold text-slate-900">{mat.name}</span>
                      {mat.shade && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">Shade: {mat.shade}</span>}
                      {mat.batchNumber && <span className="text-[10px] font-mono text-slate-400">Lot: {mat.batchNumber}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-700">{mat.quantity} {mat.unit}</span>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMaterial(i)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Advance Status Action */}
            <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 text-xs">Chairside Readiness Status</span>
                <p className="text-[11px] text-slate-500">Advance patient to Consultation once vitals and setup are complete.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEncounterStatus('In consultation')}
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs"
                >
                  Mark In Consultation
                </button>
                <button
                  type="button"
                  onClick={() => setEncounterStatus('Treatment in progress')}
                  className="px-3.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded-lg shadow-xs"
                >
                  Mark Treatment in Progress
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ------------------------------------------------------------- */
          /* DENTIST MODE: FULL COMPREHENSIVE CLINICAL DOCUMENTATION */
          /* ------------------------------------------------------------- */
          <div className="flex min-h-0 flex-1 flex-col">
            {/* 2. CLINICAL EXAMINATION TABS */}
            <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-1">
              {[
                { id: 'subjective', label: '1. Subjective & HPI' },
                { id: 'objective', label: '2. Examination & Findings' },
                { id: 'assessment', label: '3. Diagnoses & Assessment' },
                { id: 'operative', label: '4. Operative & Anesthesia' },
                { id: 'plan', label: '5. Plan & Module Links' },
                ...(existingEncounter?.amendments?.length || isReadOnly ? [{ id: 'amendments', label: `6. Legal Amendments (${existingEncounter?.amendments?.length || 0})` }] : []),
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    activeTab === tab.id
                      ? 'border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]'
                      : 'border border-transparent text-slate-600 hover:bg-[#edf7f2]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 3. MODAL CONTENT BODY */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">

              {/* TAB 1: SUBJECTIVE & PAIN ASSESSMENT & VITALS */}
              {activeTab === 'subjective' && (
                <div className="space-y-4">
                  {/* Chief Complaint */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>Chief Complaint (Patient's Own Words) *</span>
                      </label>
                      <span className="text-[11px] text-slate-400">Structured or free-text</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {COMMON_CHIEF_COMPLAINTS.slice(0, 4).map((c, i) => (
                        <button
                          key={i}
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => setChiefComplaint(c)}
                          className="text-left p-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 transition-colors truncate"
                        >
                          "{c}"
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      disabled={isReadOnly}
                      value={chiefComplaint}
                      onChange={e => setChiefComplaint(e.target.value)}
                      placeholder="Enter chief complaint as described by the patient..."
                      className="w-full p-3 border rounded-xl bg-white text-xs font-medium focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* History of Present Illness (HPI) */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-2">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      History of Present Illness (HPI)
                    </label>
                    <p className="text-[11px] text-slate-500">Onset, chronology, character, radiation, relieving and aggravating factors.</p>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={hpi}
                      onChange={e => setHpi(e.target.value)}
                      placeholder="Detailed history of presenting symptoms..."
                      className="w-full p-3 border rounded-xl bg-white text-xs font-medium"
                    />
                  </div>

                  {/* Visual Analog Pain Scale (VAS) */}
                  <div className="bg-white p-4.5 rounded-xl border border-amber-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-amber-100">
                      <div className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-rose-600" />
                        <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
                          Pain Severity Assessment: {painSeverity} / 10
                        </h4>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase ${
                          painSeverity >= 7
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : painSeverity >= 4
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {painSeverity === 0
                          ? 'No Pain'
                          : painSeverity <= 3
                          ? 'Mild Discomfort'
                          : painSeverity <= 6
                          ? 'Moderate Pain'
                          : 'Severe Acute Pain'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        step="1"
                        disabled={isReadOnly}
                        value={painSeverity}
                        onChange={e => setPainSeverity(Number(e.target.value))}
                        className="w-full accent-rose-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>0 (None)</span>
                        <span>2</span>
                        <span>4</span>
                        <span>6</span>
                        <span>8</span>
                        <span>10 (Worst Possible)</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Pain Location</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={painLocation}
                          onChange={e => setPainLocation(e.target.value)}
                          placeholder="e.g. Tooth #36, radiating to ear"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Pain Character</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={painCharacter}
                          onChange={e => setPainCharacter(e.target.value)}
                          placeholder="Throbbing, sharp, dull ache, electric"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Duration / Chronology</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={painDuration}
                          onChange={e => setPainDuration(e.target.value)}
                          placeholder="Constant, lingering after cold >30s, nocturnal"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Relieving Factors</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={relievingFactors}
                          onChange={e => setRelievingFactors(e.target.value)}
                          placeholder="Cold water, NSAIDs, elevation"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Medical History Review & Vitals Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Medical History Review</span>
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={medicalHistoryReviewed}
                            onChange={e => setMedicalHistoryReviewed(e.target.checked)}
                            className="w-3.5 h-3.5 text-emerald-600 rounded"
                          />
                          <span>Reviewed</span>
                        </label>
                      </div>
                      <textarea
                        rows={3}
                        disabled={isReadOnly}
                        value={medicalHistoryReviewNotes}
                        onChange={e => setMedicalHistoryReviewNotes(e.target.value)}
                        placeholder="Review notes..."
                        className="w-full p-2.5 border rounded-lg bg-white text-xs"
                      />
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Recorded Vital Signs</span>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-mono">Blood Pressure</span>
                          <span className="font-black text-slate-800 font-mono">{bp} mmHg</span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-mono">Pulse</span>
                          <span className="font-black text-slate-800 font-mono">{pulse} bpm</span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-mono">Temperature</span>
                          <span className="font-black text-slate-800 font-mono">{temp} °C</span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-mono">Blood Glucose</span>
                          <span className="font-black text-slate-800 font-mono">{glucose} mg/dL</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: OBJECTIVE EXAMINATION */}
              {activeTab === 'objective' && (
                <div className="space-y-4">
                  {/* Extraoral Examination */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-4">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-emerald-600" />
                      <span>Extraoral & TMJ Examination</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Facial Symmetry</label>
                        <select
                          disabled={isReadOnly}
                          value={facialSymmetry}
                          onChange={e => setFacialSymmetry(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="Symmetrical / Normal">Symmetrical / Normal</option>
                          <option value="Facial Asymmetry (Left)">Facial Asymmetry (Left)</option>
                          <option value="Facial Asymmetry (Right)">Facial Asymmetry (Right)</option>
                          <option value="Cellulitis / Diffuse Swelling">Cellulitis / Diffuse Swelling</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Lymph Nodes (Cervical/Submandibular)</label>
                        <select
                          disabled={isReadOnly}
                          value={lymphNodes}
                          onChange={e => setLymphNodes(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="Normal (Non-tender, non-palpable)">Normal (Non-tender, non-palpable)</option>
                          <option value="Tender / Palpable (Unilateral)">Tender / Palpable (Unilateral)</option>
                          <option value="Tender / Palpable (Bilateral)">Tender / Palpable (Bilateral)</option>
                          <option value="Lymphadenopathy">Lymphadenopathy</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">TMJ Clicking / Crepitus</label>
                        <select
                          disabled={isReadOnly}
                          value={tmjClick}
                          onChange={e => setTmjClick(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="None">None</option>
                          <option value="Clicking (Right)">Clicking (Right)</option>
                          <option value="Clicking (Left)">Clicking (Left)</option>
                          <option value="Bilateral Clicking">Bilateral Clicking</option>
                          <option value="Crepitus">Crepitus</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Intraoral & Periodontal Examination */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-4">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4 text-emerald-600" />
                      <span>Intraoral & Periodontal Indices</span>
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Oral Hygiene</label>
                        <select
                          disabled={isReadOnly}
                          value={oralHygiene}
                          onChange={e => setOralHygiene(e.target.value as any)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="Excellent">Excellent</option>
                          <option value="Good">Good</option>
                          <option value="Fair">Fair</option>
                          <option value="Poor">Poor</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Gingival Bleeding (BOP)</label>
                        <select
                          disabled={isReadOnly}
                          value={bopStatus}
                          onChange={e => setBopStatus(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="None (<10%)">None (&lt;10%)</option>
                          <option value="Localized (<30%)">Localized (&lt;30%)</option>
                          <option value="Generalized (>30%)">Generalized (&gt;30%)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Calculus Index</label>
                        <select
                          disabled={isReadOnly}
                          value={calculusIndex}
                          onChange={e => setCalculusIndex(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="None">None</option>
                          <option value="Supragingival">Supragingival</option>
                          <option value="Subgingival">Subgingival</option>
                          <option value="Heavy Sub & Supra">Heavy Sub &amp; Supra</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Caries Risk</label>
                        <select
                          disabled={isReadOnly}
                          value={cariesRisk}
                          onChange={e => setCariesRisk(e.target.value as any)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="Low">Low</option>
                          <option value="Moderate">Moderate</option>
                          <option value="High">High</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">Detailed Examination Notes & Observations *</label>
                      <textarea
                        rows={3}
                        disabled={isReadOnly}
                        value={examinationNotes}
                        onChange={e => setExaminationNotes(e.target.value)}
                        placeholder="Document tooth-specific findings, percussion response, vitality tests, radiograph findings..."
                        className="w-full p-3 border rounded-xl bg-white text-xs font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ASSESSMENT & DIAGNOSES */}
              {activeTab === 'assessment' && (
                <div className="space-y-4">
                  {/* Primary Diagnoses */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Primary Clinical Diagnoses *
                    </label>

                    <div className="flex flex-wrap gap-1.5">
                      {COMMON_DIAGNOSES.map(diag => {
                        const selected = selectedDiagnoses.includes(diag);
                        return (
                          <button
                            key={diag}
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => handleToggleDiagnosis(diag)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                              selected
                                ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                            <span>{diag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recommended Investigations */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Recommended Investigations & Diagnostic Tests
                    </label>

                    <div className="flex flex-wrap gap-1.5">
                      {COMMON_INVESTIGATIONS.map(inv => {
                        const selected = investigations.includes(inv);
                        return (
                          <button
                            key={inv}
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => handleToggleInvestigation(inv)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                              selected
                                ? 'bg-indigo-700 text-white border-indigo-800 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                            <span>{inv}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dentist Clinical Assessment */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-2">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Dentist Clinical Assessment & Prognosis *
                    </label>
                    <textarea
                      rows={4}
                      disabled={isReadOnly}
                      value={dentistAssessment}
                      onChange={e => setDentistAssessment(e.target.value)}
                      placeholder="Comprehensive clinical reasoning, pulpal/periodontal prognosis, restorative feasibility..."
                      className="w-full p-3 border rounded-xl bg-white text-xs font-medium"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: OPERATIVE, PROCEDURES & ANESTHESIA */}
              {activeTab === 'operative' && (
                <div className="space-y-4">
                  {/* Procedures Performed */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Procedures Rendered in this Visit *
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {COMMON_PROCEDURES.map(proc => {
                        const selected = selectedProcedures.includes(proc);
                        return (
                          <button
                            key={proc}
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => handleToggleProcedure(proc)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                              selected
                                ? 'bg-teal-700 text-white border-teal-800 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                            <span>{proc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Local Anesthesia & Sedation Section */}
                  <div className="bg-white p-5 rounded-xl border border-sky-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-sky-100">
                      <div className="flex items-center gap-2">
                        <Syringe className="w-5 h-5 text-sky-600" />
                        <h4 className="text-xs font-black uppercase tracking-wider text-sky-950">
                          Local Anesthesia & Sedation Record
                        </h4>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-800">
                        <input
                          type="checkbox"
                          disabled={isReadOnly}
                          checked={negativeAspiration}
                          onChange={e => setNegativeAspiration(e.target.checked)}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span>Negative Aspiration Verified</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Technique / Type</label>
                        <select
                          disabled={isReadOnly}
                          value={anesthesiaType}
                          onChange={e => setAnesthesiaType(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-slate-50 font-medium"
                        >
                          {ANESTHESIA_TYPES.map(at => (
                            <option key={at} value={at}>
                              {at}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Agent & Epinephrine Ratio</label>
                        <select
                          disabled={isReadOnly}
                          value={anesthesiaAgent}
                          onChange={e => setAnesthesiaAgent(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-slate-50 font-medium"
                        >
                          {ANESTHESIA_AGENTS.map(ag => (
                            <option key={ag} value={ag}>
                              {ag}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Volume Administered</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={anesthesiaVolume}
                          onChange={e => setAnesthesiaVolume(e.target.value)}
                          placeholder="e.g. 1 carpule (1.8 ml)"
                          className="w-full p-2 border rounded-lg bg-slate-50 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Topical Anesthetic Applied</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={topicalApplied}
                          onChange={e => setTopicalApplied(e.target.value)}
                          placeholder="Benzocaine 20% gel for 60s"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Sedation / Monitoring (SpO2 / NIBP)</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={sedationMonitoring}
                          onChange={e => setSedationMonitoring(e.target.value)}
                          placeholder="Nitrous 30% / O2 70%, SpO2 99%"
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Operative / Chairside Procedure Notes */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                        Detailed Chairside Operative Notes *
                      </label>
                      <span className="text-[11px] text-slate-400">Step-by-step clinical execution</span>
                    </div>
                    <textarea
                      rows={5}
                      disabled={isReadOnly}
                      value={procedureNotes}
                      onChange={e => setProcedureNotes(e.target.value)}
                      placeholder="Isolation, access, working lengths, canal preparation, irrigation protocol, restoration shade, curing time, occlusion adjustment..."
                      className="w-full p-3 border rounded-xl bg-white text-xs font-mono leading-relaxed"
                    />
                  </div>

                  {/* Materials Staged & Used */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-indigo-600" />
                        <span>Materials & Consumables Utilized ({materials.length})</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {materials.map((m, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                          <div>
                            <span className="font-bold text-slate-800">{m.name}</span>
                            {m.shade && <span className="ml-1 text-[10px] text-amber-700 font-bold">({m.shade})</span>}
                            {m.batchNumber && <div className="text-[10px] font-mono text-slate-400">Lot: {m.batchNumber}</div>}
                          </div>
                          <span className="font-mono text-slate-600 font-bold">{m.quantity} {m.unit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: PLAN, CONSENT & CROSS-MODULE LINKS */}
              {activeTab === 'plan' && (
                <div className="space-y-4">
                  {/* Post-Treatment Instructions */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-2">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Post-Treatment Instructions to Patient
                    </label>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={postOpInstructions}
                      onChange={e => setPostOpInstructions(e.target.value)}
                      placeholder="Precautions, dietary advice, oral hygiene measures, pain management..."
                      className="w-full p-3 border rounded-xl bg-white text-xs font-medium"
                    />
                  </div>

                  {/* Follow-up Recommendations & Recall */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Follow-up & Recall Recommendations
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={followUpRecommendations}
                          onChange={e => setFollowUpRecommendations(e.target.value)}
                          placeholder="e.g. Return in 7 days for permanent obturation and crown preparation"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <select
                          disabled={isReadOnly}
                          value={recallMonths}
                          onChange={e => setRecallMonths(Number(e.target.value))}
                          className="w-full p-2 border rounded-lg bg-white font-bold"
                        >
                          <option value={1}>Recall in 1 Month</option>
                          <option value={3}>Recall in 3 Months (Perio/High Risk)</option>
                          <option value={6}>Recall in 6 Months (Routine Prophy)</option>
                          <option value={12}>Recall in 12 Months (Annual Exam)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Informed Consent Verification */}
                  <div className="bg-white p-4.5 rounded-xl border border-emerald-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                      <div className="flex items-center gap-2">
                        <FileSignature className="w-5 h-5 text-emerald-600" />
                        <h4 className="text-xs font-black uppercase tracking-wider text-emerald-950">Informed Consent Reference</h4>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-800">
                        <input
                          type="checkbox"
                          disabled={isReadOnly}
                          checked={consentVerified}
                          onChange={e => setConsentVerified(e.target.checked)}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span>Informed Consent Verified & On File</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Consent Form Type</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={consentType}
                          onChange={e => setConsentType(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Signed Document Reference ID</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={consentDocId}
                          onChange={e => setConsentDocId(e.target.value)}
                          className="w-full p-2 border rounded-lg bg-slate-50 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Cross-Module Links Bar */}
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                      <LinkIcon className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Cross-Module Clinical Links</h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Linked Treatment Plan ID</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={treatmentPlanId}
                          onChange={e => setTreatmentPlanId(e.target.value)}
                          placeholder="e.g. TP-2026-0042"
                          className="w-full p-2 border rounded-lg bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Linked Billing Invoice ID</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={invoiceId}
                          onChange={e => setInvoiceId(e.target.value)}
                          placeholder="e.g. INV-2026-0089"
                          className="w-full p-2 border rounded-lg bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Linked E-Prescription ID</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={prescriptionId}
                          onChange={e => setPrescriptionId(e.target.value)}
                          placeholder="e.g. RX-2026-0112"
                          className="w-full p-2 border rounded-lg bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Linked Follow-Up Appointment ID</label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={followUpAppointmentId}
                          onChange={e => setFollowUpAppointmentId(e.target.value)}
                          placeholder="e.g. APT-2026-0391"
                          className="w-full p-2 border rounded-lg bg-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: AUDITABLE LEGAL AMENDMENTS */}
              {activeTab === 'amendments' && (
                <div className="space-y-4">
                  <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-6 h-6 text-purple-700" />
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-purple-950">Legally Sealed Clinical Encounter</h4>
                        <p className="text-xs text-purple-800 mt-0.5">
                          Signed by <span className="font-bold">{existingEncounter?.signedBy}</span> (Lic: {existingEncounter?.dentistLicenseNumber}) on {existingEncounter?.signedAt}. Original records are immutable.
                        </p>
                      </div>
                    </div>
                    {existingEncounter?.signatureHash && (
                      <span className="px-2.5 py-1 bg-white text-purple-900 font-mono text-[11px] rounded-lg border border-purple-200 font-bold">
                        {existingEncounter.signatureHash}
                      </span>
                    )}
                  </div>

                  {existingEncounter?.amendments && existingEncounter.amendments.length > 0 ? (
                    <div className="space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Legal Addenda History</h4>
                      {existingEncounter.amendments.map((am, i) => (
                        <div key={i} className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2">
                          <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-100">
                            <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                              Addendum #{i + 1}: {am.reason}
                            </span>
                            <span className="text-slate-400 font-mono text-[10px]">{am.amendedAt}</span>
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed font-medium">"{am.amendedText}"</p>
                          <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1">
                            <span>Signed by: <strong className="text-slate-700">{am.amendedBy}</strong> ({am.licenseNumber})</span>
                            <span className="font-mono">ID: {am.id}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-xs text-slate-400 italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No legal amendments recorded for this encounter. Record reflects original signed state.
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        )}

        <div className="flex h-8 shrink-0 items-center px-3 text-[11px] text-[#053824] border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]">
          {isReadOnly
            ? `Signed by ${existingEncounter?.signedBy || 'the dentist'}${existingEncounter?.signedAt ? ` on ${existingEncounter.signedAt.split('T')[0]}` : ''}`
            : 'Save keeps a draft. Sign locks the clinical record.'}
        </div>

        {/* OFFICIAL AMENDMENT DIALOG MODAL */}
        {showAmendmentModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-600" />
                  <h3 className="text-sm font-black text-slate-900">Append Auditable Clinical Amendment</h3>
                </div>
                <button onClick={() => setShowAmendmentModal(false)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Reason for Amendment *</label>
                  <select
                    value={amendmentReason}
                    onChange={e => setAmendmentReason(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-white font-medium"
                  >
                    <option value="">-- Select Clinical Reason --</option>
                    <option value="Additional diagnostic test / radiograph interpreted">Additional diagnostic test / radiograph interpreted</option>
                    <option value="Patient reported post-op progress or symptom change">Patient reported post-op progress or symptom change</option>
                    <option value="Typographical or tooth numbering clarification">Typographical or tooth numbering clarification</option>
                    <option value="Prescription dosage or medicine adjustment">Prescription dosage or medicine adjustment</option>
                    <option value="Consultation with medical specialist received">Consultation with medical specialist received</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Amended Content / Addendum *</label>
                  <textarea
                    rows={4}
                    value={amendedText}
                    onChange={e => setAmendedText(e.target.value)}
                    placeholder="Enter official clinical addendum text..."
                    className="w-full p-2.5 border rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Clinician Dental Registration / License #</label>
                  <input
                    type="text"
                    value={amendmentLicense}
                    onChange={e => setAmendmentLicense(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAmendmentModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddAmendment}
                  disabled={!amendmentReason || !amendedText}
                  className="px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs"
                >
                  Commit Amendment
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
