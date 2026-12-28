import React, { useState, useEffect, useMemo } from 'react';
import {
  ToothNotation,
  ToothCondition,
  ToothSurface,
  ToothRecord,
  ToothFinding,
  ToothFindingCategory,
  ToothSurfaceFinding,
  TreatmentPlan,
  User,
} from '../../types/dental';
import {
  PERMANENT_TEETH,
  PRIMARY_TEETH,
  ALL_TEETH,
  ToothInfo,
  formatToothDisplay,
  getClinicPreferredNotation,
  setClinicPreferredNotation,
} from '../../utils/toothNotation';
import {
  Info,
  CheckCircle2,
  AlertTriangle,
  History,
  Plus,
  Save,
  Trash2,
  Printer,
  Layers,
  Settings,
  Eye,
  Camera,
  Activity,
  X,
  FileText,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface OdontogramProps {
  patientId: string;
  patientName: string;
  patientNumber?: string;
  patientDob?: string;
  patientGender?: string;
  toothRecords: ToothRecord[];
  treatmentPlans?: TreatmentPlan[];
  currentUser?: User;
  onUpdateFinding: (
    toothNumber: number,
    surface: ToothSurface | string,
    condition: ToothCondition,
    generalCondition: ToothCondition,
    notes: string,
    finding?: Partial<ToothFinding>
  ) => void;
  onDeleteFinding?: (toothNumber: number, findingId: string) => void;
  onUpdatePeriodontal: (
    toothNumber: number,
    depths: NonNullable<ToothRecord['periodontalDepths']>
  ) => void;
  readOnly?: boolean;
}

// Clinically accurate color palette & symbology conforming to international dental charting standards
export const CONDITION_METADATA: Record<
  ToothCondition,
  {
    bg: string;
    text: string;
    stroke: string;
    border: string;
    label: string;
    categoryDefault: ToothFindingCategory;
  }
> = {
  Healthy: {
    bg: '#FFFFFF',
    text: '#334155',
    stroke: '#94A3B8',
    border: '#CBD5E1',
    label: 'Healthy / Intact',
    categoryDefault: 'ExistingCondition',
  },
  Caries: {
    bg: '#F43F5E',
    text: '#FFFFFF',
    stroke: '#BE123C',
    border: '#E11D48',
    label: 'Active Caries / Decay',
    categoryDefault: 'ExistingCondition',
  },
  Composite: {
    bg: '#38BDF8',
    text: '#0F172A',
    stroke: '#0284C7',
    border: '#0369A1',
    label: 'Composite Restoration',
    categoryDefault: 'ExistingCondition',
  },
  Amalgam: {
    bg: '#64748B',
    text: '#FFFFFF',
    stroke: '#334155',
    border: '#1E293B',
    label: 'Amalgam Restoration',
    categoryDefault: 'ExistingCondition',
  },
  GIC: {
    bg: '#10B981',
    text: '#FFFFFF',
    stroke: '#059669',
    border: '#047857',
    label: 'Glass Ionomer (GIC)',
    categoryDefault: 'ExistingCondition',
  },
  ExistingRestoration: {
    bg: '#0284C7',
    text: '#FFFFFF',
    stroke: '#0369A1',
    border: '#075985',
    label: 'Existing Restoration (Other)',
    categoryDefault: 'ExistingCondition',
  },
  RootCanal: {
    bg: '#A855F7',
    text: '#FFFFFF',
    stroke: '#7E22CE',
    border: '#6B21A8',
    label: 'Root Canal Completed (RCT)',
    categoryDefault: 'CompletedProcedure',
  },
  RootCanalRequired: {
    bg: '#E9D5FF',
    text: '#6B21A8',
    stroke: '#9333EA',
    border: '#7E22CE',
    label: 'Root Canal Required (Planned)',
    categoryDefault: 'PlannedTreatment',
  },
  Crown: {
    bg: '#F59E0B',
    text: '#0F172A',
    stroke: '#B45309',
    border: '#92400E',
    label: 'Prosthetic Crown',
    categoryDefault: 'ExistingCondition',
  },
  BridgeAbutment: {
    bg: '#D97706',
    text: '#FFFFFF',
    stroke: '#92400E',
    border: '#78350F',
    label: 'Bridge Abutment',
    categoryDefault: 'ExistingCondition',
  },
  BridgePontic: {
    bg: '#FDE68A',
    text: '#78350F',
    stroke: '#D97706',
    border: '#B45309',
    label: 'Bridge Pontic (Artificial Tooth)',
    categoryDefault: 'ExistingCondition',
  },
  Implant: {
    bg: '#14B8A6',
    text: '#FFFFFF',
    stroke: '#0F766E',
    border: '#115E59',
    label: 'Dental Implant Fixture',
    categoryDefault: 'ExistingCondition',
  },
  Fracture: {
    bg: '#FB923C',
    text: '#FFFFFF',
    stroke: '#C2410C',
    border: '#9A3412',
    label: 'Fracture / Cusp Crack',
    categoryDefault: 'ExistingCondition',
  },
  Mobility: {
    bg: '#F87171',
    text: '#FFFFFF',
    stroke: '#DC2626',
    border: '#991B1B',
    label: 'Mobility (Hypermobility)',
    categoryDefault: 'ExistingCondition',
  },
  Missing: {
    bg: '#E2E8F0',
    text: '#64748B',
    stroke: '#94A3B8',
    border: '#64748B',
    label: 'Missing Tooth (Congenital/Unknown)',
    categoryDefault: 'ExistingCondition',
  },
  Extracted: {
    bg: '#CBD5E1',
    text: '#475569',
    stroke: '#64748B',
    border: '#475569',
    label: 'Extracted Previously',
    categoryDefault: 'CompletedProcedure',
  },
  PlannedExtraction: {
    bg: '#FECDD3',
    text: '#9F1239',
    stroke: '#E11D48',
    border: '#BE123C',
    label: 'Planned Extraction',
    categoryDefault: 'PlannedTreatment',
  },
  Impacted: {
    bg: '#C7D2FE',
    text: '#3730A3',
    stroke: '#6366F1',
    border: '#4F46E5',
    label: 'Impacted Tooth',
    categoryDefault: 'ExistingCondition',
  },
  PartiallyErupted: {
    bg: '#DDD6FE',
    text: '#5B21B6',
    stroke: '#8B5CF6',
    border: '#6D28D9',
    label: 'Partially Erupted',
    categoryDefault: 'ExistingCondition',
  },
  Sealant: {
    bg: '#A7F3D0',
    text: '#065F46',
    stroke: '#059669',
    border: '#047857',
    label: 'Fissure Sealant',
    categoryDefault: 'CompletedProcedure',
  },
  TemporaryRestoration: {
    bg: '#FEF08A',
    text: '#854D0E',
    stroke: '#CA8A04',
    border: '#A16207',
    label: 'Temporary Restoration (IRM/Cavit)',
    categoryDefault: 'CompletedProcedure',
  },
  Veneer: {
    bg: '#A5F3FC',
    text: '#155E75',
    stroke: '#0891B2',
    border: '#0E7490',
    label: 'Laminate Veneer',
    categoryDefault: 'ExistingCondition',
  },
  Calculus: {
    bg: '#FED7AA',
    text: '#9A3412',
    stroke: '#EA580C',
    border: '#C2410C',
    label: 'Supragingival / Subgingival Calculus',
    categoryDefault: 'ExistingCondition',
  },
  Abscess: {
    bg: '#FDA4AF',
    text: '#9F1239',
    stroke: '#E11D48',
    border: '#9F1239',
    label: 'Periapical Abscess / Lesion',
    categoryDefault: 'ExistingCondition',
  },
};

const RESTORATIVE_MATERIALS = [
  'Composite Resin (Light Cure)',
  'Dental Amalgam (High Copper)',
  'Glass Ionomer Cement (GIC)',
  'Resin-Modified GIC',
  'Porcelain / Ceramic',
  'Zirconia (Monolithic)',
  'Gold Alloy',
  'Base Metal Alloy',
  'Titanium Grade 4/5',
  'Temporary Zinc Oxide Eugenol (IRM)',
];

export const InteractiveOdontogram: React.FC<OdontogramProps> = ({
  patientId,
  patientName,
  patientNumber = 'PT-2026-0001',
  patientDob = '1988-04-12',
  patientGender = 'Male',
  toothRecords,
  treatmentPlans = [],
  currentUser,
  onUpdateFinding,
  onDeleteFinding,
  onUpdatePeriodontal,
  readOnly = false,
}) => {
  // Configured numbering notation (persisted to clinic preference)
  const [notation, setNotation] = useState<ToothNotation>(() => getClinicPreferredNotation());
  const [dentitionMode, setDentitionMode] = useState<'permanent' | 'primary' | 'mixed'>('permanent');
  const [viewMode, setViewMode] = useState<'chart' | 'periodontal'>('chart');
  const [showTreatmentOverlay, setShowTreatmentOverlay] = useState<boolean>(true);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [selectedTooth, setSelectedTooth] = useState<ToothInfo | null>(null);

  // Detail Panel / Finding Form State
  const [activeTab, setActiveTab] = useState<'findings' | 'periodontal' | 'history'>('findings');
  const [selectedSurface, setSelectedSurface] = useState<ToothSurface | 'whole' | 'crown' | 'root'>('occlusal');
  const [findingCategory, setFindingCategory] = useState<ToothFindingCategory>('ExistingCondition');
  const [selectedCondition, setSelectedCondition] = useState<ToothCondition>('Caries');
  const [overallToothCondition, setOverallToothCondition] = useState<ToothCondition>('Healthy');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('Composite Resin (Light Cure)');
  const [clinicalNotes, setClinicalNotes] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [mobilityGrade, setMobilityGrade] = useState<0 | 1 | 2 | 3>(0);
  const [furcationGrade, setFurcationGrade] = useState<0 | 1 | 2 | 3>(0);
  const [prefNotification, setPrefNotification] = useState<string | null>(null);

  // Periodontal 6-point probing state
  const [perioMB, setPerioMB] = useState(2);
  const [perioB, setPerioB] = useState(2);
  const [perioDB, setPerioDB] = useState(2);
  const [perioML, setPerioML] = useState(2);
  const [perioL, setPerioL] = useState(2);
  const [perioDL, setPerioDL] = useState(2);
  const [hasBOP, setHasBOP] = useState(false);
  const [hasSuppuration, setHasSuppuration] = useState(false);

  // Handle notation change and save as default clinic preference
  const handleNotationChange = (newNot: ToothNotation) => {
    setNotation(newNot);
    setClinicPreferredNotation(newNot);
    setPrefNotification(`Clinic preferred notation set to ${newNot}`);
    setTimeout(() => setPrefNotification(null), 3000);
  };

  // Synchronize active surface selection with tooth type (e.g. Incisors have incisal edge, molars have occlusal)
  useEffect(() => {
    if (selectedTooth) {
      if (selectedTooth.hasIncisalEdge && (selectedSurface === 'occlusal')) {
        setSelectedSurface('incisal');
      } else if (!selectedTooth.hasIncisalEdge && (selectedSurface === 'incisal')) {
        setSelectedSurface('occlusal');
      }
    }
  }, [selectedTooth]);

  // Lookup existing record for a tooth (matches either Universal or FDI)
  const getRecord = (universal: number | string): ToothRecord | undefined => {
    const tInfo = ALL_TEETH.find(t => String(t.universal) === String(universal));
    if (!tInfo) return undefined;

    return toothRecords.find(
      r =>
        String(r.toothNumber) === String(tInfo.universal) ||
        r.toothNumber === tInfo.fdi ||
        (typeof tInfo.universal === 'number' && r.toothNumber === tInfo.universal)
    );
  };

  // Find planned treatments in patient's active treatment plans that correspond to a tooth
  const getPlannedProceduresForTooth = (tooth: ToothInfo) => {
    const planned: { planTitle: string; procedureName: string; cost: number }[] = [];
    treatmentPlans.forEach(plan => {
      plan.items.forEach(item => {
        if (
          item.toothNumber &&
          (String(item.toothNumber) === String(tooth.universal) || item.toothNumber === tooth.fdi) &&
          item.status !== 'Completed'
        ) {
          planned.push({
            planTitle: plan.title,
            procedureName: item.procedureName,
            cost: item.estimatedCost,
          });
        }
      });
    });
    return planned;
  };

  const handleSelectTooth = (tooth: ToothInfo) => {
    setSelectedTooth(tooth);
    const rec = getRecord(tooth.universal);

    if (rec) {
      setOverallToothCondition(rec.generalCondition || 'Healthy');
      setClinicalNotes(rec.notes || '');
      setMobilityGrade(rec.mobilityGrade ?? 0);
      setFurcationGrade(rec.furcationGrade ?? 0);

      if (rec.periodontalDepths) {
        setPerioMB(rec.periodontalDepths.mesioBuccal);
        setPerioB(rec.periodontalDepths.midBuccal);
        setPerioDB(rec.periodontalDepths.distoBuccal);
        setPerioML(rec.periodontalDepths.mesioLingual);
        setPerioL(rec.periodontalDepths.midLingual);
        setPerioDL(rec.periodontalDepths.distoLingual);
        setHasBOP(rec.periodontalDepths.bleedingOnProbing);
        setHasSuppuration(rec.periodontalDepths.suppuration ?? false);
      } else {
        setPerioMB(2);
        setPerioB(2);
        setPerioDB(2);
        setPerioML(2);
        setPerioL(2);
        setPerioDL(2);
        setHasBOP(false);
        setHasSuppuration(false);
      }
    } else {
      setOverallToothCondition('Healthy');
      setClinicalNotes('');
      setMobilityGrade(0);
      setFurcationGrade(0);
      setPerioMB(2);
      setPerioB(2);
      setPerioDB(2);
      setPerioML(2);
      setPerioL(2);
      setPerioDL(2);
      setHasBOP(false);
      setHasSuppuration(false);
    }
  };

  // Add / Save a Finding (supports multi-status per tooth)
  const handleSaveFinding = () => {
    if (!selectedTooth) return;

    const findingId = `tf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const surfaceVal = selectedSurface as ToothSurface;
    const isWholeTooth = selectedSurface === 'whole' || selectedSurface === 'crown' || selectedSurface === 'root';

    // If whole tooth condition like Crown, RootCanal, Missing, Implant, set overall
    let newGeneral = overallToothCondition;
    if (['Crown', 'RootCanal', 'Missing', 'Extracted', 'PlannedExtraction', 'Implant'].includes(selectedCondition)) {
      newGeneral = selectedCondition;
    }

    const findingPayload: Partial<ToothFinding> = {
      id: findingId,
      toothNumber: typeof selectedTooth.universal === 'number' ? selectedTooth.universal : selectedTooth.fdi,
      surface: selectedSurface,
      condition: selectedCondition,
      category: findingCategory,
      material: selectedMaterial,
      notes: clinicalNotes,
      attachmentUrl: attachmentUrl || undefined,
      diagnosedDate: new Date().toISOString().split('T')[0],
      dentistName: currentUser?.name || 'Dr. Clinical Attending',
      status: 'Active',
    };

    onUpdateFinding(
      typeof selectedTooth.universal === 'number' ? selectedTooth.universal : selectedTooth.fdi,
      isWholeTooth ? 'occlusal' : surfaceVal,
      selectedCondition,
      newGeneral,
      clinicalNotes,
      findingPayload
    );

    // Reset notes and URL after saving
    setClinicalNotes('');
    setAttachmentUrl('');
  };

  // Save Periodontal Probing
  const handleSavePeriodontal = () => {
    if (!selectedTooth) return;

    onUpdatePeriodontal(
      typeof selectedTooth.universal === 'number' ? selectedTooth.universal : selectedTooth.fdi,
      {
        mesioBuccal: Number(perioMB),
        midBuccal: Number(perioB),
        distoBuccal: Number(perioDB),
        mesioLingual: Number(perioML),
        midLingual: Number(perioL),
        distoLingual: Number(perioDL),
        bleedingOnProbing: hasBOP,
        suppuration: hasSuppuration,
      }
    );
  };

  // Delete / Resolve a finding
  const handleDeleteFindingItem = (findingId: string) => {
    if (!selectedTooth || !onDeleteFinding) return;
    onDeleteFinding(
      typeof selectedTooth.universal === 'number' ? selectedTooth.universal : selectedTooth.fdi,
      findingId
    );
  };

  // Color & symbol calculation for tooth surfaces (respects multi-findings)
  const getSurfaceVisual = (
    rec: ToothRecord | undefined,
    surface: ToothSurface,
    tooth: ToothInfo
  ): { fill: string; stroke: string; isDashed?: boolean; title?: string } => {
    if (!rec) return { fill: '#FFFFFF', stroke: '#94A3B8' };

    // Missing / Extracted
    if (rec.generalCondition === 'Missing' || rec.generalCondition === 'Extracted') {
      return { fill: '#F1F5F9', stroke: '#CBD5E1' };
    }

    // 1. Check if finding exists in multi-findings array
    if (rec.findings && rec.findings.length > 0) {
      const surfaceFinding = rec.findings.find(
        f => (f.surface === surface || (surface === 'incisal' && f.surface === 'occlusal') || (surface === 'occlusal' && f.surface === 'incisal')) && f.status === 'Active'
      );
      if (surfaceFinding) {
        const meta = CONDITION_METADATA[surfaceFinding.condition] || CONDITION_METADATA.Healthy;
        const isPlanned = surfaceFinding.category === 'PlannedTreatment';
        return {
          fill: meta.bg,
          stroke: isPlanned ? '#F59E0B' : meta.stroke,
          isDashed: isPlanned,
          title: `${surfaceFinding.condition} (${surfaceFinding.category})`,
        };
      }
    }

    // 2. Fallback to legacy surfaces list
    const legacyFinding = rec.surfaces?.find(
      s => s.surface === surface || (surface === 'incisal' && s.surface === 'occlusal')
    );
    if (legacyFinding) {
      const meta = CONDITION_METADATA[legacyFinding.condition] || CONDITION_METADATA.Healthy;
      return { fill: meta.bg, stroke: meta.stroke, title: legacyFinding.condition };
    }

    // 3. Whole crown conditions
    if (rec.generalCondition === 'Crown') {
      return { fill: '#FEF3C7', stroke: '#D97706', title: 'Prosthetic Crown' };
    }
    if (rec.generalCondition === 'RootCanal') {
      return { fill: '#FAF5FF', stroke: '#C084FC', title: 'Root Canal Treated' };
    }

    return { fill: '#FFFFFF', stroke: '#94A3B8' };
  };

  // Collect all recorded findings across all teeth for reporting & summary
  const allRecordedFindings = useMemo(() => {
    const list: {
      tooth: ToothInfo;
      surface: string;
      condition: ToothCondition;
      category: ToothFindingCategory;
      material?: string;
      notes?: string;
      diagnosedDate: string;
      dentistName: string;
      id: string;
    }[] = [];

    toothRecords.forEach(rec => {
      const tooth = ALL_TEETH.find(t => t.universal === rec.toothNumber || t.fdi === rec.toothNumber);
      if (!tooth) return;

      // From findings array
      if (rec.findings && rec.findings.length > 0) {
        rec.findings.forEach(f => {
          list.push({
            tooth,
            surface: f.surface || 'Whole Tooth',
            condition: f.condition,
            category: f.category || 'ExistingCondition',
            material: f.material,
            notes: f.notes,
            diagnosedDate: f.diagnosedDate || '2026-10-30',
            dentistName: f.dentistName || 'Attending Dentist',
            id: f.id,
          });
        });
      } else {
        // From surfaces
        rec.surfaces?.forEach((s, idx) => {
          list.push({
            tooth,
            surface: s.surface,
            condition: s.condition,
            category: 'ExistingCondition',
            notes: s.notes,
            diagnosedDate: s.diagnosedDate || '2026-10-30',
            dentistName: 'Attending Dentist',
            id: `legacy-${rec.toothNumber}-${idx}`,
          });
        });
        if (rec.generalCondition && rec.generalCondition !== 'Healthy') {
          list.push({
            tooth,
            surface: 'Whole Tooth',
            condition: rec.generalCondition,
            category: rec.generalCondition === 'PlannedExtraction' ? 'PlannedTreatment' : 'ExistingCondition',
            notes: rec.notes,
            diagnosedDate: '2026-10-30',
            dentistName: 'Attending Dentist',
            id: `gen-${rec.toothNumber}`,
          });
        }
      }
    });

    return list;
  }, [toothRecords]);

  // Filter teeth based on dentition mode
  const maxillaryPermanent = PERMANENT_TEETH.filter(t => t.arch === 'maxillary');
  const mandibularPermanent = PERMANENT_TEETH.filter(t => t.arch === 'mandibular');
  const maxillaryPrimary = PRIMARY_TEETH.filter(t => t.arch === 'maxillary');
  const mandibularPrimary = PRIMARY_TEETH.filter(t => t.arch === 'mandibular');

  // Render an individual anatomical SVG tooth with multiple roots & 5 anatomical surfaces
  const renderToothVisual = (tooth: ToothInfo) => {
    const rec = getRecord(tooth.universal);
    const isSelected = selectedTooth?.universal === tooth.universal;
    const isUpper = tooth.arch === 'maxillary';
    const isAnterior = tooth.isIncisor || tooth.isCanine;

    // Conditions
    const isMissing = rec?.generalCondition === 'Missing' || rec?.generalCondition === 'Extracted';
    const isPlannedExtraction = rec?.generalCondition === 'PlannedExtraction';
    const hasRCT = rec?.generalCondition === 'RootCanal';
    const rctRequired = rec?.generalCondition === 'RootCanalRequired';
    const isImplant = rec?.generalCondition === 'Implant';
    const isCrown = rec?.generalCondition === 'Crown';
    const isBridge = rec?.generalCondition === 'BridgeAbutment' || rec?.generalCondition === 'BridgePontic';
    const hasFracture = rec?.generalCondition === 'Fracture' || rec?.findings?.some(f => f.condition === 'Fracture');
    const isImpacted = rec?.generalCondition === 'Impacted';

    // Planned treatment overlay check
    const plannedFromTreatmentPlans = showTreatmentOverlay ? getPlannedProceduresForTooth(tooth) : [];
    const hasPlannedFindings = showTreatmentOverlay && rec?.findings?.some(f => f.category === 'PlannedTreatment');
    const hasPlannedOverlay = plannedFromTreatmentPlans.length > 0 || hasPlannedFindings || isPlannedExtraction;

    // Tooth surface colors
    // In dental charting, for Upper Jaw: Buccal is toward the cheek (outer/top), Lingual/Palatal is inner.
    // For Lower Jaw: Lingual is inner (top in graphic), Buccal is outer (bottom in graphic).
    // Midline: Mesial is toward midline. On Right quadrant (viewer left), Mesial is right. On Left quadrant (viewer right), Mesial is left.
    const isRightSide = tooth.side === 'right';
    const leftSurface: ToothSurface = isRightSide ? 'distal' : 'mesial';
    const rightSurface: ToothSurface = isRightSide ? 'mesial' : 'distal';
    const topSurface: ToothSurface = isUpper ? 'buccal' : 'lingual';
    const bottomSurface: ToothSurface = isUpper ? 'lingual' : 'buccal';
    const centerSurface: ToothSurface = isAnterior ? 'incisal' : 'occlusal';

    const visualTop = getSurfaceVisual(rec, topSurface, tooth);
    const visualBottom = getSurfaceVisual(rec, bottomSurface, tooth);
    const visualLeft = getSurfaceVisual(rec, leftSurface, tooth);
    const visualRight = getSurfaceVisual(rec, rightSurface, tooth);
    const visualCenter = getSurfaceVisual(rec, centerSurface, tooth);

    // Root paths based on rootCount
    const rootCount = tooth.rootCount;

    return (
      <div
        key={String(tooth.universal)}
        onClick={() => handleSelectTooth(tooth)}
        className={`group relative flex flex-col items-center p-1 rounded-xl cursor-pointer transition-all duration-150 select-none ${
          isSelected
            ? 'bg-emerald-100 ring-2 ring-emerald-600 shadow-md scale-105 z-20'
            : hasPlannedOverlay
            ? 'bg-amber-50/90 ring-1 ring-amber-400/80 hover:bg-amber-100/80 hover:scale-102'
            : 'hover:bg-slate-100 hover:shadow-xs hover:scale-102'
        }`}
        title={`${tooth.name} (FDI: ${tooth.fdi}, Univ: ${tooth.universal}, Palmer: ${tooth.palmer})`}
      >
        {/* Top Label (Notation or Perio Pocket) */}
        <div className="flex items-center gap-0.5 justify-center h-4.5 mb-0.5">
          {viewMode === 'periodontal' && rec?.periodontalDepths ? (
            <span
              className={`text-[9.5px] font-mono font-bold leading-none ${
                Math.max(
                  rec.periodontalDepths.mesioBuccal,
                  rec.periodontalDepths.midBuccal,
                  rec.periodontalDepths.distoBuccal
                ) >= 4
                  ? 'text-rose-600 bg-rose-50 px-1 py-0.5 rounded border border-rose-200'
                  : 'text-slate-600'
              }`}
            >
              {rec.periodontalDepths.mesioBuccal}-{rec.periodontalDepths.midBuccal}-{rec.periodontalDepths.distoBuccal}
              {rec.periodontalDepths.bleedingOnProbing && <span className="text-rose-500 ml-0.5">🩸</span>}
            </span>
          ) : (
            <span
              className={`text-[11px] font-black font-mono transition-colors ${
                isSelected
                  ? 'text-emerald-900'
                  : hasPlannedOverlay
                  ? 'text-amber-800 font-extrabold'
                  : 'text-slate-700 group-hover:text-emerald-800'
              }`}
            >
              {formatToothDisplay(tooth.universal, notation)}
            </span>
          )}
        </div>

        {/* Anatomical Upper Roots Graphic (Pointing Upward for Maxillary) */}
        {isUpper && (
          <div className="w-10 h-6 flex justify-center items-end relative overflow-visible mb-0.5">
            {isImplant ? (
              // Titanium Implant Fixture
              <div className="w-4 h-6 flex flex-col items-center justify-end">
                <div className="w-3.5 h-5 rounded-t-sm bg-linear-to-b from-teal-700 via-teal-600 to-teal-500 border border-teal-800 relative flex flex-col justify-evenly">
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                </div>
              </div>
            ) : rootCount === 3 ? (
              // 3 Roots for Upper Molars
              <svg viewBox="0 0 40 24" className="w-10 h-6 overflow-visible">
                {/* Mesiobuccal root */}
                <path
                  d="M10,24 Q6,12 8,2 Q10,0 12,2 Q14,14 16,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M10,23 Q9,12 10,4" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
                {/* Palatal (Center/Longest) root */}
                <path
                  d="M17,24 Q18,8 20,0 Q22,0 23,8 Q24,16 25,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#CBD5E1'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M21,23 Q21,10 21,3" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
                {/* Distobuccal root */}
                <path
                  d="M26,24 Q28,14 30,2 Q32,0 34,2 Q36,12 32,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M32,23 Q33,12 32,4" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
                {rctRequired && <line x1="8" y1="2" x2="34" y2="24" stroke="#BE123C" strokeWidth="1.5" strokeDasharray="2 2" />}
              </svg>
            ) : rootCount === 2 ? (
              // 2 Roots (Upper 1st PM)
              <svg viewBox="0 0 32 24" className="w-8 h-6 overflow-visible">
                <path
                  d="M8,24 Q7,10 10,2 Q12,0 13,2 Q15,12 16,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M11,23 Q11,10 11.5,4" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
                <path
                  d="M17,24 Q18,12 20,2 Q22,0 24,2 Q26,10 25,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#CBD5E1'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M21,23 Q22,10 22,4" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
              </svg>
            ) : (
              // Single Tapered Root (Anteriors & Premolars)
              <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible">
                <path
                  d="M7,24 Q9,10 11,1 Q13,0 14,1 Q16,10 18,24 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M12.5,23 Q12.5,10 12.5,3" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" />}
                {rctRequired && <line x1="12.5" y1="2" x2="12.5" y2="23" stroke="#BE123C" strokeWidth="1.8" strokeDasharray="2 2" />}
              </svg>
            )}
          </div>
        )}

        {/* 5-Surface Crown SVG */}
        <div className="relative w-10.5 h-10.5">
          <svg viewBox="0 0 50 50" className="w-full h-full drop-shadow-xs overflow-visible">
            {/* Missing or Extracted Tooth: Cross graphic */}
            {isMissing ? (
              <g>
                <rect x="4" y="4" width="42" height="42" rx="4" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3 3" />
                <line x1="6" y1="6" x2="44" y2="44" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="44" y1="6" x2="6" y2="44" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                {/* Crown Border Indicator */}
                {isCrown && (
                  <rect
                    x="1"
                    y="1"
                    width="48"
                    height="48"
                    rx="6"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                )}

                {/* Bridge Pontic Indicator */}
                {isBridge && (
                  <rect
                    x="2"
                    y="2"
                    width="46"
                    height="46"
                    rx="5"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                )}

                {/* Top Surface Polygon (Buccal for Upper, Lingual for Lower) */}
                <polygon
                  points="2,2 48,2 34,15 16,15"
                  fill={visualTop.fill}
                  stroke={visualTop.stroke}
                  strokeWidth="1.2"
                  strokeDasharray={visualTop.isDashed ? '3 2' : undefined}
                />

                {/* Bottom Surface Polygon (Lingual for Upper, Buccal for Lower) */}
                <polygon
                  points="16,35 34,35 48,48 2,48"
                  fill={visualBottom.fill}
                  stroke={visualBottom.stroke}
                  strokeWidth="1.2"
                  strokeDasharray={visualBottom.isDashed ? '3 2' : undefined}
                />

                {/* Left Surface Polygon */}
                <polygon
                  points="2,2 16,15 16,35 2,48"
                  fill={visualLeft.fill}
                  stroke={visualLeft.stroke}
                  strokeWidth="1.2"
                  strokeDasharray={visualLeft.isDashed ? '3 2' : undefined}
                />

                {/* Right Surface Polygon */}
                <polygon
                  points="48,2 48,48 34,35 34,15"
                  fill={visualRight.fill}
                  stroke={visualRight.stroke}
                  strokeWidth="1.2"
                  strokeDasharray={visualRight.isDashed ? '3 2' : undefined}
                />

                {/* Center Surface (Incisal bar for Anteriors, Occlusal table for Posteriors) */}
                {isAnterior ? (
                  <polygon
                    points="16,21 34,21 34,29 16,29"
                    fill={visualCenter.fill}
                    stroke={visualCenter.stroke}
                    strokeWidth="1.4"
                    strokeDasharray={visualCenter.isDashed ? '3 2' : undefined}
                  />
                ) : (
                  <rect
                    x="16"
                    y="15"
                    width="18"
                    height="20"
                    fill={visualCenter.fill}
                    stroke={visualCenter.stroke}
                    strokeWidth="1.4"
                    strokeDasharray={visualCenter.isDashed ? '3 2' : undefined}
                  />
                )}

                {/* Fracture Crack Overlay */}
                {hasFracture && (
                  <path
                    d="M12,4 L20,18 L16,28 L30,46"
                    stroke="#EA580C"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="bevel"
                    fill="none"
                  />
                )}

                {/* Planned Extraction Cross */}
                {isPlannedExtraction && (
                  <g>
                    <line x1="6" y1="6" x2="44" y2="44" stroke="#E11D48" strokeWidth="2.5" strokeDasharray="3 2" />
                    <line x1="44" y1="6" x2="6" y2="44" stroke="#E11D48" strokeWidth="2.5" strokeDasharray="3 2" />
                  </g>
                )}

                {/* Impacted Direction Arrow */}
                {isImpacted && (
                  <path
                    d="M6,10 L16,25 L6,40"
                    stroke="#4F46E5"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                )}
              </g>
            )}
          </svg>

          {/* Planned Treatment Floating Badge */}
          {hasPlannedOverlay && (
            <span
              className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[8px] font-black shadow-xs ring-1 ring-white animate-pulse"
              title="Has Planned Treatment / Procedure"
            >
              Tx
            </span>
          )}

          {/* Hypermobility Badge */}
          {rec?.mobilityGrade && rec.mobilityGrade > 0 && (
            <span className="absolute -bottom-1 -left-1 px-1 py-0.2 rounded bg-rose-600 text-white text-[8px] font-mono font-bold leading-none shadow-xs">
              M{rec.mobilityGrade}
            </span>
          )}

          {/* Furcation Badge */}
          {rec?.furcationGrade && rec.furcationGrade > 0 && (
            <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-indigo-600 text-white text-[8px] font-mono font-bold leading-none shadow-xs">
              F{rec.furcationGrade}
            </span>
          )}
        </div>

        {/* Anatomical Lower Roots Graphic (Pointing Downward for Mandibular) */}
        {!isUpper && (
          <div className="w-10 h-6 flex justify-center items-start relative overflow-visible mt-0.5">
            {isImplant ? (
              // Titanium Implant Fixture
              <div className="w-4 h-6 flex flex-col items-center justify-start">
                <div className="w-3.5 h-5 rounded-b-sm bg-linear-to-b from-teal-500 via-teal-600 to-teal-700 border border-teal-800 relative flex flex-col justify-evenly">
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                  <div className="w-full h-px bg-teal-300" />
                </div>
              </div>
            ) : rootCount === 2 ? (
              // 2 Roots for Mandibular Molars
              <svg viewBox="0 0 36 24" className="w-9 h-6 overflow-visible">
                {/* Mesial root */}
                <path
                  d="M10,0 Q7,12 8,22 Q10,24 12,22 Q14,12 16,0 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M11,1 Q10,12 10.5,21" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
                {/* Distal root */}
                <path
                  d="M20,0 Q22,12 24,22 Q26,24 28,22 Q29,12 26,0 Z"
                  fill={hasRCT ? '#FAF5FF' : '#CBD5E1'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M24,1 Q25,12 25.5,21" stroke="#7E22CE" strokeWidth="1.5" strokeLinecap="round" />}
              </svg>
            ) : (
              // Single Tapered Root (Lower Anteriors & Premolars)
              <svg viewBox="0 0 24 24" className="w-6 h-6 overflow-visible">
                <path
                  d="M7,0 Q9,14 11,23 Q13,24 14,23 Q16,14 18,0 Z"
                  fill={hasRCT ? '#FAF5FF' : '#E2E8F0'}
                  stroke={hasRCT ? '#9333EA' : '#94A3B8'}
                  strokeWidth="1.2"
                />
                {hasRCT && <path d="M12.5,1 Q12.5,14 12.5,21" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" />}
                {rctRequired && <line x1="12.5" y1="1" x2="12.5" y2="22" stroke="#BE123C" strokeWidth="1.8" strokeDasharray="2 2" />}
              </svg>
            )}
          </div>
        )}

        {/* Bottom Label (Condition / Lingual Probing) */}
        <div className="flex items-center gap-0.5 justify-center h-4 mt-0.5 max-w-[56px] truncate">
          {viewMode === 'periodontal' && rec?.periodontalDepths ? (
            <span
              className={`text-[9.5px] font-mono font-bold leading-none ${
                Math.max(
                  rec.periodontalDepths.mesioLingual,
                  rec.periodontalDepths.midLingual,
                  rec.periodontalDepths.distoLingual
                ) >= 4
                  ? 'text-rose-600 bg-rose-50 px-1 py-0.5 rounded border border-rose-200'
                  : 'text-slate-600'
              }`}
            >
              {rec.periodontalDepths.mesioLingual}-{rec.periodontalDepths.midLingual}-{rec.periodontalDepths.distoLingual}
            </span>
          ) : (
            <span className="text-[10px] text-slate-500 font-medium truncate">
              {rec?.generalCondition && rec.generalCondition !== 'Healthy'
                ? rec.generalCondition
                : rec?.findings?.length
                ? `${rec.findings.length} Finding${rec.findings.length > 1 ? 's' : ''}`
                : 'Healthy'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6">
      {/* 1. TOP TOOLBAR & CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Interactive Dental Odontogram</h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              Live Clinical Chart
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-finding dental charting · {patientName} ({patientNumber}) · Click any tooth to record surface conditions, planned treatments, or perio depths.
          </p>
        </div>

        {/* Global Toolbar Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Treatment Plan Overlay Toggle */}
          <button
            type="button"
            onClick={() => setShowTreatmentOverlay(!showTreatmentOverlay)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
              showTreatmentOverlay
                ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Toggle highlighting planned treatments and proposed procedures"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tx Overlay</span>
            <span className={`w-2 h-2 rounded-full ${showTreatmentOverlay ? 'bg-white' : 'bg-slate-400'}`} />
          </button>

          {/* View Mode Toggle (Chart vs Perio) */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                viewMode === 'chart'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Surface Findings
            </button>
            <button
              onClick={() => setViewMode('periodontal')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                viewMode === 'periodontal'
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Periodontal Charting
            </button>
          </div>

          {/* Tooth Numbering System Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['FDI', 'UNIVERSAL', 'PALMER'] as ToothNotation[]).map(not => (
              <button
                key={not}
                onClick={() => handleNotationChange(not)}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                  notation === not
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={`Switch to ${not} notation system`}
              >
                {not}
              </button>
            ))}
          </div>

          {/* Dentition Selector (Permanent / Deciduous / Mixed) */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              onClick={() => setDentitionMode('permanent')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                dentitionMode === 'permanent' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Permanent (32)
            </button>
            <button
              onClick={() => setDentitionMode('primary')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                dentitionMode === 'primary' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Primary (20)
            </button>
            <button
              onClick={() => setDentitionMode('mixed')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                dentitionMode === 'mixed' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Mixed (52)
            </button>
          </div>

          {/* Print Ready Button */}
          <button
            onClick={() => setShowPrintModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
            title="Open printable odontogram report"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Odontogram</span>
          </button>
        </div>
      </div>

      {/* Notification Toast for Preference Saving */}
      {prefNotification && (
        <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{prefNotification}</span>
          </div>
          <button onClick={() => setPrefNotification(null)} className="text-emerald-700 hover:text-emerald-900">
            &times;
          </button>
        </div>
      )}

      {/* 2. DENTAL ARCH VISUALIZATION CONTAINER */}
      <div className="overflow-x-auto py-2">
        <div className="min-w-[940px] max-w-5xl mx-auto space-y-6">

          {/* UPPER JAW (MAXILLARY ARCH) */}
          <div className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 px-3">
              <span className="text-emerald-800 flex items-center gap-1">
                <span>PATIENT RIGHT</span>
                <span className="text-[10px] text-slate-400 font-normal">(Quadrant 1 · UR)</span>
              </span>
              <span className="font-extrabold text-slate-800 uppercase tracking-widest text-xs px-3 py-0.5 bg-white rounded-full border border-slate-200 shadow-xs">
                Upper Jaw · Maxillary Arch
              </span>
              <span className="text-emerald-800 flex items-center gap-1">
                <span className="text-[10px] text-slate-400 font-normal">(Quadrant 2 · UL)</span>
                <span>PATIENT LEFT</span>
              </span>
            </div>

            {/* Primary Teeth Row (if Primary or Mixed mode) */}
            {(dentitionMode === 'primary' || dentitionMode === 'mixed') && (
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider text-center">
                  Primary / Deciduous Arch (A to J · 55 to 65)
                </div>
                <div className="flex justify-center gap-1.5 sm:gap-2">
                  {maxillaryPrimary.map(t => renderToothVisual(t))}
                </div>
              </div>
            )}

            {/* Permanent Teeth Row (if Permanent or Mixed mode) */}
            {(dentitionMode === 'permanent' || dentitionMode === 'mixed') && (
              <div className="space-y-1">
                {dentitionMode === 'mixed' && (
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center pt-2 border-t border-slate-200">
                    Permanent Adult Arch (1 to 16 · 18 to 28)
                  </div>
                )}
                <div className="grid grid-cols-16 gap-1 sm:gap-1.5 justify-center items-center">
                  {maxillaryPermanent.map(t => renderToothVisual(t))}
                </div>
              </div>
            )}
          </div>

          {/* MIDLINE OCCLUSAL PLANE DIVIDER */}
          <div className="flex items-center justify-center gap-4 text-xs font-semibold text-slate-400 py-1">
            <div className="h-px bg-linear-to-r from-transparent via-slate-300 to-slate-300 flex-1" />
            <div className="flex items-center gap-2 px-4 py-1.5 bg-white border border-slate-200 rounded-full shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Midline Occlusal Plane · Incisal Contact
              </span>
            </div>
            <div className="h-px bg-linear-to-r from-slate-300 via-slate-300 to-transparent flex-1" />
          </div>

          {/* LOWER JAW (MANDIBULAR ARCH) */}
          <div className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
            {/* Permanent Teeth Row (if Permanent or Mixed mode) */}
            {(dentitionMode === 'permanent' || dentitionMode === 'mixed') && (
              <div className="space-y-1">
                <div className="grid grid-cols-16 gap-1 sm:gap-1.5 justify-center items-center">
                  {mandibularPermanent.map(t => renderToothVisual(t))}
                </div>
                {dentitionMode === 'mixed' && (
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider text-center pb-2 border-b border-slate-200">
                    Permanent Adult Arch (17 to 32 · 38 to 48)
                  </div>
                )}
              </div>
            )}

            {/* Primary Teeth Row (if Primary or Mixed mode) */}
            {(dentitionMode === 'primary' || dentitionMode === 'mixed') && (
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider text-center">
                  Primary / Deciduous Arch (K to T · 75 to 85)
                </div>
                <div className="flex justify-center gap-1.5 sm:gap-2">
                  {mandibularPrimary.map(t => renderToothVisual(t))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs font-bold text-slate-600 px-3">
              <span className="text-emerald-800 flex items-center gap-1">
                <span>PATIENT RIGHT</span>
                <span className="text-[10px] text-slate-400 font-normal">(Quadrant 4 · LR)</span>
              </span>
              <span className="font-extrabold text-slate-800 uppercase tracking-widest text-xs px-3 py-0.5 bg-white rounded-full border border-slate-200 shadow-xs">
                Lower Jaw · Mandibular Arch
              </span>
              <span className="text-emerald-800 flex items-center gap-1">
                <span className="text-[10px] text-slate-400 font-normal">(Quadrant 3 · LL)</span>
                <span>PATIENT LEFT</span>
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* 3. CLINICAL CONDITIONS COLOR & SYMBOLOGY LEGEND */}
      <div className="pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-emerald-700" />
            <span>Clinical Conditions & Symbology Legend</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Colors follow international ADA / FDI digital charting standards
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          {Object.entries(CONDITION_METADATA).map(([key, meta]) => (
            <div
              key={key}
              className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors"
            >
              <span
                className="w-3.5 h-3.5 rounded-sm shrink-0 border"
                style={{ backgroundColor: meta.bg, borderColor: meta.stroke }}
              />
              <span className="text-slate-700 font-medium truncate text-[11px]" title={meta.label}>
                {meta.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. SELECTED TOOTH MULTI-FINDING DETAIL PANEL */}
      {selectedTooth && (
        <div className="mt-6 p-5 rounded-2xl bg-slate-50 border-2 border-emerald-600/60 shadow-lg animate-fadeIn">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-emerald-800 to-teal-900 text-white flex flex-col items-center justify-center font-black font-mono shadow-md">
                <span className="text-base leading-none">{formatToothDisplay(selectedTooth.universal, notation)}</span>
                <span className="text-[9px] font-normal opacity-80">{selectedTooth.palmer}</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">{selectedTooth.name}</h3>
                  {selectedTooth.isPrimary && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      Primary
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Universal: #{selectedTooth.universal} · FDI: {selectedTooth.fdi} · Palmer: {selectedTooth.palmer} ({selectedTooth.palmerCode}) · {selectedTooth.quadrant} Quadrant · {selectedTooth.rootCount} Roots · {selectedTooth.hasIncisalEdge ? 'Incisal Edge' : 'Occlusal Surface'}
                </p>
              </div>
            </div>

            {/* Panel Tabs */}
            <div className="flex items-center gap-2">
              <div className="flex items-center p-1 bg-white rounded-lg border border-slate-200 shadow-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('findings')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === 'findings' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Surface Findings
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('periodontal')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === 'periodontal' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Periodontal Probing
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    activeTab === 'history' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  History ({getRecord(selectedTooth.universal)?.history?.length || 0})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTooth(null)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                title="Close panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* TAB 1: SURFACE FINDINGS (MULTI-STATUS CLINICAL MODEL) */}
          {activeTab === 'findings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
              {/* Left Column: Record New Finding Form */}
              <div className="lg:col-span-7 space-y-4 bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>Record New Tooth Finding / Condition</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Multiple findings supported per tooth</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Category Selection */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Clinical Category</label>
                    <select
                      value={findingCategory}
                      onChange={e => setFindingCategory(e.target.value as ToothFindingCategory)}
                      className="w-full text-xs font-medium rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="ExistingCondition">Existing Condition (Clinical Baseline)</option>
                      <option value="PlannedTreatment">Planned Treatment (Proposed Work)</option>
                      <option value="CompletedProcedure">Completed Procedure (Treated)</option>
                    </select>
                  </div>

                  {/* Condition Selection */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Tooth Condition / Finding</label>
                    <select
                      value={selectedCondition}
                      onChange={e => {
                        const val = e.target.value as ToothCondition;
                        setSelectedCondition(val);
                        // Auto-set default category
                        if (CONDITION_METADATA[val]) {
                          setFindingCategory(CONDITION_METADATA[val].categoryDefault);
                        }
                      }}
                      className="w-full text-xs font-medium rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                    >
                      {Object.entries(CONDITION_METADATA).map(([c, val]) => (
                        <option key={c} value={c}>{val.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Surface Selection Buttons */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700">Affected Anatomical Surface</label>
                    <span className="text-[10px] text-slate-400">Select specific surface or whole tooth</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {(
                      [
                        'mesial',
                        selectedTooth.hasIncisalEdge ? 'incisal' : 'occlusal',
                        'distal',
                        'buccal',
                        'lingual',
                        'whole',
                      ] as (ToothSurface | 'whole')[]
                    ).map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSurface(s)}
                        className={`px-2.5 py-1.5 text-xs font-bold rounded-lg capitalize border text-center transition-all ${
                          selectedSurface === s
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {s === 'whole' ? 'Whole Tooth' : s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Material Dropdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Restorative Material / Substrate</label>
                    <select
                      value={selectedMaterial}
                      onChange={e => setSelectedMaterial(e.target.value)}
                      className="w-full text-xs font-medium rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                    >
                      {RESTORATIVE_MATERIALS.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Overall Tooth Clinical Status</label>
                    <select
                      value={overallToothCondition}
                      onChange={e => setOverallToothCondition(e.target.value as ToothCondition)}
                      className="w-full text-xs font-medium rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                    >
                      {Object.entries(CONDITION_METADATA).map(([c, val]) => (
                        <option key={c} value={c}>{val.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Clinical Notes & Attachment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Clinical Diagnostic Notes</label>
                    <input
                      type="text"
                      value={clinicalNotes}
                      onChange={e => setClinicalNotes(e.target.value)}
                      placeholder="e.g. D1 incipient enamel caries, tender to percussion"
                      className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Radiograph / Image Attachment URL</label>
                    <div className="flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-slate-400 shrink-0" />
                      <input
                        type="url"
                        value={attachmentUrl}
                        onChange={e => setAttachmentUrl(e.target.value)}
                        placeholder="https://pacs.clinic.local/radiographs/xray123.jpg"
                        className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Save Finding Action Button */}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleSaveFinding}
                    className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all mt-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>Record Tooth Finding to Chart</span>
                  </button>
                )}
              </div>

              {/* Right Column: Active Findings on this Tooth (Multi-Finding List) */}
              <div className="lg:col-span-5 space-y-3 bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <span>Active Findings ({getRecord(selectedTooth.universal)?.findings?.length || getRecord(selectedTooth.universal)?.surfaces?.length || 0})</span>
                    </h4>
                    <span className="text-[10px] text-slate-400">Multi-Status breakdown</span>
                  </div>

                  <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
                    {getRecord(selectedTooth.universal)?.findings && getRecord(selectedTooth.universal)!.findings!.length > 0 ? (
                      getRecord(selectedTooth.universal)!.findings!.map(f => {
                        const meta = CONDITION_METADATA[f.condition] || CONDITION_METADATA.Healthy;
                        return (
                          <div
                            key={f.id}
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 space-y-1.5 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.stroke }}
                                />
                                <span className="text-xs font-bold text-slate-900">{f.condition}</span>
                                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                                  {f.surface}
                                </span>
                              </div>

                              {onDeleteFinding && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFindingItem(f.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1 rounded"
                                  title="Delete / Resolve Finding"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-slate-500">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  f.category === 'PlannedTreatment'
                                    ? 'bg-amber-100 text-amber-800'
                                    : f.category === 'CompletedProcedure'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {f.category === 'PlannedTreatment' ? 'Planned Tx' : f.category === 'CompletedProcedure' ? 'Completed' : 'Existing'}
                              </span>
                              {f.material && <span>· {f.material}</span>}
                            </div>

                            {f.notes && (
                              <p className="text-[11px] text-slate-600 italic">"{f.notes}"</p>
                            )}

                            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                              <span>{f.diagnosedDate}</span>
                              <span>{f.dentistName}</span>
                            </div>
                          </div>
                        );
                      })
                    ) : getRecord(selectedTooth.universal)?.surfaces?.length ? (
                      getRecord(selectedTooth.universal)!.surfaces.map((s, idx) => (
                        <div key={idx} className="p-2 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                          <span className="font-semibold capitalize text-slate-800">{s.surface}</span>
                          <span className="px-2 py-0.5 rounded text-white text-[10px] font-bold" style={{ backgroundColor: CONDITION_METADATA[s.condition]?.stroke || '#64748B' }}>
                            {s.condition}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-xs text-slate-400 italic">
                        No active findings recorded for this tooth. It is currently categorized as Healthy.
                      </div>
                    )}
                  </div>
                </div>

                {/* Overall Tooth Status Card */}
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase block">General Tooth Status</span>
                    <span className="font-extrabold text-slate-900">{getRecord(selectedTooth.universal)?.generalCondition || 'Healthy'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase block">Probing Depth Range</span>
                    <span className="font-mono font-bold text-slate-700">
                      {getRecord(selectedTooth.universal)?.periodontalDepths
                        ? `${Math.min(
                            getRecord(selectedTooth.universal)!.periodontalDepths!.mesioBuccal,
                            getRecord(selectedTooth.universal)!.periodontalDepths!.distoLingual
                          )}-${Math.max(
                            getRecord(selectedTooth.universal)!.periodontalDepths!.mesioBuccal,
                            getRecord(selectedTooth.universal)!.periodontalDepths!.distoLingual
                          )} mm`
                        : '2-3 mm (Norm)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERIODONTAL 6-POINT PROBING */}
          {activeTab === 'periodontal' && (
            <div className="pt-5 space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 max-w-3xl mx-auto">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-600" />
                      <span>6-Point Periodontal Pocket Depth Charting (mm)</span>
                    </h4>
                    <p className="text-xs text-slate-500">Record pocket depths from the gingival margin to the base of the sulcus.</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1 font-semibold text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> &le; 3mm Normal
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-rose-700 ml-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> &ge; 4mm Pocket
                    </span>
                  </div>
                </div>

                {/* Buccal / Facial Probing */}
                <div>
                  <span className="text-xs font-bold text-slate-800 block mb-2">Buccal / Facial Probing Depths</span>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Mesiobuccal (MB)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioMB}
                        onChange={e => setPerioMB(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioMB >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Mid-Buccal (B)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioB}
                        onChange={e => setPerioB(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioB >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Distobuccal (DB)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioDB}
                        onChange={e => setPerioDB(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioDB >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Lingual / Palatal Probing */}
                <div>
                  <span className="text-xs font-bold text-slate-800 block mb-2">Lingual / Palatal Probing Depths</span>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Mesiolingual (ML)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioML}
                        onChange={e => setPerioML(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioML >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Mid-Lingual (L)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioL}
                        onChange={e => setPerioL(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioL >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">Distolingual (DL)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={perioDL}
                        onChange={e => setPerioDL(Number(e.target.value))}
                        className={`w-full text-center text-sm font-mono font-bold p-2 border rounded-lg ${
                          perioDL >= 4 ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Bleeding on Probing (BOP) & Suppuration & Hypermobility */}
                <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={hasBOP}
                      onChange={e => setHasBOP(e.target.checked)}
                      className="rounded text-rose-600 focus:ring-rose-500"
                    />
                    <span className="text-xs font-bold text-rose-800">Bleeding on Probing (BOP)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100">
                    <input
                      type="checkbox"
                      checked={hasSuppuration}
                      onChange={e => setHasSuppuration(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-xs font-bold text-amber-800">Suppuration / Exudate</span>
                  </label>

                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Tooth Mobility (Miller's)</label>
                    <select
                      value={mobilityGrade}
                      onChange={e => setMobilityGrade(Number(e.target.value) as 0 | 1 | 2 | 3)}
                      className="w-full text-xs font-semibold p-1.5 border rounded-lg bg-white"
                    >
                      <option value={0}>Grade 0 (Physiological)</option>
                      <option value={1}>Grade I (&le; 1mm horizontal)</option>
                      <option value={2}>Grade II (&gt; 1mm horizontal)</option>
                      <option value={3}>Grade III (Vertical depression)</option>
                    </select>
                  </div>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleSavePeriodontal}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all mt-4"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save 6-Point Periodontal Examination Data</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: COMPLETE TOOTH HISTORY TIMELINE */}
          {activeTab === 'history' && (
            <div className="pt-5 space-y-3">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs max-w-3xl mx-auto space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-600" />
                    <span>Encounter History & Previous States for Tooth #{selectedTooth.universal}</span>
                  </h4>
                  <span className="text-xs text-slate-500">Immutable clinical audit log</span>
                </div>

                {getRecord(selectedTooth.universal)?.history && getRecord(selectedTooth.universal)!.history.length > 0 ? (
                  <div className="space-y-3 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-200">
                    {getRecord(selectedTooth.universal)!.history.map((h, i) => (
                      <div key={i} className="relative pl-8 space-y-1">
                        <div className="absolute left-2 top-1.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{h.procedureName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{h.date}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Condition recorded: <span className="font-semibold text-slate-800">{h.condition}</span> · Clinician: {h.dentistName}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-xs text-slate-400 italic">
                    No historical procedures recorded yet for this tooth.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. PRINT-READY ODONTOGRAM REPORT MODAL */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Print Dialog Toolbar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 no-print">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-black text-slate-900">Print-Ready Odontogram Report</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Send to Printer (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Printable Content Section */}
            <div className="print-area space-y-6">
              {/* Clinic Header */}
              <div className="flex items-center justify-between pb-4 border-b-2 border-slate-900">
                <div>
                  <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">Apex Dental Hospital & Oral Health Center</h1>
                  <p className="text-xs text-slate-600">Department of Comprehensive Dental Surgery & Charting</p>
                  <p className="text-[11px] text-slate-500">120 Medical Boulevard, Suite 400 · Phone: +94 11 234 5678 · contact@apexdental.lk</p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider">Official Odontogram</div>
                  <div className="text-[11px] text-slate-500 font-mono">Date: {new Date().toLocaleDateString()}</div>
                  <div className="text-[11px] text-slate-500 font-mono">Notation: {notation}</div>
                </div>
              </div>

              {/* Patient Profile Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Name</span>
                  <span className="font-extrabold text-slate-900">{patientName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Patient Number</span>
                  <span className="font-mono font-bold text-slate-900">{patientNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Date of Birth / Gender</span>
                  <span className="font-semibold text-slate-900">{patientDob} ({patientGender})</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Attending Clinician</span>
                  <span className="font-semibold text-slate-900">{currentUser?.name || 'Dr. Clinical Attending'}</span>
                </div>
              </div>

              {/* Detailed Findings Table */}
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2">
                  Clinical Findings & Diagnostic Summary ({allRecordedFindings.length} Active Records)
                </h4>
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Tooth (FDI / Univ / Palmer)</th>
                      <th className="p-2">Surface</th>
                      <th className="p-2">Condition / Finding</th>
                      <th className="p-2">Category</th>
                      <th className="p-2">Material / Notes</th>
                      <th className="p-2">Diagnosed Date</th>
                      <th className="p-2">Clinician</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allRecordedFindings.length > 0 ? (
                      allRecordedFindings.map((f, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-2 font-mono font-bold">
                            FDI {f.tooth.fdi} (#{f.tooth.universal}) · {f.tooth.palmer}
                          </td>
                          <td className="p-2 capitalize font-semibold text-slate-700">{f.surface}</td>
                          <td className="p-2 font-bold text-slate-900">{f.condition}</td>
                          <td className="p-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                f.category === 'PlannedTreatment'
                                  ? 'bg-amber-100 text-amber-800'
                                  : f.category === 'CompletedProcedure'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {f.category}
                            </span>
                          </td>
                          <td className="p-2 text-slate-600">
                            {f.material ? `${f.material}` : ''}
                            {f.notes ? ` (${f.notes})` : ''}
                          </td>
                          <td className="p-2 font-mono text-[11px] text-slate-500">{f.diagnosedDate}</td>
                          <td className="p-2 text-slate-700">{f.dentistName}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-400 italic">
                          No abnormal dental conditions or findings recorded. All teeth intact.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Doctor Signature Block */}
              <div className="pt-8 grid grid-cols-2 gap-8 border-t border-slate-200">
                <div>
                  <p className="text-[11px] text-slate-500">
                    This clinical odontogram is an official electronic health record generated by DentFlow DMS.
                    Findings are recorded in accordance with international FDI World Dental Federation criteria.
                  </p>
                </div>
                <div className="text-right space-y-6">
                  <div className="inline-block border-b-2 border-slate-900 w-64 pb-1">
                    <span className="text-xs font-bold text-slate-900">{currentUser?.name || 'Dr. Qualified Dental Surgeon'}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Qualified Dental Surgeon Signature & Official Clinic Stamp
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
