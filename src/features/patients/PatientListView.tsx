import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Phone,
  Droplet,
  Upload,
  X,
  Edit3,
  Download,
  Printer,
  QrCode,
  GitMerge,
  ChevronLeft,
  ChevronRight,
  Eye,
  Save,
} from 'lucide-react';
import { Branch, Patient, User } from '../../types/dental';
import { PatientRegistrationFormPrintModal } from './PatientRegistrationFormPrintModal';
import { CatalogKind, CatalogPanel, CATALOGS, PatientEntryValues, PatientFormTabs, PatientListKey, PatientListPanel, PatientRecordForm, applyCatalog, patientListNext, readPhoto } from './PatientRecordForm';
import { PatientIdCardModal } from './PatientIdCardModal';
import { PatientMergeModal } from './PatientMergeModal';
import { PatientBriefPopup } from './PatientBriefPopup';
import { getErrorMessage } from '../../lib/errors';

const glassFace = 'relative cursor-pointer overflow-hidden rounded-md border border-white/80 font-semibold text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(15,23,42,0.16)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/70 before:to-transparent hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40';
const glassBar = `${glassFace} inline-flex h-8 items-center justify-center gap-1.5 px-3 text-xs`;
const glassIcon = `${glassFace} inline-flex h-8 w-8 items-center justify-center`;
const glassOn = 'bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]';
const glassIdle = 'bg-gradient-to-b from-white via-[#e7f8ef] to-[#8fd4ae]';
const filterSelect = 'h-8 rounded-md border border-[#8fd4ae] bg-gradient-to-b from-white via-[#f7fff9] to-[#d4f5e4] px-2 text-xs font-semibold text-[#053824] outline-none';

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=file]):not([type=checkbox])]:mt-0.5 [&_input:not([type=file]):not([type=checkbox])]:h-8 [&_input:not([type=file]):not([type=checkbox])]:w-full [&_input:not([type=file]):not([type=checkbox])]:rounded-md [&_input:not([type=file]):not([type=checkbox])]:border [&_input:not([type=file]):not([type=checkbox])]:border-slate-300 [&_input:not([type=file]):not([type=checkbox])]:bg-white [&_input:not([type=file]):not([type=checkbox])]:px-2.5 [&_input:not([type=file]):not([type=checkbox])]:text-xs [&_input:not([type=file]):not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2.5 [&_select]:text-xs [&_select]:font-normal [&_label]:text-[13px] [&_label]:font-medium [&_label]:text-slate-600';
type CellTip = { kind: 'demographics' | 'contact' | 'clinical'; top?: number; bottom?: number; left: number; patient: Patient };

function openCellTip(cell: HTMLElement, kind: CellTip['kind'], patient: Patient): CellTip {
  const rect = cell.getBoundingClientRect();
  const width = 248;
  let left = rect.left;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  left = Math.max(8, left);
  const flip = rect.bottom + 8 > window.innerHeight - 190;
  return flip
    ? { kind, patient, left, bottom: window.innerHeight - rect.top + 6 }
    : { kind, patient, left, top: rect.bottom + 6 };
}

function ageParts(dob: string): { years: number; months: number; days: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [by, bm, bd] = dob.split('-').map(Number);
  const today = new Date();
  let years = today.getFullYear() - by;
  let months = today.getMonth() + 1 - bm;
  let days = today.getDate() - bd;
  if (days < 0) {
    months -= 1;
    days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null;
  return { years, months, days };
}

function TipFact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <p className={wide ? 'col-span-2' : ''}>
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </p>
  );
}

