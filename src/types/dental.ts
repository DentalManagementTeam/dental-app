/**
 * DentFlow Dental Clinic Management System
 * Comprehensive Domain Model & Type Definitions
 */

export type ToothNotation = 'FDI' | 'UNIVERSAL' | 'PALMER';

export type UserRole =
  | 'Super Administrator'
  | 'Clinic Owner'
  | 'Branch Administrator'
  | 'Receptionist'
  | 'Dentist'
  | 'Dental Surgeon'
  | 'Dental Assistant'
  | 'Dental Hygienist'
  | 'Dental Nurse'
  | 'Cashier'
  | 'Accountant'
  | 'Pharmacist'
  | 'Inventory Manager'
  | 'Laboratory Technician'
  | 'Insurance Coordinator'
  | 'HR Manager'
  | 'Auditor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  branchId: string;
  specialization?: string;
  licenseNumber?: string;
  phone: string;
}

export interface BranchOperatingHour {
  day: string;
  openTime: string;
  closeTime: string;
  breakStart: string;
  breakEnd: string;
  isClosed: boolean;
  emergencyOnCall: boolean;
}

export interface BranchSettings {
  invoicePrefix: string;
  patientPrefix: string;
  appointmentIntervalMinutes: number;
  taxRatePercentage: number;
  allowCrossBranchBooking: boolean;
  autoApproveTransfersBelow: number;
  requireCrossBranchVerification: boolean;
  receiptHeader: string;
  receiptFooter: string;
}

export interface Branch {
  id: string;
  tenantId?: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  operatingHours: string;
  chairsCount: number;
  managerName?: string;
  managerPhone?: string;
  taxRegistrationNumber?: string;
  currency?: string;
  timezone?: string;
  status?: string;
  operatingHoursJson?: string;
  branchSettingsJson?: string;
  operatingHoursSchedule?: BranchOperatingHour[];
  settings?: BranchSettings;
  chairs?: DentalChair[];
  activeDentistsCount?: number;
  activeStaffCount?: number;
}

export interface DentalChair {
  id: string;
  branchId: string;
  name: string;
  roomNumber: string;
  status: 'Available' | 'In Use' | 'Maintenance' | 'Sanitizing';
}

export interface PatientEmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface PatientGuardian {
  name: string;
  relationship: string;
  phone: string;
  nationalId?: string;
  email?: string;
}

export interface PatientConsentPreferences {
  gdprPrivacy: boolean;
  treatmentConsent: boolean;
  marketingConsent: boolean;
  photoConsent: boolean;
}

export interface PatientCommunicationPreferences {
  preferredChannel: 'SMS' | 'WhatsApp' | 'Email' | 'Phone Call';
  appointmentReminders: boolean;
  recallAlerts: boolean;
  promotionalUpdates: boolean;
}

export interface PatientCommunicationLog {
  id: string;
  patientId: string;
  date: string;
  time: string;
  channel: 'SMS' | 'WhatsApp' | 'Email' | 'Phone Call' | 'In-Clinic';
  type: 'Appointment Reminder' | 'Recall Notice' | 'Post-Op Follow-up' | 'Billing Query' | 'Treatment Discussion' | 'General';
  subject: string;
  message: string;
  staffName: string;
  status: 'Delivered' | 'Read' | 'Sent' | 'Failed';
}

export interface AllergyItem {
  id: string;
  allergen: string;
  category: 'Medication' | 'Latex' | 'Dental Material' | 'Food' | 'Other';
  reaction: string;
  severity: 'Mild' | 'Moderate' | 'Severe / Life-Threatening (Anaphylaxis)';
  diagnosedDate?: string;
}

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  prescribedFor?: string;
  isAnticoagulantOrAntiplatelet?: boolean;
}

export interface PatientMedicalHistory {
  // Systemic conditions checklist
  hypertension: boolean;
  hypertensionDetails?: {
    stage?: 'Stage 1' | 'Stage 2' | 'Controlled' | 'Uncontrolled';
    lastReading?: string;
  };
  diabetes: boolean;
  diabetesDetails?: {
    type: 'Type 1' | 'Type 2' | 'Gestational';
    hbA1c?: number;
    fastingBloodSugar?: number;
    management: 'Insulin' | 'Oral Hypoglycemics' | 'Diet Controlled';
    status: 'Well Controlled' | 'Sub-optimally Controlled' | 'Poorly Controlled';
  };
  cardiacDisease: boolean;
  cardiacDetails?: {
    hasPacemaker?: boolean;
    hasArtificialValve?: boolean;
    requiresAntibioticProphylaxis?: boolean;
    historyOfAnginaOrMI?: boolean;
    details?: string;
  };
  bleedingDisorders: boolean;
  bleedingDetails?: {
    conditionName?: string;
    onAnticoagulants?: boolean;
    medicationName?: string;
    lastINR?: number;
    targetINR?: string;
  };
  asthmaOrRespiratory: boolean;
  respiratoryDetails?: {
    usesInhaler?: boolean;
    inhalerType?: string;
    bringsInhalerToVisits?: boolean;
  };
  hepatitisOrHIV: boolean;
  infectiousDiseaseDetails?: {
    hepatitisB?: boolean;
    hepatitisC?: boolean;
    hiv?: boolean;
    tuberculosis?: boolean;
    notes?: string;
  };
  epilepsy: boolean;
  cancerOrChemo: boolean;
  cancerDetails?: {
    headAndNeckRadiation?: boolean;
    bisphosphonateTherapy?: boolean; // MRONJ risk!
    notes?: string;
  };
  pregnantOrNursing: boolean;
  pregnancyDetails?: {
    isPregnant?: boolean;
    trimester?: '1st Trimester' | '2nd Trimester' | '3rd Trimester';
    dueDate?: string;
    isNursing?: boolean;
  };
  previousSurgeries?: string;
  anesthesiaComplications: boolean;
  anesthesiaDetails?: {
    difficultyGettingNumb?: boolean;
    allergyToLocalAnesthetic?: boolean;
    epinephrineReaction?: boolean;
    syncopeOrFainting?: boolean;
    malignantHyperthermiaFamilyHistory?: boolean;
    notes?: string;
  };
  familyMedicalHistory?: string;
  smokerOrTobacco: boolean;
  tobaccoDetails?: {
    type: 'Cigarettes' | 'Betel Quid / Chewing Tobacco' | 'Cigar / Pipe' | 'Vape / E-Cig' | 'None';
    frequency?: string;
    durationYears?: number;
  };
  alcoholConsumption: 'None' | 'Occasional' | 'Moderate' | 'Heavy';
  previousDentalProcedures?: string;
  previousDentalComplications?: {
    drySocket?: boolean;
    prolongedBleeding?: boolean;
    nerveParesthesia?: boolean;
    severeDentalPhobia?: boolean;
    notes?: string;
  };
  physicianName?: string;
  physicianPhone?: string;
  preferredHospital?: string;
  notes?: string;
  allergiesList?: AllergyItem[];
  medicationsList?: MedicationItem[];
  clinicalReviewDate?: string;
  reviewedByDentist?: string;
  flaggedAlerts?: string[];
}

export interface PatientDentalHistory {
  lastDentalVisit?: string;
  brushingFrequency: 'Once daily' | 'Twice daily' | 'More than twice';
  flossingFrequency: 'Never' | 'Occasionally' | 'Daily';
  bleedingGums: boolean;
  sensitivityToHotCold: boolean;
  teethGrindingOrClenching: boolean;
  clickingOrPoppingJaw: boolean;
  orthodonticHistory: boolean;
  dentalAnxietyLevel: 'None' | 'Mild' | 'Moderate' | 'Severe';
  chiefComplaint?: string;
}

export interface PatientProcedure {
  id: string;
  date: string;
  code: string;
  description: string;
  toothNumber?: number;
  surface?: string;
  dentistName: string;
  fee: number;
  status: 'Completed' | 'In Progress' | 'Planned';
}

export interface PatientAuditRecord {
  id: string;
  timestamp: string;
  operatorName: string;
  action: 'Created' | 'Updated' | 'Merged' | 'Archived' | 'Restored' | 'Exported' | 'Printed ID' | 'Printed Form';
  details: string;
}

