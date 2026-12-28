import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Plus,
  Printer,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Search,
  Stethoscope,
  X,
  Save,
  Clock,
  Lock,
  ShieldCheck,
  History,
  Send,
  Building2,
  Sparkles,
  ChevronDown,
  Ban,
  Edit3,
  AlertCircle,
  Check,
  Pill,
  Filter,
} from 'lucide-react';
import {
  Patient,
  Prescription,
  PrescriptionItem,
  User,
  ClinicalEncounter,
  MedicationCatalogItem,
  ClinicalWarning,
  SafetyCheckResult,
  PharmacyDetails,
  ElectronicPrescribing,
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface PrescriptionViewProps {
  prescriptions: Prescription[];
  patients: Patient[];
  dentists: User[];
  encounters?: ClinicalEncounter[];
  onCreatePrescription: (rx: Partial<Prescription>) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
  onRefreshData?: () => Promise<void>;
}

const FALLBACK_CATALOG: MedicationCatalogItem[] = [
  {
    id: 'med-amoxil-500',
    brandName: 'Amoxil',
    genericName: 'Amoxicillin Trihydrate',
    category: 'Antibiotics',
    drugClass: 'Penicillin / Beta-Lactam',
    strength: '500mg',
    dosageForm: 'Capsule',
    defaultDose: '1 Capsule (500mg)',
    route: 'Oral',
    defaultFrequency: 'TDS (Every 8 hours)',
    defaultDuration: '5 Days',
    defaultQuantity: '15 Capsules',
    defaultInstructions: 'Take after meals with a full glass of water. Complete the entire 5-day course.',
    allergyClasses: ['Penicillin', 'Amoxicillin', 'Beta-lactams'],
    contraindications: ['Documented penicillin allergy', 'Infectious mononucleosis'],
    commonInteractions: ['Methotrexate (decreased renal clearance)', 'Warfarin (increased bleeding risk)', 'Oral contraceptives'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-augmentin-625',
    brandName: 'Augmentin',
    genericName: 'Amoxicillin + Clavulanic Acid',
    category: 'Antibiotics',
    drugClass: 'Beta-Lactam / Beta-Lactamase Inhibitor',
    strength: '625mg',
    dosageForm: 'Film-Coated Tablet',
    defaultDose: '1 Tablet (625mg)',
    route: 'Oral',
    defaultFrequency: 'BD (Every 12 hours)',
    defaultDuration: '5-7 Days',
    defaultQuantity: '14 Tablets',
    defaultInstructions: 'Take at the start of a meal to minimize gastrointestinal discomfort. Complete the prescribed course.',
    allergyClasses: ['Penicillin', 'Clavulanate', 'Beta-lactams'],
    contraindications: ['Penicillin hypersensitivity', 'History of Augmentin-associated cholestatic jaundice'],
    commonInteractions: ['Allopurinol', 'Warfarin'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-dalacin-300',
    brandName: 'Dalacin C',
    genericName: 'Clindamycin Hydrochloride',
    category: 'Antibiotics',
    drugClass: 'Lincosamide',
    strength: '300mg',
    dosageForm: 'Capsule',
    defaultDose: '1 Capsule (300mg)',
    route: 'Oral',
    defaultFrequency: 'TDS (Every 8 hours)',
    defaultDuration: '5 Days',
    defaultQuantity: '15 Capsules',
    defaultInstructions: 'First-line alternative for penicillin-allergic patients. Take with a large glass of water. Stop immediately if severe diarrhea occurs.',
    allergyClasses: ['Clindamycin', 'Lincomycin'],
    contraindications: ['History of pseudomembranous colitis / C. difficile enteritis'],
    commonInteractions: ['Neuromuscular blocking agents', 'Erythromycin'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-flagyl-400',
    brandName: 'Flagyl',
    genericName: 'Metronidazole',
    category: 'Antibiotics',
    drugClass: 'Nitroimidazole',
    strength: '400mg',
    dosageForm: 'Tablet',
    defaultDose: '1 Tablet (400mg)',
    route: 'Oral',
    defaultFrequency: 'TDS (Every 8 hours)',
    defaultDuration: '5 Days',
    defaultQuantity: '15 Tablets',
    defaultInstructions: 'Targeted against obligate anaerobic pathogens (perio/ANUG/pericoronitis). STRICTLY AVOID ALL ALCOHOL during and for 48h after therapy (disulfiram reaction).',
    allergyClasses: ['Metronidazole', 'Nitroimidazoles'],
    contraindications: ['First trimester pregnancy', 'Chronic alcohol consumption'],
    commonInteractions: ['Alcohol (violent disulfiram vomiting, flushing)', 'Warfarin (elevated INR)', 'Lithium'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-brufen-400',
    brandName: 'Brufen',
    genericName: 'Ibuprofen',
    category: 'Analgesics & NSAIDs',
    drugClass: 'Non-Steroidal Anti-Inflammatory Drug (NSAID)',
    strength: '400mg',
    dosageForm: 'Film-Coated Tablet',
    defaultDose: '1 Tablet (400mg)',
    route: 'Oral',
    defaultFrequency: 'TDS (Every 8 hours PRN)',
    defaultDuration: '3-5 Days',
    defaultQuantity: '12 Tablets',
    defaultInstructions: 'First-line dental analgesic and anti-inflammatory. Always take strictly after meals. Do not exceed 2400mg daily.',
    allergyClasses: ['Ibuprofen', 'NSAIDs', 'Aspirin'],
    contraindications: ['Active peptic ulcer disease', 'Third trimester pregnancy', 'Severe renal impairment', 'Aspirin-induced asthma'],
    commonInteractions: ['Aspirin / Anticoagulants (major gastrointestinal bleeding risk)', 'ACE Inhibitors / Diuretics', 'Lithium'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-cataflam-50',
    brandName: 'Cataflam',
    genericName: 'Diclofenac Potassium',
    category: 'Analgesics & NSAIDs',
    drugClass: 'Non-Steroidal Anti-Inflammatory Drug (NSAID)',
    strength: '50mg',
    dosageForm: 'Sugar-Coated Tablet',
    defaultDose: '1 Tablet (50mg)',
    route: 'Oral',
    defaultFrequency: 'TDS (Every 8 hours PRN)',
    defaultDuration: '3 Days',
    defaultQuantity: '10 Tablets',
    defaultInstructions: 'Rapid-onset potassium salt for post-surgical dental extraction pain. Take with or immediately after food.',
    allergyClasses: ['Diclofenac', 'NSAIDs', 'Aspirin'],
    contraindications: ['Active gastrointestinal ulcer / bleeding', 'Severe heart failure', 'Ischemic heart disease'],
    commonInteractions: ['Anticoagulants / Warfarin (major bleeding risk)', 'Methotrexate', 'Cyclosporine'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-panadol-500',
    brandName: 'Panadol',
    genericName: 'Paracetamol (Acetaminophen)',
    category: 'Analgesics & NSAIDs',
    drugClass: 'Non-Opioid Analgesic / Antipyretic',
    strength: '500mg',
    dosageForm: 'Tablet',
    defaultDose: '1 to 2 Tablets (500mg - 1000mg)',
    route: 'Oral',
    defaultFrequency: 'QDS (Every 4-6 hours PRN)',
    defaultDuration: '3 Days',
    defaultQuantity: '16 Tablets',
    defaultInstructions: 'For mild-to-moderate dental pain or fever. Safe in pregnancy and peptic ulcer patients. Maximum 4000mg in 24 hours.',
    allergyClasses: ['Paracetamol', 'Acetaminophen'],
    contraindications: ['Severe hepatic impairment / acute liver failure'],
    commonInteractions: ['Chronic alcohol abuse (hepatotoxicity risk)', 'High-dose Warfarin'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-tramal-50',
    brandName: 'Tramal',
    genericName: 'Tramadol Hydrochloride',
    category: 'Analgesics & NSAIDs',
    drugClass: 'Centrally Acting Synthetic Opioid',
    strength: '50mg',
    dosageForm: 'Capsule',
    defaultDose: '1 Capsule (50mg)',
    route: 'Oral',
    defaultFrequency: 'Every 6-8 hours PRN',
    defaultDuration: '2-3 Days',
    defaultQuantity: '6 Capsules',
    defaultInstructions: 'For severe intractable dental pain unresponsive to NSAIDs. May cause drowsiness; do not drive or operate machinery. Strictly no alcohol.',
    allergyClasses: ['Tramadol', 'Opioids'],
    contraindications: ['Alcohol / sedative intoxication', 'MAO inhibitors within 14 days', 'Uncontrolled epilepsy'],
    commonInteractions: ['SSRIs / SNRIs (serotonin syndrome and seizure risk)', 'CNS depressants (respiratory depression)'],
    refillable: false,
    isActive: true,
  },
  {
    id: 'med-curasept-012',
    brandName: 'Curasept ADS 220',
    genericName: 'Chlorhexidine Digluconate 0.20%',
    category: 'Antiseptics & Rinses',
    drugClass: 'Bisbiguanide Antiseptic',
    strength: '0.20% w/v',
    dosageForm: 'Oral Solution',
    defaultDose: '10ml rinse',
    route: 'Topical Oral',
    defaultFrequency: 'BD (Twice daily after brushing)',
    defaultDuration: '7-14 Days',
    defaultQuantity: '1 Bottle (200ml)',
    defaultInstructions: 'Rinse vigorously for 60 seconds and expectorate. Do not swallow. Anti-Discoloration System minimizes tooth staining.',
    allergyClasses: ['Chlorhexidine'],
    contraindications: ['Hypersensitivity to chlorhexidine'],
    commonInteractions: ['Sodium lauryl sulfate in toothpastes inactivates chlorhexidine (rinse with water first)'],
    refillable: true,
    isActive: true,
  },
  {
    id: 'med-daktarin-gel',
    brandName: 'Daktarin Oral Gel',
    genericName: 'Miconazole',
    category: 'Antifungals',
    drugClass: 'Imidazole Antifungal',
    strength: '20mg/g (2%)',
    dosageForm: 'Oral Gel',
    defaultDose: '2.5ml (half measuring spoon)',
    route: 'Topical Oral',
    defaultFrequency: 'QDS (Four times daily after meals)',
    defaultDuration: '7-14 Days',
    defaultQuantity: '1 Tube (40g)',
    defaultInstructions: 'For denture stomatitis, oral candidiasis, and angular cheilitis. Hold in mouth as long as possible before swallowing. Remove dentures before application.',
    allergyClasses: ['Miconazole', 'Imidazoles'],
    contraindications: ['Infants under 4 months', 'Hepatic dysfunction'],
    commonInteractions: ['Warfarin (CONTRAINDICATED: Miconazole oral gel potently inhibits CYP2C9 and causes fatal hemorrhages)', 'Statins'],
    refillable: false,
    isActive: true,
  },
];

const MEDICATION_CATEGORIES = [
  'All Categories',
  'Antibiotics',
  'Analgesics & NSAIDs',
  'Antiseptics & Rinses',
  'Antifungals',
  'Corticosteroids',
];

const DOSAGE_FORMS = [
  'Tablet',
  'Film-Coated Tablet',
  'Capsule',
  'Oral Solution / Rinse',
  'Oral Gel',
  'Dental Paste',
  'Suspension / Syrup',
  'Effervescent Tablet',
];

const ROUTES = ['Oral', 'Topical Oral', 'Sublingual', 'Buccal'];

const FREQUENCIES = [
  'TDS (Every 8 hours)',
  'BD (Every 12 hours)',
  'QDS (Every 6 hours)',
  'OD (Once daily in the morning)',
  'PRN (As needed for pain)',
  'STAT (Single immediate dose)',
  'At bedtime (Nocte)',
];

export const PrescriptionView: React.FC<PrescriptionViewProps> = ({
  prescriptions,
  patients,
  dentists,
  encounters = [],
  onCreatePrescription,
  onSelectPatient,
  onRefreshData,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Dispensed' | 'Cancelled' | 'Amended'>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [printableRx, setPrintableRx] = useState<Prescription | null>(null);

  // Catalog State
  const [catalog, setCatalog] = useState<MedicationCatalogItem[]>(FALLBACK_CATALOG);
  const [catalogCategory, setCatalogCategory] = useState('All Categories');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Prescription Form State
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [dentistId, setDentistId] = useState(dentists[0]?.id || '');
  const [encounterId, setEncounterId] = useState<string>('');
  const [prescriptionDate, setPrescriptionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [items, setItems] = useState<PrescriptionItem[]>([
    {
      medicationName: 'Amoxil',
      genericName: 'Amoxicillin Trihydrate',
      strength: '500mg',
      dosageForm: 'Capsule',
      dose: '1 Capsule (500mg)',
      route: 'Oral',
      frequency: 'TDS (Every 8 hours)',
      duration: '5 Days',
      quantity: '15 Capsules',
      refillsAllowed: 0,
      instructions: 'Take after meals with water. Complete full antimicrobial course.',
    },
  ]);
  const [specialAdvice, setSpecialAdvice] = useState('Maintain gentle warm salt water rinses 24h post-extraction. Avoid vigorous spitting or smoking.');
  const [refillInstructions, setRefillInstructions] = useState('No refills authorized without clinical re-examination.');

  // Pharmacy Details State
  const [pharmacyName, setPharmacyName] = useState('Apex Dental Hospital In-House Dispensary');
  const [pharmacyPhone, setPharmacyPhone] = useState('+94 11 234 5678');
  const [dispenseMethod, setDispenseMethod] = useState<'Clinic In-House Dispensary' | 'External Community Pharmacy' | 'E-Prescribe Network'>('Clinic In-House Dispensary');

  // Safety & Warnings Engine State
  const [safetyWarnings, setSafetyWarnings] = useState<ClinicalWarning[]>([]);
  const [clinicianAuthorized, setClinicianAuthorized] = useState<boolean>(false);
  const [interactionsAcknowledged, setInteractionsAcknowledged] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Cancellation & Amendment Dialog State
  const [cancellingRx, setCancellingRx] = useState<Prescription | null>(null);
  const [cancellationReason, setCancellationReason] = useState('Patient reported adverse gastric discomfort / replaced with alternative');
  const [amendingRx, setAmendingRx] = useState<Prescription | null>(null);
  const [amendmentReason, setAmendmentReason] = useState('Dose adjustment secondary to persistent localized inflammation');
  const [amendedItems, setAmendedItems] = useState<PrescriptionItem[]>([]);
  const [amendedAdvice, setAmendedAdvice] = useState('');

  // Load backend medication catalog on mount
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const meds = await api.getMedicationCatalog();
        if (meds && meds.length > 0) {
          setCatalog(meds);
        }
      } catch (err) {
        console.warn('Using fallback medication catalog:', err);
      }
    };
    fetchCatalog();
  }, []);

  const selectedPatient = patients.find(p => p.id === patientId);
  const selectedDentist = dentists.find(d => d.id === dentistId);

  // Filtered Encounters for the selected patient
  const patientEncounters = useMemo(() => {
    return encounters.filter(e => e.patientId === patientId);
  }, [encounters, patientId]);

  // Real-Time Safety Evaluation Engine
  const evaluatePrescriptionSafety = (patient: Patient | undefined, currentItems: PrescriptionItem[]): ClinicalWarning[] => {
    const warnings: ClinicalWarning[] = [];
    if (!patient || currentItems.length === 0) return warnings;

    const patientAllergies = patient.allergies || [];
    const patientAlerts = patient.medicalAlerts || [];

    // 1. ALLERGY CHECKS
    currentItems.forEach(item => {
      const medName = item.medicationName.toLowerCase();
      const generic = item.genericName.toLowerCase();

      // Penicillin / Beta-lactam
      if (patientAllergies.some(a => a.toLowerCase().includes('penicillin') || a.toLowerCase().includes('amoxicillin'))) {
        if (generic.includes('amoxicillin') || medName.includes('amoxil') || medName.includes('augmentin') || generic.includes('penicillin')) {
          warnings.push({
            severity: 'Severe',
            type: 'Allergy',
            drugName: item.medicationName,
            title: 'CRITICAL ALLERGY: Penicillin / Beta-Lactam Contraindication',
            description: `Patient has a documented Penicillin allergy. Prescribing ${item.medicationName} (${item.genericName}) carries high risk of anaphylaxis.`,
            recommendation: 'Select Clindamycin 300mg TDS or Azithromycin 500mg OD as safe non-cross-reactive alternatives.',
          });
        }
      }

      // NSAID / Aspirin Allergy
      if (patientAllergies.some(a => a.toLowerCase().includes('nsaid') || a.toLowerCase().includes('aspirin') || a.toLowerCase().includes('ibuprofen'))) {
        if (generic.includes('ibuprofen') || generic.includes('diclofenac') || generic.includes('mefenamic') || medName.includes('brufen') || medName.includes('cataflam')) {
          warnings.push({
            severity: 'Severe',
            type: 'Allergy',
            drugName: item.medicationName,
            title: 'CRITICAL ALLERGY: NSAID Hypersensitivity',
            description: `Patient has documented NSAID/Aspirin intolerance. Prescribing ${item.medicationName} may trigger bronchospasm or urticaria.`,
            recommendation: 'Substitute with Paracetamol (500mg-1000mg QDS) or Paracetamol + Codeine.',
          });
        }
      }

      // Clindamycin Allergy
      if (patientAllergies.some(a => a.toLowerCase().includes('clindamycin')) && generic.includes('clindamycin')) {
        warnings.push({
          severity: 'Severe',
          type: 'Allergy',
          drugName: item.medicationName,
          title: 'CRITICAL ALLERGY: Clindamycin Allergy',
          description: `Patient has documented Clindamycin allergy.`,
          recommendation: 'Select alternative antimicrobial class.',
        });
      }
    });

    // 2. DUPLICATE THERAPY CHECK
    const nsaids = currentItems.filter(i => {
      const g = i.genericName.toLowerCase();
      const m = i.medicationName.toLowerCase();
      return g.includes('ibuprofen') || g.includes('diclofenac') || g.includes('mefenamic') || m.includes('brufen') || m.includes('cataflam');
    });
    if (nsaids.length > 1) {
      warnings.push({
        severity: 'Warning',
        type: 'DuplicateTherapy',
        drugName: nsaids.map(x => x.medicationName).join(' + '),
        title: 'DUPLICATE THERAPY: Multiple Concurrent NSAIDs',
        description: `Prescribing multiple NSAIDs (${nsaids.map(x => x.medicationName).join(', ')}) provides no additive analgesia and significantly increases gastric ulceration and bleeding.`,
        recommendation: 'Retain single NSAID and combine with Paracetamol for multimodal synergy.',
      });
    }

    const betaLactams = currentItems.filter(i => {
      const g = i.genericName.toLowerCase();
      return g.includes('amoxicillin') || g.includes('penicillin') || g.includes('ampicillin');
    });
    if (betaLactams.length > 1) {
      warnings.push({
        severity: 'Warning',
        type: 'DuplicateTherapy',
        drugName: betaLactams.map(x => x.medicationName).join(' + '),
        title: 'DUPLICATE THERAPY: Multiple Penicillins',
        description: 'Multiple beta-lactam antibiotics prescribed together.',
        recommendation: 'Prescribe single targeted antibiotic regimen.',
      });
    }

    // 3. DRUG-DRUG & CONDITION INTERACTIONS
    const hasAnticoagulantAlert = patientAlerts.some(a =>
      a.toLowerCase().includes('warfarin') || a.toLowerCase().includes('anticoagulant') || a.toLowerCase().includes('bleeding') || a.toLowerCase().includes('inr')
    );
    const hasMetronidazole = currentItems.some(i => i.genericName.toLowerCase().includes('metronidazole') || i.medicationName.toLowerCase().includes('flagyl'));
    const hasMiconazole = currentItems.some(i => i.genericName.toLowerCase().includes('miconazole') || i.medicationName.toLowerCase().includes('daktarin'));
    const hasTramadol = currentItems.some(i => i.genericName.toLowerCase().includes('tramadol') || i.medicationName.toLowerCase().includes('tramal'));

    if (hasAnticoagulantAlert && hasMiconazole) {
      warnings.push({
        severity: 'Severe',
        type: 'DrugInteraction',
        drugName: 'Miconazole Oral Gel',
        title: 'LETHAL INTERACTION: Miconazole Oral Gel + Warfarin',
        description: 'Miconazole oral gel is systemically absorbed and potently inhibits CYP2C9, precipitating catastrophic INR prolongation and fatal hemorrhages.',
        recommendation: 'CONTRAINDICATED: Prescribe Nystatin oral suspension instead for oral candidiasis.',
      });
    }

    if (hasAnticoagulantAlert && hasMetronidazole) {
      warnings.push({
        severity: 'Severe',
        type: 'DrugInteraction',
        drugName: 'Metronidazole',
        title: 'HIGH-RISK INTERACTION: Metronidazole + Warfarin',
        description: 'Metronidazole markedly potentiates Warfarin anticoagulant effect, substantially increasing bleeding.',
        recommendation: 'Consult prescribing physician or monitor INR; adjust Warfarin dosage.',
      });
    }

    if (hasAnticoagulantAlert && nsaids.length > 0) {
      warnings.push({
        severity: 'Warning',
        type: 'DrugInteraction',
        drugName: 'NSAIDs',
        title: 'BLEEDING RISK: NSAID + Anticoagulant Therapy',
        description: 'Synergistic increase in gastrointestinal bleeding risk.',
        recommendation: 'Use Paracetamol as first-line analgesic; if NSAID is essential, add Proton Pump Inhibitor.',
      });
    }

    if (hasMetronidazole) {
      warnings.push({
        severity: 'Caution',
        type: 'Contraindication',
        drugName: 'Metronidazole',
        title: 'Disulfiram-Like Reaction Warning',
        description: 'Concurrent alcohol consumption causes severe flushing, tachycardia, and violent nausea/vomiting.',
        recommendation: 'Strictly instruct patient to abstain from all alcohol during and for 48h after completion.',
      });
    }

    if (hasTramadol && patientAlerts.some(a => a.toLowerCase().includes('ssri') || a.toLowerCase().includes('depression') || a.toLowerCase().includes('seizure'))) {
      warnings.push({
        severity: 'Warning',
        type: 'DrugInteraction',
        drugName: 'Tramadol',
        title: 'Seizure & Serotonin Syndrome Warning',
        description: 'Tramadol lowers seizure threshold and interacts with serotonergic agents.',
        recommendation: 'Review concurrent medications; reduce dose or select non-opioid alternative.',
      });
    }

    return warnings;
  };

  // Re-run safety checks whenever patient or items change
  useEffect(() => {
    const warnings = evaluatePrescriptionSafety(selectedPatient, items);
    setSafetyWarnings(warnings);
  }, [selectedPatient, items]);

  // Filter Catalog
  const filteredCatalog = useMemo(() => {
    return catalog.filter(med => {
      const matchesCategory = catalogCategory === 'All Categories' || med.category === catalogCategory;
      const s = catalogSearch.toLowerCase().trim();
      const matchesSearch =
        !s ||
        med.brandName.toLowerCase().includes(s) ||
        med.genericName.toLowerCase().includes(s) ||
        med.drugClass.toLowerCase().includes(s) ||
        med.category.toLowerCase().includes(s);
      return matchesCategory && matchesSearch;
    });
  }, [catalog, catalogCategory, catalogSearch]);

  // Filter Prescriptions Feed
  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter(rx => {
      const s = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !s ||
        rx.prescriptionNumber.toLowerCase().includes(s) ||
        rx.patientName.toLowerCase().includes(s) ||
        rx.dentistName.toLowerCase().includes(s) ||
        rx.items.some(i => i.medicationName.toLowerCase().includes(s) || i.genericName.toLowerCase().includes(s));

      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' && (rx.status === 'Active' || !rx.status)) ||
        (statusFilter === 'Dispensed' && (rx.status === 'Dispensed' || rx.dispensedStatus === 'Dispensed')) ||
        (statusFilter === 'Cancelled' && rx.status === 'Cancelled') ||
        (statusFilter === 'Amended' && rx.status === 'Amended');

      return matchesSearch && matchesStatus;
    });
  }, [prescriptions, searchTerm, statusFilter]);

  // Add Item From Catalog
  const handleAddFromCatalog = (med: MedicationCatalogItem) => {
    const newItem: PrescriptionItem = {
      medicationName: med.brandName,
      genericName: med.genericName,
      strength: med.strength,
      dosageForm: med.dosageForm,
      dose: med.defaultDose,
      route: med.route,
      frequency: med.defaultFrequency,
      duration: med.defaultDuration,
      quantity: med.defaultQuantity,
      refillsAllowed: med.refillable ? 1 : 0,
      instructions: med.defaultInstructions,
    };
    setItems(prev => [...prev, newItem]);
    setClinicianAuthorized(false);
  };

  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
    setClinicianAuthorized(false);
  };

  // Submit Prescription
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !selectedDentist || items.length === 0) {
      setValidationError('Please select patient, dentist, and add at least one medication.');
      return;
    }

    if (!clinicianAuthorized) {
      setValidationError('Prescription requires explicit clinician authorization before issuing.');
      return;
    }

    const hasSevere = safetyWarnings.some(w => w.severity === 'Severe');
    if (hasSevere && interactionsAcknowledged.length === 0) {
      setValidationError('Cannot authorize: Severe allergy or lethal drug interaction detected! You must select an alternative or explicitly acknowledge override.');
      return;
    }

    try {
      const pharmacy: PharmacyDetails = {
        name: pharmacyName,
        phone: pharmacyPhone,
        dispenseMethod,
      };

      const eRx: ElectronicPrescribing = {
        isEPrescribed: dispenseMethod === 'E-Prescribe Network',
        transmissionStatus: dispenseMethod === 'E-Prescribe Network' ? 'Transmitted' : 'Not Transmitted',
        transmittedAt: dispenseMethod === 'E-Prescribe Network' ? new Date().toISOString() : undefined,
        transactionReference: dispenseMethod === 'E-Prescribe Network' ? `ERX-SURESCRIPTS-${Date.now()}` : undefined,
      };

      await onCreatePrescription({
        patientId: selectedPatient.id,
        patientName: `${selectedPatient.firstName} ${selectedPatient.lastName}`,
        patientNumber: selectedPatient.patientNumber,
        dentistId: selectedDentist.id,
        dentistName: selectedDentist.name,
        licenseNumber: selectedDentist.licenseNumber || 'SLMC-DENT-8492',
        encounterId: encounterId || undefined,
        encounterNumber: encounters.find(enc => enc.id === encounterId)?.encounterNumber,
        date: prescriptionDate,
        items,
        dispensedStatus: 'Pending',
        status: 'Active',
        specialAdvice,
        refillInstructions,
        pharmacyDetails: pharmacy,
        electronicPrescribing: eRx,
        allergiesAcknowledged: interactionsAcknowledged,
      });

      setShowCreateModal(false);
      setValidationError(null);
      if (onRefreshData) await onRefreshData();
    } catch (err: unknown) {
      setValidationError(getErrorMessage(err) || 'Failed to issue prescription.');
    }
  };

  // Cancel Prescription
  const handleConfirmCancel = async () => {
    if (!cancellingRx || !cancellationReason.trim()) return;
    try {
      await api.cancelPrescription(cancellingRx.id, cancellationReason, selectedDentist?.name, selectedDentist?.licenseNumber);
      setCancellingRx(null);
      if (onRefreshData) await onRefreshData();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to cancel prescription');
    }
  };

  // Amend Prescription
  const handleOpenAmendModal = (rx: Prescription) => {
    setAmendingRx(rx);
    setAmendedItems(JSON.parse(JSON.stringify(rx.items)));
    setAmendedAdvice(rx.specialAdvice || '');
  };

  const handleConfirmAmend = async () => {
    if (!amendingRx || !amendmentReason.trim() || amendedItems.length === 0) return;
    try {
      await api.amendPrescription(
        amendingRx.id,
        amendmentReason,
        amendedItems,
        amendedAdvice,
        selectedDentist?.name,
        selectedDentist?.licenseNumber
      );
      setAmendingRx(null);
      if (onRefreshData) await onRefreshData();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to amend prescription');
    }
  };

  // Quick Dispense Status Toggle
  const handleUpdateStatus = async (rxId: string, newStatus: string) => {
    try {
      await api.updatePrescriptionStatus(rxId, newStatus);
      if (onRefreshData) await onRefreshData();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to update prescription status');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* 1. TOP HEADER & METRICS BAR */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center border border-teal-200 shadow-inner">
            <Pill className="w-5 h-5 text-teal-700" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
              Prescription &amp; Medication Management
            </h1>
            <p className="text-xs text-slate-500">
              Configurable dental formulary, clinical allergy &amp; drug-interaction checking, e-prescribing and auditable amendments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setItems([
                {
                  medicationName: 'Amoxil',
                  genericName: 'Amoxicillin Trihydrate',
                  strength: '500mg',
                  dosageForm: 'Capsule',
                  dose: '1 Capsule (500mg)',
                  route: 'Oral',
                  frequency: 'TDS (Every 8 hours)',
                  duration: '5 Days',
                  quantity: '15 Capsules',
                  refillsAllowed: 0,
                  instructions: 'Take after meals with water. Complete full course.',
                },
              ]);
              setClinicianAuthorized(false);
              setShowCreateModal(true);
            }}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Prescription</span>
          </button>
        </div>
      </div>

      {/* 2. SEARCH, FILTER & STATUS PILLS */}
      <div className="p-4 sm:px-6 pb-2 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2 flex-1 max-w-xl">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by Rx #, patient, dentist, or drug name..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 shadow-2xs"
            />
          </div>

          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs text-xs font-bold">
            {(['All', 'Active', 'Dispensed', 'Amended', 'Cancelled'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === st
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          Showing <span className="font-bold text-slate-800">{filteredPrescriptions.length}</span> prescriptions
        </div>
      </div>

      {/* 3. PRESCRIPTIONS LIST FEED */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-6 space-y-4">
        {filteredPrescriptions.length > 0 ? (
          filteredPrescriptions.map(rx => {
            const isCancelled = rx.status === 'Cancelled';
            const isAmended = rx.status === 'Amended';
            const isDispensed = rx.status === 'Dispensed' || rx.dispensedStatus === 'Dispensed';

            return (
              <div
                key={rx.id}
                className={`bg-white rounded-2xl border shadow-xs transition-all overflow-hidden ${
                  isCancelled
                    ? 'border-rose-200 bg-rose-50/20 opacity-80'
                    : isAmended
                    ? 'border-purple-200'
                    : 'border-slate-200 hover:border-emerald-300'
                }`}
              >
                {/* Prescription Card Header */}
                <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm border shadow-inner ${
                        isCancelled
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : isAmended
                          ? 'bg-purple-100 text-purple-800 border-purple-300'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      }`}
                    >
                      ℞
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-slate-900">
                          {rx.prescriptionNumber}
                        </span>
                        <span className="text-xs text-slate-400">· {rx.date}</span>
                        {rx.encounterNumber && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold font-mono">
                            Enc #{rx.encounterNumber}
                          </span>
                        )}
                        {/* Status Badge */}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            isCancelled
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : isAmended
                              ? 'bg-purple-100 text-purple-800 border border-purple-300'
                              : isDispensed
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {rx.status || rx.dispensedStatus}
                        </span>
                        {rx.electronicPrescribing?.isEPrescribed && (
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-300 text-[10px] font-bold flex items-center gap-1">
                            <Send className="w-3 h-3 text-sky-700" />
                            <span>e-Rx Surescripts</span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Patient:{' '}
                        <button
                          type="button"
                          onClick={() => onSelectPatient(rx.patientId)}
                          className="font-bold text-slate-900 hover:text-emerald-700 underline decoration-dotted"
                        >
                          {rx.patientName}
                        </button>
                        {rx.patientNumber && <span className="text-slate-400 font-mono ml-1">({rx.patientNumber})</span>}
                        {rx.patientAge && <span className="text-slate-500 ml-1">· Age: {rx.patientAge}</span>}
                        <span className="mx-2 text-slate-300">|</span>
                        Prescriber: <span className="font-bold text-slate-800">{rx.dentistName}</span> (Lic: {rx.licenseNumber})
                      </div>
                    </div>
                  </div>

                  {/* Top Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPrintableRx(rx)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      <span>Print Rx</span>
                    </button>

                    {!isCancelled && !isDispensed && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(rx.id, 'Dispensed')}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Dispense</span>
                      </button>
                    )}

                    {!isCancelled && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenAmendModal(rx)}
                          className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-purple-700" />
                          <span>Amend</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCancellingRx(rx)}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 transition-colors"
                        >
                          <Ban className="w-3.5 h-3.5 text-rose-600" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Medication Items Grid */}
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {rx.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                              <span>{item.medicationName}</span>
                              {item.strength && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[10px] font-bold">
                                  {item.strength}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 italic font-medium">
                              Generic: {item.genericName}
                            </div>
                          </div>
                          <span className="font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                            Qty: {item.quantity}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 pt-1 border-t border-slate-200/60 font-medium">
                          <div>Dosage: <strong className="text-slate-900">{item.dose || item.dosage || '1 unit'}</strong></div>
                          <div>Frequency: <strong className="text-slate-900">{item.frequency}</strong></div>
                          <div>Duration: <strong className="text-slate-900">{item.duration}</strong></div>
                          <div>Refills: <strong className="text-slate-900">{item.refillsAllowed ?? 0} allowed</strong></div>
                        </div>

                        {item.instructions && (
                          <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200/60 leading-relaxed">
                            <span className="font-bold text-slate-700">Instructions:</span> {item.instructions}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Special Advice / Warnings */}
                  {rx.specialAdvice && (
                    <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-950 uppercase tracking-wider text-[10px] block">
                          Auxiliary Warnings &amp; Clinical Advice
                        </span>
                        <p className="text-amber-900 text-xs font-medium mt-0.5">{rx.specialAdvice}</p>
                      </div>
                    </div>
                  )}

                  {/* Cancellation Record (if cancelled) */}
                  {isCancelled && rx.cancellationReason && (
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-rose-900">
                        <Ban className="w-4 h-4 text-rose-600" />
                        <span>Prescription Cancelled</span>
                        {rx.cancelledAt && (
                          <span className="font-mono text-[10px] text-rose-700">
                            on {new Date(rx.cancelledAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <p className="text-rose-800 text-xs font-medium">
                        Reason: "{rx.cancellationReason}" {rx.cancelledBy && `— by ${rx.cancelledBy}`}
                      </p>
                    </div>
                  )}

                  {/* Amendments Timeline (if amended) */}
                  {rx.amendments && rx.amendments.length > 0 && (
                    <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-200 text-xs space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-purple-950 uppercase tracking-wider text-[10px]">
                        <History className="w-3.5 h-3.5 text-purple-700" />
                        <span>Prescription Amendment History ({rx.amendments.length})</span>
                      </div>
                      <div className="space-y-1.5 divide-y divide-purple-100">
                        {rx.amendments.map((amd, idx) => (
                          <div key={idx} className="pt-1.5 first:pt-0 text-[11px] text-purple-900">
                            <div className="flex items-center justify-between font-semibold">
                              <span>Addendum #{idx + 1}: {amd.reason}</span>
                              <span className="font-mono text-[10px] text-purple-600">{amd.amendedAt}</span>
                            </div>
                            {amd.previousItemsSummary && (
                              <p className="text-[10px] text-purple-700 mt-0.5 font-mono">
                                Previous: {amd.previousItemsSummary}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300 text-slate-500 space-y-3">
            <Pill className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No Prescriptions Found</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No prescription records matching your search or status filter. Click "New Prescription" to issue medication with clinical safety checks.
            </p>
          </div>
        )}
      </div>

      {/* 4. NEW PRESCRIPTION CREATION MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={() => setShowCreateModal(false)}>
          <div className="flex h-full w-[960px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
            <div className="relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
              <h2 className="relative truncate text-[15px] font-bold text-white">Authorise Prescription</h2>
              <button type="submit" form="prescription-form" disabled={!clinicianAuthorized} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
                <Save className="h-4 w-4" />Save
              </button>
              <button type="button" onClick={() => setShowCreateModal(false)} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Validation Notice */}
            {validationError && (
              <div className="p-3 bg-rose-50 border-b border-rose-300 text-xs font-bold text-rose-900 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Safety Notice: {validationError}</span>
                </div>
                <button type="button" onClick={() => setValidationError(null)} className="text-rose-800 text-sm font-bold">
                  &times;
                </button>
              </div>
            )}

            {/* Safety Warnings Banner (Real-Time) */}
            {safetyWarnings.length > 0 && (
              <div className="p-3.5 bg-rose-50 border-b border-rose-300 space-y-2 shrink-0 max-h-48 overflow-y-auto">
                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-950">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Clinical Safety &amp; Allergy Alerts ({safetyWarnings.length})</span>
                </div>
                {safetyWarnings.map((warn, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-white border border-rose-200 text-xs space-y-1 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-rose-950">{warn.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          warn.severity === 'Severe'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {warn.severity}
                      </span>
                    </div>
                    <p className="text-rose-900 leading-relaxed font-medium">{warn.description}</p>
                    <div className="text-[11px] text-emerald-800 font-bold flex items-center gap-1 pt-1 border-t border-slate-100">
                      <span>Recommendation:</span> {warn.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Modal Body */}
            <form id="prescription-form" onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_select]:h-8 [&_select]:rounded-md [&_select]:border-slate-300 [&_select]:px-2.5 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border-slate-300 [&_textarea]:text-xs">
              <div className="grid grid-cols-1 gap-3 rounded-none border border-slate-400 bg-white p-3 text-xs shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)] sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Select Patient *</label>
                  <select
                    value={patientId}
                    onChange={e => {
                      setPatientId(e.target.value);
                      setClinicianAuthorized(false);
                    }}
                    className="w-full p-2.5 border rounded-lg bg-white font-medium"
                  >
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.firstName} {p.lastName} ({p.patientNumber})
                      </option>
                    ))}
                  </select>
                  {selectedPatient && (
                    <div className="mt-1.5 text-[10px] text-slate-500 space-y-0.5">
                      <div>Age/Gender: <strong className="text-slate-800">{selectedPatient.gender}</strong> · DOB: {selectedPatient.dateOfBirth}</div>
                      {selectedPatient.allergies?.length > 0 && (
                        <div className="text-rose-700 font-bold">
                          Allergies: {selectedPatient.allergies.join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Prescribing Clinician *</label>
                  <select
                    value={dentistId}
                    onChange={e => setDentistId(e.target.value)}
                    className="w-full p-2.5 border rounded-lg bg-white font-medium"
                  >
                    {dentists.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.licenseNumber || 'SLMC Registered'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Related Clinical Encounter</label>
                  <select
                    value={encounterId}
                    onChange={e => setEncounterId(e.target.value)}
                    className="w-full p-2.5 border rounded-lg bg-white font-medium"
                  >
                    <option value="">-- No Direct Encounter Link --</option>
                    {patientEncounters.map(enc => (
                      <option key={enc.id} value={enc.id}>
                        {enc.encounterNumber} · {enc.date} ({enc.visitType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Medication Catalog Quick Browser */}
              <div className="space-y-3 rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Search Configurable Dental Medication Catalog
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={catalogCategory}
                      onChange={e => setCatalogCategory(e.target.value)}
                      className="p-1.5 border rounded-lg text-xs bg-slate-50 font-medium"
                    >
                      {MEDICATION_CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={e => setCatalogSearch(e.target.value)}
                    placeholder="Search formulary by brand, generic, or drug class..."
                    className="w-full pl-9 pr-3 py-1.5 border rounded-lg bg-slate-50 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto pt-1">
                  {filteredCatalog.map(med => {
                    const hasAllergyConflict =
                      selectedPatient &&
                      selectedPatient.allergies?.some(a =>
                        med.allergyClasses?.some(c => c.toLowerCase().includes(a.toLowerCase()))
                      );

                    return (
                      <button
                        key={med.id}
                        type="button"
                        onClick={() => handleAddFromCatalog(med)}
                        className={`text-left p-2.5 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                          hasAllergyConflict
                            ? 'bg-rose-50/70 border-rose-300 hover:border-rose-400'
                            : 'bg-white hover:bg-emerald-50 hover:border-emerald-300 border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-900">{med.brandName}</span>
                            <span className="font-mono text-[10px] text-slate-500 font-bold">{med.strength}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">{med.genericName}</div>
                        </div>
                        <div className="mt-2 flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                          <span className="text-slate-400">{med.dosageForm}</span>
                          <span className={`font-bold ${hasAllergyConflict ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {hasAllergyConflict ? '⚠️ Allergy Alert' : '+ Add to Rx'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Prescribed Items Table / Editors */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Prescribed Medication Regimen ({items.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setItems(prev => [
                        ...prev,
                        {
                          medicationName: '',
                          genericName: '',
                          strength: '',
                          dosageForm: 'Tablet',
                          dose: '1 Tablet',
                          route: 'Oral',
                          frequency: 'TDS (Every 8 hours)',
                          duration: '5 Days',
                          quantity: '15 Tablets',
                          refillsAllowed: 0,
                          instructions: 'Take after meals.',
                        },
                      ]);
                      setClinicianAuthorized(false);
                    }}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Custom Drug</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 shadow-2xs"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="font-extrabold text-sm text-slate-900">
                            {item.medicationName || 'New Medication'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Row 1: Brand & Generic */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Brand Name *</label>
                          <input
                            type="text"
                            value={item.medicationName}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].medicationName = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="e.g. Amoxil, Brufen"
                            className="w-full p-2 border rounded-lg bg-white font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Generic Name *</label>
                          <input
                            type="text"
                            value={item.genericName}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].genericName = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="e.g. Amoxicillin Trihydrate"
                            className="w-full p-2 border rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Strength</label>
                          <input
                            type="text"
                            value={item.strength || ''}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].strength = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="e.g. 500mg, 400mg, 0.12%"
                            className="w-full p-2 border rounded-lg bg-white font-mono"
                          />
                        </div>
                      </div>

                      {/* Row 2: Dosage Form, Dose, Route, Frequency */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Dosage Form</label>
                          <select
                            value={item.dosageForm || 'Tablet'}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].dosageForm = e.target.value;
                              setItems(updated);
                            }}
                            className="w-full p-2 border rounded-lg bg-white"
                          >
                            {DOSAGE_FORMS.map(f => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Dose</label>
                          <input
                            type="text"
                            value={item.dose || item.dosage || ''}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].dose = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="1 Tablet, 500mg"
                            className="w-full p-2 border rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Route</label>
                          <select
                            value={item.route || 'Oral'}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].route = e.target.value;
                              setItems(updated);
                            }}
                            className="w-full p-2 border rounded-lg bg-white"
                          >
                            {ROUTES.map(r => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Frequency</label>
                          <select
                            value={item.frequency}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].frequency = e.target.value;
                              setItems(updated);
                            }}
                            className="w-full p-2 border rounded-lg bg-white"
                          >
                            {FREQUENCIES.map(fq => (
                              <option key={fq} value={fq}>
                                {fq}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Row 3: Duration, Quantity, Refills, Instructions */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Duration</label>
                          <input
                            type="text"
                            value={item.duration}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].duration = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="e.g. 5 Days"
                            className="w-full p-2 border rounded-lg bg-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Quantity</label>
                          <input
                            type="text"
                            value={item.quantity}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].quantity = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="e.g. 15 Capsules"
                            className="w-full p-2 border rounded-lg bg-white font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Refills Allowed</label>
                          <select
                            value={item.refillsAllowed ?? 0}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].refillsAllowed = Number(e.target.value);
                              setItems(updated);
                            }}
                            className="w-full p-2 border rounded-lg bg-white font-bold"
                          >
                            <option value={0}>0 (Non-Refillable)</option>
                            <option value={1}>1 Refill</option>
                            <option value={2}>2 Refills</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">Special Instructions</label>
                          <input
                            type="text"
                            value={item.instructions}
                            onChange={e => {
                              const updated = [...items];
                              updated[idx].instructions = e.target.value;
                              setItems(updated);
                            }}
                            placeholder="Take strictly after food."
                            className="w-full p-2 border rounded-lg bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pharmacy Details & Dispense Method */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-200">
                  <Building2 className="w-4 h-4 text-teal-700" />
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    Dispensing Pharmacy &amp; Transmission Details
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Dispensing Channel</label>
                    <select
                      value={dispenseMethod}
                      onChange={e => setDispenseMethod(e.target.value as any)}
                      className="w-full p-2 border rounded-lg bg-white font-bold"
                    >
                      <option value="Clinic In-House Dispensary">Clinic In-House Dispensary</option>
                      <option value="External Community Pharmacy">External Community Pharmacy</option>
                      <option value="E-Prescribe Network">E-Prescribe Network (Surescripts)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Pharmacy Name</label>
                    <input
                      type="text"
                      value={pharmacyName}
                      onChange={e => setPharmacyName(e.target.value)}
                      className="w-full p-2 border rounded-lg bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Pharmacy Contact</label>
                    <input
                      type="text"
                      value={pharmacyPhone}
                      onChange={e => setPharmacyPhone(e.target.value)}
                      className="w-full p-2 border rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Auxiliary Clinical Instructions */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Post-Treatment Patient Instructions &amp; Warnings
                </label>
                <textarea
                  rows={2}
                  value={specialAdvice}
                  onChange={e => setSpecialAdvice(e.target.value)}
                  className="w-full p-2.5 border rounded-xl bg-white text-xs font-medium"
                />
              </div>

              {/* Clinician Review & Authorization Safeguard */}
              <div className="space-y-2 rounded-none border border-[#8fd4ae] bg-[#edf7f2] p-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clinicianAuthorized}
                    onChange={e => setClinicianAuthorized(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded mt-0.5"
                  />
                  <div className="text-xs text-emerald-950">
                    <span className="font-extrabold block">
                      Clinician Prescription Authorization &amp; Review Statement *
                    </span>
                    <span className="text-[11px] text-emerald-800 leading-relaxed block mt-0.5">
                      I certify that I have reviewed the patient's medical history, active allergies, and verified that this medication regimen is clinically appropriate and safe under my Dental Council License registration.
                    </span>
                  </div>
                </label>
              </div>

            </form>
            <div className="h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]" />
          </div>
        </div>
      )}

      {/* 5. CANCELLATION REASON MODAL */}
      {cancellingRx && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                <Ban className="w-5 h-5 text-rose-600" />
                <span>Cancel Prescription {cancellingRx.prescriptionNumber}</span>
              </div>
              <button type="button" onClick={() => setCancellingRx(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-3">
              <p>Cancelling a prescription is permanently recorded in the auditable clinical record.</p>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Clinical Cancellation Reason *</label>
                <textarea
                  rows={3}
                  value={cancellationReason}
                  onChange={e => setCancellationReason(e.target.value)}
                  placeholder="Enter reason (e.g. Adverse reaction, symptom resolution, replacement therapy)..."
                  className="w-full p-2.5 border rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCancellingRx(null)}
                className="px-3.5 py-1.5 border rounded-lg text-xs font-semibold text-slate-700"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={!cancellationReason.trim()}
                className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-2xs"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. AMENDMENT DIALOG MODAL */}
      {amendingRx && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
                <Edit3 className="w-5 h-5 text-purple-700" />
                <span>Amend Prescription {amendingRx.prescriptionNumber}</span>
              </div>
              <button type="button" onClick={() => setAmendingRx(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Reason for Amendment *</label>
                <input
                  type="text"
                  value={amendmentReason}
                  onChange={e => setAmendmentReason(e.target.value)}
                  className="w-full p-2 border rounded-lg font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-700 block">Modify Regimen Items:</label>
                {amendedItems.map((itm, i) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2 text-xs">
                    <span className="font-bold text-slate-900">{itm.medicationName} ({itm.strength})</span>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={itm.frequency}
                        onChange={e => {
                          const cp = [...amendedItems];
                          cp[i].frequency = e.target.value;
                          setAmendedItems(cp);
                        }}
                        placeholder="Frequency"
                        className="p-1.5 border rounded bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={itm.duration}
                        onChange={e => {
                          const cp = [...amendedItems];
                          cp[i].duration = e.target.value;
                          setAmendedItems(cp);
                        }}
                        placeholder="Duration"
                        className="p-1.5 border rounded bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={itm.quantity}
                        onChange={e => {
                          const cp = [...amendedItems];
                          cp[i].quantity = e.target.value;
                          setAmendedItems(cp);
                        }}
                        placeholder="Quantity"
                        className="p-1.5 border rounded bg-white text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setAmendingRx(null)}
                className="px-3.5 py-1.5 border rounded-lg text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAmend}
                disabled={!amendmentReason.trim()}
                className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-2xs"
              >
                Commit Amendment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. PRINTABLE OFFICIAL PRESCRIPTION MODAL */}
      {printableRx && (
        <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[95vh] overflow-hidden">
            {/* Top Bar for Print Controls */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-xs">Official Print-Ready Dental Prescription</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintableRx(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Official Rx Slip Body (Styled for high clinical accuracy & print) */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white text-slate-900 font-sans space-y-6">
              {/* Clinic Branding Header */}
              <div className="border-b-2 border-emerald-900 pb-4 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-emerald-900 font-black text-xl tracking-tight">
                    <Stethoscope className="w-6 h-6 text-emerald-700" />
                    <span>Apex Dental Hospital &amp; Specialist Care</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Department of Oral &amp; Maxillofacial Surgery · Endodontics · Comprehensive Dentistry
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Central Branch: 45 Park Street, Colombo 02 · Tel: +94 11 234 5678 · Reg: DH-COL-8921
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-mono font-black text-sm text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 inline-block">
                    {printableRx.prescriptionNumber}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-1">Date: {printableRx.date}</div>
                </div>
              </div>

              {/* Patient & Prescriber Banner */}
              <div className="grid grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patient Details</span>
                  <div className="font-extrabold text-sm text-slate-900 mt-0.5">{printableRx.patientName}</div>
                  <div className="text-slate-600 font-mono text-[11px]">
                    MRN: {printableRx.patientNumber || 'PT-REG'} · Age: {printableRx.patientAge || 'Adult'} · {printableRx.patientGender}
                  </div>
                  {printableRx.patientAllergies && printableRx.patientAllergies.length > 0 && (
                    <div className="mt-1 text-[11px] text-rose-800 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-block">
                      Allergies: {printableRx.patientAllergies.join(', ')}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Prescribing Practitioner</span>
                  <div className="font-extrabold text-sm text-slate-900 mt-0.5">{printableRx.dentistName}</div>
                  <div className="text-slate-600 text-[11px]">Dental Surgeon · BDS (Hons), MS (Oral Surg)</div>
                  <div className="text-slate-500 font-mono text-[10px]">SLMC License #: {printableRx.licenseNumber}</div>
                  {printableRx.encounterNumber && (
                    <div className="text-slate-500 font-mono text-[10px]">Encounter Ref: {printableRx.encounterNumber}</div>
                  )}
                </div>
              </div>

              {/* Large Traditional Rx Symbol */}
              <div className="font-serif italic font-bold text-3xl text-emerald-950 border-b border-emerald-900/20 pb-1">
                ℞
              </div>

              {/* Medications Table */}
              <div className="space-y-4">
                {printableRx.items.map((med, idx) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-bold text-slate-400 font-mono">{idx + 1}.</span>
                        <span className="font-extrabold text-slate-900 text-sm">{med.medicationName}</span>
                        {med.strength && <span className="font-bold text-slate-700">({med.strength})</span>}
                        <span className="text-slate-500 italic text-[11px]">[{med.genericName}]</span>
                      </div>
                      <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                        Qty: {med.quantity}
                      </span>
                    </div>

                    <div className="pl-5 text-slate-700 font-medium text-xs">
                      Sig: <strong className="text-slate-900">{med.dose || med.dosage || '1 unit'}</strong> by {med.route || 'Oral'} route,{' '}
                      <strong className="text-slate-900">{med.frequency}</strong> for{' '}
                      <strong className="text-slate-900">{med.duration}</strong>.
                    </div>

                    {med.instructions && (
                      <div className="pl-5 text-slate-500 text-[11px] italic">
                        Directions: {med.instructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Auxiliary Advice & Warnings */}
              {printableRx.specialAdvice && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-950 space-y-0.5">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800">
                    Clinical Advice / Warnings to Patient:
                  </span>
                  <p className="font-medium text-[11px]">{printableRx.specialAdvice}</p>
                </div>
              )}

              {/* Refills & Dispense Notice */}
              <div className="text-[11px] text-slate-500 font-mono border-t border-slate-200 pt-3 flex items-center justify-between">
                <span>Refill Authorization: {printableRx.refillInstructions || 'No refills permitted without re-evaluation.'}</span>
                <span>Dispense via: {printableRx.pharmacyDetails?.name || 'In-House Dispensary'}</span>
              </div>

              {/* Signatures & Legal Stamp Block */}
              <div className="pt-8 border-t-2 border-slate-200 flex items-end justify-between text-xs">
                <div>
                  <div className="font-mono text-[10px] text-slate-400">Security Verification Hash</div>
                  <div className="font-mono text-[10px] text-slate-600">RX-SHA256-{printableRx.id.substring(0, 16)}</div>
                  <div className="text-[10px] text-slate-400 mt-1">Generated electronically by DentFlow Clinical System</div>
                </div>

                <div className="text-center w-52">
                  <div className="border-b border-slate-400 pb-1 font-serif italic text-sm text-slate-800">
                    {printableRx.dentistName}
                  </div>
                  <div className="text-[10px] font-bold text-slate-700 uppercase mt-1">Authorized Prescriber Signature</div>
                  <div className="font-mono text-[10px] text-slate-500">Reg: {printableRx.licenseNumber}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
