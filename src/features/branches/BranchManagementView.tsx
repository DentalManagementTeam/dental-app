import React, { useState, useEffect } from 'react';
import { useConfirm } from '../../components/ui';
import {
  Building2,
  DollarSign,
  ArrowRightLeft,
  ShieldAlert,
  BarChart3,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Edit3,
  Settings,
  Trash2,
  CheckCircle2,
  Clock,
  Check,
  X,
  AlertTriangle,
  Eye,
  TrendingUp,
  MapPin,
  Phone,
  Mail,
  Award,
  Layers,
  ChevronRight,
  ShieldCheck,
  Calculator,
  Truck,
  Package,
} from 'lucide-react';
import {
  Branch,
  DentalChair,
  User,
  Patient,
  BranchPricingRule,
  StockTransfer,
  StockTransferItem,
  CrossBranchAccessLog,
  ConsolidatedBranchPerformance,
  BranchSettings,
} from '../../types/dental';
import { api } from '../../services/api';
import { BranchEditModal } from './BranchEditModal';
import { BranchSettingsModal } from './BranchSettingsModal';
import { PricingRuleModal } from './PricingRuleModal';
import { StockTransferModal } from './StockTransferModal';
import { CrossBranchAccessModal } from './CrossBranchAccessModal';
import { getErrorMessage } from '../../lib/errors';

interface BranchManagementViewProps {
  branches: Branch[];
  activeBranchId: string;
  currentUser: User;
  onRefreshData?: () => Promise<void>;
}