export interface Patient {
  id: string;
  patientNumber: string; // e.g. "PT-2026-0001"
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  dateOfBirth: string; // YYYY-MM-DD
  age: number;
  gender: 'Male' | 'Female' | 'Other' | 'Non-Binary' | 'Prefer not to say';
  nationality?: string;
  nationalId?: string; // NIC or Passport
  phone: string;
  secondaryPhone?: string;
  email: string;
  address: string;
  city?: string;
  district?: string;
  postalCode?: string;
  emergencyContact: PatientEmergencyContact;
  guardian?: PatientGuardian;
  preferredLanguage?: 'English' | 'Sinhala' | 'Tamil' | 'Other';
  bloodGroup?: string;
  maritalStatus?: string;
  occupation?: string;
  addressCountry?: string;
  chronicConditions?: string[];
  medicalAlerts: string[];
  allergies: string[];
  medications: string[];
  registrationDate: string;
  referralSource?: 'Doctor Referral' | 'Walk-in' | 'Google / Website' | 'Social Media' | 'Family / Friend' | 'Insurance Partner' | 'Corporate' | 'Other';
  preferredBranchId: string;
  assignedDentistId: string;
  patientCategory?: 'Regular' | 'VIP' | 'Pediatric' | 'Geriatric' | 'Corporate' | 'Dental Student / Staff';
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  insuranceGroupNumber?: string;
  insuranceExpiryDate?: string;
  insuranceCoveragePercentage?: number;
  photoUrl?: string;
  consentPreferences?: PatientConsentPreferences;
  communicationPreferences?: PatientCommunicationPreferences;
  medicalHistory?: PatientMedicalHistory;
  dentalHistory?: PatientDentalHistory;
  communicationLogs?: PatientCommunicationLog[];
  procedures?: PatientProcedure[];
  auditHistory?: PatientAuditRecord[];
  balanceDue: number;
  status: 'Active' | 'Archived' | 'Inactive';
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked In'
  | 'In Chair'
  | 'Completed'
  | 'Cancelled'
  | 'No Show';

export interface Appointment {
  id: string;
  appointmentNumber: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  dentistId: string;
  dentistName: string;
  branchId: string;
  chairId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  type: string; // e.g. "Routine Checkup", "Root Canal", "Extraction", "Teeth Whitening"
  status: AppointmentStatus;
  notes?: string;
  chiefComplaint?: string;
  priority: 'Routine' | 'Urgent' | 'Emergency';
  checkInId?: string;
  checkInNumber?: string;
  incidentId?: string;
  incidentNumber?: number;
}

// Tooth surfaces
export type ToothSurface = 'mesial' | 'distal' | 'occlusal' | 'buccal' | 'lingual' | 'incisal';

export type ToothCondition =
  | 'Healthy'
  | 'Caries'
  | 'Composite'
  | 'Amalgam'
  | 'GIC'
  | 'ExistingRestoration'
  | 'Missing'
  | 'Extracted'
  | 'PlannedExtraction'
  | 'RootCanal'
  | 'RootCanalRequired'
  | 'Crown'
  | 'BridgeAbutment'
  | 'BridgePontic'
  | 'Implant'
  | 'Fracture'
  | 'Mobility'
  | 'Impacted'
  | 'PartiallyErupted'
  | 'Sealant'
  | 'TemporaryRestoration'
  | 'Veneer'
  | 'Calculus'
  | 'Abscess';

export type ToothFindingCategory = 'ExistingCondition' | 'PlannedTreatment' | 'CompletedProcedure';

export interface ToothSurfaceFinding {
  surface: ToothSurface;
  condition: ToothCondition;
  notes?: string;
  diagnosedDate?: string;
}

export interface ToothFinding {
  id: string;
  toothNumber: number;
  surface?: ToothSurface | 'whole' | 'root' | 'crown';
  condition: ToothCondition;
  category: ToothFindingCategory;
  material?: string;
  notes?: string;
  diagnosedDate: string;
  dentistName: string;
  encounterId?: string;
  attachmentUrl?: string;
  status: 'Active' | 'Resolved' | 'Superseded';
}

export interface ToothRecord {
  toothNumber: number; // 1-32 Universal, or 11-48 FDI
  isPrimary: boolean;
  generalCondition: ToothCondition;
  surfaces: ToothSurfaceFinding[];
  findings?: ToothFinding[];
  mobilityGrade?: 0 | 1 | 2 | 3;
  furcationGrade?: 0 | 1 | 2 | 3;
  periodontalDepths?: {
    mesioBuccal: number;
    midBuccal: number;
    distoBuccal: number;
    mesioLingual: number;
    midLingual: number;
    distoLingual: number;
    bleedingOnProbing: boolean;
    suppuration?: boolean;
  };
  notes?: string;
  history: Array<{
    date: string;
    procedureName: string;
    dentistName: string;
    condition: ToothCondition;
    category?: string;
  }>;
}

export interface PainAssessment {
  location: string;
  severity: number; // 0-10 VAS
  character: string; // 'Throbbing' | 'Sharp' | 'Dull' | 'Burning' | 'Pressure'
  duration: string; // 'Constant' | 'Intermittent' | 'Triggered by Thermal' | 'Lingering >30s'
  aggravatingFactors?: string;
  relievingFactors?: string;
}

export interface ExtraoralExamination {
  facialSymmetry: 'Symmetrical / Normal' | 'Facial Swelling Present' | 'Facial Asymmetry';
  swellingLocation?: string;
  lymphNodes: 'Normal (Non-tender, non-palpable)' | 'Submandibular Lymphadenopathy' | 'Cervical Lymphadenopathy';
  lipsAndPerioral: string;
  tmj: {
    clickingOrCrepitus: 'None' | 'Right Click' | 'Left Click' | 'Bilateral Clicking' | 'Crepitus';
    tenderness: boolean;
    maximumOpeningMm: number;
    deviation: 'None' | 'Deviation to Right' | 'Deviation to Left';
  };
}

export interface IntraoralExamination {
  oralHygieneStatus: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  softTissue: {
    tongue: string;
    floorOfMouth: string;
    buccalMucosa: string;
    palate: string;
    oropharynx: string;
    sinusTractOrFistula?: string;
  };
  periodontalAssessment: {
    gingivalCondition: 'Healthy / Pink stippled' | 'Marginal Gingivitis' | 'Generalized Gingivitis' | 'Localized Periodontitis' | 'Generalized Periodontitis';
    bleedingOnProbing: 'None' | 'Localized (<30%)' | 'Generalized (>=30%)' | 'Spontaneous';
    plaqueIndex: 'Mild' | 'Moderate' | 'Heavy';
    calculusIndex: 'None' | 'Supragingival' | 'Subgingival' | 'Heavy Supra & Subgingival';
    generalMobility: 'Grade 0 (Normal)' | 'Grade I' | 'Grade II' | 'Grade III';
  };
  occlusion: {
    molarRelation: "Angle's Class I" | "Angle's Class II Div 1" | "Angle's Class II Div 2" | "Angle's Class III";
    overjetMm: number;
    overbiteMm: number;
    crossbite: 'None' | 'Anterior Crossbite' | 'Posterior Unilateral' | 'Posterior Bilateral';
    openBite: boolean;
  };
  toothSpecificFindings: {
    attritionOrBruxism: boolean;
    erosionOrAbfraction: boolean;
    cariesRisk: 'Low' | 'Moderate' | 'High';
    specificNotes: string;
  };
}

export interface ClinicalEncounterAmendment {
  id: string;
  amendedAt: string;
  amendedBy: string;
  licenseNumber: string;
  reasonForAmendment: string;
  amendedText: string;
}

export type EncounterStatus =
  | 'Scheduled'
  | 'Checked in'
  | 'Waiting'
  | 'In consultation'
  | 'Treatment in progress'
  | 'Awaiting completion'
  | 'Completed'
  | 'Cancelled or no-show';

export interface AnesthesiaDetails {
  type: 'None' | 'Local Infiltration' | 'Nerve Block (IANB)' | 'Infiltration + Block' | 'Nitrous Oxide Sedation' | 'Oral Conscious Sedation' | 'General Anesthesia';
  agent: string; // e.g. "Lidocaine 2% with 1:100,000 Epinephrine", "Articaine 4% with 1:100,000 Epinephrine", "Mepivacaine 3% plain"
  carpulesOrVolume: string; // e.g. "1.8ml (1 carpule)", "3.6ml (2 carpules)"
  topicalAnesthetic?: string; // e.g. "Benzocaine 20% topical gel"
  aspirationNegative: boolean;
  complications?: string;
  sedationMonitoring?: {
    nitrousPercentage?: number;
    oxygenPercentage?: number;
    oxygenSaturationSpO2?: number;
    recoveryTimeMinutes?: number;
  };
}

export interface ConsentReference {
  consentType: string; // e.g. "General Dental Treatment & Local Anesthesia Consent", "Endodontic Therapy Informed Consent", "Surgical Extraction Consent"
  documentId?: string;
  signedBy: string;
  signedAt: string;
  verified: boolean;
  notes?: string;
}

export interface ProcedureTemplate {
  id: string;
  name: string;
  category: string;
  visitType: string;
  description: string;
  chiefComplaint: string;
  historyOfPresentIllness: string;
  examinationNotes: string;
  diagnoses: string[];
  procedures: string[];
  anesthesia: AnesthesiaDetails;
  materials: Array<{ itemId?: string; name: string; quantity: number; unit: string; shade?: string; batchLot?: string }>;
  procedureNotes: string;
  postOpInstructions: string;
  followUpRecommendations: string;
  recallMonths: number;
}

export interface LinkEncounterModulesPayload {
  treatmentPlanId?: string;
  invoiceId?: string;
  prescriptionId?: string;
  followUpAppointmentId?: string;
  consentReference?: ConsentReference;
}

export interface ClinicalEncounter {
  id: string;
  encounterNumber: string;
  patientId: string;
  patientName?: string;
  patientNumber?: string;
  appointmentId?: string;
  appointmentNumber?: string;
  dentistId: string;
  dentistName: string;
  branchId: string;
  date: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  visitType: string;
  status: EncounterStatus;
  medicalHistoryReviewed: boolean;
  medicalHistoryReviewNotes?: string;
  medicalAlertsAcknowledged?: string[];
  chiefComplaint: string;
  historyOfPresentIllness?: string;
  painAssessment?: PainAssessment;
  vitals: {
    bloodPressure?: string;
    pulse?: number;
    temperature?: number;
    respiratoryRate?: number;
    bloodGlucoseMgDl?: number;
    spO2?: number;
  };
  oralHygieneStatus?: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  extraoral?: ExtraoralExamination;
  intraoral?: IntraoralExamination;
  examinationNotes: string;
  diagnoses: string[];
  differentialDiagnoses?: string[];
  recommendedInvestigations?: string[];
  dentistAssessment?: string;
  followUpRecommendations?: string;
  recallIntervalMonths?: number;
  proceduresPerformed: string[];
  anesthesiaDetails?: AnesthesiaDetails;
  procedureNotes?: string;
  materialsUsed: Array<{
    itemId?: string;
    name: string;
    quantity: number;
    unit: string;
    shade?: string;
    batchLot?: string;
  }>;
  prescriptionsIssued: string[];
  postOpInstructions: string;
  consentReference?: ConsentReference;
  treatmentPlanId?: string;
  invoiceId?: string;
  prescriptionId?: string;
  followUpAppointmentId?: string;
  templateId?: string;
  isDraft: boolean;
  lastAutosavedAt?: string;
  isSigned: boolean;
  signedAt?: string;
  signedBy?: string;
  dentistLicenseNumber?: string;
  signatureHash?: string;
  nextFollowUpDate?: string;
  amendments?: ClinicalEncounterAmendment[];
}

export type TreatmentPlanStatus =
  | 'Draft'
  | 'Awaiting review'
  | 'Presented to patient'
  | 'Awaiting consent'
  | 'Approved'
  | 'Partially approved'
  | 'Scheduled'
  | 'In progress'
  | 'Completed'
  | 'On hold'
  | 'Cancelled'
  | 'Declined';

export type TreatmentPlanItemStatus =
  | 'Proposed'
  | 'Awaiting review'
  | 'Approved'
  | 'Declined'
  | 'Scheduled'
  | 'In progress'
  | 'Completed'
  | 'On hold'
  | 'Cancelled';

export interface TreatmentPlanItem {
  id: string;
  toothNumber?: number;
  teethInvolved?: number[];
  surfaces?: ToothSurface[] | string[];
  procedureCode: string;
  procedureName: string;
  description?: string;
  category: string;
  diagnosis?: string;
  phase: string;
  priority: 'Urgent / Immediate' | 'High' | 'Medium' | 'Elective / Optional';
  estimatedDurationMinutes?: number;
  unitPrice: number;
  quantity: number;
  discount: number;
  tax?: number;
  estimatedTotal: number;
  insuranceEstimate: number;
  patientResponsibilityEstimate: number;
  plannedAppointmentId?: string;
  plannedAppointmentDate?: string;
  status: TreatmentPlanItemStatus;
  completedDate?: string;
  completedBy?: string;
  clinicalNotes?: string;
  billingStatus?: 'Unbilled' | 'Invoiced';
  invoiceId?: string;
}

export interface TreatmentPlanPhase {
  id: string;
  phaseNumber: number;
  name: string;
  description?: string;
  estimatedDurationMinutes?: number;
  estimatedCost: number;
  status: 'Pending' | 'In Progress' | 'Completed';
}

export interface TreatmentPlanVersionSnapshot {
  version: string;
  snapshotDate: string;
  author: string;
  changeReason: string;
  status: TreatmentPlanStatus;
  totalCost: number;
  itemsCount: number;
  items: TreatmentPlanItem[];
}

export interface TreatmentPlan {
  id: string;
  planNumber: string;
  patientId: string;
  patientName?: string;
  patientNumber?: string;
  dentistId: string;
  dentistName?: string;
  relatedEncounterId?: string;
  relatedEncounterNumber?: string;
  diagnosis?: string;
  alternativeOption?: string; // e.g. "Option A: Ideal Comprehensive", "Option B: Conservative / Direct", "Option C: Minimal Intervention"
  version: string;
  versionHistory?: TreatmentPlanVersionSnapshot[];
  title: string;
  createdDate: string;
  phases?: TreatmentPlanPhase[];
  items: TreatmentPlanItem[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  totalCost: number;
  totalInsurance: number;
  totalPatientDue: number;
  status: TreatmentPlanStatus;
  patientConsentSignature?: string;
  approvedDate?: string;
  consentNotes?: string;
  declinedReason?: string;
}

export interface ApproveTreatmentPlanPayload {
  signature: string;
  acceptedItemIds?: string[];
  declinedItemIds?: string[];
  consentNotes?: string;
  declinedReason?: string;
}

export interface RecordProcedurePerformedPayload {
  datePerformed: string;
  dentistName?: string;
  toothNumber?: number;
  surfaces?: string[];
  materialsUsed?: string[];
  clinicalNotes: string;
  createBillableInvoice: boolean;
  scheduleFollowUp?: boolean;
  followUpIntervalDays?: number;
}

export interface PrescriptionItem {
  medicationName: string;
  genericName: string;
  strength?: string;
  dosageForm?: string;
  dose?: string;
  dosage?: string;
  route?: string;
  frequency: string;
  duration: string;
  quantity: string;
  refillsAllowed?: number;
  refillNotes?: string;
  instructions: string;
}

export interface PharmacyDetails {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  dispenseMethod: 'Clinic In-House Dispensary' | 'External Community Pharmacy' | 'E-Prescribe Network';
  ncpdpId?: string;
  pharmacistInCharge?: string;
}

export interface ElectronicPrescribing {
  isEPrescribed: boolean;
  transmittedAt?: string;
  transmissionStatus: 'Not Transmitted' | 'Pending' | 'Transmitted' | 'Acknowledged' | 'Failed';
  transactionReference?: string;
  destinationPharmacyNcpdp?: string;
  clinicianAuthorizationRef?: string;
}

export interface PrescriptionAmendment {
  id: string;
  amendedAt: string;
  amendedBy: string;
  licenseNumber?: string;
  reason: string;
  description: string;
  previousItemsSummary?: string;
}

export interface Prescription {
  id: string;
  prescriptionNumber: string;
  patientId: string;
  patientName: string;
  patientNumber?: string;
  patientAge?: string;
  patientGender?: string;
  patientAllergies?: string[];
  patientMedicalAlerts?: string[];
  dentistId: string;
  dentistName: string;
  licenseNumber: string;
  encounterId?: string;
  encounterNumber?: string;
  date: string;
  items: PrescriptionItem[];
  dispensedStatus: 'Pending' | 'Dispensed' | 'Partially Dispensed';
  status?: 'Draft' | 'Active' | 'Dispensed' | 'Partially Dispensed' | 'Cancelled' | 'Amended';
  specialAdvice?: string;
  refillInstructions?: string;
  pharmacyDetails?: PharmacyDetails;
  electronicPrescribing?: ElectronicPrescribing;
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  amendments?: PrescriptionAmendment[];
  interactionsAcknowledged?: string[];
  allergiesAcknowledged?: string[];
}

export interface MedicationCatalogItem {
  id: string;
  brandName: string;
  genericName: string;
  category: string;
  drugClass: string;
  strength: string;
  dosageForm: string;
  defaultDose: string;
  route: string;
  defaultFrequency: string;
  defaultDuration: string;
  defaultQuantity: string;
  defaultInstructions: string;
  allergyClasses: string[];
  contraindications: string[];
  commonInteractions: string[];
  refillable: boolean;
  isActive: boolean;
}

export interface ClinicalWarning {
  severity: 'Severe' | 'Warning' | 'Caution';
  type: 'Allergy' | 'DrugInteraction' | 'DuplicateTherapy' | 'Contraindication';
  drugName: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface SafetyCheckResult {
  hasSevereContraindication: boolean;
  warnings: ClinicalWarning[];
}

export interface InvoiceItem {
  id: string;
  description: string;
  procedureCode?: string;
  toothNumber?: number;
  toothSurfaces?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  lineTotal: number;
  totalPrice?: number; // legacy alias
}

export interface PaymentPlanInstallment {
  installmentNumber: number;
  dueDate: string;
  amount: number;
  status: 'Pending' | 'Paid';
  paidDate?: string;
  receiptNumber?: string;
}

export interface PaymentPlan {
  planId: string;
  totalInstallments: number;
  frequency: 'Weekly' | 'Bi-weekly' | 'Monthly';
  installments: PaymentPlanInstallment[];
}

export interface PaymentAllocation {
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
}

export type InvoiceStatus = 
  | 'Draft'
  | 'Finalized'
  | 'Issued'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Cancelled / Void'
  | 'Cancelled'
  | 'Refunded';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  patientNumber?: string;
  branchId: string;
  branchName?: string;
  relatedEncounterId?: string;
  relatedEncounterNumber?: string;
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  discountType?: 'Percentage' | 'Fixed';
  discountReason?: string;
  discountAuthorizedBy?: string;
  tax: number;
  taxRatePercent?: number;
  taxRuleName?: string;
  total: number;
  amountPaid: number;
  balanceDue: number;
  status: InvoiceStatus;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  isLocked?: boolean;
  paymentPlan?: PaymentPlan;
  notes?: string;
}

export type PaymentMethodType = 
  | 'Cash'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Online Payment Gateway'
  | 'Insurance Claim'
  | 'Advance Deposit Allocation'
  | 'Cheque'
  | string;

export type TransactionType = 
  | 'Payment'
  | 'Deposit'
  | 'Refund'
  | 'Credit Note'
  | 'Deposit Allocation'
  | 'Reversal';

export interface Payment {
  id: string;
  receiptNumber: string;
  invoiceId?: string;
  invoiceNumber?: string;
  patientId: string;
  patientName?: string;
  amount: number;
  paymentMethod: PaymentMethodType;
  transactionType?: TransactionType;
  date: string;
  recordedBy: string;
  referenceNumber?: string;
  idempotencyKey?: string;
  allocations?: PaymentAllocation[];
  originalPaymentId?: string;
  refundReason?: string;
  authorizedBy?: string;
  notes?: string;
}

export interface PatientBillingSummary {
  patientId: string;
  patientName: string;
  totalBilled: number;
  totalPaid: number;
  totalOutstanding: number;
  unallocatedDeposits: number;
  netBalanceDue: number;
  invoices: Invoice[];
  transactions: Payment[];
}


export type InventoryCategory =
  | 'Dental instruments'
  | 'Composite and restorative materials'
  | 'Local anesthetics'
  | 'Needles and syringes'
  | 'Gloves and masks'
  | 'Sterilization supplies'
  | 'Endodontic materials'
  | 'Implant components'
  | 'Orthodontic materials'
  | 'Crowns and prosthetic supplies'
  | 'Impression materials'
  | 'Cleaning and disinfecting products'
  | 'General clinic supplies'
  | string;

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  sku: string;
  barcode?: string;
  manufacturer?: string;
  currentStock: number;
  unit: string; // e.g. "Boxes", "Cartridges", "Tubes", "Units", "Pairs", "Packs"
  minStockLevel: number;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  supplierName: string;
  storageLocation?: string;
  branchId?: string;
  branchName?: string;
  warehouseLocation?: string;
  isActive?: boolean;
  notes?: string;
  stockStatus?: 'In Stock' | 'Low Stock' | 'Critical Low' | 'Out of Stock';
  expiryStatus?: 'Valid' | 'Expiring Soon' | 'Expired';
  valuationCost?: number;
  valuationRetail?: number;
}

export interface StockMovement {
  id: string;
  inventoryItemId: string;
  itemName: string;
  sku: string;
  batchNumber?: string;
  movementType: 'PurchaseReceived' | 'ProcedureConsumption' | 'TransferOut' | 'TransferIn' | 'Adjustment' | 'SupplierReturn' | 'WasteDisposal' | string;
  quantityDelta: number;
  balanceAfter: number;
  referenceNumber?: string;
  relatedEncounterId?: string;
  patientName?: string;
  branchId?: string;
  destinationBranchId?: string;
  reason?: string;
  operatorName?: string;
  date: string;
}

export interface StockTransferRequest {
  inventoryItemId: string;
  sourceBranchId: string;
  destinationBranchId: string;
  quantity: number;
  batchNumber?: string;
  reason?: string;
}

export interface ProcedureMaterialItem {
  inventoryItemId: string;
  itemName: string;
  sku: string;
  defaultQuantity: number;
  unit: string;
  isMandatory?: boolean;
}

export interface ProcedureMaterialConfig {
  id: string;
  procedureCode: string;
  procedureName: string;
  materials: ProcedureMaterialItem[];
  isActive: boolean;
}

export interface RecordClinicalMaterialUsagePayload {
  encounterId: string;
  encounterNumber?: string;
  patientId?: string;
  patientName?: string;
  procedureCode?: string;
  procedureName?: string;
  branchId?: string;
  materialsUsed: Array<{
    inventoryItemId: string;
    quantityUsed: number;
    batchNumber?: string;
    notes?: string;
  }>;
}

export interface PurchaseOrderItem {
  inventoryItemId: string;
  itemName: string;
  sku: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitCost: number;
  totalCost: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  supplierContact?: string;
  branchId?: string;
  orderDate: string;
  expectedDate?: string;
  status: 'Draft' | 'Submitted' | 'PartiallyReceived' | 'Received' | 'Cancelled';
  totalCost: number;
  items: PurchaseOrderItem[];
  notes?: string;
}

export interface ReceiveGoodsRequest {
  purchaseOrderId: string;
  grnNumber?: string;
  itemsReceived: Array<{
    inventoryItemId: string;
    quantityReceived: number;
    batchNumber?: string;
    expiryDate?: string;
    unitCost?: number;
  }>;
  notes?: string;
}

export interface CategoryValuation {
  category: string;
  itemsCount: number;
  totalUnits: number;
  valuationCost: number;
}

export interface InventoryValuationSummary {
  totalItemsCount: number;
  totalValuationCost: number;
  totalRetailValue: number;
  lowStockCount: number;
  criticalStockCount: number;
  expiredCount: number;
  expiringSoonCount: number;
  categoryValuations: CategoryValuation[];
}

export interface SterilizationCycle {
  id: string;
  cycleNumber: string;
  branchId: string;
  autoclaveId: string;
  cycleProgram: string;
  date: string;
  startTime: string;
  endTime: string;
  holdTimeMinutes: number;
  operatorName: string;
  operatorRole?: string;
  temperatureCelsius: number;
  pressurePsi: number;
  chamberPressureBar?: number;
  vacuumPulsesCount?: number;
  dryingTimeMinutes?: number;

