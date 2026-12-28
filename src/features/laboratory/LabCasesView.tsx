import React, { useState, useEffect, useMemo } from 'react';
import {
  FlaskConical,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  Calendar,
  Layers,
  Plus,
  RefreshCw,
  Building2,
  AlertTriangle,
  AlertOctagon,
  MessageSquare,
  DollarSign,
  Filter,
  Eye,
  Edit,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  List as ListIcon,
  Tag,
  Paperclip,
} from 'lucide-react';
import {
  DentalLabCase,
  LabProvider,
  LabCaseOverviewSummary,
  Patient,
  User as Clinician,
  TreatmentPlan,
  LabCaseWorkflowStatus,
} from '../../types/dental';
import { api } from '../../services/api';
import { CreateLabCaseModal } from './CreateLabCaseModal';
import { UpdateLabCaseStatusModal } from './UpdateLabCaseStatusModal';
import { LabCommunicationModal } from './LabCommunicationModal';
import { LabCaseDetailModal } from './LabCaseDetailModal';
import { ManageLabProvidersModal } from './ManageLabProvidersModal';

interface LabCasesViewProps {
  labCases?: DentalLabCase[];
  onUpdateStatus?: (id: string, status: DentalLabCase['status']) => Promise<void>;
  onSelectPatient?: (patientId: string) => void;
  patients?: Patient[];
  dentists?: Clinician[];
  treatmentPlans?: TreatmentPlan[];
  activeBranchId?: string;
  currentUser?: Clinician;
}

const ALL_STATUSES: LabCaseWorkflowStatus[] = [
  'Case created',
  'Design or specification confirmed',
  'Sent to laboratory',
  'Received by laboratory',
  'In production',
  'Quality review',
  'Ready for delivery',
  'Received at clinic',
  'Fitted or delivered to patient',
  'Remake or adjustment requested',
  'Closed',
];

