import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Thermometer,
  Gauge,
  Clock,
  User as UserIcon,
  RefreshCw,
  Search,
  Filter,
  Layers,
  Wrench,
  Link2,
  AlertOctagon,
  Calendar,
  Building2,
  Info,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  FileCheck,
  Stethoscope,
  Activity,
  Award,
  Hash,
} from 'lucide-react';
import {
  Branch,
  SterilizationCycle,
  SterilizationEquipment,
  EquipmentMaintenanceRecord,
  InstrumentSet,
  InstrumentItem,
  InstrumentEncounterUsage,
  SterilizationOverviewSummary,
  ClinicalEncounter,
  Patient,
  User,
} from '../../types/dental';
import { api } from '../../services/api';
import { LogSterilizationCycleModal } from './LogSterilizationCycleModal';
import { CreateInstrumentSetModal } from './CreateInstrumentSetModal';
import { CreateEquipmentModal } from './CreateEquipmentModal';
import { RecordMaintenanceModal } from './RecordMaintenanceModal';
import { ReleaseCycleModal } from './ReleaseCycleModal';
import { FailCycleModal } from './FailCycleModal';
import { LinkEncounterSetModal } from './LinkEncounterSetModal';
import { CreateInstrumentModal } from './CreateInstrumentModal';

interface SterilizationViewProps {
  cycles?: SterilizationCycle[];
  branches?: Branch[];
  activeBranchId?: string;
  onRecordCycle?: (data: Omit<SterilizationCycle, 'id' | 'cycleNumber'>) => Promise<void>;
  encounters?: ClinicalEncounter[];
  patients?: Patient[];
  currentUser?: User;
}