export const BranchManagementView: React.FC<BranchManagementViewProps> = ({
  branches: initialBranches,
  activeBranchId,
  currentUser,
  onRefreshData,
}) => {
  const { confirm, dialog } = useConfirm();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'branches' | 'pricing' | 'transfers' | 'cross-branch'
  >('overview');

  const [branches, setBranches] = useState<Branch[]>(initialBranches);
  const [performance, setPerformance] = useState<ConsolidatedBranchPerformance | null>(null);
  const [pricingRules, setPricingRules] = useState<BranchPricingRule[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [crossBranchLogs, setCrossBranchLogs] = useState<CrossBranchAccessLog[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [branchToEdit, setBranchToEdit] = useState<Branch | null>(null);

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [branchForSettings, setBranchForSettings] = useState<Branch | null>(null);

  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [ruleToEdit, setRuleToEdit] = useState<BranchPricingRule | null>(null);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCrossBranchModalOpen, setIsCrossBranchModalOpen] = useState(false);

  // Filters
  const [pricingBranchFilter, setPricingBranchFilter] = useState<string>('all');
  const [pricingSearch, setPricingSearch] = useState<string>('');
  const [transferStatusFilter, setTransferStatusFilter] = useState<string>('all');
  const [crossBranchSearch, setCrossBranchSearch] = useState<string>('');

  // Live Price Resolver tool state
  const [resolveBranchId, setResolveBranchId] = useState<string>(activeBranchId || 'b-westside');
  const [resolveCode, setResolveCode] = useState<string>('D0120');
  const [resolveBasePrice, setResolveBasePrice] = useState<number>(2500);
  const [resolvedPriceResult, setResolvedPriceResult] = useState<any>(null);
  const [resolving, setResolving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [branchesData, perfData, rulesData, transfersData, logsData, patientsData] =
        await Promise.all([
          api.getBranches(),
          api.getConsolidatedBranchPerformance(),
          api.getBranchPricingRules(),
          api.getStockTransfers(),
          api.getCrossBranchLogs(),
          api.getPatients(),
        ]);

      setBranches(branchesData);
      setPerformance(perfData);
      setPricingRules(rulesData);
      setTransfers(transfersData);
      setCrossBranchLogs(logsData);
      setPatients(patientsData);
    } catch (err) {
      console.error('Failed to load multi-branch data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handlers
  const handleSaveBranch = async (data: Partial<Branch>) => {
    await api.saveBranch(data);
    await loadData();
    if (onRefreshData) await onRefreshData();
  };

  const handleSaveSettings = async (branchId: string, settings: BranchSettings) => {
    await api.updateBranchSettings(branchId, settings);
    await loadData();
    if (onRefreshData) await onRefreshData();
  };

  const handleSavePricingRule = async (data: Partial<BranchPricingRule>) => {
    await api.saveBranchPricingRule(data);
    await loadData();
  };

  const handleDeletePricingRule = async (id: string) => {
    if (await confirm({ title: 'Delete pricing rule', message: 'Are you sure you want to delete this pricing rule?', confirmLabel: 'Delete', danger: true })) {
      await api.deleteBranchPricingRule(id);
      await loadData();
    }
  };

  const handleCreateTransfer = async (payload: {
    sourceBranchId: string;
    destinationBranchId: string;
    requestedBy: string;
    notes?: string;
    items: StockTransferItem[];
  }) => {
    await api.createStockTransfer(payload);
    await loadData();
  };

  const handleUpdateTransferStatus = async (
    id: string,
    status: 'Approved' | 'Dispatched' | 'Received' | 'Cancelled',
    trackingNumber?: string,
    notes?: string
  ) => {
    await api.updateStockTransferStatus(id, {
      status,
      actionBy: currentUser.name,
      trackingNumber,
      notes,
    });
    await loadData();
  };

  const handleLogCrossBranchAccess = async (payload: {
    patientId: string;
    accessingBranchId: string;
    accessReason: string;
    clinicalModulesViewed: string;
  }) => {
    await api.logCrossBranchAccess(payload);
    await loadData();
  };

  const handleTestResolvePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveBranchId || !resolveCode) return;
    try {
      setResolving(true);
      const res = await api.resolveProcedurePrice(resolveBranchId, resolveCode, resolveBasePrice);
      setResolvedPriceResult(res);
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to resolve procedure price');
    } finally {
      setResolving(false);
    }
  };

  // Filtered pricing rules
  const filteredPricingRules = pricingRules.filter(r => {
    const matchesBranch = pricingBranchFilter === 'all' || r.branchId === pricingBranchFilter;
    const matchesSearch =
      !pricingSearch ||
      r.procedureCode.toLowerCase().includes(pricingSearch.toLowerCase()) ||
      r.procedureName.toLowerCase().includes(pricingSearch.toLowerCase()) ||
      r.category.toLowerCase().includes(pricingSearch.toLowerCase());
    return matchesBranch && matchesSearch;
  });

  // Filtered transfers
  const filteredTransfers = transfers.filter(t => {
    if (transferStatusFilter === 'all') return true;
    return t.status.toLowerCase() === transferStatusFilter.toLowerCase();
  });

  // Filtered cross-branch logs
  const filteredCrossBranchLogs = crossBranchLogs.filter(l => {
    if (!crossBranchSearch) return true;
    const s = crossBranchSearch.toLowerCase();
    return (
      l.patientName.toLowerCase().includes(s) ||
      l.patientId.toLowerCase().includes(s) ||
      l.accessingBranchName.toLowerCase().includes(s) ||
      l.accessedByUserName.toLowerCase().includes(s) ||
      l.accessReason.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      {dialog}
      {/* Top Banner: Enterprise Tenant Context & Multi-Branch Operations */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl border border-teal-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-teal-500/20 text-teal-300 rounded-xl border border-teal-400/30">
                <Building2 className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                Multi-Branch & Clinic Network Operations
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Centralized administration, branch operating schedules, chair allocations, procedure price overrides, inter-branch stock logistics, and authorized cross-branch EHR records access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/10 text-xs font-mono flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Tenant: <strong>tenant-dentflow</strong> (Backend Isolated)</span>
            </div>
            <button
              onClick={loadData}
              disabled={loading}
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors disabled:opacity-50"
              title="Refresh Network Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto gap-2 mt-6 pt-4 border-t border-white/10 text-xs font-bold no-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'overview'
                ? 'bg-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Consolidated Network Performance
          </button>

          <button
            onClick={() => setActiveTab('branches')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'branches'
                ? 'bg-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Branches & Chairs Directory ({branches.length})
          </button>

          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'pricing'
                ? 'bg-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Branch Pricing Rules & Overrides ({pricingRules.length})
          </button>

          <button
            onClick={() => setActiveTab('transfers')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'transfers'
                ? 'bg-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            Stock Transfers & Requisitions ({transfers.length})
          </button>

          <button
            onClick={() => setActiveTab('cross-branch')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'cross-branch'
                ? 'bg-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            Cross-Branch EHR Access & Audit ({crossBranchLogs.length})
          </button>
        </div>
      </div>

      {/* TAB 1: CONSOLIDATED PERFORMANCE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Aggregate KPI Cards */}
          {performance && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Network Revenue</span>
                <span className="text-lg font-black text-slate-900 font-mono mt-1 block">
                  LKR {performance.aggregateRevenueCollected.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[10px] text-slate-400">
                  Billed: LKR {performance.aggregateRevenueBilled.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Collection Rate</span>
                <span className="text-lg font-black text-emerald-600 font-mono mt-1 block">
                  {performance.overallCollectionRatePercentage}%
                </span>
                <span className="text-[10px] text-slate-400">
                  Debt: LKR {performance.aggregateOutstandingBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Active Branches</span>
                <span className="text-lg font-black text-teal-800 font-mono mt-1 block">
                  {performance.totalActiveBranches} Locations
                </span>
                <span className="text-[10px] text-slate-400">Across 3 geographical sectors</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Chairs</span>
                <span className="text-lg font-black text-indigo-700 font-mono mt-1 block">
                  {performance.totalDentalChairs} Operatories
                </span>
                <span className="text-[10px] text-slate-400">
                  Avg Util: <strong>{performance.overallChairUtilizationRate}%</strong>
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Doctors & Staff</span>
                <span className="text-lg font-black text-purple-700 font-mono mt-1 block">
                  {performance.totalDentists} Dentists / {performance.totalStaffMembers} Staff
                </span>
                <span className="text-[10px] text-slate-400">Cross-branch credentialed</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Top Branch</span>
                <span className="text-xs font-extrabold text-teal-900 truncate mt-1 block" title={performance.topPerformingBranchName}>
                  {performance.topPerformingBranchName}
                </span>
                <span className="text-[10px] text-emerald-600 font-mono font-bold">
                  LKR {performance.topBranchRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Branch-by-Branch Financial & Operational Metrics</h3>
                <p className="text-xs text-slate-500">
                  Real-time comparison of chair utilization, collections, inventory value, and clinical patient volumes
                </p>
              </div>
              <button
                onClick={() => {
                  setBranchToEdit(null);
                  setIsBranchModalOpen(true);
                }}
                className="px-3.5 py-1.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Register Branch
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Branch / Sector</th>
                    <th className="py-3 px-3">Manager</th>
                    <th className="py-3 px-3 text-center">Chairs</th>
                    <th className="py-3 px-3 text-center">Staffing</th>
                    <th className="py-3 px-3 text-center">Patients / Visits</th>
                    <th className="py-3 px-3 text-right">Revenue Billed</th>
                    <th className="py-3 px-3 text-right">Revenue Collected</th>
                    <th className="py-3 px-3 text-center">Collection %</th>
                    <th className="py-3 px-3 text-right">Inventory Stock</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performance?.branches.map(b => (
                    <tr key={b.branchId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                            {b.code}
                          </span>
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">{b.branchName}</span>
                            <span className="text-[10px] text-slate-400">ID: {b.branchId}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-700 block">{b.managerName}</span>
                        <span className="text-[10px] text-slate-400">Medical Director</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-slate-800">{b.chairsCount}</span>
                        <span className="text-[10px] text-teal-600 block font-semibold">{b.chairUtilizationPercentage}% util</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-semibold text-slate-700">
                          {b.dentistsCount} Drs / {b.staffCount} Staff
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-slate-800">{b.activePatientsCount} pts</span>
                        <span className="text-[10px] text-slate-400 block">{b.completedEncountersCount} encounters</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600">
                        LKR {b.totalBilledRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                        LKR {b.totalCollectedRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {b.collectionRatePercentage}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700">
                        <span>LKR {b.inventoryStockValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        {b.lowStockAlertsCount > 0 && (
                          <span className="text-[10px] text-amber-600 font-semibold block">
                            {b.lowStockAlertsCount} low items
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => {
                            const found = branches.find(br => br.id === b.branchId);
                            if (found) {
                              setBranchForSettings(found);
                              setIsSettingsModalOpen(true);
                            }
                          }}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Configure Parameters"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BRANCHES & CHAIRS DIRECTORY */}
      {activeTab === 'branches' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Registered Clinic Branches</h2>
              <p className="text-xs text-slate-500">
                Operating hours, chairs provisioning, tax registrations, and manager assignments
              </p>
            </div>
            <button
              onClick={() => {
                setBranchToEdit(null);
                setIsBranchModalOpen(true);
              }}
              className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              Register New Branch
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {branches.map(b => (
              <div
                key={b.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Header of branch card */}
                  <div className="p-5 bg-gradient-to-r from-slate-50 to-slate-100/60 border-b border-slate-200 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-teal-100 text-teal-800 border border-teal-200">
                          {b.code}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            b.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.status || 'Active'}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm">{b.name}</h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setBranchForSettings(b);
                          setIsSettingsModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/50"
                        title="Branch Parameters"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setBranchToEdit(b);
                          setIsBranchModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-teal-700 rounded-lg hover:bg-teal-50"
                        title="Edit Details & Hours"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Body details */}
                  <div className="p-5 space-y-3 text-xs text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{b.address || 'Address unconfigured'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{b.phone || 'No phone'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{b.email || 'No email'}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block">Manager:</span>
                        <span className="font-semibold text-slate-800">{b.managerName || 'Dr. in charge'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Tax / TIN #:</span>
                        <span className="font-mono text-slate-700">{b.taxRegistrationNumber || 'Exempt'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Currency & Zone:</span>
                        <span className="font-medium text-slate-700">{b.currency || 'LKR'} / {b.timezone || 'Colombo'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Active Staff:</span>
                        <span className="font-semibold text-slate-800">{b.activeDentistsCount || 0} Drs / {b.activeStaffCount || 0} Staff</span>
                      </div>
                    </div>

                    {/* Chairs Provisioned */}
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                          Dental Chairs ({b.chairs?.length || b.chairsCount || 0})
                        </span>
                      </div>
                      <div className="space-y-1">
                        {b.chairs && b.chairs.length > 0 ? (
                          b.chairs.map(c => (
                            <div
                              key={c.id}
                              className="p-1.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-[11px]"
                            >
                              <span className="font-medium text-slate-800 truncate">{c.name}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  c.status === 'Available'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : c.status === 'In Use'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {c.status}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-slate-400 text-[11px] italic">
                            {b.chairsCount} generic chairs provisioned
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Operating hours summary */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {b.operatingHours || 'Mon-Sat: 08:30 - 17:30'}
                      </span>
                      {b.settings && (
                        <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                          {b.settings.invoicePrefix}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setBranchToEdit(b);
                      setIsBranchModalOpen(true);
                    }}
                    className="text-xs font-bold text-teal-700 hover:text-teal-900"
                  >
                    View Weekly Schedule ➔
                  </button>
                  <button
                    onClick={() => {
                      setBranchForSettings(b);
                      setIsSettingsModalOpen(true);
                    }}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 text-xs font-semibold shadow-2xs"
                  >
                    Parameters
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BRANCH PRICING RULES & RESOLVER */}
      {activeTab === 'pricing' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Branch-Specific Procedure Price Rules</h2>
              <p className="text-xs text-slate-500">
                Configure procedural price overrides per branch (e.g. satellite community discounts or specialist clinic premiums)
              </p>
            </div>
            <button
              onClick={() => {
                setRuleToEdit(null);
                setIsPricingModalOpen(true);
              }}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              New Pricing Override Rule
            </button>
          </div>

          {/* Real-Time Price Resolver Test Tool */}
          <div className="p-5 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-3xl space-y-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-teal-700" />
              <h4 className="text-xs font-extrabold text-teal-950 uppercase tracking-wider">
                Interactive Procedure Price Resolver
              </h4>
            </div>
            <form onSubmit={handleTestResolvePrice} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Branch</label>
                <select
                  value={resolveBranchId}
                  onChange={e => setResolveBranchId(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-xl bg-white font-semibold"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">CDT Procedure Code</label>
                <input
                  type="text"
                  required
                  value={resolveCode}
                  onChange={e => setResolveCode(e.target.value.toUpperCase())}
                  placeholder="e.g. D0120"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-xl font-mono uppercase bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default Base Catalog Price (LKR)</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={resolveBasePrice}
                  onChange={e => setResolveBasePrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-xl font-mono bg-white"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={resolving}
                  className="w-full py-1.5 px-4 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl shadow-2xs disabled:opacity-50"
                >
                  {resolving ? 'Resolving...' : 'Resolve Price ➔'}
                </button>
              </div>
            </form>

            {resolvedPriceResult && (
              <div className="p-3 bg-white border border-teal-200 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${resolvedPriceResult.hasBranchOverride ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
                    {resolvedPriceResult.hasBranchOverride ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">
                      Resolved Price for {resolvedPriceResult.procedureCode} at {resolvedPriceResult.branchId}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {resolvedPriceResult.hasBranchOverride
                        ? `Branch Override Active! (${resolvedPriceResult.overrideNotes || 'Specialist/satellite rate'})`
                        : 'No branch override found — fell back to base catalog fee.'}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Final Billed Price</span>
                  <span className="text-base font-black text-emerald-700 font-mono">
                    LKR {resolvedPriceResult.finalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Pricing Rules Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Filter bar */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-600">Branch:</span>
                <select
                  value={pricingBranchFilter}
                  onChange={e => setPricingBranchFilter(e.target.value)}
                  className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="all">All Branches</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={pricingSearch}
                  onChange={e => setPricingSearch(e.target.value)}
                  placeholder="Search code, procedure, or category..."
                  className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-3">CDT Code</th>
                    <th className="py-3 px-3">Procedure Description</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3 text-right">Base Fee</th>
                    <th className="py-3 px-3 text-right">Branch Fee</th>
                    <th className="py-3 px-3 text-center">Variance</th>
                    <th className="py-3 px-3">Effective</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPricingRules.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No pricing rules match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredPricingRules.map(r => {
                      const diff = r.basePrice > 0 ? ((r.basePrice - r.overridePrice) / r.basePrice) * 100 : 0;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {r.branchName}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-teal-800">
                            {r.procedureCode}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-900 block">{r.procedureName}</span>
                            {r.notes && <span className="text-[10px] text-slate-400 italic">{r.notes}</span>}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {r.category}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-500">
                            LKR {r.basePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                            LKR {r.overridePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                diff > 0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : diff < 0
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {diff > 0 ? `-${diff.toFixed(1)}%` : diff < 0 ? `+${Math.abs(diff).toFixed(1)}%` : '0%'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-600 font-mono text-[11px]">
                            {r.effectiveFrom}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {r.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setRuleToEdit(r);
                                  setIsPricingModalOpen(true);
                                }}
                                className="p-1 text-slate-400 hover:text-teal-700 rounded"
                                title="Edit Rule"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeletePricingRule(r.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                title="Delete Rule"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* TAB 4: STOCK TRANSFERS & REQUISITIONS */}
      {activeTab === 'transfers' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Inter-Branch Stock Movement Workstation</h2>
              <p className="text-xs text-slate-500">
                Track clinical materials and pharmaceuticals dispatched between Central Store and Branch inventory locations
              </p>
            </div>
            <button
              onClick={() => setIsTransferModalOpen(true)}
              className="px-4 py-2 bg-blue-800 hover:bg-blue-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              New Stock Transfer Requisition
            </button>
          </div>

          {/* Transfers Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Filter toolbar */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-600">Status Filter:</span>
                <select
                  value={transferStatusFilter}
                  onChange={e => setTransferStatusFilter(e.target.value)}
                  className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="all">All Statuses</option>
                  <option value="requested">Requested (Pending Review)</option>
                  <option value="approved">Approved (Awaiting Dispatch)</option>
                  <option value="dispatched">Dispatched (In Transit)</option>
                  <option value="received">Received (Ledger Updated)</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <span className="text-[11px] text-slate-400">
                Showing {filteredTransfers.length} of {transfers.length} stock movement records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Transfer #</th>
                    <th className="py-3 px-3">Route (Source ➔ Destination)</th>
                    <th className="py-3 px-3">Dates</th>
                    <th className="py-3 px-3">Items Summary</th>
                    <th className="py-3 px-3 text-right">Value (LKR)</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3">Personnel</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransfers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No stock transfers found matching the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTransfers.map(t => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-900 block">{t.transferNumber}</span>
                          {t.trackingNumber && (
                            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                              <Truck className="w-3 h-3" />
                              {t.trackingNumber}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <span className="truncate max-w-[140px]" title={t.sourceBranchName}>
                              {t.sourceBranchName}
                            </span>
                            <span className="text-slate-400">➔</span>
                            <span className="truncate max-w-[140px] text-blue-800" title={t.destinationBranchName}>
                              {t.destinationBranchName}
                            </span>
                          </div>
                          {t.notes && <span className="text-[10px] text-slate-400 italic block">{t.notes}</span>}
                        </td>
                        <td className="py-3 px-3 text-[11px] font-mono text-slate-600">
                          <div>Req: {t.requestDate}</div>
                          {t.dispatchDate && <div className="text-blue-700">Disp: {t.dispatchDate}</div>}
                          {t.receivedDate && <div className="text-emerald-700">Recv: {t.receivedDate}</div>}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-800 block">
                            {t.items.length} Product Line{t.items.length > 1 ? 's' : ''}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {t.items.map(i => `${i.itemName} (x${i.quantity})`).slice(0, 2).join(', ')}
                            {t.items.length > 2 && '...'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                          {t.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              t.status === 'Received'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : t.status === 'Dispatched'
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : t.status === 'Approved'
                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                : t.status === 'Requested'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-600">
                          <div>By: {t.requestedBy}</div>
                          {t.receivedBy && <div className="text-emerald-700 font-semibold">Recv: {t.receivedBy}</div>}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {t.status === 'Requested' && (
                              <button
                                onClick={() => handleUpdateTransferStatus(t.id, 'Approved')}
                                className="px-2 py-1 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-lg text-[10px]"
                              >
                                Approve
                              </button>
                            )}

                            {t.status === 'Approved' && (
                              <button
                                onClick={() => {
                                  const trk = prompt('Enter courier/internal tracking #:', 'TRK-ADH-8822');
                                  handleUpdateTransferStatus(t.id, 'Dispatched', trk || undefined);
                                }}
                                className="px-2 py-1 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-lg text-[10px]"
                              >
                                Dispatch
                              </button>
                            )}

                            {t.status === 'Dispatched' && (
                              <button
                                onClick={() => handleUpdateTransferStatus(t.id, 'Received')}
                                className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[10px]"
                              >
                                Receive & Restock
                              </button>
                            )}

                            {t.status === 'Received' && (
                              <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Restocked
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CROSS-BRANCH ACCESS & LIVE AUDIT TRAIL */}
      {activeTab === 'cross-branch' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Authorized Cross-Branch Patient Records Access</h2>
              <p className="text-xs text-slate-500">
                Regulatory compliance log recording emergency lookups, specialist referrals, and inter-branch patient consultations
              </p>
            </div>
            <button
              onClick={() => setIsCrossBranchModalOpen(true)}
              className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              Authorize Cross-Branch Access
            </button>
          </div>

          {/* Compliance Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Audited Events</span>
              <span className="text-xl font-black text-slate-900 font-mono mt-1 block">
                {crossBranchLogs.length} Access Sessions
              </span>
              <span className="text-[10px] text-slate-400">100% logged with practitioner identity</span>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Emergency Travel Lookups</span>
              <span className="text-xl font-black text-amber-700 font-mono mt-1 block">
                {crossBranchLogs.filter(l => l.accessReason.toLowerCase().includes('emergency')).length}
              </span>
              <span className="text-[10px] text-slate-400">Immediate access granted for urgent relief</span>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Security Isolation</span>
              <span className="text-xl font-black text-emerald-700 font-mono mt-1 block">
                Active & Enforced
              </span>
              <span className="text-[10px] text-slate-400">Zero unverified cross-branch data leaks</span>
            </div>
          </div>

          {/* Audit Log Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={crossBranchSearch}
                  onChange={e => setCrossBranchSearch(e.target.value)}
                  placeholder="Search patient, practitioner, reason, or branch..."
                  className="px-3 py-1.5 border border-slate-300 rounded-xl w-72 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <span className="text-[11px] text-slate-400 font-mono">
                Log storage: SQL DentFlowDb.dbo.CrossBranchAccessLogs
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Timestamp (UTC)</th>
                    <th className="py-3 px-3">Patient Record</th>
                    <th className="py-3 px-3">Branch Route</th>
                    <th className="py-3 px-3">Accessed By</th>
                    <th className="py-3 px-3">Clinical Justification</th>
                    <th className="py-3 px-3">Modules Inspected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCrossBranchLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No cross-branch access events found.
                      </td>
                    </tr>
                  ) : (
                    filteredCrossBranchLogs.map(l => (
                      <tr key={l.id} className="hover:bg-amber-50/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                          {new Date(l.accessTimestamp).toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{l.patientName}</span>
                          <span className="text-[10px] font-mono text-slate-400">ID: {l.patientId}</span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 font-semibold text-slate-800">
                            <span className="text-slate-500">{l.homeBranchId}</span>
                            <span className="text-amber-500 font-bold">➔</span>
                            <span className="text-amber-900">{l.accessingBranchName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{l.accessedByUserName}</span>
                          <span className="text-[10px] text-slate-500 font-medium">{l.accessedByUserRole} ({l.accessedByUserId})</span>
                        </td>
                        <td className="py-3 px-3 text-slate-700 max-w-xs">
                          {l.accessReason}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            {l.clinicalModulesViewed.split(',').map((mod, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-100/70 text-amber-900 border border-amber-200"
                              >
                                {mod}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <BranchEditModal
        branch={branchToEdit}
        isOpen={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        onSave={handleSaveBranch}
      />

      <BranchSettingsModal
        branch={branchForSettings}
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onSaveSettings={handleSaveSettings}
      />

      <PricingRuleModal
        rule={ruleToEdit}
        branches={branches}
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        onSaveRule={handleSavePricingRule}
      />

      <StockTransferModal
        branches={branches}
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        onCreateTransfer={handleCreateTransfer}
      />

      <CrossBranchAccessModal
        branches={branches}
        patients={patients}
        isOpen={isCrossBranchModalOpen}
        onClose={() => setIsCrossBranchModalOpen(false)}
        onLogAccess={handleLogCrossBranchAccess}
      />
    </div>
  );
};