export const LabCasesView: React.FC<LabCasesViewProps> = ({
  labCases: initialLabCases = [],
  onUpdateStatus: propUpdateStatus,
  onSelectPatient,
  patients = [],
  dentists = [],
  treatmentPlans = [],
  activeBranchId = '',
  currentUser,
}) => {
  // Data States
  const [cases, setCases] = useState<DentalLabCase[]>(initialLabCases);
  const [providers, setProviders] = useState<LabProvider[]>([]);
  const [overview, setOverview] = useState<LabCaseOverviewSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [urgencyFilter, setUrgencyFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProvidersModal, setShowProvidersModal] = useState(false);
  const [selectedCaseForDetail, setSelectedCaseForDetail] = useState<DentalLabCase | null>(null);
  const [selectedCaseForStatus, setSelectedCaseForStatus] = useState<DentalLabCase | null>(null);
  const [selectedCaseForChat, setSelectedCaseForChat] = useState<DentalLabCase | null>(null);
  const [selectedCaseForEdit, setSelectedCaseForEdit] = useState<DentalLabCase | null>(null);

  // Fetch all lab data
  const loadData = async () => {
    try {
      setLoading(true);
      const [casesData, providersData, overviewData] = await Promise.all([
        api.getLabCases(activeBranchId).catch(() => []),
        api.getLabProviders().catch(() => []),
        api.getLabOverview(activeBranchId).catch(() => null),
      ]);

      setCases(casesData.length > 0 ? casesData : initialLabCases);
      setProviders(providersData);
      setOverview(overviewData);
    } catch (err) {
      console.error('Error loading dental lab data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  // Modal Handlers
  const handleSaveCase = async (caseData: Partial<DentalLabCase>) => {
    await api.saveLabCase(caseData);
    await loadData();
    setShowCreateModal(false);
    setSelectedCaseForEdit(null);
  };

  const handleUpdateStatus = async (payload: {
    status: LabCaseWorkflowStatus;
    notes?: string;
    remakeReason?: string;
    qualityReviewPassed?: boolean;
    qualityReviewNotes?: string;
    operatorName?: string;
  }) => {
    if (!selectedCaseForStatus) return;

    if (propUpdateStatus) {
      await propUpdateStatus(selectedCaseForStatus.id, payload.status);
    } else {
      await api.updateLabCaseStatus(selectedCaseForStatus.id, payload);
    }

    await loadData();
    setSelectedCaseForStatus(null);
  };

  const handleSaveProvider = async (provData: Partial<LabProvider>) => {
    await api.saveLabProvider(provData);
    await loadData();
  };

  // Filtered Cases
  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        q === '' ||
        c.caseNumber.toLowerCase().includes(q) ||
        c.patientName.toLowerCase().includes(q) ||
        c.applianceType.toLowerCase().includes(q) ||
        (c.material && c.material.toLowerCase().includes(q)) ||
        c.shade.toLowerCase().includes(q) ||
        c.laboratoryName.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesProvider = providerFilter === 'ALL' || c.laboratoryProviderId === providerFilter || c.laboratoryName === providerFilter;
      const matchesUrgency = urgencyFilter === 'ALL' || c.dueUrgency === urgencyFilter;

      return matchesSearch && matchesStatus && matchesProvider && matchesUrgency;
    });
  }, [cases, searchTerm, statusFilter, providerFilter, urgencyFilter]);

  // Overdue / Due Soon cases count for banner
  const overdueCases = useMemo(() => {
    return cases.filter((c) => c.dueUrgency === 'Overdue');
  }, [cases]);

  const dueTodayCases = useMemo(() => {
    return cases.filter((c) => c.dueUrgency === 'Due Today');
  }, [cases]);

  // Kanban Stage Grouping
  const kanbanColumns = [
    {
      id: 'created',
      title: 'Created & Confirmed',
      statuses: ['Case created', 'Design or specification confirmed'],
      color: 'border-slate-300 bg-slate-50/50',
    },
    {
      id: 'production',
      title: 'At Laboratory (In Prod)',
      statuses: ['Sent to laboratory', 'Received by laboratory', 'In production'],
      color: 'border-blue-200 bg-blue-50/30',
    },
    {
      id: 'quality',
      title: 'Quality & Ready',
      statuses: ['Quality review', 'Ready for delivery'],
      color: 'border-amber-200 bg-amber-50/30',
    },
    {
      id: 'clinic',
      title: 'Received at Clinic',
      statuses: ['Received at clinic'],
      color: 'border-teal-200 bg-teal-50/30',
    },
    {
      id: 'delivered',
      title: 'Delivered / Closed',
      statuses: ['Fitted or delivered to patient', 'Closed'],
      color: 'border-emerald-200 bg-emerald-50/30',
    },
    {
      id: 'remake',
      title: 'Remake / Adjustment',
      statuses: ['Remake or adjustment requested'],
      color: 'border-rose-200 bg-rose-50/30',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
            <FlaskConical className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              Dental Laboratory & Prosthetics Management
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200">
                CAD/CAM Integrated
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Crowns, bridges, dentures, aligners, implant prosthetics, VITA shade matching, due-date alerts, and technician communications.
            </p>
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
            onClick={() => setShowProvidersModal(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>Lab Partners ({providers.length})</span>
          </button>

          <button
            onClick={() => {
              setSelectedCaseForEdit(null);
              setShowCreateModal(true);
            }}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Lab Case</span>
          </button>
        </div>
      </div>

      {/* Due Date Alerts Banner */}
      {(overdueCases.length > 0 || dueTodayCases.length > 0) && (
        <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-600 text-white rounded-xl shadow-xs shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-xs text-slate-800 space-y-1">
              <p className="font-bold flex items-center gap-2 text-rose-950">
                Laboratory Due-Date Follow-up Alert
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-200 text-rose-900">
                  Action Required
                </span>
              </p>
              <p className="text-slate-600 leading-relaxed">
                You have <strong className="text-rose-700">{overdueCases.length} overdue case(s)</strong> and{' '}
                <strong className="text-amber-700">{dueTodayCases.length} case(s) due today</strong>. Follow up with courier or dental laboratory partners to prevent clinical appointment delays.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setUrgencyFilter('Overdue');
              setStatusFilter('ALL');
            }}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shrink-0 shadow-2xs transition-colors"
          >
            Filter Overdue ({overdueCases.length})
          </button>
        </div>
      )}

      {/* KPI Overview Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Active In-Flight</span>
            <FlaskConical className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-xl font-bold text-slate-800">
            {overview ? overview.activeCasesCount : cases.filter(c => c.status !== 'Fitted or delivered to patient' && c.status !== 'Closed').length}
          </div>
          <p className="text-[10px] text-teal-600 font-medium mt-0.5">Under Fabrication</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Overdue Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold text-rose-600">
            {overview ? overview.overdueCasesCount : overdueCases.length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Requires Expediting</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Due Today / Soon</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-600">
            {overview ? overview.dueTodayCount : dueTodayCases.length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Arriving Today</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Received at Clinic</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-600">
            {overview ? overview.receivedAtClinicCount : cases.filter(c => c.status === 'Received at clinic').length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Ready for Seating</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Remakes / Fixes</span>
            <AlertOctagon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-800">
            {overview ? overview.remakesCount : cases.filter(c => c.status === 'Remake or adjustment requested').length}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Quality Tracking</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Total Lab Cost</span>
            <DollarSign className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-xl font-bold text-slate-800 font-mono">
            Rs {overview ? Math.round(overview.totalLabExpenses).toLocaleString() : Math.round(cases.reduce((sum, c) => sum + c.cost, 0)).toLocaleString()}
          </div>
          <p className="text-[10px] text-teal-600 font-medium mt-0.5">Expense Ledger</p>
        </div>
      </div>

      {/* Filter and View Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by case #, patient, provider, appliance, shade, material..."
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="ALL">All Statuses ({cases.length})</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {/* Provider Filter */}
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="ALL">All Lab Providers ({providers.length})</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {/* Urgency Filter */}
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="ALL">All Urgencies</option>
            <option value="Overdue">Overdue Only</option>
            <option value="Due Today">Due Today</option>
            <option value="Due in 48 Hours">Due in 48 Hours</option>
            <option value="On Track">On Track</option>
          </select>

          {/* Table / Kanban Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                viewMode === 'table' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                viewMode === 'kanban' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Kanban Board View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: TABLE VIEW */}
      {/* ========================================================================= */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-4">Case # & Patient</th>
                  <th className="py-3 px-4">Appliance & Material</th>
                  <th className="py-3 px-4 text-center">Teeth & Shade</th>
                  <th className="py-3 px-4">Laboratory Partner</th>
                  <th className="py-3 px-4">Expected Due Date</th>
                  <th className="py-3 px-4">Workflow Status</th>
                  <th className="py-3 px-4 text-right">Cost / Charge</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCases.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No dental laboratory cases match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCases.map((c) => {
                    const isRemake = c.status === 'Remake or adjustment requested';
                    const isClosed = c.status === 'Closed' || c.status === 'Fitted or delivered to patient';

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <button
                            onClick={() => setSelectedCaseForDetail(c)}
                            className="font-mono font-bold text-teal-700 hover:underline block"
                          >
                            {c.caseNumber}
                          </button>
                          <div className="font-bold text-slate-900 mt-0.5">{c.patientName}</div>
                          <div className="text-[10px] text-slate-400">Dr. {c.dentistName}</div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{c.applianceType}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                            {c.material || 'Standard Zirconia'}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span className="font-mono text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            {c.toothNumbers && c.toothNumbers.length > 0 ? c.toothNumbers.join(', ') : 'Arch'}
                          </span>
                          <div className="text-[10px] font-bold text-amber-800 font-mono mt-1">
                            Shade: {c.shade}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{c.laboratoryName}</div>
                          <div className="text-[10px] text-slate-400">
                            Dispatched: {c.dispatchDate || c.sentDate}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold font-mono text-slate-800">
                            {c.expectedCompletionDate || c.expectedDate}
                          </div>
                          {c.dueUrgency && (
                            <span className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded mt-0.5 ${
                              c.dueUrgency === 'Overdue'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : c.dueUrgency === 'Due Today'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : c.dueUrgency === 'Due in 48 Hours'
                                ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {c.dueUrgency}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                            isRemake
                              ? 'bg-rose-50 text-rose-800 border-rose-300'
                              : isClosed
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : c.status === 'Received at clinic'
                              ? 'bg-teal-50 text-teal-800 border-teal-300'
                              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          }`}>
                            {c.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-mono">
                          <div className="font-bold text-slate-800">Rs {c.cost.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-400">
                            Charge: Rs {(c.patientCharge || c.cost * 1.5).toLocaleString()}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedCaseForChat(c)}
                              className="p-1.5 text-slate-500 hover:text-teal-700 rounded-lg hover:bg-slate-100 transition-colors"
                              title="Chat with Laboratory Ceramist"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setSelectedCaseForStatus(c)}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                              title="Advance Workflow Status"
                            >
                              <span>Advance</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>

                            <button
                              onClick={() => setSelectedCaseForDetail(c)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                              title="View Case File"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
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
      {/* VIEW 2: KANBAN WORKFLOW BOARD */}
      {/* ========================================================================= */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {kanbanColumns.map((col) => {
            const columnCases = filteredCases.filter((c) => col.statuses.includes(c.status));

            return (
              <div
                key={col.id}
                className={`p-3 rounded-2xl border flex flex-col justify-between min-h-[500px] ${col.color}`}
              >
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                    <h3 className="font-bold text-xs text-slate-800">{col.title}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border">
                      {columnCases.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 overflow-y-auto max-h-[70vh] pr-1">
                    {columnCases.map((c) => (
                      <div
                        key={c.id}
                        className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            onClick={() => setSelectedCaseForDetail(c)}
                            className="font-mono font-bold text-teal-700 hover:underline"
                          >
                            {c.caseNumber}
                          </button>
                          {c.dueUrgency === 'Overdue' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 border border-rose-300">
                              Overdue
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="font-bold text-slate-900">{c.patientName}</div>
                          <div className="text-[11px] text-slate-500 truncate">{c.applianceType}</div>
                          <div className="text-[10px] font-mono text-amber-700 font-semibold">
                            Shade {c.shade} &bull; T{c.toothNumbers?.join(',')}
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-1.5 flex items-center justify-between">
                          <span>Due: {c.expectedCompletionDate || c.expectedDate}</span>
                          <span className="font-mono font-semibold text-slate-700">Rs {c.cost}</span>
                        </div>

                        <div className="pt-1 flex items-center justify-between gap-1">
                          <button
                            onClick={() => setSelectedCaseForChat(c)}
                            className="text-[10px] text-slate-500 hover:text-teal-700 font-medium flex items-center gap-1"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Chat</span>
                          </button>

                          <button
                            onClick={() => setSelectedCaseForStatus(c)}
                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
                          >
                            <span>Move</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      {/* Create / Edit Modal */}
      <CreateLabCaseModal
        isOpen={showCreateModal || !!selectedCaseForEdit}
        onClose={() => {
          setShowCreateModal(false);
          setSelectedCaseForEdit(null);
        }}
        onSave={handleSaveCase}
        providers={providers}
        patients={patients}
        dentists={dentists}
        treatmentPlans={treatmentPlans}
        caseToEdit={selectedCaseForEdit}
        activeBranchId={activeBranchId}
        defaultDentist={currentUser?.name ? `Dr. ${currentUser.name}` : 'Dr. Kasun Rajapaksha'}
      />

      {/* Update Status Modal */}
      {selectedCaseForStatus && (
        <UpdateLabCaseStatusModal
          isOpen={!!selectedCaseForStatus}
          onClose={() => setSelectedCaseForStatus(null)}
          onUpdateStatus={handleUpdateStatus}
          labCase={selectedCaseForStatus}
          defaultOperator={currentUser?.name ? `Dr. ${currentUser.name}` : 'Dr. Kasun Rajapaksha'}
        />
      )}

      {/* Chat / Direct Communication Modal */}
      {selectedCaseForChat && (
        <LabCommunicationModal
          isOpen={!!selectedCaseForChat}
          onClose={() => setSelectedCaseForChat(null)}
          labCase={selectedCaseForChat}
          currentUserName={currentUser?.name ? `Dr. ${currentUser.name}` : 'Dr. Kasun Rajapaksha'}
        />
      )}

      {/* Full Case File Detail Modal */}
      {selectedCaseForDetail && (
        <LabCaseDetailModal
          isOpen={!!selectedCaseForDetail}
          onClose={() => setSelectedCaseForDetail(null)}
          labCase={selectedCaseForDetail}
          onOpenStatusModal={() => {
            const target = selectedCaseForDetail;
            setSelectedCaseForDetail(null);
            setSelectedCaseForStatus(target);
          }}
          onOpenChatModal={() => {
            const target = selectedCaseForDetail;
            setSelectedCaseForDetail(null);
            setSelectedCaseForChat(target);
          }}
          onOpenEditModal={() => {
            const target = selectedCaseForDetail;
            setSelectedCaseForDetail(null);
            setSelectedCaseForEdit(target);
          }}
        />
      )}

      {/* Manage Lab Providers Modal */}
      <ManageLabProvidersModal
        isOpen={showProvidersModal}
        onClose={() => setShowProvidersModal(false)}
        providers={providers}
        onSaveProvider={handleSaveProvider}
      />
    </div>
  );
};