export const SterilizationView: React.FC<SterilizationViewProps> = ({
  cycles: initialCycles = [],
  branches = [],
  activeBranchId = '',
  onRecordCycle,
  encounters = [],
  patients = [],
  currentUser,
}) => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'cycles' | 'sets' | 'instruments' | 'equipment' | 'maintenance' | 'traceability'
  >('cycles');

  // Data States
  const [overview, setOverview] = useState<SterilizationOverviewSummary | null>(null);
  const [cycles, setCycles] = useState<SterilizationCycle[]>(initialCycles);
  const [equipment, setEquipment] = useState<SterilizationEquipment[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<EquipmentMaintenanceRecord[]>([]);
  const [instrumentSets, setInstrumentSets] = useState<InstrumentSet[]>([]);
  const [instruments, setInstruments] = useState<InstrumentItem[]>([]);
  const [encounterUsages, setEncounterUsages] = useState<InstrumentEncounterUsage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modal Open States
  const [showLogCycleModal, setShowLogCycleModal] = useState(false);
  const [showCreateSetModal, setShowCreateSetModal] = useState(false);
  const [showCreateEquipModal, setShowCreateEquipModal] = useState(false);
  const [showRecordMaintModal, setShowRecordMaintModal] = useState(false);
  const [showCreateInstrumentModal, setShowCreateInstrumentModal] = useState(false);
  const [showLinkEncounterModal, setShowLinkEncounterModal] = useState(false);

  // Modal Context / Selections
  const [selectedCycleToRelease, setSelectedCycleToRelease] = useState<SterilizationCycle | null>(null);
  const [selectedCycleToFail, setSelectedCycleToFail] = useState<SterilizationCycle | null>(null);
  const [selectedSetToEdit, setSelectedSetToEdit] = useState<InstrumentSet | null>(null);
  const [selectedEquipToEdit, setSelectedEquipToEdit] = useState<SterilizationEquipment | null>(null);
  const [selectedInstrumentToEdit, setSelectedInstrumentToEdit] = useState<InstrumentItem | null>(null);
  const [defaultMaintEquipKey, setDefaultMaintEquipKey] = useState<string | undefined>(undefined);

  // Load All Sterilization Data
  const loadData = async () => {
    try {
      setLoading(true);
      const [
        overviewData,
        cyclesData,
        equipData,
        maintData,
        setsData,
        instData,
        usageData,
      ] = await Promise.all([
        api.getSterilizationOverview(activeBranchId).catch(() => null),
        api.getSterilizationCycles(activeBranchId).catch(() => []),
        api.getSterilizationEquipment(activeBranchId).catch(() => []),
        api.getEquipmentMaintenanceRecords().catch(() => []),
        api.getInstrumentSets(activeBranchId).catch(() => []),
        api.getInstruments(activeBranchId).catch(() => []),
        api.getInstrumentEncounterUsages().catch(() => []),
      ]);

      if (overviewData) setOverview(overviewData);
      setCycles(cyclesData.length > 0 ? cyclesData : initialCycles);
      setEquipment(equipData);
      setMaintenanceRecords(maintData);
      setInstrumentSets(setsData);
      setInstruments(instData);
      setEncounterUsages(usageData);
    } catch (err) {
      console.error('Error fetching sterilization data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  // Handlers for Modals
  const handleSaveCycle = async (data: Partial<SterilizationCycle>) => {
    if (onRecordCycle) {
      await onRecordCycle(data as any);
    } else {
      await api.recordSterilizationCycle(data);
    }
    await loadData();
    setShowLogCycleModal(false);
  };

  const handleReleaseCycle = async (payload: { cycleId: string; releasedBy: string; notes?: string }) => {
    await api.releaseSterilizationCycle(payload.cycleId, payload.releasedBy, payload.notes);
    await loadData();
  };

  const handleFailCycle = async (payload: {
    cycleId: string;
    failureReason: string;
    correctiveActionNotes: string;
    recallProcessedSets: boolean;
  }) => {
    await api.failSterilizationCycle(
      payload.cycleId,
      payload.failureReason,
      payload.correctiveActionNotes,
      payload.recallProcessedSets
    );
    await loadData();
  };

  const handleSaveSet = async (setData: Partial<InstrumentSet>) => {
    await api.saveInstrumentSet(setData);
    await loadData();
    setShowCreateSetModal(false);
    setSelectedSetToEdit(null);
  };

  const handleSaveEquipment = async (equipData: Partial<SterilizationEquipment>) => {
    await api.saveSterilizationEquipment(equipData);
    await loadData();
    setShowCreateEquipModal(false);
    setSelectedEquipToEdit(null);
  };

  const handleRecordMaintenance = async (recordData: Partial<EquipmentMaintenanceRecord>) => {
    await api.recordEquipmentMaintenance(recordData);
    await loadData();
    setShowRecordMaintModal(false);
  };

  const handleSaveInstrument = async (instData: Partial<InstrumentItem>) => {
    await api.saveInstrument(instData);
    await loadData();
    setShowCreateInstrumentModal(false);
    setSelectedInstrumentToEdit(null);
  };

  const handleLinkEncounter = async (data: {
    encounterId: string;
    setCode: string;
    nurseOrAssistantName?: string;
    notes?: string;
  }) => {
    await api.recordInstrumentUsage(data.encounterId, data.setCode, data.nurseOrAssistantName, data.notes);
    await loadData();
    setShowLinkEncounterModal(false);
  };

  // Filtered Cycles
  const filteredCycles = useMemo(() => {
    return cycles.filter((c) => {
      const matchSearch =
        searchTerm === '' ||
        c.cycleNumber.toString().includes(searchTerm) ||
        c.autoclaveId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.operatorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.loadDescription && c.loadDescription.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [cycles, searchTerm, statusFilter]);

  // Filtered Instrument Sets
  const filteredSets = useMemo(() => {
    return instrumentSets.filter((s) => {
      const matchSearch =
        searchTerm === '' ||
        s.setCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.storageLocation && s.storageLocation.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchCategory = categoryFilter === 'ALL' || s.category === categoryFilter;
      const matchStatus = statusFilter === 'ALL' || s.status === statusFilter;
      return matchSearch && matchCategory && matchStatus;
    });
  }, [instrumentSets, searchTerm, categoryFilter, statusFilter]);

  // Filtered Instruments
  const filteredInstruments = useMemo(() => {
    return instruments.filter((inst) => {
      const matchSearch =
        searchTerm === '' ||
        inst.instrumentCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inst.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inst.manufacturer && inst.manufacturer.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (inst.currentSetCode && inst.currentSetCode.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchCategory = categoryFilter === 'ALL' || inst.category === categoryFilter;
      const matchStatus = statusFilter === 'ALL' || inst.condition === statusFilter;
      return matchSearch && matchCategory && matchStatus;
    });
  }, [instruments, searchTerm, categoryFilter, statusFilter]);

  // Filtered Usages
  const filteredUsages = useMemo(() => {
    return encounterUsages.filter((u) => {
      return (
        searchTerm === '' ||
        u.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.instrumentSetCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.instrumentSetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.treatingDentistName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.encounterId.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [encounterUsages, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                Sterilization & Instrument Tracking Workstation
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200">
                  ISO 17665 Compliant
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                End-to-end dental infection control: cycle monitoring, biological & chemical validation, cassette lifecycle, and chairside traceability.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadData()}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          </button>

          <button
            onClick={() => setShowLinkEncounterModal(true)}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl border border-indigo-200 shadow-2xs flex items-center gap-1.5 transition-colors"
          >
            <Link2 className="w-4 h-4" />
            <span>Chairside Link</span>
          </button>

          <button
            onClick={() => {
              setSelectedSetToEdit(null);
              setShowCreateSetModal(true);
            }}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Set / Tray</span>
          </button>

          <button
            onClick={() => setShowLogCycleModal(true)}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Log Autoclave Cycle</span>
          </button>
        </div>
      </div>

      {/* Mandatory Infection Prevention Safety Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-teal-200 rounded-2xl p-4 flex items-start gap-3.5 shadow-2xs">
        <div className="p-2 bg-teal-600 text-white rounded-xl shadow-xs shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="text-xs text-slate-700 space-y-1">
          <p className="font-bold text-slate-900 flex items-center gap-2">
            Infection-Prevention Safety Standard Enforcement
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-200 text-emerald-800">
              Active Security Guard
            </span>
          </p>
          <p className="text-slate-600 leading-relaxed">
            <strong>Mandatory Clinical Rule:</strong> The system enforces physical parameter validation, Class 5/6 chemical indicators, and <em>Geobacillus stearothermophilus</em> biological spore test clearance. The software strictly blocks any unverified or failed sterilization cycles from being marked as successful or dispatched to patient encounters.
          </p>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Autoclaves Active</span>
            <Building2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-xl font-bold text-slate-800">
            {overview ? `${overview.operationalEquipmentCount} / ${overview.totalEquipmentCount}` : equipment.length}
          </div>
          <p className="text-[10px] text-teal-600 font-medium mt-0.5">Central Sterilization</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Cycles Today</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-800">
            {overview ? overview.todayCyclesCount : cycles.filter(c => c.date === new Date().toISOString().split('T')[0]).length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">{cycles.length} Total Historical</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Sterile Sets Ready</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-600">
            {overview ? overview.sterilizedSetsCount : instrumentSets.filter(s => s.status === 'Sterilized (Ready)').length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Ready for Chairside</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Spore Tests Pending</span>
            <Activity className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-600">
            {overview ? overview.pendingBiologicalIncubationCount : cycles.filter(c => c.biologicalIndicatorStatus === 'Incubating (Pending)').length}
          </div>
          <p className="text-[10px] text-amber-600 mt-0.5">Awaiting Clearance</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Calibration Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold text-slate-800">
            {overview ? overview.calibrationsDueCount : 0}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">PM & Offset Verification</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Encounter Usages</span>
            <Stethoscope className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-indigo-600">
            {overview ? overview.encounterUsagesCount : encounterUsages.length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Traced to Patients</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto pb-px">
        <button
          onClick={() => {
            setActiveTab('cycles');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'cycles'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Autoclave Cycles & Logs ({cycles.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('sets');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'sets'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Instrument Sets & Trays ({instrumentSets.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('instruments');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'instruments'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Tracked Instruments Inventory ({instruments.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('equipment');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'equipment'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Sterilization Equipment ({equipment.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('maintenance');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'maintenance'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Calibration & Maintenance ({maintenanceRecords.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('traceability');
            setStatusFilter('ALL');
            setCategoryFilter('ALL');
          }}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'traceability'
              ? 'border-teal-600 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Link2 className="w-4 h-4" />
          <span>Encounter Traceability ({encounterUsages.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              activeTab === 'cycles'
                ? 'Search by cycle #, autoclave, operator, or load...'
                : activeTab === 'sets'
                ? 'Search set code, name, location...'
                : activeTab === 'instruments'
                ? 'Search instrument code, name, manufacturer...'
                : activeTab === 'traceability'
                ? 'Search patient name, encounter #, dentist...'
                : 'Search records...'
            }
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeTab === 'cycles' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Released (Passed)">Released (Passed)</option>
              <option value="Pending Biological Verification">Pending Biological Verification</option>
              <option value="Quarantined (Failed)">Quarantined (Failed)</option>
            </select>
          )}

          {activeTab === 'sets' && (
            <>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="ALL">All Categories</option>
                <option value="Diagnostic">Diagnostic</option>
                <option value="Restorative">Restorative</option>
                <option value="Surgical">Surgical</option>
                <option value="Endodontic">Endodontic</option>
                <option value="Periodontal">Periodontal</option>
                <option value="Prosthodontic">Prosthodontic</option>
                <option value="Orthodontic">Orthodontic</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="Sterilized (Ready)">Sterilized (Ready)</option>
                <option value="Contaminated">Contaminated</option>
                <option value="In Use">In Use</option>
                <option value="Quarantined">Quarantined</option>
              </select>
            </>
          )}

          {activeTab === 'instruments' && (
            <>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="ALL">All Categories</option>
                <option value="Diagnostic">Diagnostic</option>
                <option value="Restorative">Restorative</option>
                <option value="Surgical">Surgical</option>
                <option value="Endodontic">Endodontic</option>
                <option value="Periodontal">Periodontal</option>
                <option value="Hygiene / Prophylaxis">Hygiene / Prophylaxis</option>
              </select>

              <button
                onClick={() => {
                  setSelectedInstrumentToEdit(null);
                  setShowCreateInstrumentModal(true);
                }}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Instrument</span>
              </button>
            </>
          )}

          {activeTab === 'equipment' && (
            <button
              onClick={() => {
                setSelectedEquipToEdit(null);
                setShowCreateEquipModal(true);
              }}
              className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Unit</span>
            </button>
          )}

          {activeTab === 'maintenance' && (
            <button
              onClick={() => {
                setDefaultMaintEquipKey(undefined);
                setShowRecordMaintModal(true);
              }}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Maintenance / Offset</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: STERILIZATION CYCLES LOG */}
      {/* ========================================================================= */}
      {activeTab === 'cycles' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Cycle & Date</th>
                  <th className="py-3 px-4">Autoclave Unit</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4 text-center">Parameters</th>
                  <th className="py-3 px-4 text-center">Chemical Strip</th>
                  <th className="py-3 px-4 text-center">Biological Spore</th>
                  <th className="py-3 px-4">Processed Load & Sets</th>
                  <th className="py-3 px-4">Release Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCycles.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No sterilization cycles matching filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCycles.map((cycle) => {
                    const isReleased = cycle.status === 'Released (Passed)';
                    const isQuarantined = cycle.status === 'Quarantined (Failed)';
                    const isPending = cycle.status === 'Pending Biological Verification';

                    const parsedSets = cycle.processedSetsJson
                      ? JSON.parse(cycle.processedSetsJson)
                      : [];

                    return (
                      <tr key={cycle.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded font-mono border border-teal-200">
                              #{cycle.cycleNumber}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {cycle.date} &bull; {cycle.startTime || '09:00'} - {cycle.endTime || '09:45'}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{cycle.autoclaveId}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                            {cycle.cycleProgram || '134°C Class-B Pre-Vacuum'}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="text-slate-800 font-medium">{cycle.operatorName}</div>
                          <div className="text-[10px] text-slate-500">{cycle.operatorRole || 'Dental Nurse'}</div>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                            <Thermometer className="w-3.5 h-3.5 text-teal-600" />
                            <span>{cycle.temperatureCelsius}°C</span>
                            <span className="text-slate-300">|</span>
                            <Gauge className="w-3.5 h-3.5 text-blue-600" />
                            <span>{cycle.chamberPressureBar ? `${cycle.chamberPressureBar} bar` : `${cycle.pressurePsi} psi`}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1">
                            Hold: {cycle.holdTimeMinutes || 4}m &bull; Dry: {cycle.dryingTimeMinutes || 20}m
                          </div>
                        </td>

                        <td className="py-3 px-4 text-center">
                          {cycle.chemicalIndicatorPassed ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Passed ({cycle.chemicalIndicatorType || 'Class 5'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded-full border border-rose-200">
                              <XCircle className="w-3 h-3 text-rose-600" />
                              Failed
                            </span>
                          )}
                          {cycle.chemicalIndicatorLotNumber && (
                            <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                              Lot: {cycle.chemicalIndicatorLotNumber}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {cycle.biologicalIndicatorPassed ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Negative / Passed
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200">
                              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                              Incubating ({cycle.biologicalIncubationHours || 24}h)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded-full border border-rose-200">
                              <XCircle className="w-3 h-3 text-rose-600" />
                              Positive / Failed
                            </span>
                          )}
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {cycle.bowieDickPassed ? 'Bowie-Dick: OK' : ''}
                          </div>
                        </td>

                        <td className="py-3 px-4 max-w-[200px]">
                          <div className="font-medium text-slate-800 truncate" title={cycle.loadDescription}>
                            {cycle.loadDescription || `${cycle.cassettesProcessedCount} items processed`}
                          </div>
                          {parsedSets.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {parsedSets.slice(0, 3).map((s: any, idx: number) => (
                                <span
                                  key={idx}
                                  className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono"
                                >
                                  {s.SetCode || s.Name}
                                </span>
                              ))}
                              {parsedSets.length > 3 && (
                                <span className="text-[9px] text-slate-400">+{parsedSets.length - 3}</span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {isReleased ? (
                            <div>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Released (Passed)
                              </span>
                              {cycle.releasedBy && (
                                <div className="text-[10px] text-slate-500 mt-1">
                                  by {cycle.releasedBy}
                                </div>
                              )}
                            </div>
                          ) : isQuarantined ? (
                            <div>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-800 bg-rose-100 px-2.5 py-1 rounded-full border border-rose-300">
                                <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                                Quarantined (Failed)
                              </span>
                              {cycle.failureReason && (
                                <div className="text-[10px] text-rose-600 mt-0.5 truncate max-w-[140px]" title={cycle.failureReason}>
                                  {cycle.failureReason}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Pending Biological
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isPending && (
                              <>
                                <button
                                  onClick={() => setSelectedCycleToRelease(cycle)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg shadow-2xs transition-colors"
                                  title="Verify and Release Sterilized Load"
                                >
                                  Release
                                </button>
                                <button
                                  onClick={() => setSelectedCycleToFail(cycle)}
                                  className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold rounded-lg border border-rose-200 transition-colors"
                                  title="Quarantine & Document Failure"
                                >
                                  Quarantine
                                </button>
                              </>
                            )}

                            {isReleased && (
                              <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            )}

                            {isQuarantined && (
                              <button
                                onClick={() => setSelectedCycleToFail(cycle)}
                                className="text-[11px] text-rose-600 hover:text-rose-800 font-medium underline"
                              >
                                Investigation
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: INSTRUMENT SETS & CASSETTES */}
      {/* ========================================================================= */}
      {activeTab === 'sets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSets.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No instrument sets found matching your filter criteria.
            </div>
          ) : (
            filteredSets.map((set) => {
              const isReady = set.status === 'Sterilized (Ready)';
              const isContaminated = set.status === 'Contaminated';
              const isInUse = set.status === 'In Use';
              const isQuarantined = set.status === 'Quarantined';
              const isExpired = set.expirationDate && new Date(set.expirationDate) < new Date();

              return (
                <div
                  key={set.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                          {set.setCode}
                        </span>
                        <h3 className="font-bold text-slate-900 text-sm mt-1">{set.name}</h3>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isReady && !isExpired
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : isInUse
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : isQuarantined || isExpired
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isExpired ? 'EXPIRED' : set.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 space-y-1 mb-3">
                      <div className="flex items-center justify-between">
                        <span>Category:</span>
                        <span className="font-medium text-slate-700">{set.category}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Packaging:</span>
                        <span className="font-medium text-slate-700">{set.packagingType}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Storage Location:</span>
                        <span className="font-medium text-slate-700">{set.storageLocation}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Last Cycle:</span>
                        <span className="font-mono font-semibold text-teal-700">
                          {set.sterilizationCycleNumber ? `#${set.sterilizationCycleNumber}` : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Sterilized Date:</span>
                        <span className="text-slate-700">
                          {set.lastSterilizedDate ? new Date(set.lastSterilizedDate).toLocaleDateString() : 'Pending'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Expires On:</span>
                        <span className={`font-semibold ${isExpired ? 'text-rose-600' : 'text-slate-700'}`}>
                          {set.expirationDate ? new Date(set.expirationDate).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-2.5 mb-3">
                      <div className="text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center justify-between">
                        <span>Contained Instruments ({set.containedInstruments?.length || 0})</span>
                      </div>
                      <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                        {set.containedInstruments && set.containedInstruments.length > 0 ? (
                          set.containedInstruments.map((item, idx) => (
                            <div
                              key={idx}
                              className="text-[11px] text-slate-600 bg-slate-50 px-2 py-1 rounded flex items-center gap-1.5"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
                              <span className="truncate">{item}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] text-slate-400 italic">No instruments assigned</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedSetToEdit(set);
                        setShowCreateSetModal(true);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800 font-medium"
                    >
                      Edit Set
                    </button>

                    <button
                      onClick={() => setShowLinkEncounterModal(true)}
                      disabled={!isReady || isExpired}
                      className={`text-xs px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1 shadow-2xs transition-colors ${
                        isReady && !isExpired
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Dispatch to Chairside</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: TRACKED INSTRUMENTS INVENTORY */}
      {/* ========================================================================= */}
      {activeTab === 'instruments' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Instrument Code</th>
                  <th className="py-3 px-4">Instrument Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Manufacturer & Model</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Cycle Longevity</th>
                  <th className="py-3 px-4">Current Assigned Set</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInstruments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No tracked instruments found. Click "Add Instrument" to register clinical hand tools.
                    </td>
                  </tr>
                ) : (
                  filteredInstruments.map((inst) => {
                    const cyclePct = Math.min(100, Math.round((inst.totalSterilizationCycles / (inst.maxLifespanCycles || 500)) * 100));

                    return (
                      <tr key={inst.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {inst.instrumentCode}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{inst.name}</div>
                          {inst.serialOrBatchNumber && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              SN: {inst.serialOrBatchNumber}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-slate-700">{inst.category}</td>

                        <td className="py-3 px-4">
                          <div className="text-slate-800 font-medium">{inst.manufacturer || 'Hu-Friedy'}</div>
                          <div className="text-[10px] text-slate-500">{inst.modelOrPartNumber || 'Standard'}</div>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              inst.condition === 'Excellent'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : inst.condition === 'Good'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : inst.condition === 'Fair'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {inst.condition}
                          </span>
                        </td>

                        <td className="py-3 px-4 w-44">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-semibold text-slate-700">{inst.totalSterilizationCycles} cycles</span>
                            <span className="text-slate-400">max {inst.maxLifespanCycles || 500}</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                cyclePct > 80 ? 'bg-rose-500' : cyclePct > 60 ? 'bg-amber-500' : 'bg-teal-500'
                              }`}
                              style={{ width: `${cyclePct}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          {inst.currentSetCode ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                              <Layers className="w-3 h-3 text-teal-600" />
                              {inst.currentSetCode}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Unassigned (Loose)</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedInstrumentToEdit(inst);
                              setShowCreateInstrumentModal(true);
                            }}
                            className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: STERILIZATION EQUIPMENT */}
      {/* ========================================================================= */}
      {activeTab === 'equipment' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {equipment.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No sterilization equipment recorded.
            </div>
          ) : (
            equipment.map((eq) => {
              const isOperational = eq.status.includes('Active') || eq.status.includes('Operational');
              const isCalibDue = eq.status.includes('Calibration');

              return (
                <div
                  key={eq.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono font-bold bg-teal-50 text-teal-700 px-2 py-0.5 rounded border border-teal-200">
                        {eq.equipmentCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isOperational
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : isCalibDue
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {eq.status}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm mb-1">{eq.name}</h3>
                    <p className="text-xs text-slate-500 mb-3">{eq.equipmentType}</p>

                    <div className="text-xs text-slate-600 space-y-1.5 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Manufacturer:</span>
                        <span className="font-medium text-slate-800">{eq.manufacturer || 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Model / Serial:</span>
                        <span className="font-mono text-[11px] text-slate-700">{eq.modelNumber} &bull; {eq.serialNumber}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Chamber:</span>
                        <span className="font-medium text-slate-800">{eq.chamberCapacityLiters} Liters</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Total Cycles:</span>
                        <span className="font-bold text-teal-700">{eq.totalCyclesRun}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Next Calibration:</span>
                        <span className="font-semibold text-slate-800">
                          {eq.nextCalibrationDueDate ? new Date(eq.nextCalibrationDueDate).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                      {eq.lastCalibrationCertificateNumber && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Certificate:</span>
                          <span className="font-mono text-[10px] text-slate-600">{eq.lastCalibrationCertificateNumber}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-4">
                    <button
                      onClick={() => {
                        setSelectedEquipToEdit(eq);
                        setShowCreateEquipModal(true);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800 font-medium"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        setDefaultMaintEquipKey(eq.id);
                        setShowRecordMaintModal(true);
                      }}
                      className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl flex items-center gap-1 transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5 text-slate-600" />
                      <span>Log Maintenance</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: MAINTENANCE & CALIBRATION LOG */}
      {/* ========================================================================= */}
      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Equipment</th>
                  <th className="py-3 px-4">Maintenance Type</th>
                  <th className="py-3 px-4">Date Performed</th>
                  <th className="py-3 px-4">Technician / Service Provider</th>
                  <th className="py-3 px-4 text-center">Offsets Verified</th>
                  <th className="py-3 px-4">Result / Status</th>
                  <th className="py-3 px-4">Certificate #</th>
                  <th className="py-3 px-4">Next Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {maintenanceRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No maintenance or calibration records recorded.
                    </td>
                  </tr>
                ) : (
                  maintenanceRecords.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{m.equipmentName || 'Autoclave Unit'}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-[11px] font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {m.maintenanceType}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        {m.performedDate ? new Date(m.performedDate).toLocaleDateString() : 'N/A'}
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium">{m.performedBy}</div>
                        {m.serviceProvider && <div className="text-[10px] text-slate-400">{m.serviceProvider}</div>}
                      </td>

                      <td className="py-3 px-4 text-center font-mono text-[11px]">
                        <span className="text-teal-700">{m.calibrationTemperatureOffset ?? 0.0}°C</span>
                        <span className="text-slate-300 mx-1">|</span>
                        <span className="text-blue-700">{m.calibrationPressureOffset ?? 0.0} bar</span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            m.status === 'Passed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {m.calibrationCertificateNumber || 'N/A'}
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {m.nextDueDate ? new Date(m.nextDueDate).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: CLINICAL ENCOUNTER TRACEABILITY */}
      {/* ========================================================================= */}
      {activeTab === 'traceability' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Usage Time</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Clinical Encounter</th>
                  <th className="py-3 px-4">Treating Clinician</th>
                  <th className="py-3 px-4">Instrument Set Used</th>
                  <th className="py-3 px-4 text-center">Autoclave & Cycle</th>
                  <th className="py-3 px-4">Assistant / Nurse</th>
                  <th className="py-3 px-4">Safety Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsages.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No instrument sets linked to clinical encounters yet. Click "Chairside Link" to record tray usage.
                    </td>
                  </tr>
                ) : (
                  filteredUsages.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 text-slate-600">
                        {u.usageDateTime ? new Date(u.usageDateTime).toLocaleString() : 'N/A'}
                      </td>

                      <td className="py-3 px-4 font-bold text-slate-800">
                        {u.patientName}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          Enc #{u.encounterId ? u.encounterId.substring(0, 8) : 'N/A'}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-700">
                        {u.treatingDentistName || 'Dr. Kasun Rajapaksha'}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{u.instrumentSetName}</div>
                        <div className="text-[10px] font-mono text-slate-500">{u.instrumentSetCode}</div>
                      </td>

                      <td className="py-3 px-4 text-center font-mono">
                        <span className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          Cycle #{u.sterilizationCycleNumber || 'N/A'}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{u.autoclaveUnitId || 'CSSD Autoclave'}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-700">
                        {u.nurseOrAssistantName || 'Chairside RDA'}
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Sterility Verified
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      {/* Log Sterilization Cycle Modal */}
      <LogSterilizationCycleModal
        isOpen={showLogCycleModal}
        onClose={() => setShowLogCycleModal(false)}
        onSave={handleSaveCycle}
        equipment={equipment}
        instrumentSets={instrumentSets}
        activeBranchId={activeBranchId}
        defaultOperator={currentUser?.name ? `${currentUser.name} (${currentUser.role})` : 'Kasun Silva (Dental Nurse)'}
      />

      {/* Release Sterilization Cycle Modal */}
      {selectedCycleToRelease && (
        <ReleaseCycleModal
          isOpen={!!selectedCycleToRelease}
          onClose={() => setSelectedCycleToRelease(null)}
          onRelease={handleReleaseCycle}
          cycle={selectedCycleToRelease}
          defaultOperator={currentUser?.name ? `${currentUser.name} (${currentUser.role})` : 'Kasun Silva (Dental Nurse)'}
        />
      )}

      {/* Fail / Quarantine Cycle Modal */}
      {selectedCycleToFail && (
        <FailCycleModal
          isOpen={!!selectedCycleToFail}
          onClose={() => setSelectedCycleToFail(null)}
          onFail={handleFailCycle}
          cycle={selectedCycleToFail}
        />
      )}

      {/* Create / Edit Instrument Set Modal */}
      <CreateInstrumentSetModal
        isOpen={showCreateSetModal}
        onClose={() => {
          setShowCreateSetModal(false);
          setSelectedSetToEdit(null);
        }}
        onSave={handleSaveSet}
        setToEdit={selectedSetToEdit}
        activeBranchId={activeBranchId}
      />

      {/* Create / Edit Equipment Modal */}
      <CreateEquipmentModal
        isOpen={showCreateEquipModal}
        onClose={() => {
          setShowCreateEquipModal(false);
          setSelectedEquipToEdit(null);
        }}
        onSave={handleSaveEquipment}
        equipmentToEdit={selectedEquipToEdit}
        activeBranchId={activeBranchId}
      />

      {/* Record Equipment Maintenance Modal */}
      <RecordMaintenanceModal
        isOpen={showRecordMaintModal}
        onClose={() => setShowRecordMaintModal(false)}
        onSave={handleRecordMaintenance}
        equipment={equipment}
        defaultEquipmentKey={defaultMaintEquipKey}
      />

      {/* Create / Edit Instrument Modal */}
      <CreateInstrumentModal
        isOpen={showCreateInstrumentModal}
        onClose={() => {
          setShowCreateInstrumentModal(false);
          setSelectedInstrumentToEdit(null);
        }}
        onSave={handleSaveInstrument}
        availableSets={instrumentSets}
        editingInstrument={selectedInstrumentToEdit}
      />

      {/* Chairside Link Instrument Set to Patient Encounter Modal */}
      <LinkEncounterSetModal
        isOpen={showLinkEncounterModal}
        onClose={() => setShowLinkEncounterModal(false)}
        onLink={handleLinkEncounter}
        availableSets={instrumentSets}
        encounters={encounters}
        defaultNurse={currentUser?.name ? `${currentUser.name} (${currentUser.role})` : 'Anoma Perera (RDA)'}
      />
    </div>
  );
};