  chemicalIndicatorType: string;
  chemicalIndicatorPassed: boolean;
  chemicalIndicatorLotNumber?: string;

  biologicalIndicatorType: string;
  biologicalIndicatorPassed: boolean;
  biologicalIndicatorLotNumber?: string;
  biologicalIncubationHours?: number;
  biologicalIndicatorStatus: string;

  bowieDickPassed?: boolean;
  loadDescription: string;
  cassettesProcessedCount: number;
  processedSetCodes: string[];

  releasedBy?: string;
  releaseDateTime?: string;
  status: 'In Progress' | 'Released (Passed)' | 'Quarantined (Failed)' | 'Pending Biological Verification' | 'Recalled';
  failureReason?: string;
  correctiveActionNotes?: string;
}

export interface SterilizationEquipment {
  id: string;
  equipmentCode: string;
  name: string;
  equipmentType: string;
  manufacturer: string;
  modelNumber: string;
  serialNumber: string;
  branchId: string;
  branchName?: string;
  location?: string;
  chamberCapacityLiters: number;
  status: 'Active (Operational)' | 'Maintenance Due' | 'Calibration Expired' | 'Out of Service';
  installationDate?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDueDate?: string;
  lastCalibrationDate?: string;
  nextCalibrationDueDate?: string;
  calibrationCertificateNumber?: string;
  totalCyclesRun: number;
  notes?: string;
}

export interface EquipmentMaintenanceRecord {
  id: string;
  equipmentKey: string;
  equipmentName: string;
  maintenanceType: string;
  performedBy: string;
  performedDate: string;
  nextDueDate?: string;
  status: 'Passed' | 'Failed' | 'Action Required';
  calibrationTemperatureOffset?: number;
  calibrationPressureOffset?: number;
  certificateNumber?: string;
  findings?: string;
  actionsTaken?: string;
  branchId?: string;
}

export interface InstrumentSet {
  id: string;
  setCode: string;
  name: string;
  category: string;
  packagingType: string;
  status: 'Sterilized (Ready)' | 'In Use' | 'Contaminated (Pending Cleaning)' | 'In Sterilization' | 'Quarantined';
  branchId: string;
  branchName?: string;
  storageLocation?: string;
  shelfLifeDays: number;
  lastSterilizationDate?: string;
  expirationDate?: string;
  lastSterilizationCycleNumber?: string;
  lastAutoclaveName?: string;
  releasedBy?: string;
  currentEncounterId?: string;
  currentPatientName?: string;
  totalCycleCount: number;
  containedInstruments: string[];
  notes?: string;
}

export interface InstrumentItem {
  id: string;
  instrumentCode: string;
  name: string;
  category: string;
  manufacturer?: string;
  modelOrPartNumber?: string;
  serialNumber?: string;
  currentSetKey?: string;
  currentSetName?: string;
  status: 'Available / Clean' | 'In Set' | 'In Use' | 'Contaminated' | 'Sterilizing' | 'Quarantined' | 'Retired';
  branchId: string;
  dateAcquired?: string;
  totalCycleCount: number;
  maxCycleLifespan: number;
  sharpeningCount: number;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Requires Repair' | 'Retired';
  notes?: string;
}

export interface InstrumentEncounterUsage {
  id: string;
  encounterId: string;
  encounterNumber?: string;
  patientId: string;
  patientName: string;
  dentistName: string;
  setKey: string;
  setCode: string;
  setName: string;
  sterilizationCycleNumber: string;
  autoclaveName: string;
  sterilizationDate: string;
  expirationDate?: string;
  usageDateTime: string;
  usageStatus: string;
  nurseOrAssistantName?: string;
  notes?: string;
  branchId?: string;
}

export interface SterilizationOverviewSummary {
  operationalEquipmentCount: number;
  maintenanceDueCount: number;
  totalInstrumentSetsCount: number;
  sterilizedReadySetsCount: number;
  inUseSetsCount: number;
  contaminatedPendingCleaningCount: number;
  quarantinedCount: number;
  totalInstrumentsCount: number;
  totalCyclesLoggedCount: number;
  passedCyclesCount: number;
  failedCyclesCount: number;
  pendingBiologicalVerificationCount: number;
  patientEncounterUsagesCount: number;
}

export type LabCaseWorkflowStatus =
  | 'Case created'
  | 'Design or specification confirmed'
  | 'Sent to laboratory'
  | 'Received by laboratory'
  | 'In production'
  | 'Quality review'
  | 'Ready for delivery'
  | 'Received at clinic'
  | 'Fitted or delivered to patient'
  | 'Remake or adjustment requested'
  | 'Closed';

export type LabCaseDueUrgency = 'Overdue' | 'Due Today' | 'Due in 48 Hours' | 'On Track' | 'Completed';

export interface DentalLabCase {
  id: string;
  caseNumber: string;
  patientId: string;
  patientName: string;
  dentistId: string;
  dentistName: string;
  laboratoryName: string;
  laboratoryProviderId?: string;
  applianceType: string;
  material?: string;
  toothNumbers: number[];
  shade: string;
  treatmentPlanId?: string;
  treatmentPlanTitle?: string;
  impressionOrScanDate?: string;
  dispatchDate?: string;
  sentDate: string;
  expectedDate: string;
  expectedCompletionDate?: string;
  actualCompletionDate?: string;
  cost: number;
  patientCharge?: number;
  labPaymentStatus?: 'Pending' | 'Invoiced' | 'Paid';
  status: LabCaseWorkflowStatus;
  remakeReason?: string;
  remakeCount?: number;
  qualityReviewPassed?: boolean;
  qualityReviewNotes?: string;
  qualityReviewBy?: string;
  notes?: string;
  attachments?: string[];
  branchId?: string;
  dueUrgency?: LabCaseDueUrgency;
  daysRemaining?: number;
}

export interface LabProvider {
  id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  specialties?: string;
  averageTurnaroundDays: number;
  rating: number;
  isActive: boolean;
  activeCasesCount?: number;
}

export interface LabCaseCommunication {
  id: string;
  labCaseId: string;
  senderType: 'Clinic' | 'Laboratory';
  senderName: string;
  message: string;
  attachmentUrl?: string;
  timestamp: string;
  isRead: boolean;
}

export interface LabCaseStatusHistory {
  id: string;
  labCaseId: string;
  previousStatus?: string;
  newStatus: string;
  changedBy: string;
  timestamp: string;
  notes?: string;
}

export interface LabCaseOverviewSummary {
  totalCasesCount: number;
  activeCasesCount: number;
  inProductionCount: number;
  readyForDeliveryCount: number;
  receivedAtClinicCount: number;
  overdueCasesCount: number;
  dueTodayCount: number;
  remakesCount: number;
  totalLabExpenses: number;
  totalPatientBillings: number;
  outstandingLabInvoices: number;
}

export type ReferralPriority = 'Routine' | 'Urgent' | 'Emergency' | 'Two-Week Wait';
export type ReferralType = 'Internal' | 'External';
export type ReferralStatus =
  | 'Draft'
  | 'Submitted'
  | 'Acknowledged'
  | 'Appointment Scheduled'
  | 'Consultation Completed'
  | 'Report Received'
  | 'Treatment Completed'
  | 'Declined'
  | 'Closed';

export interface DentalReferral {
  id: string;
  referralNumber: string;
  referralType: ReferralType;
  patientId: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  referringDentistId?: string;
  referringDentistName: string;
  receivingSpecialistName: string;
  receivingSpecialistSpecialty: string;
  receivingProviderFacility?: string;
  receivingProviderPhone?: string;
  receivingProviderEmail?: string;
  receivingProviderAddress?: string;
  reasonForReferral: string;
  relevantDiagnosis: string;
  toothDetails?: string;
  toothNumbers: number[];
  priority: ReferralPriority;
  referralDate: string;
  requestedService: string;
  supportingDocuments?: string[];
  status: ReferralStatus;
  appointmentDate?: string;
  appointmentOutcome?: string;
  specialistReport?: string;
  followUpRecommendations?: string;
  referralLetterHtml?: string;
  branchId?: string;
  isOutstanding?: boolean;
  daysOutstanding?: number;
}

export interface ReferralCommunication {
  id: string;
  referralId: string;
  senderType: 'Referring Clinic' | 'Receiving Specialist' | 'Patient';
  senderName: string;
  messageType: 'Letter Dispatched' | 'Acknowledgement' | 'Appointment Booked' | 'Interim Update' | 'Final Specialist Report' | 'General Note';
  message: string;
  attachmentUrl?: string;
  timestamp: string;
}

export interface SpecialistDirectoryEntry {
  id: string;
  name: string;
  specialty: string;
  type: ReferralType;
  facilityName?: string;
  phone?: string;
  email?: string;
  address?: string;
  preferredReferralMethod: string;
  isActive: boolean;
  activeReferralsCount?: number;
}

export interface ReferralOverviewSummary {
  totalReferralsCount: number;
  outstandingReferralsCount: number;
  urgentReferralsCount: number;
  awaitingReportCount: number;
  completedReferralsCount: number;
  internalReferralsCount: number;
  externalReferralsCount: number;
}

export type ClinicalDocumentCategory = 
  | 'Dental X-Ray'
  | 'Panoramic Radiograph'
  | 'Periapical Image'
  | 'Bitewing Image'
  | 'CBCT Scan'
  | 'Intraoral Photograph'
  | 'Before-and-After'
  | 'Laboratory Report'
  | 'Referral Letter'
  | 'Consent Form'
  | 'Medical Report'
  | 'External Document';

export interface DocumentAnnotation {
  id: string;
  type: 'arrow' | 'circle' | 'rect' | 'ruler' | 'text' | 'caries' | 'fracture';
  x: number;
  y: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  label?: string;
  measurementMm?: number;
  color: string;
  createdAt: string;
  createdBy: string;
}

export interface DocumentVersion {
  version: number;
  fileName: string;
  storagePath?: string;
  fileSize: number;
  uploadedAt: string;
  uploadedBy: string;
  changeNotes: string;
  downloadToken?: string;
}

export interface DicomMetadata {
  modality: 'DX' | 'IO' | 'CT' | 'PX' | 'XC' | string;
  studyInstanceUid?: string;
  seriesInstanceUid?: string;
  sopClassUid?: string;
  patientOrientation?: string;
  windowCenter?: number;
  windowWidth?: number;
  sliceThickness?: number;
  pixelSpacing?: string;
  rows?: number;
  columns?: number;
  kvp?: number;
  exposureMas?: number;
}

export interface ClinicalDocument {
  id: string;
  patientId: string;
  patientName?: string;
  title: string;
  category: ClinicalDocumentCategory | string;
  modality: string;
  date: string;
  captureDate?: string;
  url: string;
  downloadUrl?: string;
  toothNumber?: number;
  toothNumbers?: number[];
  encounterId?: string;
  encounterNumber?: string;
  procedureId?: string;
  treatmentPlanId?: string;
  fileName?: string;
  originalFileName?: string;
  fileType?: string;
  fileSize?: number;
  thumbnailUrl?: string;
  uploaderName?: string;
  uploaderRole?: string;
  notes?: string;
  annotations?: DocumentAnnotation[];
  versions?: DocumentVersion[];
  dicomMetadata?: DicomMetadata;
  isMalwareScanned?: boolean;
  malwareScanResult?: string;
  downloadToken?: string;
  downloadTokenExpiry?: string;
}


export type RecallType =
  | 'Routine Checkup'
  | 'Post-Operative Follow-Up'
  | 'Treatment Follow-Up'
  | 'Periodontal Maintenance'
  | 'Orthodontic Adjustment'
  | 'Implant Follow-Up'
  | 'Missed Appointment Recovery'
  | 'Overdue Treatment Alert'
  | '6-Month Cleaning'
  | 'Perio Maintenance'
  | 'Post-Extraction Review'
  | 'Orthodontic Check';

export type RecallStatus =
  | 'Scheduled'
  | 'Due Soon'
  | 'Overdue'
  | 'Contacted'
  | 'Booked'
  | 'Completed'
  | 'Dismissed'
  | 'Pending';

export interface RecallRecord {
  id: string;
  recallNumber?: string;
  patientId: string;
  patientName: string;
  phone: string;
  patientEmail?: string;
  recallType: RecallType;
  intervalDescription?: string;
  intervalDays?: number;
  dueDate: string;
  status: RecallStatus;
  lastVisitDate: string;
  dentistId?: string;
  dentistName?: string;
  branchId?: string;
  relatedEncounterId?: string;
  relatedTreatmentPlanId?: string;
  relatedAppointmentId?: string;
  clinicalNotes?: string;
  clinicalRiskLevel?: 'Routine Risk' | 'Moderate Risk' | 'High Risk' | 'Post-Surgical Essential';
  isEssentialCare?: boolean;
  contactCount?: number;
  lastContactDate?: string;
  bookedAppointmentDate?: string;
  patientOptOutBlocked?: boolean;
  daysUntilDue?: number;
  isOverdue?: boolean;
  patientConsentStatus?: string;
  patientPreferredChannel?: string;
}

export interface RecallCommunicationLog {
  id: string;
  recallId: string;
  patientId: string;
  patientName: string;
  channel: 'SMS' | 'WhatsApp' | 'Email' | 'Phone Call' | 'In-Clinic';
  sentAt: string;
  message: string;
  templateId?: string;
  templateName?: string;
  deliveryStatus: 'Sent' | 'Delivered' | 'Failed' | 'Blocked by Opt-Out' | 'Responded';
  isOptOutBlocked: boolean;
  patientResponse?: string;
  staffName: string;
}

export interface RecallTemplate {
  id: string;
  name: string;
  recallType: string;
  defaultChannel: 'SMS' | 'WhatsApp' | 'Email';
  subject: string;
  bodyTemplate: string;
  isEssential: boolean;
  isActive: boolean;
}

export interface RecallOverviewSummary {
  totalRecallsCount: number;
  dueSoonCount: number;
  overdueCount: number;
  postOpFollowUpsCount: number;
  missedAppointmentRecoveriesCount: number;
  overdueTreatmentsCount: number;
  periodontalRecallsCount: number;
  orthodonticRecallsCount: number;
  completedCount: number;
  optedOutBlockedCount: number;
}

export interface AutomatedRecallScanResult {
  scannedRecallsCount: number;
  remindersDispatchedCount: number;
  blockedOptOutCount: number;
  newMissedApptRecallsCreated: number;
  newOverdueTreatmentRecallsCreated: number;
  executionLog: string[];
}

export type PatientRecall = RecallRecord;

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  branchId?: string;
}

