import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Search,
  Plus,
  RefreshCw,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  FileText,
  User,
  Stethoscope,
  Eye,
  Edit,
  Send,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
  Filter,
  Layers,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  RecallRecord,
  RecallOverviewSummary,
  AutomatedRecallScanResult,
  Patient,
  User as Clinician,
  RecallType,
  RecallStatus,
} from '../../types/dental';
import { api } from '../../services/api';
import { CreateRecallModal } from './CreateRecallModal';
import { SendRecallReminderModal } from './SendRecallReminderModal';
import { RecallDetailModal } from './RecallDetailModal';
import { RecallTemplatesModal } from './RecallTemplatesModal';
import { getErrorMessage } from '../../lib/errors';

interface RecallsViewProps {
  patients?: Patient[];
  dentists?: Clinician[];
  activeBranchId?: string;
  currentUser?: Clinician;
}

const ALL_RECALL_TYPES: RecallType[] = [
  'Routine Checkup',
  'Post-Operative Follow-Up',
  'Treatment Follow-Up',
  'Periodontal Maintenance',
  'Orthodontic Adjustment',
  'Implant Follow-Up',
  'Missed Appointment Recovery',
  'Overdue Treatment Alert',
];

const ALL_STATUSES: RecallStatus[] = [
  'Scheduled',
  'Due Soon',
  'Overdue',
  'Contacted',
  'Booked',
  'Completed',
  'Dismissed',
];

