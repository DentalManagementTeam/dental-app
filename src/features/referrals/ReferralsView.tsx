import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Share2,
  Building,
  Search,
  Plus,
  RefreshCw,
  Clock,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Calendar,
  FileText,
  User,
  Stethoscope,
  Eye,
  Edit,
  MessageSquare,
  Printer,
  ChevronDown,
  ChevronRight,
  Filter,
  Check,
  Building2,
  Paperclip,
} from 'lucide-react';
import {
  DentalReferral,
  ReferralOverviewSummary,
  SpecialistDirectoryEntry,
  Patient,
  User as Clinician,
  ReferralPriority,
  ReferralStatus,
  ReferralType,
} from '../../types/dental';
import { api } from '../../services/api';
import { CreateReferralModal } from './CreateReferralModal';
import { UpdateReferralStatusModal } from './UpdateReferralStatusModal';
import { ReferralCorrespondenceModal } from './ReferralCorrespondenceModal';
import { ReferralDetailModal } from './ReferralDetailModal';
import { SpecialistDirectoryModal } from './SpecialistDirectoryModal';

interface ReferralsViewProps {
  patients?: Patient[];
  dentists?: Clinician[];
  activeBranchId?: string;
  currentUser?: Clinician;
}

const ALL_STATUSES: ReferralStatus[] = [
  'Draft',
  'Submitted',
  'Acknowledged',
  'Appointment Scheduled',
  'Consultation Completed',
  'Report Received',
  'Treatment Completed',
  'Declined',
  'Closed',
];