// ==========================================
// Insurance & Claims Management Types
// ==========================================

export type InsuranceSubmissionMode = 'EDI_837D' | 'DIRECT_API' | 'CLEARINGHOUSE_PORTAL' | 'PAPER_ADA';

export interface InsuranceProvider {
  id: string;
  name: string;
  payerId: string;
  contactPhone: string;
  contactEmail: string;
  claimsMailingAddress: string;
  claimsPortalUrl: string;
  submissionMode: InsuranceSubmissionMode;
  integrationConfigJson?: string;
  isActive: boolean;
  notes?: string;
  activePlansCount?: number;
  enrolledPatientsCount?: number;
}

export interface ProcedureCoverageRule {
  category: string;
  coveragePercent: number;
  deductibleApplies: boolean;
  requiresPreauthorization?: boolean;
  frequencyLimit?: string;
  waitingPeriodMonths?: string;
}

export interface InsurancePlan {
  id: string;
  insuranceProviderId: string;
  providerName: string;
  planName: string;
  planType: 'PPO' | 'HMO' | 'EPO' | 'Fee-For-Service' | 'Government' | string;
  groupNumber: string;
  sponsorOrEmployer: string;
  effectiveStartDate: string;
  effectiveEndDate: string;
  annualMaximum: number;
  lifetimeMaximum: number;
  individualDeductible: number;
  familyDeductible: number;
  preventativeDeductibleWaived: boolean;
  coveragePercentages?: Record<string, number>;
  procedureRules?: ProcedureCoverageRule[];
  isActive: boolean;
  notes?: string;
}