export const RecallsView: React.FC<RecallsViewProps> = ({
  patients = [],
  dentists = [],
  activeBranchId,
  currentUser,
}) => {
  const [recalls, setRecalls] = useState<RecallRecord[]>([]);
  const [summary, setSummary] = useState<RecallOverviewSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [onlyOverdueOrDueSoon, setOnlyOverdueOrDueSoon] = useState(false);
  const [onlyPostOp, setOnlyPostOp] = useState(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [selectedRecallForDetail, setSelectedRecallForDetail] = useState<RecallRecord | null>(null);
  const [selectedRecallForReminder, setSelectedRecallForReminder] = useState<RecallRecord | null>(null);

  // Automated Engine State
  const [isRunningEngine, setIsRunningEngine] = useState(false);
  const [engineResult, setEngineResult] = useState<AutomatedRecallScanResult | null>(null);

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [list, overview] = await Promise.all([
        api.getRecalls({ branchId: activeBranchId }),
        api.getRecallsOverview(activeBranchId),
      ]);
      setRecalls(list || []);
      setSummary(overview);
    } catch (err: unknown) {
      console.error('Failed to load recalls:', err);
      setError('Unable to fetch recalls data.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunEngine = async () => {
    try {
      setIsRunningEngine(true);
      const res = await api.runAutomatedRecallEngine(activeBranchId);
      setEngineResult(res);
      await loadData();
    } catch (err: unknown) {
      console.error('Failed to run recall engine:', err);
      alert('Failed to execute automated recall engine: ' + (getErrorMessage(err) || 'Error'));
    } finally {
      setIsRunningEngine(false);
    }
  };

  const handleRecallCreated = (newRecall: RecallRecord) => {
    setRecalls((prev) => [newRecall, ...prev]);
    loadData();
  };

  const handleStatusUpdated = (updated: RecallRecord) => {
    setRecalls((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (selectedRecallForDetail?.id === updated.id) {
      setSelectedRecallForDetail(updated);
    }
    loadData();
  };

  const handleReminderSent = () => {
    loadData();
  };

  const handleQuickMarkCompleted = async (rec: RecallRecord) => {
    try {
      const updated = await api.updateRecallStatus(rec.id, {
        status: 'Completed',
        clinicalNotes: 'Marked as completed from recalls table.',
        operatorName: currentUser?.name || api.getOperator(),
      });
      handleStatusUpdated(updated);
    } catch (err) {
      console.error('Failed to mark completed:', err);
    }
  };

  // Filtered Recalls
  const filteredRecalls = useMemo(() => {
    return recalls.filter((item) => {
      if (selectedType !== 'ALL' && item.recallType !== selectedType) return false;
      if (selectedStatus !== 'ALL' && item.status !== selectedStatus) return false;
      if (onlyOverdueOrDueSoon && !item.isOverdue && item.status !== 'Due Soon' && item.status !== 'Overdue') {
        return false;
      }
      if (onlyPostOp && item.recallType !== 'Post-Operative Follow-Up') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesPatient = item.patientName?.toLowerCase().includes(q);
        const matchesPhone = item.phone?.toLowerCase().includes(q);
        const matchesRef = item.recallNumber?.toLowerCase().includes(q);
        const matchesNotes = item.clinicalNotes?.toLowerCase().includes(q);
        const matchesDentist = item.dentistName?.toLowerCase().includes(q);
        if (!matchesPatient && !matchesPhone && !matchesRef && !matchesNotes && !matchesDentist) {
          return false;
        }
      }
      return true;
    });
  }, [recalls, selectedType, selectedStatus, onlyOverdueOrDueSoon, onlyPostOp, searchQuery]);

  // High-priority Post-Op & Overdue alerts
  const urgentPostOpCount = useMemo(() => {
    return recalls.filter(
      (r) => r.recallType === 'Post-Operative Follow-Up' && r.status !== 'Completed' && r.status !== 'Dismissed'
    ).length;
  }, [recalls]);

  const overdueRecallsCount = useMemo(() => {
    return recalls.filter(
      (r) => (r.isOverdue || r.status === 'Overdue') && r.status !== 'Completed' && r.status !== 'Dismissed'
    ).length;
  }, [recalls]);

  const getStatusBadge = (status: RecallStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-300';
      case 'Booked':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-300';
      case 'Contacted':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-300';
      case 'Due Soon':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300';
      case 'Overdue':
        return 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 border border-red-300';
      case 'Dismissed':
        return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-300';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300';
    }
  };

  const getCategoryBadge = (type: RecallType) => {
    switch (type) {
      case 'Post-Operative Follow-Up':
        return 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 border border-red-200';
      case 'Periodontal Maintenance':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300 border border-teal-200';
      case 'Implant Follow-Up':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200';
      case 'Orthodontic Adjustment':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300 border border-cyan-200';
      case 'Missed Appointment Recovery':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200';
      case 'Overdue Treatment Alert':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200';
      default:
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Bell className="w-5 h-5" />
            </div>
            Follow-ups, Recalls & Preventive Care
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated treatment follow-up scheduling, post-op recovery checks, patient consent management, and recall history.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsTemplatesModalOpen(true)}
            className="px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition shadow-sm"
          >
            <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            Message Templates
          </button>

          <button
            onClick={handleRunEngine}
            disabled={isRunningEngine}
            className="px-3.5 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-500/20 disabled:opacity-50 transition"
            title="Scan for overdue recalls, missed appointments, and incomplete treatment plans"
          >
            <Zap className={`w-4 h-4 ${isRunningEngine ? 'animate-spin' : ''}`} />
            {isRunningEngine ? 'Scanning...' : 'Run Automated Engine'}
          </button>

          <button
            onClick={loadData}
            className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition shadow-sm"
            title="Refresh Recalls"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-500/25 transition"
          >
            <Plus className="w-4 h-4" />
            New Follow-up
          </button>
        </div>
      </div>

      {/* Critical Post-Op & Overdue Alert Banner */}
      {(urgentPostOpCount > 0 || overdueRecallsCount > 0) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-red-500/10 via-amber-500/10 to-transparent border border-red-200 dark:border-red-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-red-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-900 dark:text-red-200">
                Action Required: Clinical Follow-ups & Overdue Recalls
              </h3>
              <p className="text-xs text-red-800 dark:text-red-300">
                {urgentPostOpCount > 0 && (
                  <span className="font-bold mr-2">
                    {urgentPostOpCount} Post-Operative Follow-Up{urgentPostOpCount > 1 ? 's' : ''} in recovery phase.
                  </span>
                )}
                {overdueRecallsCount > 0 && (
                  <span>
                    {overdueRecallsCount} patient recall{overdueRecallsCount > 1 ? 's' : ''} overdue for dental care.
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex gap-2 self-end sm:self-center">
            {urgentPostOpCount > 0 && (
              <button
                onClick={() => {
                  setOnlyPostOp(true);
                  setSelectedType('Post-Operative Follow-Up');
                }}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                View Post-Op
              </button>
            )}
            {overdueRecallsCount > 0 && (
              <button
                onClick={() => setOnlyOverdueOrDueSoon(true)}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                View Overdue
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Recalls
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {summary?.totalRecallsCount ?? recalls.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Active registered</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Due in 7 Days
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {summary?.dueSoonCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Upcoming due window</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Overdue Recalls
          </div>
          <div className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">
            {summary?.overdueCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Past due date</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider flex items-center gap-1">
            <Stethoscope className="w-3.5 h-3.5" />
            Post-Op Care
          </div>
          <div className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">
            {summary?.postOpFollowUpsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Surgical recovery</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            Missed & Overdue
          </div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {(summary?.missedAppointmentRecoveriesCount ?? 0) + (summary?.overdueTreatmentsCount ?? 0)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">DNA & pending plans</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {summary?.completedCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Followed up & closed</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by patient name, phone, recall #, dentist, or clinical notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Category Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium"
          >
            <option value="ALL">All Categories</option>
            {ALL_RECALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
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

          {/* Quick Toggles */}
          <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={onlyOverdueOrDueSoon}
              onChange={(e) => setOnlyOverdueOrDueSoon(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Overdue / Due Soon</span>
          </label>

          <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={onlyPostOp}
              onChange={(e) => setOnlyPostOp(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Post-Op Only</span>
          </label>
        </div>
      </div>

      {/* Recalls Data Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Recall & Category</th>
                <th className="py-3 px-4">Patient & Consent</th>
                <th className="py-3 px-4">Schedule & Timeline</th>
                <th className="py-3 px-4">Clinical Rationale</th>
                <th className="py-3 px-4">Outreach & Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 text-xs">
                    <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading recalls and preventive care schedules...
                  </td>
                </tr>
              ) : filteredRecalls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 text-xs">
                    <Bell className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    No recalls match your current filters.
                  </td>
                </tr>
              ) : (
                filteredRecalls.map((rec) => {
                  const isBlocked = rec.patientOptOutBlocked && !rec.isEssentialCare;
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition group"
                    >
                      {/* Recall & Category */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {rec.recallNumber}
                        </div>
                        <div className="mt-1">
                          <span
                            className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${getCategoryBadge(
                              rec.recallType
                            )}`}
                          >
                            {rec.recallType}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Interval: {rec.intervalDescription || `${rec.intervalDays}d`}
                        </div>
                      </td>

                      {/* Patient & Consent */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {rec.patientName}
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {rec.phone || 'No phone'}
                        </div>
                        <div className="mt-1">
                          {isBlocked ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 dark:text-red-400">
                              <ShieldAlert className="w-3 h-3" />
                              Opted Out (Blocked)
                            </span>
                          ) : rec.isEssentialCare ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              <ShieldCheck className="w-3 h-3" />
                              Essential Care
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              Consented ({rec.patientPreferredChannel || 'SMS'})
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Schedule & Timeline */}
                      <td className="py-3 px-4 align-top">
                        <div className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          Due: {new Date(rec.dueDate).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="mt-1">
                          {rec.status === 'Completed' ? (
                            <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Attended / Closed
                            </span>
                          ) : rec.isOverdue || rec.status === 'Overdue' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                              <AlertTriangle className="w-3 h-3" />
                              Overdue by {Math.abs(rec.daysUntilDue || 0)}d
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500">
                              In {rec.daysUntilDue || 0} days
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Clinician: {rec.dentistName || 'Practitioner'}
                        </div>
                      </td>

                      {/* Clinical Rationale */}
                      <td className="py-3 px-4 align-top max-w-xs">
                        <div className="text-slate-800 dark:text-slate-200 line-clamp-2">
                          {rec.clinicalNotes || 'Routine recall follow-up.'}
                        </div>
                        {rec.clinicalRiskLevel && (
                          <div className="mt-1">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              {rec.clinicalRiskLevel}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Outreach & Status */}
                      <td className="py-3 px-4 align-top">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-full ${getStatusBadge(
                            rec.status
                          )}`}
                        >
                          {rec.status}
                        </span>
                        {rec.contactCount ? (
                          <div className="text-[10px] text-slate-400 mt-1">
                            Reminded {rec.contactCount}x
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 mt-1 italic">
                            No outreach yet
                          </div>
                        )}
                        {rec.bookedAppointmentDate && (
                          <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                            Booked: {rec.bookedAppointmentDate}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedRecallForDetail(rec)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-slate-100 rounded-lg transition"
                            title="View Recall Dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setSelectedRecallForReminder(rec)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 rounded-lg transition"
                            title="Send Reminder / Outreach"
                          >
                            <Send className="w-4 h-4" />
                          </button>

                          {rec.status !== 'Completed' && (
                            <button
                              onClick={() => handleQuickMarkCompleted(rec)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-slate-100 rounded-lg transition"
                              title="Mark Follow-up Attended / Completed"
                            >
                              <CheckCircle2 className="w-4 h-4" />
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

      {/* Automated Engine Result Modal */}
      {engineResult && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Automated Recall Engine Execution Report
                </h3>
              </div>
              <button
                onClick={() => setEngineResult(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-lg text-slate-900 dark:text-white">
                  {engineResult.scannedRecallsCount}
                </div>
                <span className="text-[10px] text-slate-400">Recalls Scanned</span>
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                <div className="font-bold text-lg text-emerald-600">
                  {engineResult.remindersDispatchedCount}
                </div>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Reminders Sent</span>
              </div>
              <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-900/50">
                <div className="font-bold text-lg text-red-600">
                  {engineResult.blockedOptOutCount}
                </div>
                <span className="text-[10px] text-red-700 dark:text-red-300">Opt-Outs Blocked</span>
              </div>
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-900/50">
                <div className="font-bold text-lg text-indigo-600">
                  {engineResult.newMissedApptRecallsCreated + engineResult.newOverdueTreatmentRecallsCreated}
                </div>
                <span className="text-[10px] text-indigo-700 dark:text-indigo-300">New Detected</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] max-h-48 overflow-y-auto space-y-1">
              {engineResult.executionLog.map((log, idx) => (
                <div key={idx} className="leading-tight">
                  {log}
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setEngineResult(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {isCreateModalOpen && (
        <CreateRecallModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onRecallCreated={handleRecallCreated}
          patients={patients}
          dentists={dentists}
          currentUser={currentUser}
          activeBranchId={activeBranchId}
        />
      )}

      {selectedRecallForDetail && (
        <RecallDetailModal
          isOpen={!!selectedRecallForDetail}
          onClose={() => setSelectedRecallForDetail(null)}
          recall={selectedRecallForDetail}
          onOpenSendReminder={() => {
            const target = selectedRecallForDetail;
            setSelectedRecallForDetail(null);
            setSelectedRecallForReminder(target);
          }}
          onStatusUpdated={handleStatusUpdated}
          currentUser={currentUser}
        />
      )}

      {selectedRecallForReminder && (
        <SendRecallReminderModal
          isOpen={!!selectedRecallForReminder}
          onClose={() => setSelectedRecallForReminder(null)}
          recall={selectedRecallForReminder}
          onReminderSent={handleReminderSent}
          currentUser={currentUser}
        />
      )}

      {isTemplatesModalOpen && (
        <RecallTemplatesModal
          isOpen={isTemplatesModalOpen}
          onClose={() => setIsTemplatesModalOpen(false)}
        />
      )}
    </div>
  );
};