export const ReferralsView: React.FC<ReferralsViewProps> = ({
  patients = [],
  dentists = [],
  activeBranchId,
  currentUser,
}) => {
  const [referrals, setReferrals] = useState<DentalReferral[]>([]);
  const [summary, setSummary] = useState<ReferralOverviewSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [onlyOutstanding, setOnlyOutstanding] = useState<boolean>(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSpecialistModalOpen, setIsSpecialistModalOpen] = useState(false);
  const [selectedReferralForDetail, setSelectedReferralForDetail] = useState<DentalReferral | null>(null);
  const [selectedReferralForStatus, setSelectedReferralForStatus] = useState<DentalReferral | null>(null);
  const [selectedReferralForCorrespondence, setSelectedReferralForCorrespondence] = useState<DentalReferral | null>(null);

  // Quick print hidden iframe
  const quickPrintIframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [referralList, overviewSummary] = await Promise.all([
        api.getReferrals({ branchId: activeBranchId }),
        api.getReferralsOverview(activeBranchId),
      ]);
      setReferrals(referralList || []);
      setSummary(overviewSummary);
    } catch (err: unknown) {
      console.error('Failed to load dental referrals:', err);
      setError('Failed to fetch referrals data. Please check connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReferralCreated = (newRef: DentalReferral) => {
    setReferrals((prev) => [newRef, ...prev]);
    loadData();
  };

  const handleStatusUpdated = (updated: DentalReferral) => {
    setReferrals((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (selectedReferralForDetail?.id === updated.id) {
      setSelectedReferralForDetail(updated);
    }
    loadData();
  };

  const handleQuickPrint = async (ref: DentalReferral) => {
    try {
      let html = ref.referralLetterHtml;
      if (!html) {
        const res = await api.getReferralLetterHtml(ref.id);
        html = res.letterHtml;
      }
      if (quickPrintIframeRef.current) {
        const doc = quickPrintIframeRef.current.contentDocument || quickPrintIframeRef.current.contentWindow?.document;
        if (doc) {
          doc.open();
          doc.write(html || '<p>No letter available</p>');
          doc.close();
          setTimeout(() => {
            quickPrintIframeRef.current?.contentWindow?.focus();
            quickPrintIframeRef.current?.contentWindow?.print();
          }, 250);
        }
      }
    } catch (err) {
      console.error('Failed to print referral letter:', err);
    }
  };

  // Filtered referrals list
  const filteredReferrals = useMemo(() => {
    return referrals.filter((item) => {
      // Channel
      if (selectedType !== 'ALL' && item.referralType !== selectedType) {
        return false;
      }
      // Status
      if (selectedStatus !== 'ALL' && item.status !== selectedStatus) {
        return false;
      }
      // Priority
      if (selectedPriority !== 'ALL' && item.priority !== selectedPriority) {
        return false;
      }
      // Outstanding filter
      if (onlyOutstanding && !item.isOutstanding) {
        return false;
      }
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRef = item.referralNumber?.toLowerCase().includes(q);
        const matchesPatient = item.patientName?.toLowerCase().includes(q);
        const matchesSpecialist = item.receivingSpecialistName?.toLowerCase().includes(q);
        const matchesDiag = item.relevantDiagnosis?.toLowerCase().includes(q);
        const matchesReason = item.reasonForReferral?.toLowerCase().includes(q);
        const matchesFacility = item.receivingProviderFacility?.toLowerCase().includes(q);
        if (!matchesRef && !matchesPatient && !matchesSpecialist && !matchesDiag && !matchesReason && !matchesFacility) {
          return false;
        }
      }
      return true;
    });
  }, [referrals, selectedType, selectedStatus, selectedPriority, onlyOutstanding, searchQuery]);

  // Urgent and Outstanding alerts
  const urgentCount = useMemo(() => {
    return referrals.filter(
      (r) =>
        (r.priority === 'Urgent' || r.priority === 'Emergency' || r.priority === 'Two-Week Wait') &&
        r.isOutstanding
    ).length;
  }, [referrals]);

  const overdueCount = useMemo(() => {
    return referrals.filter((r) => r.isOutstanding && (r.daysOutstanding ?? 0) > 14).length;
  }, [referrals]);

  const getPriorityBadgeClass = (priority: ReferralPriority) => {
    switch (priority) {
      case 'Emergency':
        return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-300 dark:border-red-800';
      case 'Two-Week Wait':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-300 dark:border-purple-800';
      case 'Urgent':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300 dark:border-amber-800';
      default:
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-900/50';
    }
  };

  const getStatusBadgeClass = (status: ReferralStatus) => {
    switch (status) {
      case 'Treatment Completed':
      case 'Closed':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800';
      case 'Report Received':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800';
      case 'Appointment Scheduled':
      case 'Consultation Completed':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800';
      case 'Declined':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-300 dark:border-rose-800';
      case 'Submitted':
      case 'Acknowledged':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-300 dark:border-blue-800';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden iframe for quick print */}
      <iframe ref={quickPrintIframeRef} className="hidden" title="Quick Print Referral Letter" />

      {/* Top Banner / Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Share2 className="w-5 h-5" />
            </div>
            Dental Referral Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Coordinate internal specialist consults, external hospital OMFS referrals, track letters, outcomes & reports.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsSpecialistModalOpen(true)}
            className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition shadow-sm"
          >
            <Stethoscope className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Specialist Directory
          </button>

          <button
            onClick={loadData}
            className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl transition shadow-sm"
            title="Refresh Referrals"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-500/25 transition"
          >
            <Plus className="w-4 h-4" />
            New Referral
          </button>
        </div>
      </div>

      {/* Outstanding & Urgent Alerts Banner */}
      {(urgentCount > 0 || overdueCount > 0) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-red-500/10 to-transparent border border-amber-300 dark:border-amber-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                Active Referrals Needing Attention
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                {urgentCount > 0 && (
                  <span className="font-bold mr-2">
                    {urgentCount} Urgent / Emergency referral{urgentCount > 1 ? 's' : ''} in flight.
                  </span>
                )}
                {overdueCount > 0 && (
                  <span>
                    {overdueCount} referral{overdueCount > 1 ? 's' : ''} outstanding &gt; 14 days without discharge.
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={() => setOnlyOutstanding(true)}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-sm self-end sm:self-center"
          >
            View Outstanding
          </button>
        </div>
      )}

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Cases
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {summary?.totalReferralsCount ?? referrals.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span>All time</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Outstanding
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {summary?.outstandingReferralsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Awaiting completion
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1">
            <AlertOctagon className="w-3.5 h-3.5" />
            Urgent / High
          </div>
          <div className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">
            {summary?.urgentReferralsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Emergency & 2WW
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            Awaiting Report
          </div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {summary?.awaitingReportCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Consulted / pending report
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {summary?.completedReferralsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Treated & discharged
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1">
            <Building className="w-3.5 h-3.5" />
            Internal / Ext
          </div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
            {summary?.internalReferralsCount ?? 0} / {summary?.externalReferralsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Channel distribution
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by referral #, patient name, specialist, diagnosis, or facility..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Channel Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="ALL">All Channels</option>
            <option value="Internal">Internal Only</option>
            <option value="External">External Only</option>
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="ALL">All Priorities</option>
            <option value="Emergency">Emergency</option>
            <option value="Two-Week Wait">Two-Week Wait</option>
            <option value="Urgent">Urgent</option>
            <option value="Routine">Routine</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="ALL">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* Only Outstanding Toggle */}
          <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={onlyOutstanding}
              onChange={(e) => setOnlyOutstanding(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <span>Only Outstanding</span>
          </label>
        </div>
      </div>

      {/* Referrals Data Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Referral Info</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Specialist & Facility</th>
                <th className="py-3 px-4">Diagnosis & Service</th>
                <th className="py-3 px-4">Timeline / Outstanding</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 text-xs">
                    <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading referrals records...
                  </td>
                </tr>
              ) : filteredReferrals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400 text-xs">
                    <Share2 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    No referrals match your current filters.
                  </td>
                </tr>
              ) : (
                filteredReferrals.map((ref) => {
                  return (
                    <tr
                      key={ref.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition group"
                    >
                      {/* Referral Info */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {ref.referralNumber}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              ref.referralType === 'Internal'
                                ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                                : 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {ref.referralType}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getPriorityBadgeClass(
                              ref.priority
                            )}`}
                          >
                            {ref.priority}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Ref by: {ref.referringDentistName}
                        </div>
                      </td>

                      {/* Patient */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {ref.patientName}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {ref.patientPhone || ref.patientEmail || 'No phone'}
                        </div>
                      </td>

                      {/* Specialist & Facility */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {ref.receivingSpecialistName}
                        </div>
                        <div className="text-blue-600 dark:text-blue-400 text-[11px] font-medium">
                          {ref.receivingSpecialistSpecialty}
                        </div>
                        {ref.receivingProviderFacility && (
                          <div className="text-slate-400 text-[11px] flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[160px]">{ref.receivingProviderFacility}</span>
                          </div>
                        )}
                      </td>

                      {/* Diagnosis & Requested Service */}
                      <td className="py-3 px-4 align-top max-w-xs">
                        <div className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                          {ref.reasonForReferral}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 text-[11px] line-clamp-1 mt-0.5">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">Diag:</span> {ref.relevantDiagnosis}
                        </div>
                        {ref.toothNumbers && ref.toothNumbers.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {ref.toothNumbers.map((t) => (
                              <span
                                key={t}
                                className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[10px] font-bold rounded"
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Timeline / Outstanding */}
                      <td className="py-3 px-4 align-top">
                        <div className="text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {new Date(ref.referralDate).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        {ref.isOutstanding ? (
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-bold mt-1 px-2 py-0.5 rounded-full ${
                              (ref.daysOutstanding ?? 0) > 14
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                                : (ref.daysOutstanding ?? 0) > 7
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {ref.daysOutstanding ?? 0}d in flight
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-1">
                            <CheckCircle2 className="w-3 h-3" /> Closed
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 align-top">
                        <span
                          className={`inline-block px-2.5 py-1 text-[11px] font-bold rounded-full ${getStatusBadgeClass(
                            ref.status
                          )}`}
                        >
                          {ref.status}
                        </span>
                        {ref.appointmentDate && (
                          <div className="text-[10px] text-slate-400 mt-1">
                            Appt: {new Date(ref.appointmentDate).toLocaleDateString()}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedReferralForDetail(ref)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
                            title="View Full Referral Dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setSelectedReferralForStatus(ref)}
                            className="p-1.5 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
                            title="Update Referral Status & Clinical Outcome"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setSelectedReferralForCorrespondence(ref)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
                            title="Correspondence & Notes"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleQuickPrint(ref)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition"
                            title="Print Official Referral Letter"
                          >
                            <Printer className="w-4 h-4" />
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

      {/* Modal Dialogs */}
      {isCreateModalOpen && (
        <CreateReferralModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onReferralCreated={handleReferralCreated}
          patients={patients}
          dentists={dentists}
          currentUser={currentUser}
          activeBranchId={activeBranchId}
        />
      )}

      {selectedReferralForDetail && (
        <ReferralDetailModal
          isOpen={!!selectedReferralForDetail}
          onClose={() => setSelectedReferralForDetail(null)}
          referral={selectedReferralForDetail}
          onOpenUpdateStatus={() => {
            const target = selectedReferralForDetail;
            setSelectedReferralForDetail(null);
            setSelectedReferralForStatus(target);
          }}
          onOpenCorrespondence={() => {
            const target = selectedReferralForDetail;
            setSelectedReferralForDetail(null);
            setSelectedReferralForCorrespondence(target);
          }}
        />
      )}

      {selectedReferralForStatus && (
        <UpdateReferralStatusModal
          isOpen={!!selectedReferralForStatus}
          onClose={() => setSelectedReferralForStatus(null)}
          referral={selectedReferralForStatus}
          onStatusUpdated={handleStatusUpdated}
          currentUser={currentUser}
        />
      )}

      {selectedReferralForCorrespondence && (
        <ReferralCorrespondenceModal
          isOpen={!!selectedReferralForCorrespondence}
          onClose={() => setSelectedReferralForCorrespondence(null)}
          referral={selectedReferralForCorrespondence}
          currentUser={currentUser}
        />
      )}

      {isSpecialistModalOpen && (
        <SpecialistDirectoryModal
          isOpen={isSpecialistModalOpen}
          onClose={() => setIsSpecialistModalOpen(false)}
          onDirectoryUpdated={loadData}
        />
      )}
    </div>
  );
};