function PatientCellTip({ tip }: { tip: CellTip }) {
  const patient = tip.patient;
  const age = ageParts(patient.dateOfBirth);
  const ageText = age ? `${age.years}y ${age.months}m ${age.days}d` : `${patient.age} yrs`;
  const allergies = patient.allergies || [];
  const alerts = patient.medicalAlerts || [];
  const kin = patient.emergencyContact;
  const address = [patient.address, patient.city, patient.district, patient.addressCountry, patient.postalCode].filter(Boolean).join(', ');
  const clinical = tip.kind === 'clinical';
  const contact = tip.kind === 'contact';
  const title = clinical ? 'Blood & allergies' : contact ? 'Contact' : 'Demographics';
  const bar = clinical
    ? 'bg-gradient-to-r from-[#fecdd3] via-[#fda4af] to-[#fb7185]'
    : contact
      ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]'
      : 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]';
  return (
    <div
      className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md"
      style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}
    >
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold ${clinical ? 'text-rose-950' : 'text-[#053824]'} ${bar}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{title}</span>
      </div>
      {contact ? (
        <div className="space-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Phone" value={patient.phone || '—'} wide />
          <TipFact label="Email" value={patient.email || '—'} wide />
          <TipFact label="Address" value={address || '—'} wide />
          <div className="rounded-md border border-[#8fd4ae] bg-[#edf7f2] px-2 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#05825D]">Emergency</p>
            <p className="font-semibold text-slate-800">{kin?.name || '—'}</p>
            {kin?.name && <p className="text-[10px] text-slate-500">{kin.relationship || 'Contact'}{kin.phone ? ` · ${kin.phone}` : ''}</p>}
          </div>
        </div>
      ) : clinical ? (
        <div className="space-y-1.5 px-3 py-2">
          <p className="flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wide text-slate-400">Blood group</span>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200">{patient.bloodGroup || '—'}</span>
          </p>
          {allergies.length === 0 ? (
            <p className="rounded-md border border-[#8fd4ae] bg-[#edf7f2] px-2 py-1.5 text-[11px] font-semibold text-[#053824]">No known drug allergies</p>
          ) : allergies.map(item => (
            <div key={item} className="rounded-md border border-rose-100 bg-rose-50/70 px-2 py-1 text-[11px] font-semibold text-rose-900">{item}</div>
          ))}
          {alerts.map(item => (
            <div key={item} className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900">{item}</div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Gender" value={patient.gender || '—'} />
          <TipFact label="Age" value={ageText} />
          <TipFact label="Date of birth" value={patient.dateOfBirth || '—'} />
          <TipFact label="Marital status" value={patient.maritalStatus || '—'} />
          <TipFact label="NIC / Passport" value={patient.nationalId || '—'} />
          <TipFact label="Language" value={patient.preferredLanguage || '—'} />
          <TipFact label="Occupation" value={patient.occupation || '—'} wide />
        </div>
      )}
    </div>
  );
}

const PATIENT_TABS = [
  ['details', 'Patient details'],
  ['clinical', 'Allergies & Diagnoses'],
] as const;
type PatientTab = (typeof PATIENT_TABS)[number][0];

interface PatientListViewProps {
  patients: Patient[];
  branches: Branch[];
  dentists: User[];
  activeBranchId: string;
  currentUser?: User;
  onSelectPatient: (patientId: string) => void;
  onRegisterPatient: (
    patientData: Omit<Patient, 'id' | 'patientNumber' | 'registrationDate' | 'balanceDue' | 'status'>
  ) => Promise<void>;
  onUpdatePatient?: (id: string, updates: Partial<Patient>) => Promise<void>;
  onDeletePatient?: (id: string) => Promise<void>;
  onMergePatients?: (
    primaryId: string,
    secondaryId: string,
    overrides: Partial<Patient>,
    reason: string
  ) => Promise<void>;
  onNavigateToChart: (patientId: string) => void;
  onNavigateToBooking: (patientId: string) => void;
  /** When set, the directory stays hidden and only this patient's record opens. */
  recordOnlyPatientId?: string | null;
  onRecordOnlyClose?: () => void;
}

export const PatientListView: React.FC<PatientListViewProps> = ({
  patients,
  branches,
  dentists,
  activeBranchId: _activeBranchId,
  currentUser = {
    id: 'u-admin',
    name: 'Dr. Rohan Wickramasinghe',
    email: 'rohan.w@dentflow.clinic',
    role: 'Clinic Owner',
    branchId: 'b-central',
    phone: '+94 77 123 4567',
  },
  onSelectPatient,
  onRegisterPatient,
  onUpdatePatient,
  onDeletePatient,
  onMergePatients,
  onNavigateToChart,
  onNavigateToBooking,
  recordOnlyPatientId,
  onRecordOnlyClose,
}) => {
  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive' | 'Archived'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Active Modals State
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [patientTab, setPatientTab] = useState<PatientTab>('details');
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);
  const [printingFormPatient, setPrintingFormPatient] = useState<Patient | null>(null);
  const [printingIdCardPatient, setPrintingIdCardPatient] = useState<Patient | null>(null);
  const [mergingPair, setMergingPair] = useState<{ p1: Patient; p2: Patient } | null>(null);
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false);
  const [hoveredPhoto, setHoveredPhoto] = useState<{ patient: Patient; x: number; y: number } | null>(null);
  const [cellTip, setCellTip] = useState<CellTip | null>(null);
  const [briefPatient, setBriefPatient] = useState<Patient | null>(null);

  useEffect(() => {
    if (!cellTip) return;
    const close = () => setCellTip(null);
    window.addEventListener('scroll', close, true);
    return () => window.removeEventListener('scroll', close, true);
  }, [cellTip]);

  // Registration Form State
  const [regPhotoUrl, setRegPhotoUrl] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regMiddleName, setRegMiddleName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regPreferredName, setRegPreferredName] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regGender, setRegGender] = useState<Patient['gender']>('Male');
  const [regNationality, setRegNationality] = useState('Sri Lankan');
  const [regNationalId, setRegNationalId] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSecondaryPhone, setRegSecondaryPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCity, setRegCity] = useState('Colombo');
  const [regDistrict, setRegDistrict] = useState('Western');
  const [regPostalCode, setRegPostalCode] = useState('00200');
  const [regEmergencyName, setRegEmergencyName] = useState('');
  const [regEmergencyRelationship, setRegEmergencyRelationship] = useState('Spouse');
  const [regEmergencyPhone, setRegEmergencyPhone] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [regGuardianName, setRegGuardianName] = useState('');
  const [regGuardianRelationship, setRegGuardianRelationship] = useState('Parent / Guardian');
  const [regGuardianPhone, setRegGuardianPhone] = useState('');
  const [regGuardianId, setRegGuardianId] = useState('');
  const [regPreferredLanguage, setRegPreferredLanguage] = useState<Patient['preferredLanguage']>('English');
  const [regReferralSource, setRegReferralSource] = useState<Patient['referralSource']>('Walk-in');
  const [regPreferredBranchId, setRegPreferredBranchId] = useState(branches[0]?.id || 'b-central');
  const [regAssignedDentistId, setRegAssignedDentistId] = useState(dentists[0]?.id || 'u-admin');
  const [regCategory, setRegCategory] = useState<Patient['patientCategory']>('Regular');
  const [regInsuranceProvider, setRegInsuranceProvider] = useState('');
  const [regInsurancePolicyNumber, setRegInsurancePolicyNumber] = useState('');
  const [regBloodGroup, setRegBloodGroup] = useState('O+');
  const [regMaritalStatus, setRegMaritalStatus] = useState('Single');
  const [regOccupation, setRegOccupation] = useState('');
  const [regPhotoName, setRegPhotoName] = useState('');
  const [regAllergyItems, setRegAllergyItems] = useState<string[]>([]);
  const [regDiagnosisItems, setRegDiagnosisItems] = useState<string[]>([]);
  const [regMedicationItems, setRegMedicationItems] = useState<string[]>([]);
  const [regCatalog, setRegCatalog] = useState<CatalogKind | null>(null);
  const [regList, setRegList] = useState<PatientListKey | null>(null);
  const [regMedicalAlerts, setRegMedicalAlerts] = useState('');
  const [regConsentGdpr, setRegConsentGdpr] = useState(true);
  const [regConsentTreatment, setRegConsentTreatment] = useState(true);
  const [regPreferredChannel, setRegPreferredChannel] = useState<'SMS' | 'WhatsApp' | 'Email' | 'Phone Call'>('WhatsApp');
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Edit Patient State
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editMiddleName, setEditMiddleName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPreferredName, setEditPreferredName] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editGender, setEditGender] = useState<Patient['gender']>('Male');
  const [editNationality, setEditNationality] = useState('');
  const [editNationalId, setEditNationalId] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSecondaryPhone, setEditSecondaryPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState('O+');
  const [editMaritalStatus, setEditMaritalStatus] = useState('Single');
  const [editOccupation, setEditOccupation] = useState('');
  const [editPhotoName, setEditPhotoName] = useState('');
  const [editAllergyItems, setEditAllergyItems] = useState<string[]>([]);
  const [editDiagnosisItems, setEditDiagnosisItems] = useState<string[]>([]);
  const [editMedicationItems, setEditMedicationItems] = useState<string[]>([]);
  const [editCatalog, setEditCatalog] = useState<CatalogKind | null>(null);
  const [editList, setEditList] = useState<PatientListKey | null>(null);
  const [editConditions, setEditConditions] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editDentistId, setEditDentistId] = useState('');
  const [editCategory, setEditCategory] = useState<Patient['patientCategory']>('Regular');
  const [editInsurance, setEditInsurance] = useState('');
  const [editPolicyNumber, setEditPolicyNumber] = useState('');
  const [editStatus, setEditStatus] = useState<Patient['status']>('Active');
  const [editEmergencyName, setEditEmergencyName] = useState('');
  const [editEmergencyRelationship, setEditEmergencyRelationship] = useState('');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [recordViewOnly, setRecordViewOnly] = useState(false);
  const [recordDirty, setRecordDirty] = useState(false);

  // CSV Import State
  const [csvText, setCsvText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Calculate live age from DOB string
  const calculateAge = (dob: string): number => {
    if (!dob) return 0;
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return 0;
    const diff = Date.now() - birthDate.getTime();
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  // Duplicate detection algorithm
  const duplicatePairs = useMemo(() => {
    const pairs: { p1: Patient; p2: Patient; reason: string }[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < patients.length; i++) {
      for (let j = i + 1; j < patients.length; j++) {
        const p1 = patients[i];
        const p2 = patients[j];
        if (p1.status === 'Archived' || p2.status === 'Archived') continue;

        const key = [p1.id, p2.id].sort().join('_');
        if (seen.has(key)) continue;

        const cleanPhone1 = p1.phone.replace(/\D/g, '');
        const cleanPhone2 = p2.phone.replace(/\D/g, '');

        if (cleanPhone1 && cleanPhone2 && cleanPhone1 === cleanPhone2) {
          pairs.push({ p1, p2, reason: `Matching phone number: ${p1.phone}` });
          seen.add(key);
        } else if (p1.email && p2.email && p1.email.toLowerCase() === p2.email.toLowerCase()) {
          pairs.push({ p1, p2, reason: `Matching email address: ${p1.email}` });
          seen.add(key);
        } else if (p1.nationalId && p2.nationalId && p1.nationalId.trim().toUpperCase() === p2.nationalId.trim().toUpperCase()) {
          pairs.push({ p1, p2, reason: `Matching NIC / Passport ID: ${p1.nationalId}` });
          seen.add(key);
        } else if (
          p1.lastName.toLowerCase() === p2.lastName.toLowerCase() &&
          p1.firstName.toLowerCase() === p2.firstName.toLowerCase() &&
          p1.dateOfBirth === p2.dateOfBirth
        ) {
          pairs.push({ p1, p2, reason: `Identical Name & Date of Birth: ${p1.firstName} ${p1.lastName} (${p1.dateOfBirth})` });
          seen.add(key);
        }
      }
    }
    return pairs;
  }, [patients]);

  // Filtered patients
  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      // Status filter
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;

      // Category filter
      if (categoryFilter !== 'All' && p.patientCategory !== categoryFilter) return false;

      // Branch filter
      if (branchFilter !== 'All' && p.preferredBranchId !== branchFilter) return false;

      // Search query across all authorized identifiers
      const q = searchTerm.toLowerCase().trim();
      if (!q) return true;

      return (
        p.firstName.toLowerCase().includes(q) ||
        p.lastName.toLowerCase().includes(q) ||
        (p.middleName && p.middleName.toLowerCase().includes(q)) ||
        (p.preferredName && p.preferredName.toLowerCase().includes(q)) ||
        p.patientNumber.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        (p.secondaryPhone && p.secondaryPhone.includes(q)) ||
        p.email.toLowerCase().includes(q) ||
        (p.nationalId && p.nationalId.toLowerCase().includes(q)) ||
        (p.city && p.city.toLowerCase().includes(q)) ||
        (p.bloodGroup && p.bloodGroup.toLowerCase().includes(q)) ||
        p.allergies.some(a => a.toLowerCase().includes(q)) ||
        p.medicalAlerts.some(m => m.toLowerCase().includes(q))
      );
    });
  }, [patients, searchTerm, statusFilter, categoryFilter, branchFilter]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedPatients = filteredPatients.slice(startIndex, startIndex + pageSize);

  const clearRegisterForm = () => {
    setPatientTab('details');
    setRegistrationError(null);
    setRegPhotoUrl('');
    setRegFirstName('');
    setRegMiddleName('');
    setRegLastName('');
    setRegPreferredName('');
    setRegDob('');
    setRegGender('Male');
    setRegNationality('Sri Lankan');
    setRegNationalId('');
    setRegPhone('');
    setRegSecondaryPhone('');
    setRegEmail('');
    setRegAddress('');
    setRegCity('Colombo');
    setRegDistrict('Western');
    setRegPostalCode('00200');
    setRegEmergencyName('');
    setRegEmergencyRelationship('Spouse');
    setRegEmergencyPhone('');
    setIsMinor(false);
    setRegGuardianName('');
    setRegGuardianRelationship('Parent / Guardian');
    setRegGuardianPhone('');
    setRegGuardianId('');
    setRegPreferredLanguage('English');
    setRegReferralSource('Walk-in');
    setRegPreferredBranchId(branches[0]?.id || 'b-central');
    setRegAssignedDentistId(dentists[0]?.id || 'u-admin');
    setRegCategory('Regular');
    setRegInsuranceProvider('');
    setRegInsurancePolicyNumber('');
    setRegBloodGroup('O+');
    setRegMaritalStatus('Single');
    setRegOccupation('');
    setRegPhotoName('');
    setRegAllergyItems([]);
    setRegDiagnosisItems([]);
    setRegMedicationItems([]);
    setRegCatalog(null);
    setRegList(null);
    setRegMedicalAlerts('');
    setRegConsentGdpr(true);
    setRegConsentTreatment(true);
    setRegPreferredChannel('WhatsApp');
  };

  // Handle New Patient Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrationError(null);

    if (!regFirstName.trim() || !regLastName.trim() || !regDob) {
      setPatientTab('details');
      setRegistrationError('First name, last name, and date of birth are required.');
      return;
    }
    if (!regPhone.trim()) {
      setPatientTab('details');
      setRegistrationError('Primary phone is required.');
      return;
    }

    setIsSubmittingReg(true);

    try {
      const computedAge = calculateAge(regDob);
      const medicalAlertsList = regMedicalAlerts.split(',').map(m => m.trim()).filter(Boolean);

      await onRegisterPatient({
        firstName: regFirstName.trim(),
        middleName: regMiddleName.trim() || undefined,
        lastName: regLastName.trim(),
        preferredName: regPreferredName.trim() || undefined,
        dateOfBirth: regDob,
        age: computedAge,
        gender: regGender,
        nationality: regNationality || 'Sri Lankan',
        nationalId: regNationalId.trim() || undefined,
        phone: regPhone.trim(),
        secondaryPhone: regSecondaryPhone.trim() || undefined,
        email: regEmail.trim(),
        address: regAddress.trim() || 'Colombo, Sri Lanka',
        city: regCity.trim() || 'Colombo',
        district: regDistrict.trim() || 'Western',
        postalCode: regPostalCode.trim() || '00200',
        emergencyContact: {
          name: regEmergencyName.trim() || 'Next of Kin',
          relationship: regEmergencyRelationship || 'Family',
          phone: regEmergencyPhone.trim() || regPhone.trim(),
        },
        guardian: isMinor || computedAge < 18
          ? {
              name: regGuardianName.trim() || 'Legal Guardian',
              relationship: regGuardianRelationship || 'Parent',
              phone: regGuardianPhone.trim() || regPhone.trim(),
              nationalId: regGuardianId.trim() || undefined,
            }
          : undefined,
        preferredLanguage: regPreferredLanguage,
        referralSource: regReferralSource,
        preferredBranchId: regPreferredBranchId,
        assignedDentistId: regAssignedDentistId,
        patientCategory: regCategory,
        insuranceProvider: regInsuranceProvider.trim() || undefined,
        insurancePolicyNumber: regInsurancePolicyNumber.trim() || undefined,
        bloodGroup: regBloodGroup,
        maritalStatus: regMaritalStatus,
        occupation: regOccupation.trim() || undefined,
        chronicConditions: regDiagnosisItems,
        allergies: regAllergyItems,
        medicalAlerts: medicalAlertsList,
        medications: regMedicationItems,
        consentPreferences: {
          gdprPrivacy: regConsentGdpr,
          treatmentConsent: regConsentTreatment,
          marketingConsent: false,
          photoConsent: true,
        },
        photoUrl: regPhotoUrl.trim() || undefined,
        communicationPreferences: {
          preferredChannel: regPreferredChannel,
          appointmentReminders: true,
          recallAlerts: true,
          promotionalUpdates: false,
        },
      });

      setShowRegisterModal(false);
      clearRegisterForm();
    } catch (err: unknown) {
      setRegistrationError(getErrorMessage(err) || 'Registration failed');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (p: Patient) => {
    setEditingPatient(p);
    setEditError(null);
    setEditPhotoUrl(p.photoUrl || '');
    setEditFirstName(p.firstName);
    setEditMiddleName(p.middleName || '');
    setEditLastName(p.lastName);
    setEditPreferredName(p.preferredName || '');
    setEditDob(p.dateOfBirth);
    setEditGender(p.gender);
    setEditNationality(p.nationality || 'Sri Lankan');
    setEditNationalId(p.nationalId || '');
    setEditPhone(p.phone);
    setEditSecondaryPhone(p.secondaryPhone || '');
    setEditEmail(p.email || '');
    setEditAddress(p.address || '');
    setEditCity(p.city || '');
    setEditBloodGroup(p.bloodGroup || 'O+');
    setEditMaritalStatus(p.maritalStatus || 'Single');
    setEditOccupation(p.occupation || '');
    setEditPhotoName(p.photoUrl ? 'Current photo' : '');
    setEditAllergyItems([...(p.allergies || [])]);
    setEditDiagnosisItems([...(p.chronicConditions || [])]);
    setEditMedicationItems([...(p.medications || [])]);
    setEditCatalog(null);
    setEditList(null);
    setEditConditions((p.medicalAlerts || []).join(', '));
    setEditBranchId(p.preferredBranchId);
    setEditDentistId(p.assignedDentistId);
    setEditCategory(p.patientCategory || 'Regular');
    setEditInsurance(p.insuranceProvider || '');
    setEditPolicyNumber(p.insurancePolicyNumber || '');
    setEditStatus(p.status);
    setEditEmergencyName(p.emergencyContact?.name || '');
    setEditEmergencyRelationship(p.emergencyContact?.relationship || '');
    setEditEmergencyPhone(p.emergencyContact?.phone || '');
    setRecordViewOnly(Boolean(recordOnlyPatientId));
    setRecordDirty(false);
    setEditError(null);
    setPatientTab('details');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient || !onUpdatePatient) return;
    setEditError(null);
    if (recordOnlyPatientId && recordViewOnly) return;
    if (recordOnlyPatientId && !recordDirty) {
      setEditError('No changes found.');
      return;
    }
    if (recordOnlyPatientId) {
      if (!editFirstName.trim() || !editLastName.trim() || !editDob || !editPhone.trim() || !editAddress.trim() || !editCity.trim()) {
        setEditError('First name, last name, date of birth, mobile, address, and city are required.');
        return;
      }
    }

    try {
      const medicalAlerts = editConditions.split(',').map(c => c.trim()).filter(Boolean);

      await onUpdatePatient(editingPatient.id, {
        photoUrl: editPhotoUrl.trim() || undefined,
        firstName: editFirstName.trim(),
        middleName: editMiddleName.trim() || undefined,
        lastName: editLastName.trim(),
        preferredName: editPreferredName.trim() || undefined,
        dateOfBirth: editDob,
        age: calculateAge(editDob),
        gender: editGender,
        nationality: editNationality || 'Sri Lankan',
        nationalId: editNationalId.trim(),
        phone: editPhone.trim(),
        secondaryPhone: editSecondaryPhone.trim(),
        email: editEmail.trim(),
        address: editAddress.trim(),
        city: editCity.trim(),
        bloodGroup: editBloodGroup,
        maritalStatus: editMaritalStatus,
        occupation: editOccupation.trim(),
        chronicConditions: editDiagnosisItems,
        allergies: editAllergyItems,
        medicalAlerts,
        medications: editMedicationItems,
        preferredBranchId: editBranchId,
        assignedDentistId: editDentistId,
        patientCategory: editCategory,
        insuranceProvider: editInsurance.trim() || undefined,
        insurancePolicyNumber: editPolicyNumber.trim() || undefined,
        status: editStatus,
        emergencyContact: {
          name: editEmergencyName.trim(),
          relationship: editEmergencyRelationship.trim(),
          phone: editEmergencyPhone.trim(),
        },
      });

      skipClosePrompt.current = true;
      closePatientRecord();
    } catch (err: unknown) {
      setEditError(getErrorMessage(err) || 'Failed to update patient record.');
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Patient Number',
      'First Name',
      'Middle Name',
      'Last Name',
      'Preferred Name',
      'Date of Birth',
      'Age',
      'Gender',
      'Nationality',
      'NIC/Passport',
      'Phone',
      'Secondary Phone',
      'Email',
      'Address',
      'City',
      'Blood Group',
      'Category',
      'Status',
      'Balance Due (LKR)',
      'Registration Date',
      'Insurance Provider',
      'Allergies',
      'Medical Alerts',
    ];

    const rows = filteredPatients.map(p => [
      `"${p.patientNumber}"`,
      `"${p.firstName}"`,
      `"${p.middleName || ''}"`,
      `"${p.lastName}"`,
      `"${p.preferredName || ''}"`,
      `"${p.dateOfBirth}"`,
      p.age,
      `"${p.gender}"`,
      `"${p.nationality || 'Sri Lankan'}"`,
      `"${p.nationalId || ''}"`,
      `"${p.phone}"`,
      `"${p.secondaryPhone || ''}"`,
      `"${p.email || ''}"`,
      `"${p.address || ''}"`,
      `"${p.city || ''}"`,
      `"${p.bloodGroup || 'O+'}"`,
      `"${p.patientCategory || 'Regular'}"`,
      `"${p.status}"`,
      p.balanceDue,
      `"${p.registrationDate}"`,
      `"${p.insuranceProvider || ''}"`,
      `"${p.allergies.join('; ')}"`,
      `"${p.medicalAlerts.join('; ')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DentFlow_Patients_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredPatients, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `DentFlow_Patients_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.removeChild(downloadAnchor);
  };

  // Sample CSV Import handler
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    try {
      const lines = csvText.trim().split('\n');
      if (lines.length < 2) {
        setImportStatus('Error: CSV must contain at least a header row and one patient row.');
        return;
      }

      let count = 0;
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(s => s.replace(/^"|"$/g, '').trim());
        if (parts.length >= 4) {
          const [fName, lName, dob, ph, em, addr] = parts;
          if (fName && lName && ph) {
            await onRegisterPatient({
              firstName: fName,
              lastName: lName,
              dateOfBirth: dob || '1990-01-01',
              age: calculateAge(dob || '1990-01-01'),
              gender: 'Male',
              phone: ph,
              email: em || '',
              address: addr || 'Colombo',
              emergencyContact: { name: 'Emergency', relationship: 'Next of Kin', phone: ph },
              allergies: [],
              medicalAlerts: [],
              medications: [],
              preferredBranchId: branches[0]?.id || 'b-central',
              assignedDentistId: dentists[0]?.id || 'u-admin',
            });
            count++;
          }
        }
      }

      setImportStatus(`Successfully imported ${count} patient records.`);
      setCsvText('');
      setTimeout(() => setShowImportModal(false), 1500);
    } catch (err: unknown) {
      setImportStatus(`Import failed: ${getErrorMessage(err)}`);
    }
  };

  const skipClosePrompt = useRef(false);
  const closePatientRecord = () => {
    if (!skipClosePrompt.current && recordOnlyPatientId && recordDirty && !recordViewOnly) {
      const saveFirst = window.confirm('You have unsaved changes. Save them before closing?');
      if (saveFirst) {
        void handleEditSubmit({ preventDefault() { /* form submit */ } } as React.FormEvent);
        return;
      }
    }
    skipClosePrompt.current = false;
    setRecordDirty(false);
    setRecordViewOnly(false);
    setEditingPatient(null);
    if (recordOnlyPatientId) onRecordOnlyClose?.();
  };

  const openedRecord = useRef('');
  useEffect(() => {
    if (!recordOnlyPatientId) {
      openedRecord.current = '';
      return;
    }
    if (openedRecord.current === recordOnlyPatientId) return;
    const patient = patients.find(item => item.id === recordOnlyPatientId);
    if (!patient) return;
    openedRecord.current = recordOnlyPatientId;
    openEditModal(patient);
  }, [recordOnlyPatientId, patients]);

  const registerValues = (): PatientEntryValues => ({
    photoUrl: regPhotoUrl,
    photoName: regPhotoName,
    firstName: regFirstName,
    middleName: regMiddleName,
    lastName: regLastName,
    preferredName: regPreferredName,
    dob: regDob,
    gender: regGender,
    nationalId: regNationalId,
    maritalStatus: regMaritalStatus,
    bloodGroup: regBloodGroup,
    occupation: regOccupation,
    phone: regPhone,
    secondaryPhone: regSecondaryPhone,
    email: regEmail,
    address: regAddress,
    city: regCity,
    emergencyName: regEmergencyName,
    emergencyRelationship: regEmergencyRelationship,
    emergencyPhone: regEmergencyPhone,
    branchId: regPreferredBranchId,
    dentistId: regAssignedDentistId,
    category: regCategory || 'Regular',
    referralSource: regReferralSource || 'Walk-in',
    insuranceProvider: regInsuranceProvider,
    insurancePolicyNumber: regInsurancePolicyNumber,
    status: 'Active',
    allergies: regAllergyItems,
    diagnoses: regDiagnosisItems,
    medications: regMedicationItems,
  });

  const patchRegister = (patch: Partial<PatientEntryValues>) => {
    if (patch.photoUrl !== undefined) setRegPhotoUrl(patch.photoUrl);
    if (patch.photoName !== undefined) setRegPhotoName(patch.photoName);
    if (patch.firstName !== undefined) setRegFirstName(patch.firstName);
    if (patch.middleName !== undefined) setRegMiddleName(patch.middleName);
    if (patch.lastName !== undefined) setRegLastName(patch.lastName);
    if (patch.preferredName !== undefined) setRegPreferredName(patch.preferredName);
    if (patch.dob !== undefined) setRegDob(patch.dob);
    if (patch.gender !== undefined) setRegGender(patch.gender);
    if (patch.nationalId !== undefined) setRegNationalId(patch.nationalId);
    if (patch.maritalStatus !== undefined) setRegMaritalStatus(patch.maritalStatus);
    if (patch.bloodGroup !== undefined) setRegBloodGroup(patch.bloodGroup);
    if (patch.occupation !== undefined) setRegOccupation(patch.occupation);
    if (patch.phone !== undefined) setRegPhone(patch.phone);
    if (patch.secondaryPhone !== undefined) setRegSecondaryPhone(patch.secondaryPhone);
    if (patch.email !== undefined) setRegEmail(patch.email);
    if (patch.address !== undefined) setRegAddress(patch.address);
    if (patch.city !== undefined) setRegCity(patch.city);
    if (patch.emergencyName !== undefined) setRegEmergencyName(patch.emergencyName);
    if (patch.emergencyRelationship !== undefined) setRegEmergencyRelationship(patch.emergencyRelationship);
    if (patch.emergencyPhone !== undefined) setRegEmergencyPhone(patch.emergencyPhone);
    if (patch.branchId !== undefined) setRegPreferredBranchId(patch.branchId);
    if (patch.dentistId !== undefined) setRegAssignedDentistId(patch.dentistId);
    if (patch.category !== undefined) setRegCategory(patch.category);
    if (patch.referralSource !== undefined) setRegReferralSource(patch.referralSource);
    if (patch.insuranceProvider !== undefined) setRegInsuranceProvider(patch.insuranceProvider);
    if (patch.insurancePolicyNumber !== undefined) setRegInsurancePolicyNumber(patch.insurancePolicyNumber);
    if (patch.allergies !== undefined) setRegAllergyItems(patch.allergies);
    if (patch.diagnoses !== undefined) setRegDiagnosisItems(patch.diagnoses);
    if (patch.medications !== undefined) setRegMedicationItems(patch.medications);
  };

  const editValues = (): PatientEntryValues => ({
    photoUrl: editPhotoUrl,
    photoName: editPhotoName,
    firstName: editFirstName,
    middleName: editMiddleName,
    lastName: editLastName,
    preferredName: editPreferredName,
    dob: editDob,
    gender: editGender,
    nationalId: editNationalId,
    maritalStatus: editMaritalStatus,
    bloodGroup: editBloodGroup,
    occupation: editOccupation,
    phone: editPhone,
    secondaryPhone: editSecondaryPhone,
    email: editEmail,
    address: editAddress,
    city: editCity,
    emergencyName: editEmergencyName,
    emergencyRelationship: editEmergencyRelationship,
    emergencyPhone: editEmergencyPhone,
    branchId: editBranchId,
    dentistId: editDentistId,
    category: editCategory || 'Regular',
    referralSource: 'Walk-in',
    insuranceProvider: editInsurance,
    insurancePolicyNumber: editPolicyNumber,
    status: editStatus,
    allergies: editAllergyItems,
    diagnoses: editDiagnosisItems,
    medications: editMedicationItems,
  });

  const patchEdit = (patch: Partial<PatientEntryValues>) => {
    if (recordOnlyPatientId) setRecordDirty(true);
    if (patch.photoUrl !== undefined) setEditPhotoUrl(patch.photoUrl);
    if (patch.photoName !== undefined) setEditPhotoName(patch.photoName);
    if (patch.firstName !== undefined) setEditFirstName(patch.firstName);
    if (patch.middleName !== undefined) setEditMiddleName(patch.middleName);
    if (patch.lastName !== undefined) setEditLastName(patch.lastName);
    if (patch.preferredName !== undefined) setEditPreferredName(patch.preferredName);
    if (patch.dob !== undefined) setEditDob(patch.dob);
    if (patch.gender !== undefined) setEditGender(patch.gender);
    if (patch.nationalId !== undefined) setEditNationalId(patch.nationalId);
    if (patch.maritalStatus !== undefined) setEditMaritalStatus(patch.maritalStatus);
    if (patch.bloodGroup !== undefined) setEditBloodGroup(patch.bloodGroup);
    if (patch.occupation !== undefined) setEditOccupation(patch.occupation);
    if (patch.phone !== undefined) setEditPhone(patch.phone);
    if (patch.secondaryPhone !== undefined) setEditSecondaryPhone(patch.secondaryPhone);
    if (patch.email !== undefined) setEditEmail(patch.email);
    if (patch.address !== undefined) setEditAddress(patch.address);
    if (patch.city !== undefined) setEditCity(patch.city);
    if (patch.emergencyName !== undefined) setEditEmergencyName(patch.emergencyName);
    if (patch.emergencyRelationship !== undefined) setEditEmergencyRelationship(patch.emergencyRelationship);
    if (patch.emergencyPhone !== undefined) setEditEmergencyPhone(patch.emergencyPhone);
    if (patch.branchId !== undefined) setEditBranchId(patch.branchId);
    if (patch.dentistId !== undefined) setEditDentistId(patch.dentistId);
    if (patch.category !== undefined) setEditCategory(patch.category);
    if (patch.status !== undefined) setEditStatus(patch.status);
    if (patch.insuranceProvider !== undefined) setEditInsurance(patch.insuranceProvider);
    if (patch.insurancePolicyNumber !== undefined) setEditPolicyNumber(patch.insurancePolicyNumber);
    if (patch.allergies !== undefined) setEditAllergyItems(patch.allergies);
    if (patch.diagnoses !== undefined) setEditDiagnosisItems(patch.diagnoses);
    if (patch.medications !== undefined) setEditMedicationItems(patch.medications);
  };

  const changeCatalog = (kind: CatalogKind, items: string[], picked: string[], setItems: (next: string[]) => void) => {
    setItems(applyCatalog(items, CATALOGS[kind].options, picked));
  };

  const choosePatientList = (which: 'add' | 'edit', key: PatientListKey, value: string) => {
    const patch = { [key]: value } as Partial<PatientEntryValues>;
    if (which === 'add') {
      patchRegister(patch);
      setRegList(null);
    } else {
      patchEdit(patch);
      setEditList(null);
    }
    window.setTimeout(() => document.getElementById(patientListNext(key, which === 'add', which === 'edit'))?.focus(), 0);
  };

  return (
    <div className={recordOnlyPatientId ? '' : 'flex h-full min-h-0 flex-1 flex-col gap-2 bg-white px-4 pb-3 pt-2 sm:px-6 lg:px-8'}>
      {!recordOnlyPatientId && (
      <>
      <div className="flex shrink-0 items-center gap-2">
        <h1 className="text-lg font-bold tracking-tight text-slate-900">Patient Directory</h1>
        <span className="rounded-md bg-[#edf7f2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#05825D]">Clinical Master Index</span>
        <span className="text-[11px] text-slate-500">{patients.length} registered</span>
            </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Patient #, Name, Phone, Email, NIC / Passport, City..."
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="h-8 w-full rounded-lg border border-slate-200 bg-white py-0 pl-8 pr-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-[#05825D]/20"
          />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" disabled={safeCurrentPage <= 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))} className={`${glassBar} w-8 px-0 ${glassIdle}`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-8 text-center text-xs font-semibold text-[#053824]">{safeCurrentPage} / {totalPages}</span>
          <button type="button" disabled={safeCurrentPage >= totalPages} onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))} className={`${glassBar} w-8 px-0 ${glassIdle}`}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
          <select
          aria-label="Status"
            value={statusFilter}
            onChange={e => {
            setStatusFilter(e.target.value as typeof statusFilter);
              setCurrentPage(1);
            }}
          className={filterSelect}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Archived">Archived</option>
          </select>
          <select
          aria-label="Category"
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
          className={filterSelect}
          >
            <option value="All">All Categories</option>
            <option value="Regular">Regular</option>
            <option value="VIP">VIP</option>
            <option value="Pediatric">Pediatric</option>
            <option value="Geriatric">Geriatric</option>
            <option value="Corporate">Corporate</option>
          </select>
          <select
          aria-label="Facility"
            value={branchFilter}
            onChange={e => {
              setBranchFilter(e.target.value);
              setCurrentPage(1);
            }}
          className={`${filterSelect} max-w-[160px]`}
          >
            <option value="All">All Facilities</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>
                {b.name.split('—')[0]}
              </option>
            ))}
          </select>
        {duplicatePairs.length > 0 && (
          <button
            onClick={() => setShowDuplicatesModal(true)}
            className={`${glassBar} border-amber-200/80 bg-gradient-to-b from-[#fef3c7] via-[#fcd34d] to-[#f59e0b]`}
          >
            <GitMerge className="h-3.5 w-3.5" />
            <span>{duplicatePairs.length} Potential Duplicates</span>
          </button>
        )}
        <button onClick={() => setShowImportModal(true)} className={`${glassBar} ${glassIdle}`}>
          <Upload className="h-3.5 w-3.5" />
          <span>Import CSV</span>
        </button>
        <button onClick={handleExportCSV} title="Export filtered records to CSV" className={`${glassBar} ${glassIdle}`}>
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
        <button
          onClick={() => {
            clearRegisterForm();
            setShowRegisterModal(true);
          }}
          className={`${glassBar} shrink-0 px-3.5 ${glassOn}`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Register New Patient</span>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.14)]">
        <div className="min-h-0 flex-1 overflow-auto" onScroll={() => setCellTip(null)}>
          <table className="w-full text-left">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                <th className="px-3 py-1.5 font-semibold">Patient Details</th>
                <th className="px-3 py-1.5 font-semibold">Contact & Location</th>
                <th className="px-3 py-1.5 font-semibold">Identity / Age / Gender</th>
                <th className="px-3 py-1.5 font-semibold">Critical Alerts & Allergies</th>
                <th className="px-3 py-1.5 font-semibold">Assigned Care Team</th>
                <th className="px-3 py-1.5 text-right font-semibold">Account Balance</th>
                <th className="px-3 py-1.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedPatients.length > 0 ? (
                paginatedPatients.map(p => {
                  const pDentist = dentists.find(d => d.id === p.assignedDentistId);
                  const pBranch = branches.find(b => b.id === p.preferredBranchId);
                  const allergyText = p.allergies.length
                    ? p.allergies.join(', ')
                    : p.medicalAlerts.length
                      ? p.medicalAlerts[0]
                      : 'No known allergies';
                  return (
                    <tr key={p.id} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]" onClick={() => onSelectPatient(p.id)}>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-2">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#8fd4ae] bg-[#edf7f2] text-xs font-bold text-[#053824]"
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setHoveredPhoto({
                                patient: p,
                                x: rect.right + 10,
                                y: rect.top - 20,
                              });
                            }}
                            onMouseLeave={() => setHoveredPhoto(null)}
                          >
                            {p.photoUrl ? (
                              <img src={p.photoUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                              <span>{p.firstName[0]}{p.lastName[0]}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                              <span className="truncate">{p.firstName} {p.lastName}</span>
                              {p.patientCategory === 'VIP' && (
                                <span className="rounded-full border border-amber-300 bg-amber-100 px-1.5 text-[9px] font-extrabold text-amber-800">VIP</span>
                              )}
                              {p.status === 'Archived' && (
                                <span className="rounded-full bg-slate-200 px-1.5 text-[9px] font-bold text-slate-700">Archived</span>
                              )}
                            </p>
                            <p className="font-mono text-xs font-bold text-[#05825D]">{p.patientNumber}</p>
                          </div>
                        </div>
                      </td>
                      <td
                        className="px-3 py-1.5 text-[13px] text-slate-600"
                        onMouseEnter={event => setCellTip(openCellTip(event.currentTarget, 'contact', p))}
                        onMouseLeave={() => setCellTip(null)}
                      >
                        <p className="flex w-fit cursor-default items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {p.phone || '—'}
                        </p>
                      </td>
                      <td
                        className="px-3 py-1.5 text-[13px] text-slate-600"
                        onMouseEnter={event => setCellTip(openCellTip(event.currentTarget, 'demographics', p))}
                        onMouseLeave={() => setCellTip(null)}
                      >
                        <p className="w-fit cursor-default">{p.gender || '—'}, {p.dateOfBirth || '—'}</p>
                      </td>
                      <td
                        className="max-w-[240px] px-3 py-1.5 text-[13px] text-slate-600"
                        onMouseEnter={event => setCellTip(openCellTip(event.currentTarget, 'clinical', p))}
                        onMouseLeave={() => setCellTip(null)}
                      >
                        <p className="flex w-fit max-w-full cursor-default items-center gap-1">
                          <Droplet className={`h-3.5 w-3.5 shrink-0 ${p.allergies.length ? 'text-rose-500' : 'text-slate-400'}`} />
                          <span className="truncate">{p.bloodGroup || '—'} · {allergyText}</span>
                        </p>
                      </td>
                      <td className="px-3 py-1.5">
                        <p className="max-w-[170px] truncate text-sm font-semibold text-slate-800">{pDentist?.name || 'Unassigned'}</p>
                        <p className="max-w-[170px] truncate text-[13px] text-slate-500">{pBranch?.name?.split('—')[0] || '—'}</p>
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {p.balanceDue > 0 ? (
                          <span className="font-mono text-sm font-bold text-rose-600">LKR {p.balanceDue.toLocaleString()}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Settled
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => setBriefPatient(p)} className={`${glassIcon} ${glassIdle}`} title="View profile">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => openEditModal(p)} className={`${glassIcon} ${glassIdle}`} title="Edit Patient Demographics">
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setPrintingFormPatient(p)} className={`${glassIcon} ${glassIdle}`} title="Print Official Registration Form (A4)">
                            <Printer className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setPrintingIdCardPatient(p)} className={`${glassIcon} ${glassIdle}`} title="Print Patient ID Pass">
                            <QrCode className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => onSelectPatient(p.id)} className={`${glassBar} h-8 px-2.5 ${glassOn}`} title="Open patient summary">
                            Summary
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-xs text-slate-500">
                    No matching patient records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 bg-[#f7fff9] px-3 py-1.5 text-xs text-slate-600">
            Showing <strong>{paginatedPatients.length}</strong> of <strong>{filteredPatients.length}</strong> matching patients
        </div>
      </div>

      {/* 4. MODAL: REGISTER NEW PATIENT (Full Fields) */}

      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={() => setShowRegisterModal(false)}>
          <div className={`flex h-full max-w-full flex-col bg-white shadow-xl ${regCatalog ? 'w-[1140px]' : regList ? 'w-[1020px]' : 'w-[760px]'}`} onClick={event => event.stopPropagation()}>
            <div className={`${sheetTitle} px-3`}>
              <h3 className="relative text-[15px] font-bold text-white">Add Patient</h3>
              <button type="submit" form="add-patient-form" disabled={isSubmittingReg} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50"><Save className="h-4 w-4" />Save</button>
              <button type="button" onClick={() => setShowRegisterModal(false)} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
                  </div>
            <div className="flex min-h-0 flex-1">
          <form id="add-patient-form" className="flex h-full w-[760px] max-w-full shrink-0 flex-col" onSubmit={handleRegisterSubmit}>
            <PatientFormTabs tab={patientTab} onChange={tab => { setPatientTab(tab); setRegCatalog(null); setRegList(null); }} />
            <div className="relative min-h-0 flex-1">
              <div className={`h-full overflow-auto p-3 ${sheetFields}`}>
              {registrationError && (
                  <div className="mb-2 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-800">{registrationError}</div>
                )}
                <PatientRecordForm
                  tab={patientTab}
                  values={registerValues()}
                  onChange={patchRegister}
                  onPhoto={file => readPhoto(file, (url, name) => { setRegPhotoUrl(url); setRegPhotoName(name); })}
                  branches={branches}
                  dentists={dentists}
                  showReferral
                  onOpenCatalog={kind => { setRegList(null); setRegCatalog(current => current === kind ? null : kind); }}
                  listKey={regList}
                  onList={setRegList}
                />
                </div>
                  </div>
          </form>
              {regList && (
                <PatientListPanel listKey={regList} values={registerValues()} branches={branches} dentists={dentists} onChoose={value => choosePatientList('add', regList, value)} />
              )}
              {regCatalog && (
                <CatalogPanel
                  embedded
                  kind={regCatalog}
                  values={regCatalog === 'allergy' ? regAllergyItems : regCatalog === 'diagnosis' ? regDiagnosisItems : regMedicationItems}
                  onChange={picked => changeCatalog(
                    regCatalog,
                    regCatalog === 'allergy' ? regAllergyItems : regCatalog === 'diagnosis' ? regDiagnosisItems : regMedicationItems,
                    picked,
                    regCatalog === 'allergy' ? setRegAllergyItems : regCatalog === 'diagnosis' ? setRegDiagnosisItems : setRegMedicationItems,
                  )}
                  onClose={() => setRegCatalog(null)}
                />
                      )}
                    </div>
            <div className={sheetFooter} />
                  </div>
                </div>
      )}

      </>
      )}

      {/* 5. MODAL: EDIT PATIENT */}
      {editingPatient && (
        <div className="fixed inset-0 z-[80] flex bg-slate-900/20" onClick={closePatientRecord}>
          <div className={`flex h-full max-w-full flex-col bg-white shadow-xl ${editCatalog ? 'w-[1140px]' : editList ? 'w-[1020px]' : 'w-[760px]'}`} onClick={event => event.stopPropagation()}>
            <div className={`${sheetTitle} px-3`}>
              <h3 className="relative truncate text-[15px] font-bold text-white">Patient {editingPatient.patientNumber}</h3>
              {recordOnlyPatientId && recordViewOnly && (
                <button type="button" onClick={() => setRecordViewOnly(false)} className="relative ml-auto h-7 rounded-md bg-white px-2 text-xs font-bold text-[#053824]">Edit</button>
              )}
              <button type="submit" form="edit-patient-form" disabled={Boolean(recordOnlyPatientId) && recordViewOnly} className={`${recordOnlyPatientId && recordViewOnly ? 'relative ml-1' : 'relative ml-auto'} flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50`}><Save className="h-4 w-4" />Save</button>
              <button type="button" onClick={closePatientRecord} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
                </div>
            <div className="flex min-h-0 flex-1">
          <form id="edit-patient-form" onSubmit={handleEditSubmit} className="flex h-full w-[760px] max-w-full shrink-0 flex-col">
            <PatientFormTabs tab={patientTab} onChange={tab => { setPatientTab(tab); setEditCatalog(null); setEditList(null); }} />
            <div className="relative min-h-0 flex-1">
              <div className={`h-full overflow-auto p-3 ${sheetFields}`}>
                <fieldset
                  disabled={Boolean(recordOnlyPatientId) && recordViewOnly}
                  onChange={() => { if (recordOnlyPatientId) setRecordDirty(true); }}
                  className="min-w-0 border-0 p-0 disabled:opacity-80"
                >
                  <PatientRecordForm
                    tab={patientTab}
                    values={editValues()}
                    onChange={patchEdit}
                    onPhoto={file => readPhoto(file, (url, name) => { setEditPhotoUrl(url); setEditPhotoName(name); })}
                    branches={branches}
                    dentists={dentists}
                    showStatus
                    onOpenCatalog={kind => { setEditList(null); setEditCatalog(current => current === kind ? null : kind); }}
                    listKey={editList}
                    onList={setEditList}
                  />
                </fieldset>
                {editError && <p className="bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-800">{editError}</p>}
                </div>
                </div>
          </form>
              {editList && (
                <PatientListPanel listKey={editList} values={editValues()} branches={branches} dentists={dentists} onChoose={value => choosePatientList('edit', editList, value)} />
              )}
              {editCatalog && (
                <CatalogPanel
                  embedded
                  kind={editCatalog}
                  values={editCatalog === 'allergy' ? editAllergyItems : editCatalog === 'diagnosis' ? editDiagnosisItems : editMedicationItems}
                  onChange={picked => changeCatalog(
                    editCatalog,
                    editCatalog === 'allergy' ? editAllergyItems : editCatalog === 'diagnosis' ? editDiagnosisItems : editMedicationItems,
                    picked,
                    editCatalog === 'allergy' ? setEditAllergyItems : editCatalog === 'diagnosis' ? setEditDiagnosisItems : setEditMedicationItems,
                  )}
                  onClose={() => setEditCatalog(null)}
                />
              )}
                </div>
            <div className={sheetFooter} />
        </div>
      </div>
      )}

      {/* 6. MODAL: DUPLICATES VIEWER & MERGE LAUNCHER */}
      {showDuplicatesModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl flex flex-col overflow-hidden animate-fadeIn">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitMerge className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold">Detected Potential Duplicate Patients</h2>
              </div>
              <button onClick={() => setShowDuplicatesModal(false)} className="p-1.5 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600">
                The duplicate detector found {duplicatePairs.length} potential matches. You can merge duplicate records through our controlled, audited merge workflow.
              </p>

              <div className="space-y-3">
                {duplicatePairs.map((pair, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-900">
                        {pair.p1.firstName} {pair.p1.lastName} ({pair.p1.patientNumber}) ⮂ {pair.p2.firstName} {pair.p2.lastName} ({pair.p2.patientNumber})
                      </div>
                      <div className="text-[11px] text-amber-700 font-semibold">{pair.reason}</div>
                    </div>
                    <button
                      onClick={() => {
                        setShowDuplicatesModal(false);
                        setMergingPair({ p1: pair.p1, p2: pair.p2 });
                      }}
                      className="px-3.5 py-1.5 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold rounded-lg text-xs shadow-sm flex items-center gap-1.5 shrink-0"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>Merge Records</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. MODAL: IMPORT CSV */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl flex flex-col overflow-hidden animate-fadeIn">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold">Import Patient Records from CSV</h2>
              </div>
              <button onClick={() => setShowImportModal(false)} className="p-1.5 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="p-6 space-y-4 text-xs">
              <p className="text-slate-600">
                Paste CSV text with columns: <strong>FirstName, LastName, DOB (YYYY-MM-DD), Phone, Email, Address</strong>
              </p>

              {importStatus && (
                <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-bold">
                  {importStatus}
                </div>
              )}

              <textarea
                rows={6}
                required
                placeholder={`FirstName,LastName,DOB,Phone,Email,Address\nSupun,Perera,1985-05-12,+94771122334,supun@gmail.com,12 Galle Rd\nNayani,Silva,1992-11-20,+94719988776,nayani@yahoo.com,45 Kandy Rd`}
                value={csvText}
                onChange={e => setCsvText(e.target.value)}
                className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold rounded-lg shadow-sm"
                >
                  Import Records
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. PRINT REGISTRATION FORM MODAL */}
      {printingFormPatient && (
        <PatientRegistrationFormPrintModal
          patient={printingFormPatient}
          branch={branches.find(b => b.id === printingFormPatient.preferredBranchId)}
          dentist={dentists.find(d => d.id === printingFormPatient.assignedDentistId)}
          onClose={() => setPrintingFormPatient(null)}
        />
      )}

      {/* 9. PRINT PATIENT ID CARD MODAL */}
      {printingIdCardPatient && (
        <PatientIdCardModal
          patient={printingIdCardPatient}
          branch={branches.find(b => b.id === printingIdCardPatient.preferredBranchId)}
          onClose={() => setPrintingIdCardPatient(null)}
        />
      )}

      {/* 10. MERGE DUPLICATES MODAL */}
      {mergingPair && (
        <PatientMergeModal
          patients={patients}
          preselectedPrimaryId={mergingPair.p1.id}
          preselectedSecondaryId={mergingPair.p2.id}
          currentUser={currentUser}
          onClose={() => setMergingPair(null)}
          onMergePatients={async (primaryId, secondaryId, overrides, reason) => {
            if (onMergePatients) {
              await onMergePatients(primaryId, secondaryId, overrides, reason);
            } else if (onUpdatePatient) {
              await onUpdatePatient(primaryId, overrides);
              await onUpdatePatient(secondaryId, { status: 'Archived' });
            }
          }}
        />
      )}

      {cellTip && <PatientCellTip tip={cellTip} />}

      {briefPatient && (
        <PatientBriefPopup
          patient={briefPatient}
          onClose={() => setBriefPatient(null)}
          onOpenRecord={() => {
            const id = briefPatient.id;
            setBriefPatient(null);
            onSelectPatient(id);
          }}
        />
      )}

      {/* 11. FLOATING ENLARGED PATIENT PHOTO PREVIEW ON HOVER */}
      {hoveredPhoto && (
        <div
          className="fixed z-50 pointer-events-none transition-all duration-150 animate-fadeIn"
          style={{
            left: `${Math.min(window.innerWidth - 270, hoveredPhoto.x)}px`,
            top: `${Math.max(16, Math.min(window.innerHeight - 320, hoveredPhoto.y))}px`,
          }}
        >
          <div className="bg-white p-3 rounded-2xl shadow-2xl border-2 border-emerald-500 ring-4 ring-emerald-500/15 flex flex-col items-center w-60 text-center">
            {/* Enlarged Crisp Photo */}
            <div className="w-54 h-54 rounded-xl overflow-hidden bg-slate-100 shadow-inner border border-slate-200 mb-2.5 relative">
              {hoveredPhoto.patient.photoUrl ? (
                <img
                  src={hoveredPhoto.patient.photoUrl}
                  alt={`${hoveredPhoto.patient.firstName} ${hoveredPhoto.patient.lastName}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-black text-4xl flex items-center justify-center">
                  {hoveredPhoto.patient.firstName[0]}{hoveredPhoto.patient.lastName[0]}
                </div>
              )}
              <div className="absolute bottom-1.5 right-1.5 bg-black/75 backdrop-blur-xs text-white text-[10px] font-mono px-2 py-0.5 rounded-md font-bold shadow-xs">
                {hoveredPhoto.patient.patientNumber}
              </div>
            </div>
            <div className="font-bold text-slate-900 text-sm leading-tight">
              {hoveredPhoto.patient.firstName} {hoveredPhoto.patient.lastName}
            </div>
            <div className="text-xs text-slate-500 mt-1 font-medium">
              {hoveredPhoto.patient.age} yrs · {hoveredPhoto.patient.gender} · Blood: <strong className="text-slate-800">{hoveredPhoto.patient.bloodGroup || 'O+'}</strong>
            </div>
            <div className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mt-2 font-bold flex items-center gap-1">
              <span>{hoveredPhoto.patient.status}</span>
              <span>·</span>
              <span>{hoveredPhoto.patient.patientCategory || 'Regular'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