export interface PatientInsurancePolicy {
  id: string;
  patientId: string;
  patientName: string;
  patientNumber?: string;
  insuranceProviderId: string;
  providerName: string;
  insurancePlanId: string;
  planName: string;
  policyNumber: string;
  memberId: string;
  groupNumber?: string;
  relationshipToSubscriber: 'Self' | 'Spouse' | 'Child' | 'Dependent' | 'Other' | string;
  subscriberName: string;
  subscriberDob?: string;
  subscriberNationalId?: string;
  policyStartDate: string;
  policyEndDate: string;
  coveragePriority: 'Primary' | 'Secondary' | 'Tertiary';
  individualDeductible: number;
  deductibleMet: number;
  remainingDeductible?: number;
  annualMaximum: number;
  annualBenefitUsed: number;
  remainingAnnualBenefit?: number;
  verificationStatus: 'Verified' | 'Pending Verification' | 'Requires Re-verification' | 'Expired' | 'Terminated' | string;
  verifiedDate?: string;
  verifiedBy?: string;
  verificationNotes?: string;
  cardFrontPhotoUrl?: string;
  cardBackPhotoUrl?: string;
  isActive: boolean;
}

export interface PreauthorizationItem {
  lineId: string;
  procedureCode: string;
  procedureName: string;
  toothNumber?: number;
  toothSurfaces?: string;
  billedFee: number;
  estimatedCoveragePercent: number;
  estimatedInsuranceAmount: number;
  estimatedPatientPortion: number;
  approvedAmount?: number;
  rejectedAmount?: number;
  status: 'Pending' | 'Approved' | 'Partially Approved' | 'Denied';
  rejectionReason?: string;
}

export interface PreauthorizationRequest {
  id: string;
  preauthNumber: string;
  patientId: string;
  patientName: string;
  dentistId: string;
  dentistName: string;
  patientPolicyId: string;
  insuranceProviderId: string;
  providerName: string;
  planName: string;
  relatedTreatmentPlanId?: string;
  relatedEncounterId?: string;
  submissionDate: string;
  submissionMode: InsuranceSubmissionMode;
  trackingReference?: string;
  clinicalNarrative: string;
  medicalNecessityNotes?: string;
  proposedItems: PreauthorizationItem[];
  totalProposedFee: number;
  totalEstimatedInsurance: number;
  totalApprovedAmount: number;
  totalPatientResponsibility: number;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Partially Approved' | 'Denied' | 'Expired' | string;
  payerAuthCode?: string;
  validUntilDate?: string;
  attachments?: ClaimAttachment[];
  decisionNotes?: string;
  responseReceivedDate?: string;
}

export interface ClaimServiceLine {
  lineId: string;
  procedureCode: string;
  procedureName: string;
  toothNumber?: number;
  toothSurfaces?: string;
  billedFee: number;
  allowedAmount: number;
  deductibleApplied: number;
  coPayAmount: number;
  approvedAmount: number;
  rejectedAmount: number;
  patientResponsibility: number;
  rejectionReasonCode?: string;
  rejectionReasonDescription?: string;
  status: 'Pending' | 'Approved' | 'Partially Approved' | 'Rejected';
}

export interface ClaimAttachment {
  fileId: string;
  title: string;
  imageType: string;
  url: string;
  captureDate?: string;
  attachmentControlNumber?: string;
  fileSizeBytes?: number;
}

export interface ResubmissionRecord {
  iteration: number;
  submittedAt: string;
  submittedBy: string;
  submissionMode: InsuranceSubmissionMode;
  traceId?: string;
  priorStatus: string;
  changesSummary: string;
  payerResponseNotes?: string;
}

export interface DentalClaim {
  id: string;
  claimNumber: string;
  patientId: string;
  patientName: string;
  patientPolicyId: string;
  insuranceProviderId: string;
  providerName: string;
  planName: string;
  payerId: string;
  claimType: 'Primary' | 'Secondary' | 'Preauthorization Follow-up' | string;
  dentistId: string;
  dentistName: string;
  branchId: string;
  relatedEncounterId?: string;
  relatedInvoiceId?: string;
  relatedPreauthId?: string;
  dateOfService: string;
  serviceLines: ClaimServiceLine[];
  totalBilledAmount: number;
  
  // Strict separation: ESTIMATE vs CONFIRMED COVERAGE vs ACTUAL REMITTANCE
  estimatedInsuranceCoverage: number;
  allowedAmount: number;
  deductibleApplied: number;
  approvedAmount: number;
  rejectedAmount: number;
  patientResponsibility: number;
  paymentReceivedAmount: number;
  
  status: 'Draft' | 'Validated' | 'Submitted' | 'Acknowledged' | 'Under Review' | 'Approved' | 'Partially Approved' | 'Rejected' | 'Denied' | 'Appealed' | 'Reconciled' | string;
  submissionMode: InsuranceSubmissionMode;
  submissionDate?: string;
  clearinghouseTraceId?: string;
  payerClaimControlNumber?: string;
  attachments?: ClaimAttachment[];
  rejectionReason?: string;
  rejectionReasonCodes?: string[];
  resubmissionCount: number;
  resubmissionHistory?: ResubmissionRecord[];
  paymentReconciliationStatus: 'Unreconciled' | 'Reconciled' | 'Discrepancy / Overpayment' | 'Underpayment' | string;
  payerPaymentReference?: string;
  paymentReconciledDate?: string;
  paymentReconciledBy?: string;
  notes?: string;
}

export interface InsuranceEstimateLineResult {
  procedureCode: string;
  procedureName: string;
  fee: number;
  coveragePercent: number;
  estimatedInsurance: number;
  estimatedPatientPortion: number;
  deductibleApplied: boolean;
  deductibleAmount: number;
  requiresPreauthorization: boolean;
  benefitCategory: string;
  ruleNotes?: string;
}

export interface InsuranceEstimateResult {
  patientId: string;
  patientName: string;
  providerName: string;
  planName: string;
  totalBilledFee: number;
  totalEstimatedInsurance: number;
  totalEstimatedPatientPortion: number;
  estimatedDeductibleUsed: number;
  remainingAnnualMaximum: number;
  preauthRecommended: boolean;
  lineEstimates: InsuranceEstimateLineResult[];
  disclaimer: string;
}

export interface InsuranceOverviewSummary {
  activeProvidersCount: number;
  activePlansCount: number;
  enrolledPoliciesCount: number;
  pendingPreauthsCount: number;
  totalClaimsCount: number;
  pendingClaimsCount: number;
  approvedClaimsCount: number;
  rejectedClaimsCount: number;
  totalClaimedAmount: number;
  totalEstimatedInsurance: number;
  totalApprovedInsurance: number;
  totalPaymentReceived: number;
  totalOutstandingUnreconciled: number;
}

// Staff, Dentist, and Clinic Management Types
export interface DentistProfile {
  id: string;
  userId: string;
  employeeId: string;
  title: string;
  fullName: string;
  email: string;
  phone: string;
  qualifications: string;
  educationDetailsJson?: string;
  licenseNumber: string;
  licenseAuthority: string;
  licenseExpiryDate?: string;
  licenseStatus: 'Active' | 'Expired' | 'PendingVerification';
  specialization: string;
  subSpecialtiesJson?: string;
  bio?: string;
  avatarUrl?: string;
  primaryBranchId: string;
  primaryBranchName?: string;
  assignedBranchesJson?: string;
  workingDaysJson?: string;
  workingHoursJson?: string;
  breakStartTime: string;
  breakEndTime: string;
  defaultAppointmentDurationMinutes: number;
  treatmentPermissionsJson?: string;
  consultationFee: number;
  followUpFee: number;
  emergencyFee: number;
  commissionType: 'Percentage' | 'Fixed' | 'Tiered' | 'None';
  commissionRate: number;
  commissionRulesJson?: string;
  availabilityStatus: 'Available' | 'In Surgery' | 'In Consultation' | 'On Leave' | 'Off-Duty' | 'Inactive';
  emergencyContactJson?: string;
  isActive: boolean;
  completedTreatmentsCount?: number;
  monthlyRevenueGenerated?: number;
}

export interface StaffProfile {
  id: string;
  userId: string;
  employeeNumber: string;
  fullName: string;
  gender: 'Male' | 'Female' | 'Other' | 'Unspecified';
  dateOfBirth?: string;
  nationalId?: string;
  email: string;
  phone: string;
  address?: string;
  department: string;
  designation: string;
  role: UserRole;
  employmentType: 'Full-Time' | 'Part-Time' | 'Locum' | 'Contract' | 'Intern';
  hireDate: string;
  terminationDate?: string;
  primaryBranchId: string;
  primaryBranchName?: string;
  assignedBranchesJson?: string;
  reportingManagerId?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  baseSalary: number;
  hourlyRate: number;
  bankName?: string;
  bankAccountNumber?: string;
  status: 'Active' | 'On Leave' | 'Suspended' | 'Resigned' | 'Terminated';
  accountAccessStatus: 'Active' | 'Suspended' | 'Locked';
  pendingLeavesCount?: number;
  todayAttendanceStatus?: string;
}

export interface StaffWorkSchedule {
  id: string;
  staffId: string;
  staffName: string;
  role: string;
  department: string;
  branchId: string;
  dayOfWeek: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  isWorkingDay: boolean;
  effectiveFrom?: string;
  effectiveTo?: string;
  notes?: string;
}

export interface StaffLeave {
  id: string;
  leaveNumber: string;
  staffId: string;
  staffName: string;
  role: string;
  department: string;
  branchId: string;
  leaveType: 'Annual' | 'Sick' | 'Casual' | 'Maternity' | 'Clinical Conference' | 'Unpaid';
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  coveringStaffId?: string;
  coveringStaffName?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  approvedByUserId?: string;
  approvedByName?: string;
  decisionNotes?: string;
  appliedDate: string;
  decisionDate?: string;
}

export interface StaffAttendance {
  id: string;
  staffId: string;
  staffName: string;
  role: string;
  department: string;
  branchId: string;
  date: string;
  clockInTime?: string;
  clockOutTime?: string;
  totalHoursWorked: number;
  overtimeHours: number;
  breakMinutes: number;
  status: 'Present' | 'Late' | 'Half-Day' | 'Early Departure' | 'Absent' | 'On Leave';
  verificationMethod: string;
  notes?: string;
}

export interface StaffPayroll {
  id: string;
  payrollNumber: string;
  staffId: string;
  staffName: string;
  role: string;
  department: string;
  branchId: string;
  payPeriodMonth: number;
  payPeriodYear: number;
  startDate: string;
  endDate: string;
  baseSalary: number;
  allowances: number;
  commissionAmount: number;
  overtimePay: number;
  grossSalary: number;
  taxDeductions: number;
  otherDeductions: number;
  netSalary: number;
  paymentStatus: 'Draft' | 'Approved' | 'Paid';
  paymentMethod: string;
  bankName?: string;
  bankAccountNumber?: string;
  paymentDate?: string;
  approvedBy?: string;
  payslipNotes?: string;
  itemsBreakdownJson?: string;
}

export interface StaffDocument {
  id: string;
  staffId: string;
  staffName: string;
  documentType: string;
  title: string;
  fileName: string;
  fileUrl: string;
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
  expiryDate?: string;
  isConfidential: boolean;
}

export interface StaffPerformanceReport {
  staffId: string;
  staffName: string;
  role: string;
  department: string;
  totalAppointments: number;
  completedTreatments: number;
  totalRevenueGenerated: number;
  punctualityRatePercentage: number;
  totalHoursLoggedThisMonth: number;
  leavesTakenThisYear: number;
  patientSatisfactionRating: number;
}

export interface StaffOverviewSummary {
  totalDentistsCount: number;
  activeDentistsCount: number;
  totalStaffCount: number;
  activeStaffCount: number;
  presentTodayCount: number;
  onLeaveTodayCount: number;
  pendingLeavesCount: number;
  totalMonthlyPayroll: number;
  unpaidPayrollCount: number;
  expiringLicensesCount: number;
}

// Multi-Branch and Multi-Tenant Operations
export interface BranchPricingRule {
  id: string;
  tenantId: string;
  branchId: string;
  branchName: string;
  procedureCode: string;
  procedureName: string;
  category: string;
  basePrice: number;
  overridePrice: number;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  notes?: string;
}

export interface StockTransferItem {
  itemId: string;
  itemName: string;
  sku: string;
  batchNumber?: string;
  expiryDate?: string;
  quantity: number;
  unit: string;
  costPrice: number;
}

export interface StockTransfer {
  id: string;
  tenantId: string;
  transferNumber: string;
  sourceBranchId: string;
  sourceBranchName: string;
  destinationBranchId: string;
  destinationBranchName: string;
  requestDate: string;
  dispatchDate?: string;
  receivedDate?: string;
  status: 'Draft' | 'Requested' | 'Approved' | 'Dispatched' | 'Received' | 'Cancelled' | 'Rejected';
  requestedBy: string;
  approvedBy?: string;
  dispatchedBy?: string;
  receivedBy?: string;
  itemsJson: string;
  items: StockTransferItem[];
  totalValue: number;
  trackingNumber?: string;
  notes?: string;
}

export interface CrossBranchAccessLog {
  id: string;
  tenantId: string;
  patientId: string;
  patientName: string;
  homeBranchId: string;
  accessingBranchId: string;
  accessingBranchName: string;
  accessedByUserId: string;
  accessedByUserName: string;
  accessedByUserRole: string;
  accessReason: string;
  accessTimestamp: string;
  clinicalModulesViewed: string;
}

export interface BranchPerformanceItem {
  branchId: string;
  branchName: string;
  code: string;
  status: string;
  managerName: string;
  chairsCount: number;
  dentistsCount: number;
  staffCount: number;
  activePatientsCount: number;
  appointmentsCount: number;
  completedEncountersCount: number;
  totalBilledRevenue: number;
  totalCollectedRevenue: number;
  totalOutstandingDebt: number;
  collectionRatePercentage: number;
  chairUtilizationPercentage: number;
  inventoryStockValue: number;
  lowStockAlertsCount: number;
  activeTransfersCount: number;
}

export interface ConsolidatedBranchPerformance {
  branches: BranchPerformanceItem[];
  totalActiveBranches: number;
  totalDentalChairs: number;
  totalDentists: number;
  totalStaffMembers: number;
  aggregateRevenueBilled: number;
  aggregateRevenueCollected: number;
  aggregateOutstandingBalance: number;
  overallCollectionRatePercentage: number;
  overallChairUtilizationRate: number;
  topPerformingBranchName: string;
  topBranchRevenue: number;
  totalSystemAppointments: number;
  totalCrossBranchAccessesLogged: number;
}

// ==========================================
// Reports & Business Analytics Interfaces
// ==========================================

export interface ReportFilter {
  startDate?: string;
  endDate?: string;
  branchId?: string;
  dentistId?: string;
  category?: string;
  status?: string;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

export interface ReportExportRequest {
  reportType: 'Patients' | 'Appointments' | 'Clinical' | 'Financial' | 'Inventory';
  format: 'CSV' | 'Excel' | 'PDF';
  filter?: ReportFilter;
  operatorName?: string;
  operatorRole?: string;
}

export interface ExportResult {
  fileName: string;
  contentType: string;
  fileContentBase64: string;
  recordsCount: number;
  exportedAt: string;
}

export interface CategoryCount {
  category: string;
  count: number;
  percentage: number;
  amount: number;
}

export interface DateCountPoint {
  date: string;
  count: number;
}

export interface PatientDemographics {
  ageGroups: CategoryCount[];
  genderBreakdown: CategoryCount[];
  cityDistribution: CategoryCount[];
}

export interface PatientRetention {
  firstTimePatients: number;
  returningPatients: number;
  retentionRatePercentage: number;
}

export interface PatientReportRow {
  patientNumber: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  gender: string;
  phone: string;
  city: string;
  registrationDate: string;
  referralSource: string;
  status: string;
  totalVisits: number;
  outstandingBalance: number;
}

export interface PatientAnalyticsReport {
  totalPatients: number;
  newRegistrationsCount: number;
  activePatientsCount: number;
  inactivePatientsCount: number;
  registrationsTrend: DateCountPoint[];
  demographics: PatientDemographics;
  retention: PatientRetention;
  referralSources: CategoryCount[];
  patients: PatientReportRow[];
}

export interface AppointmentScheduleItem {
  id: string;
  appointmentNumber: string;
  patientName: string;
  patientPhone: string;
  dentistName: string;
  branchName: string;
  chairName: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  type: string;
  status: string;
  priority: string;
  procedure: string;
}

export interface DentistUtilizationItem {
  dentistId: string;
  dentistName: string;
  specialization: string;
  totalAppointments: number;
  completedAppointments: number;
  bookedHours: number;
  availableHours: number;
  totalScheduledHours: number;
  completedHours: number;
  utilizationPercentage: number;
}

export interface ChairUtilizationItem {
  chairId: string;
  chairName: string;
  branchName: string;
  roomNumber: string;
  totalAppointments: number;
  occupiedHours: number;
  capacityHours: number;
  totalOccupiedHours: number;
  utilizationPercentage: number;
}

export interface AppointmentAnalyticsReport {
  totalAppointments: number;
  completedCount: number;
  completedRatePercentage: number;
  cancelledCount: number;
  cancellationRatePercentage: number;
  noShowCount: number;
  noShowRatePercentage: number;
  inChairCount: number;
  scheduledCount: number;
  averageWaitingTimeMinutes: number;
  dailySchedule: AppointmentScheduleItem[];
  cancellationReasons: CategoryCount[];
  dentistUtilization: DentistUtilizationItem[];
  chairUtilization: ChairUtilizationItem[];
}

export interface ProcedureBreakdown {
  code: string;
  name: string;
  category: string;
  count: number;
  totalBilledAmount: number;
}

export interface TreatmentPlanStatusSummary {
  status: string;
  count: number;
  totalValue: number;
  patientDue: number;
}

export interface OutstandingTreatmentPlanItem {
  planId: string;
  planNumber: string;
  patientName: string;
  dentistName: string;
  status: string;
  totalCost: number;
  totalPatientDue: number;
  createdDate: string;
  ageInDays: number;
}

export interface FollowUpCompletionSummary {
  totalRecallsScheduled: number;
  completedAppointmentsCount: number;
  pendingRecallsCount: number;
  completionRatePercentage: number;
}

export interface ReferralOutcomeSummary {
  totalReferrals: number;
  completedReferrals: number;
  pendingReferrals: number;
  specialistReportsReceived: number;
  resolutionRatePercentage: number;
}

export interface ClinicalAnalyticsReport {
  totalProceduresPerformed: number;
  totalCompletedEncounters: number;
  totalTreatmentPlansCount: number;
  totalTreatmentValuePipeline: number;
  proceduresPerformed: ProcedureBreakdown[];
  treatmentPlansByStatus: TreatmentPlanStatusSummary[];
  outstandingTreatmentPlans: OutstandingTreatmentPlanItem[];
  procedureCategories: CategoryCount[];
  followUpCompletion: FollowUpCompletionSummary;
  referralOutcomes: ReferralOutcomeSummary;
}

export interface DailyRevenuePoint {
  date: string;
  invoicedAmount: number;
  collectedAmount: number;
  refundsAmount: number;
  netRevenue: number;
}

export interface DentistRevenueItem {
  dentistId: string;
  dentistName: string;
  encountersCount: number;
  totalInvoiced: number;
  totalCollected: number;
  estimatedCommission: number;
}

export interface BranchRevenueItem {
  branchId: string;
  branchName: string;
  totalInvoiced: number;
  totalCollected: number;
  outstandingReceivables: number;
  collectionRatePercentage: number;
}

export interface ProcedureRevenueItem {
  code: string;
  name: string;
  category: string;
  volumeCount: number;
  totalRevenue: number;
}

export interface PaymentMethodBreakdown {
  paymentMethod: string;
  totalAmount: number;
  transactionsCount: number;
  percentage: number;
}

export interface OutstandingAgingSummary {
  current0To30: number;
  aging31To60: number;
  aging61To90: number;
  aging90Plus: number;
  totalOutstanding: number;
}

export interface RefundTransactionItem {
  receiptNumber: string;
  invoiceNumber: string;
  patientName: string;
  amount: number;
  date: string;
  refundReason: string;
  authorizedBy: string;
}

export interface DiscountReportItem {
  invoiceNumber: string;
  patientName: string;
  invoiceTotal: number;
  discountAmount: number;
  discountType: string;
  discountReason: string;
  authorizedBy: string;
  date: string;
}

export interface CashierClosingSummary {
  date: string;
  cashierName: string;
  branchName: string;
  cashCollected: number;
  cardCollected: number;
  bankTransferCollected: number;
  insuranceCollected: number;
  totalCollected: number;
  refundsIssued: number;
  netCashInDrawer: number;
  status: string;
}

export interface FinancialAnalyticsReport {
  totalInvoicedRevenue: number;
  totalCollectedPayments: number;
  totalRefunds: number;
  totalDiscountsGranted: number;
  netCashFlow: number;
  totalOutstandingReceivables: number;
  totalInsuranceReceivables: number;
  revenueByDate: DailyRevenuePoint[];
  revenueByDentist: DentistRevenueItem[];
  revenueByBranch: BranchRevenueItem[];
  revenueByProcedure: ProcedureRevenueItem[];
  paymentMethods: PaymentMethodBreakdown[];
  outstandingAging: OutstandingAgingSummary;
  refundsAndCreditNotes: RefundTransactionItem[];
  discountsSummary: DiscountReportItem[];
  cashierClosingSummaries: CashierClosingSummary[];
}

export interface InventoryStockReportItem {
  sku: string;
  name: string;
  category: string;
  branchName: string;
  currentStock: number;
  unit: string;
  minStockLevel: number;
  costPrice: number;
  valuation: number;
  status: string;
}

export interface StockMovementLedgerItem {
  date: string;
  itemName: string;
  sku: string;
  movementType: string;
  quantityDelta: number;
  balanceAfter: number;
  branchName: string;
  reason: string;
  operatorName: string;
}

export interface ExpiringProductItem {
  sku: string;
  name: string;
  batchNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  currentStock: number;
  branchName: string;
  valueAtRisk: number;
}

export interface PurchaseHistoryItem {
  orderNumber: string;
  supplierName: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
}

export interface MaterialConsumptionItem {
  itemName: string;
  sku: string;
  category: string;
  totalQuantityUsed: number;
  encountersCount: number;
  totalCost: number;
}

export interface SupplierPerformanceItem {
  supplierName: string;
  totalOrders: number;
  completedOrders: number;
  onTimeDeliveryRatePercentage: number;
  totalSpend: number;
}

export interface InventoryCategoryBreakdown {
  category: string;
  itemsCount: number;
  totalValuation: number;
  percentageOfTotal: number;
}

export interface InventoryAnalyticsReport {
  totalStockItemsCount: number;
  totalInventoryValuation: number;
  lowStockItemsCount: number;
  expiringWithin60DaysCount: number;
  expiredItemsCount: number;
  currentStockList: InventoryStockReportItem[];
  stockMovementLedger: StockMovementLedgerItem[];
  lowStockProducts: InventoryStockReportItem[];
  expiringProducts: ExpiringProductItem[];
  expiredStock: ExpiringProductItem[];
  purchaseHistory: PurchaseHistoryItem[];
  materialConsumption: MaterialConsumptionItem[];
  supplierPerformance: SupplierPerformanceItem[];
  categoryValuation: InventoryCategoryBreakdown[];
}

// ==========================================
// Notifications & Communication Center Types
// ==========================================

export type NotificationChannel = 'InApp' | 'Email' | 'SMS' | 'WhatsApp';
export type NotificationPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type NotificationStatus = 'Pending' | 'Processing' | 'Sent' | 'Delivered' | 'Failed' | 'PartiallyFailed';
export type DeliveryLogStatus = 'Queued' | 'Sending' | 'Delivered' | 'Failed' | 'Retrying';

export interface NotificationDeliveryLog {
  id: string;
  notificationMessageKey: string;
  event: string;
  channel: NotificationChannel;
  recipient: string;
  provider: string;
  status: DeliveryLogStatus;
  attemptCount: number;
  maxRetries: number;
  nextRetryUtc?: string;
  sentAtUtc?: string;
  deliveredAtUtc?: string;
  errorMessage?: string;
  providerMessageId?: string;
  responsePayload?: string;
  isSanitized: boolean;
  createdAt: string;
}

export interface NotificationMessage {
  id: string;
  event: string;
  title: string;
  message: string;
  secureDetailsJson?: string;
  patientId?: string;
  patientName?: string;
  recipientUserId?: string;
  recipientUserName?: string;
  recipientPhone?: string;
  recipientEmail?: string;
  targetRole?: string;
  branchId?: string;
  branchName?: string;
  channels: NotificationChannel[];
  priority: NotificationPriority;
  status: NotificationStatus;
  isRead: boolean;
  readAtUtc?: string;
  deliveredAtUtc?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  isSanitized: boolean;
  createdBy: string;
  createdAtUtc: string;
  deliveryLogs?: NotificationDeliveryLog[];
}

export interface NotificationTemplate {
  id: string;
  event: string;
  channel: string;
  name: string;
  subjectTemplate: string;
  bodyTemplate: string;
  sanitizedBodyTemplate: string;
  containsSensitiveDataWarning: boolean;
  isActive: boolean;
  lastUpdatedBy: string;
  lastUpdatedAt: string;
}

export interface UserNotificationPreference {
  id: string;
  userId: string;
  userType: 'Staff' | 'Patient';
  name: string;
  email?: string;
  phone?: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  doNotDisturbEnabled: boolean;
  doNotDisturbStart?: string;
  doNotDisturbEnd?: string;
  eventSettings: Record<string, boolean>;
  optOutPromotional: boolean;
  consentRecordedDate?: string;
  lastUpdatedAt: string;
}

export interface NotificationProviderStatus {
  channel: string;
  providerName: string;
  status: 'Operational' | 'Degraded' | 'Offline';
  latencyMs: number;
  totalSentToday: number;
  successRate: number;
  lastHeartbeat: string;
}

export interface NotificationOverviewStats {
  totalDispatched: number;
  unreadInAppCount: number;
  deliverySuccessRatePercent: number;
  pendingRetryCount: number;
  dispatchedToday: number;
  channelBreakdown: Record<string, number>;
  eventBreakdown: Record<string, number>;
  providerStatus: NotificationProviderStatus[];
}

export interface NotificationEventDefinition {
  eventKey: string;
  displayName: string;
  category: 'Appointments' | 'Clinical' | 'Inventory' | 'Billing' | 'Operations';
  defaultTargetRole: string;
  supportedChannels: string[];
  containsPhiRisk: boolean;
  description: string;
}

export interface DispatchNotificationRequest {
  event: string;
  title?: string;
  customMessage?: string;
  patientId?: string;
  recipientUserId?: string;
  targetRole?: string;
  branchId?: string;
  channels?: NotificationChannel[];
  priority?: NotificationPriority;
  relatedEntityType?: string;
  relatedEntityId?: string;
  parameters?: Record<string, string>;
  clinicalDetails?: string;
}

export interface RetryDeliveryResult {
  logId: string;
  success: boolean;
  status: string;
  message: string;
  attemptCount: number;
  nextRetryUtc?: string;
}

// ==========================================
// Consent, Compliance & Clinical Safety Types
// ==========================================

export type ConsentCategory =
  | 'GeneralTreatment'
  | 'SpecificProcedures'
  | 'AnesthesiaOrSedation'
  | 'Photography'
  | 'DataProcessing'
  | 'ExternalReferrals'
  | 'ElectronicCommunications'
  | 'GuardianConsentForMinors';

export type ConsentStatus = 'Granted' | 'Withdrawn' | 'Expired' | 'Superseded';
export type RetentionStatus = 'ActiveRetention' | 'ArchivalScheduled' | 'PermanentHold' | 'LegalHold';
export type SignerType = 'Patient' | 'Guardian' | 'AuthorizedRepresentative';
export type SignatureType = 'DigitalCanvas' | 'TypedVerification' | 'CryptographicHash';

export interface ConsentFormTemplate {
  id: string;
  category: ConsentCategory;
  title: string;
  formCode: string;
  version: string;
  language: string;
  summary: string;
  contentHtml: string;
  riskDisclosures: string;
  alternativeTreatments?: string;
  statutoryNotice: string;
  requiresGuardianForMinors: boolean;
  defaultRetentionYears: number;
  isMandatory: boolean;
  isActive: boolean;
  effectiveDate: string;
  createdBy: string;
}

export interface PatientConsentRecord {
  id: string;
  tenantId: string;
  branchId: string;
  patientId: string;
  patientName: string;
  templateId: string;
  formVersion: string;
  category: ConsentCategory;
  title: string;
  specificProcedureName?: string;
  toothOrSite?: string;
  scope: string;
  status: ConsentStatus;
  grantedDateTime: string;
  expiryDateTime?: string;
  retentionUntilDateTime: string;
  retentionStatus: RetentionStatus;
  legalHold: boolean;
  legalHoldReason?: string;

  // Signatory
  isMinor: boolean;
  patientAgeAtConsent: number;
  signerType: SignerType;
  signerName: string;
  guardianName?: string;
  guardianRelationship?: string;
  guardianIdNumber?: string;
  guardianPhone?: string;

  // Signatures
  signatureData?: string;
  signatureType: SignatureType;
  signerIpAddress?: string;
  signerDeviceInfo?: string;
  confirmedUnderstanding: boolean;
  copyProvidedToPatient: boolean;

  // Witness
  witnessStaffName: string;
  witnessStaffRole: string;
  witnessStaffLicense?: string;
  clinicalNotes?: string;

  // Withdrawal
  withdrawalDateTime?: string;
  withdrawalReason?: string;
  withdrawnBy?: string;
  withdrawalAcknowledgedByStaff?: string;
  withdrawalClinicalImpactNotes?: string;

  // Compliance Notices
  jurisdictionLegalNotice: string;
  complianceDisclaimer: string;
}

export interface ConsentAuditEntry {
  id: string;
  consentRecordId: string;
  patientId: string;
  action: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  ipAddress?: string;
  details: string;
}

export interface CreateConsentRecordPayload {
  branchId?: string;
  patientId: string;
  patientName: string;
  templateId: string;
  category: ConsentCategory;
  title?: string;
  specificProcedureName?: string;
  toothOrSite?: string;
  scope?: string;
  isMinor: boolean;
  patientAgeAtConsent: number;
  signerType: SignerType;
  signerName: string;
  guardianName?: string;
  guardianRelationship?: string;
  guardianIdNumber?: string;
  guardianPhone?: string;
  signatureData?: string;
  signatureType?: SignatureType;
  signerIpAddress?: string;
  signerDeviceInfo?: string;
  confirmedUnderstanding?: boolean;
  copyProvidedToPatient?: boolean;
  witnessStaffName?: string;
  witnessStaffRole?: string;
  witnessStaffLicense?: string;
  clinicalNotes?: string;
  retentionYearsOverride?: number;
}

export interface WithdrawConsentPayload {
  withdrawalReason: string;
  withdrawnBy?: string;
  acknowledgedByStaff?: string;
  clinicalImpactNotes?: string;
}

export interface LegalHoldPayload {
  enable: boolean;
  reason: string;
}

export interface ComplianceStandardItem {
  standardCode: string;
  title: string;
  jurisdiction: string;
  authority: string;
  status: string;
  requirementsSummary: string;
  implementedSafeguards: string[];
  legalCitation: string;
}

export interface RetentionScheduleItem {
  recordType: string;
  targetCohort: string;
  minimumYears: number;
  ruleDescription: string;
  legalBasis: string;
  activeRecordsCount: number;
  legalHoldCount: number;
}

export interface ConsentComplianceOverview {
  totalConsentRecords: number;
  activeGrantedConsents: number;
  withdrawnConsents: number;
  minorGuardianConsents: number;
  underLegalHold: number;
  templatesCount: number;
  categoryBreakdown: Record<string, number>;
  standards: ComplianceStandardItem[];
  retentionSchedules: RetentionScheduleItem[];
  mandatoryDisclaimer: string;
}

// ==========================================
// Settings & Configuration Module Types
// ==========================================

export interface ClinicSettings {
  clinicName: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  registrationInformation: string;
  taxRegistrationNumber: string;
  timezone: string;
  currency: string;
  currencySymbol: string;
  dateFormat: string;
  timeFormat: string;
  patientPrefix: string;
  patientNextNumber: number;
  invoicePrefix: string;
  invoiceNextNumber: number;
  receiptPrefix: string;
  receiptNextNumber: number;
}

export interface DentalChartSettings {
  showMixedDentition: boolean;
  defaultChartMode: 'Adult' | 'Pediatric' | 'Mixed' | string;
  highlightPeriodontalPocketsAboveMm: number;
  showRootCanalFillingShading: boolean;
  colorBleedingOnProbing: string;
}

export interface ProcedureCatalogItem {
  code: string;
  name: string;
  category: string;
  defaultFee: number;
  durationMinutes: number;
  isCommon: boolean;
  isActive: boolean;
}

export interface DiagnosisCatalogItem {
  code: string;
  name: string;
  category: string;
  description: string;
  riskLevel: 'Low' | 'Medium' | 'High' | string;
}

export interface ClinicalTemplateItem {
  id: string;
  title: string;
  category: string;
  contentText: string;
}

export interface MedicalHistoryQuestion {
  id: string;
  questionText: string;
  category: string;
  requiresDetails: boolean;
  alertSeverity: 'Low' | 'Medium' | 'High' | 'Critical' | string;
  isActive: boolean;
}

export interface PrescriptionTemplateItem {
  id: string;
  title: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface RecallIntervalItem {
  name: string;
  intervalMonths: number;
  description: string;
  isDefault: boolean;
}

export interface ClinicalConfiguration {
  toothNumberingSystem: 'FDI' | 'Universal' | 'Palmer' | string;
  dentalChartSettings: DentalChartSettings;
  treatmentCategories: string[];
  procedureCatalog: ProcedureCatalogItem[];
  diagnosisCatalog: DiagnosisCatalogItem[];
  clinicalTemplates: ClinicalTemplateItem[];
  medicalHistoryQuestions: MedicalHistoryQuestion[];
  prescriptionTemplates: PrescriptionTemplateItem[];
  recallIntervals: RecallIntervalItem[];
}

export interface PriceListItem {
  id: string;
  name: string;
  code: string;
  markupPercent: number;
  isDefault: boolean;
  effectiveDate: string;
}

export interface DiscountRule {
  id: string;
  name: string;
  type: 'Percentage' | 'Fixed' | string;
  value: number;
  maxCashierDiscountPercent: number;
  requiresApprovalAbove: number;
}

export interface TaxRule {
  id: string;
  name: string;
  code: string;
  ratePercent: number;
  isInclusive: boolean;
  isActive: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  code: string;
  name: string;
  isEnabled: boolean;
  surchargePercent: number;
  requiresReference: boolean;
}

export interface RefundApprovalRules {
  autoApproveBelowAmount: number;
  requireManagerApprovalAbove: number;
  requireDualSignoffForCash: boolean;
  maxRefundWindowDays: number;
}

export interface InvoiceTemplate {
  headerLogoUrl: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  branchName: string;
  swiftCode: string;
  termsAndConditions: string;
  defaultPaymentDueDays: number;
}

export interface InsuranceProviderConfig {
  id: string;
  name: string;
  code: string;
  payerId: string;
  contactPhone: string;
  portalUrl: string;
  isPayerApiEnabled: boolean;
}

export interface PaymentGatewayConfig {
  id: string;
  name: string;
  provider: string;
  isEnabled: boolean;
  isSandbox: boolean;
  merchantId: string;
  maskedApiKey: string;
}

export interface FinancialConfiguration {
  priceLists: PriceListItem[];
  discounts: DiscountRule[];
  taxes: TaxRule[];
  paymentMethods: PaymentMethodConfig[];
  refundApprovalRules: RefundApprovalRules;
  invoiceTemplate: InvoiceTemplate;
  insuranceProviders: InsuranceProviderConfig[];
  paymentGateways: PaymentGatewayConfig[];
}

export interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  senderName: string;
  senderEmail: string;
  useTls: boolean;
  isConfigured: boolean;
}

export interface SmsConfig {
  provider: string;
  senderId: string;
  maskedApiToken: string;
  isConfigured: boolean;
}

export interface WhatsAppConfig {
  provider: string;
  phoneNumberId: string;
  businessAccountId: string;
  isConfigured: boolean;
}

export interface FileStorageConfig {
  provider: string;
  maxUploadMb: number;
  allowedExtensions: string[];
  storageBasePath: string;
}

export interface AuditRetentionConfig {
  retentionYears: number;
  tamperEvidentChecksumsEnabled: boolean;
  autoArchivalSchedule: string;
}

export interface BackupConfig {
  autoBackupEnabled: boolean;
  backupScheduleCron: string;
  retentionDays: number;
  lastBackupDate: string;
  backupDestination: string;
}

export interface IntegrationCredentialItem {
  serviceName: string;
  maskedKey: string;
  lastRotatedDate: string;
  status: string;
}

export interface SystemConfiguration {
  emailConfiguration: EmailConfig;
  smsConfiguration: SmsConfig;
  whatsAppConfiguration: WhatsAppConfig;
  fileStorage: FileStorageConfig;
  auditRetention: AuditRetentionConfig;
  backupConfiguration: BackupConfig;
  integrationCredentials: IntegrationCredentialItem[];
  featureFlags: Record<string, boolean>;
}

export interface RolePermissionsMatrix {
  roles: string[];
  modules: string[];
  matrix: Record<string, string[]>;
}

export interface ClinicMasterSettings {
  clinic: ClinicSettings;
  clinical: ClinicalConfiguration;
  financial: FinancialConfiguration;
  system: SystemConfiguration;
  rolePermissions: RolePermissionsMatrix;
  branches: Branch[];
  lastUpdatedBy: string;
  lastUpdatedAt: string;
}

export interface UpdateClinicSettingsPayload {
  clinic?: Partial<ClinicSettings>;
  clinical?: Partial<ClinicalConfiguration>;
  financial?: Partial<FinancialConfiguration>;
  system?: Partial<SystemConfiguration>;
  rolePermissions?: Partial<RolePermissionsMatrix>;
}

export interface TriggerBackupResult {
  success: boolean;
  backupId: string;
  filePath: string;
  sizeBytes: number;
  createdAt: string;
  message: string;
}

export interface EntityAuditItem {
  requestedEntity: string;
  physicalTableName: string;
  isImplemented: boolean;
  rowCount: number;
  architectureLayer: string;
  category: string;
}

export interface SchemaAuditReport {
  totalRequestedEntities: number;
  totalImplementedTables: number;
  compliancePercentage: number;
  databaseEngine: string;
  databaseName: string;
  auditTimestamp: string;
  entities: EntityAuditItem[];
}

// Enterprise Audit Trail & Record Integrity
export interface AuditFilter {
  startDate?: string;
  endDate?: string;
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  branchId?: string;
  tenantId?: string;
  patientId?: string;
  correlationId?: string;
  isSensitiveOverrideOnly?: boolean;
  isAccessTrackingOnly?: boolean;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogEntry {
  id: number;
  key: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  branchId?: string;
  tenantId: string;
  correlationId: string;
  changeSummaryJson?: string;
  overrideReason?: string;
  isSensitiveOverride: boolean;
  isAccessTracking: boolean;
  accessJustification?: string;
  patientId?: string;
  patientName?: string;
  ipAddress?: string;
  userAgent?: string;
  recordChecksum: string;
  isValidSeal: boolean;
}

export interface CreateAuditLogRequest {
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  branchId?: string;
  patientId?: string;
  patientName?: string;
  changeSummaryJson?: string;
  overrideReason?: string;
  isSensitiveOverride?: boolean;
  isAccessTracking?: boolean;
  accessJustification?: string;
  correlationId?: string;
}

export interface TrackSensitiveAccessRequest {
  entityType: string;
  entityId: string;
  patientId: string;
  patientName?: string;
  branchId?: string;
  accessReason: string;
  correlationId?: string;
}

export interface AmendClinicalNoteRequest {
  encounterId: string;
  noteId?: string;
  patientId: string;
  amendedContent: string;
  amendmentReason: string;
  supervisedBy?: string;
}

export interface ClinicalNoteAmendment {
  key: string;
  noteId: string;
  encounterId: string;
  patientId: string;
  patientName: string;
  amendingDoctorId: string;
  amendingDoctorName: string;
  amendingDoctorRole: string;
  amendmentTimestamp: string;
  originalNoteContent: string;
  amendedNoteContent: string;
  amendmentReason: string;
  supervisedBy?: string;
  correlationId: string;
  recordChecksum: string;
  createdDateTime: string;
}

export interface ReversePaymentRequest {
  paymentId: string;
  reason: string;
  reversalMethod: string;
  authorizedBy: string;
}

export interface PaymentReversal {
  key: string;
  reversalNumber: string;
  originalPaymentId: string;
  originalReceiptNumber: string;
  invoiceId?: string;
  patientId: string;
  patientName: string;
  branchId: string;
  amount: number;
  reason: string;
  reversalMethod: string;
  authorizedBy: string;
  reversedBy: string;
  reversedAt: string;
  correlationId: string;
  recordChecksum: string;
}

export interface VoidInvoiceRequest {
  invoiceId: string;
  voidReason: string;
  authorizedBy: string;
  generateCreditNote: boolean;
}

export interface InvoiceVoidRecord {
  key: string;
  invoiceId: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  branchId: string;
  originalTotal: number;
  voidReason: string;
  authorizedBy: string;
  voidedBy: string;
  voidedAt: string;
  creditNoteNumber?: string;
  correlationId: string;
  recordChecksum: string;
}

export interface IntegrityCheckResult {
  totalLogsScanned: number;
  validLogsCount: number;
  tamperedLogsCount: number;
  totalAmendmentsScanned: number;
  totalReversalsScanned: number;
  totalVoidsScanned: number;
  isLedgerIntact: boolean;
  checkPerformedAt: string;
  summaryMessage: string;
  violations: string[];
}

export interface AuditPagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Optional Controlled AI Integration Layer
export interface AiProviderConfig {
  key: string;
  provider: 'Disabled' | 'InternalHeuristic' | 'OpenAI' | 'AzureOpenAI' | 'AnthropicClaude' | 'GoogleGemini' | 'OllamaLocal' | string;
  isEnabled: boolean;
  apiEndpoint?: string;
  modelName: string;
  maskedApiKey?: string;
  maxTokens: number;
  temperature: number;
  requireClinicianSignoff: boolean;
  anonymizeHealthData: boolean;
  verifyPatientConsent: boolean;
  allowExternalApiCalls: boolean;
  allowedFeatures: string[];
  lastHealthCheckStatus: string;
  lastHealthCheckAt?: string;
}

export interface UpdateAiConfigPayload {
  provider?: string;
  isEnabled?: boolean;
  apiEndpoint?: string;
  modelName?: string;
  apiKey?: string;
  maxTokens?: number;
  temperature?: number;
  requireClinicianSignoff?: boolean;
  anonymizeHealthData?: boolean;
  verifyPatientConsent?: boolean;
  allowExternalApiCalls?: boolean;
  allowedFeatures?: string[];
}

export interface AiDraftResult {
  featureKey: string;
  draftText: string;
  structuredContent?: any;
  isDraft: boolean;
  requiresClinicianReview: boolean;
  warningDisclaimer: string;
  provider: string;
  model: string;
  piiTokensMaskedCount: number;
  patientConsentVerified: boolean;
  auditRecordId: string;
  executionDurationMs: number;
  groundedSources: string[];
  missingAlerts?: string[];
}

export interface SummarizeVisitsPayload {
  patientId: string;
  maxEncountersCount?: number;
  focusArea?: string;
}

export interface DraftClinicalNotePayload {
  encounterId?: string;
  chiefComplaint?: string;
  proceduresPerformed?: string;
  dentistObservations?: string;
  toothSurfaces?: string;
}

export interface SummarizeDentalReportPayload {
  reportTitle: string;
  reportText: string;
  reportType?: string;
  patientId?: string;
}

export interface GeneratePatientFriendlyExplanationPayload {
  treatmentTitle: string;
  clinicalTerminology: string;
  alternativeOptions?: string;
  estimatedVisits?: number;
}

export interface DetectMissingClinicalInfoPayload {
  procedureNotes: string;
  visitType?: string;
  diagnoses?: string[];
  encounterId?: string;
}

export interface GenerateAdminReportInsightPayload {
  reportType?: string;
  timeframe?: string;
  rawMetricsSummaryJson?: string;
}

export interface DraftRecallMessagePayload {
  patientId: string;
  recallType?: string;
  preferredChannel?: 'SMS' | 'WhatsApp' | 'Email' | string;
  dueDays?: number;
}

export interface SearchApprovedDocumentationPayload {
  query: string;
  category?: string;
  topK?: number;
}

export interface ClinicDocumentationArticle {
  key: string;
  title: string;
  category: string;
  content: string;
  keywords?: string;
  version: string;
  isApproved: boolean;
  approvedBy: string;
  approvedAt: string;
}

export interface ApplyAiDraftPayload {
  auditRecordId: string;
  targetEntity: 'ClinicalEncounter' | 'TreatmentPlan' | 'Prescription' | 'PatientRecall' | string;
  targetEntityId: string;
  finalClinicianContent: string;
  action: 'ApprovedAndApplied' | 'ModifiedAndApplied' | 'Rejected';
  clinicianNotes?: string;
}

export interface AiAuditRecord {
  id: number;
  key: string;
  userId: string;
  userName: string;
  userRole: string;
  patientId?: string;
  patientName?: string;
  featureKey: string;
  provider: string;
  model: string;
  promptSanitized?: string;
  aiOutputDraft: string;
  isDraft: boolean;
  clinicianReviewed: boolean;
  clinicianAction: string;
  appliedAt?: string;
  appliedBy?: string;
  targetEntityId?: string;
  deidentificationApplied: boolean;
  piiTokensMaskedCount: number;
  patientConsentVerified: boolean;
  tokensPrompt: number;
  tokensCompletion: number;
  executionDurationMs: number;
  status: string;
  errorMessage?: string;
  recordChecksum: string;
  createdDateTime: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface SystemPerformanceMetrics {
  timestampUtc: string;
  uptimeSeconds: number;
  workingSetMemoryMb: number;
  gcAllocatedMemoryMb: number;
  availableWorkerThreads: number;
  availableIoThreads: number;
  cache: {
    hits: number;
    misses: number;
    activeKeysCount: number;
    hitRatioPercent: number;
    lastClearedAt: string;
  };
  backgroundJobs: {
    pendingJobsCount: number;
    totalEnqueued: number;
    totalCompleted: number;
    totalFailed: number;
    totalDuplicatesPrevented: number;
  };
  database: {
    provider: string;
    status: string;
    responseTimeMs: number;
    indexedTablesCount: number;
  };
  telemetry: {
    totalRequests: number;
    slowRequestsCount: number;
    totalErrors: number;
    averageLatencyMs: number;
  };
}

export interface BackupRestorationTestResult {
  success: boolean;
  backupId: string;
  testedBy: string;
  testedAtUtc: string;
  archiveIntegrityStatus: string;
  schemaValidationStatus: string;
  verifiedTablesCount: number;
  verifiedRecordsCount: number;
  encryptionVerification: string;
  verificationDurationMs: number;
  summaryMessage: string;
  checksPassed: string[];
}



