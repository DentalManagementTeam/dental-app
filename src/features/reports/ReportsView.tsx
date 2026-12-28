import React, { useState, useEffect } from 'react';
import {
  Activity,
  DollarSign,
  Calendar,
  Users,
  ShieldAlert,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  Building2,
  UserCheck,
  Stethoscope,
  Package,
  Layers,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  AuditLog,
  Branch,
  ReportFilter,
  PatientAnalyticsReport,
  AppointmentAnalyticsReport,
  ClinicalAnalyticsReport,
  FinancialAnalyticsReport,
  InventoryAnalyticsReport,
} from '../../types/dental';
import { api } from '../../services/api';

interface ReportsViewProps {
  metrics: any;
  auditLogs: AuditLog[];
  branches: Branch[];
  activeBranchId: string;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  metrics: _initialMetrics,
  auditLogs,
  branches,
  activeBranchId: initialBranchId,
}) => {
  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    'patients' | 'appointments' | 'clinical' | 'financial' | 'inventory' | 'audit'
  >('patients');

  // Global filters
  const [datePreset, setDatePreset] = useState<'today' | '7d' | '30d' | 'month' | 'year' | 'all' | 'custom'>('year');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(initialBranchId === 'all' ? '' : initialBranchId);
  const [selectedDentistId, setSelectedDentistId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Data states
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const [patientReport, setPatientReport] = useState<PatientAnalyticsReport | null>(null);
  const [appointmentReport, setAppointmentReport] = useState<AppointmentAnalyticsReport | null>(null);
  const [clinicalReport, setClinicalReport] = useState<ClinicalAnalyticsReport | null>(null);
  const [financialReport, setFinancialReport] = useState<FinancialAnalyticsReport | null>(null);
  const [inventoryReport, setInventoryReport] = useState<InventoryAnalyticsReport | null>(null);

  // Audit tab filters
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState('all');

  // Handle date preset change
  const handleDatePresetChange = (preset: typeof datePreset) => {
    setDatePreset(preset);
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    if (preset === 'today') {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === '7d') {
      const past = new Date();
      past.setDate(past.getDate() - 7);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (preset === '30d') {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(firstDay.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (preset === 'year') {
      setStartDate(`${now.getFullYear()}-01-01`);
      setEndDate(today);
    } else if (preset === 'all') {
      setStartDate('2024-01-01');
      setEndDate(today);
    }
  };

  // Load active tab report data
  const loadReportData = async () => {
    setLoading(true);
    const filter: ReportFilter = {
      startDate,
      endDate,
      branchId: selectedBranchId || undefined,
      dentistId: selectedDentistId || undefined,
      searchTerm: searchTerm || undefined,
    };

    try {
      if (activeTab === 'patients') {
        const data = await api.getPatientReport(filter);
        setPatientReport(data);
      } else if (activeTab === 'appointments') {
        const data = await api.getAppointmentReport(filter);
        setAppointmentReport(data);
      } else if (activeTab === 'clinical') {
        const data = await api.getClinicalReport(filter);
        setClinicalReport(data);
      } else if (activeTab === 'financial') {
        const data = await api.getFinancialReport(filter);
        setFinancialReport(data);
      } else if (activeTab === 'inventory') {
        const data = await api.getInventoryReport(filter);
        setInventoryReport(data);
      }
    } catch (err) {
      console.error('Error fetching report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'audit') {
      loadReportData();
    }
  }, [activeTab, startDate, endDate, selectedBranchId, selectedDentistId]);

  // Handle Report Export
  const handleExport = async (format: 'CSV' | 'Excel' | 'PDF') => {
    setExporting(true);
    setExportMessage(null);

    const typeMap: Record<string, 'Patients' | 'Appointments' | 'Clinical' | 'Financial' | 'Inventory'> = {
      patients: 'Patients',
      appointments: 'Appointments',
      clinical: 'Clinical',
      financial: 'Financial',
      inventory: 'Inventory',
    };

    const repType = typeMap[activeTab] || 'Financial';

    try {
      const result = await api.exportReport({
        reportType: repType,
        format,
        filter: {
          startDate,
          endDate,
          branchId: selectedBranchId || undefined,
          dentistId: selectedDentistId || undefined,
        },
      });

      // Trigger browser download from Base64
      const byteCharacters = atob(result.fileContentBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: result.contentType });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = result.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportMessage(
        `Successfully exported ${result.fileName} (${result.recordsCount} rows). Logged in Compliance Audit Trail.`
      );
      setTimeout(() => setExportMessage(null), 5000);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export report. Check user export permissions.');
    } finally {
      setExporting(false);
    }
  };

  // Filter audit logs
  const filteredLogs = auditLogs.filter(log => {
    const matchesFilter = logFilter === 'all' || log.action.includes(logFilter);
    const q = logSearch.toLowerCase();
    const matchesSearch =
      q === '' ||
      log.action.toLowerCase().includes(q) ||
      log.userName.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.entityType.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-600" />
            <span>Practice Analytics, Business Intelligence & Audit Reports</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time multi-branch clinical performance, verified revenue recognition, operatory utilization, and export logs.
          </p>
        </div>

        {/* Global Export Buttons */}
        {activeTab !== 'audit' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1 hidden sm:inline">Export:</span>
            <button
              onClick={() => handleExport('CSV')}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 transition-colors disabled:opacity-50"
              title="Export as CSV spreadsheet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              CSV
            </button>
            <button
              onClick={() => handleExport('Excel')}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-300 transition-colors disabled:opacity-50"
              title="Export as Microsoft Excel format"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              Excel
            </button>
            <button
              onClick={() => handleExport('PDF')}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg border border-rose-300 transition-colors disabled:opacity-50"
              title="Printable / PDF format"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" />
              PDF / Print
            </button>
          </div>
        )}
      </div>

      {/* Export Success Notification Banner */}
      {exportMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-800 flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* 2. Global Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Date range presets */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'month', label: 'This Month' },
                { id: 'year', label: 'This Year' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map(p => (
              <button
                key={p.id}
                onClick={() => handleDatePresetChange(p.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  datePreset === p.id
                    ? 'bg-white text-teal-700 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Date Pickers */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={e => {
                setStartDate(e.target.value);
                setDatePreset('custom');
              }}
              className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-teal-600"
            />
            <span className="text-slate-500 font-medium">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={e => {
                setEndDate(e.target.value);
                setDatePreset('custom');
              }}
              className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-teal-600"
            />
          </div>

          {/* Branch & Dentist Scope Dropdowns */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedBranchId}
                onChange={e => setSelectedBranchId(e.target.value)}
                className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-teal-600"
              >
                <option value="">All Branches</option>
                {branches.map(b => (
                  <option key={b.key} value={b.key}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedDentistId}
                onChange={e => setSelectedDentistId(e.target.value)}
                className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-teal-600"
              >
                <option value="">All Dentists</option>
                <option value="usr-dentist-01">Dr. Asela Perera</option>
                <option value="usr-dentist-02">Dr. Tharindu Wickrama</option>
                <option value="usr-dentist-03">Dr. Aruni Silva</option>
              </select>
            </div>

            <button
              onClick={loadReportData}
              disabled={loading}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 transition-colors"
              title="Refresh Analytics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-600' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex border-b border-slate-200 space-x-1 overflow-x-auto text-xs font-semibold">
        {[
          { id: 'patients', label: 'Patient Reports', icon: Users },
          { id: 'appointments', label: 'Appointment Reports', icon: Calendar },
          { id: 'clinical', label: 'Clinical Reports', icon: Stethoscope },
          { id: 'financial', label: 'Financial Reports', icon: DollarSign },
          { id: 'inventory', label: 'Inventory Reports', icon: Package },
          { id: 'audit', label: 'Compliance & Audit Trail', icon: ShieldAlert },
        ].map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 whitespace-nowrap transition-colors ${
                active
                  ? 'border-teal-600 text-teal-700 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Tab Content Panels */}

      {/* ----------------- TAB 1: PATIENTS ----------------- */}
      {activeTab === 'patients' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Total Registered</div>
              <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {patientReport?.totalPatients ?? 0}
              </div>
              <div className="text-[11px] text-teal-600 mt-1 font-medium">Lifetime practice roster</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Active Patients</div>
              <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                {patientReport?.activePatientsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Visited or booked recently</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">New in Period</div>
              <div className="text-2xl font-bold font-mono text-teal-700 mt-1">
                {patientReport?.newRegistrationsCount ?? 0}
              </div>
              <div className="text-[11px] text-teal-600 mt-1 font-medium">New patient acquisition</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Patient Retention</div>
              <div className="text-2xl font-bold font-mono text-indigo-700 mt-1">
                {patientReport?.retention.retentionRatePercentage ?? 0}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {patientReport?.retention.returningPatients ?? 0} returning patients
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Inactive / Archived</div>
              <div className="text-2xl font-bold font-mono text-slate-500 mt-1">
                {patientReport?.inactivePatientsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">No visit in {'>'} 24 months</div>
            </div>
          </div>

          {/* Visual Demographics & Referral Sources Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Age Demographics */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600" />
                Age Demographics
              </h3>
              <div className="space-y-3">
                {patientReport?.demographics.ageGroups.map((ag, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">{ag.category}</span>
                      <span className="text-slate-900 font-bold font-mono">
                        {ag.count} ({ag.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-teal-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, ag.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gender & Geographic Distribution */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Gender & Geographic Distribution
              </h3>

              <div className="space-y-2 pb-3 border-b border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Gender Breakdown</span>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  {patientReport?.demographics.genderBreakdown.map((g, i) => (
                    <div key={i} className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[11px] text-slate-500 font-medium">{g.category}</div>
                      <div className="text-sm font-bold text-slate-800 font-mono mt-0.5">{g.count}</div>
                      <div className="text-[10px] text-slate-400">{g.percentage}%</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">Top Patient Cities</span>
                <div className="space-y-1.5 pt-1">
                  {patientReport?.demographics.cityDistribution.map((c, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <span className="text-slate-700">{c.category}</span>
                      <span className="font-mono font-semibold text-slate-800">{c.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Referral Source Analysis */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Referral Source Acquisition
              </h3>
              <div className="space-y-3">
                {patientReport?.referralSources.map((rf, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">{rf.category}</span>
                      <span className="text-slate-900 font-bold font-mono">
                        {rf.count} ({rf.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, rf.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Patient Master List Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Filtered Patient Records</h3>
                <p className="text-xs text-slate-500">
                  Showing detailed demographic and visitation profiles for selected criteria.
                </p>
              </div>
              <div className="relative w-64">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name, phone, city..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-teal-600"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Patient ID</th>
                    <th className="py-2.5 px-3">Patient Name</th>
                    <th className="py-2.5 px-3">Age / Gender</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">City</th>
                    <th className="py-2.5 px-3">Registration</th>
                    <th className="py-2.5 px-3">Referral</th>
                    <th className="py-2.5 px-3 text-center">Visits</th>
                    <th className="py-2.5 px-3 text-right">Balance Due</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patientReport?.patients.map((p, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{p.patientNumber}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{p.fullName}</td>
                      <td className="py-2.5 px-3">
                        {p.age} yrs • {p.gender}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{p.phone}</td>
                      <td className="py-2.5 px-3">{p.city}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{p.registrationDate}</td>
                      <td className="py-2.5 px-3">{p.referralSource}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-800">{p.totalVisits}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        LKR {p.outstandingBalance.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!patientReport || patientReport.patients.length === 0) && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No patient records found matching filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- TAB 2: APPOINTMENTS ----------------- */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Total Appointments</div>
              <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {appointmentReport?.totalAppointments ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Booked in selected period</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Completed</div>
              <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                {appointmentReport?.completedCount ?? 0}
              </div>
              <div className="text-[11px] text-emerald-600 mt-1 font-medium">
                Completion rate: {appointmentReport?.completedRatePercentage ?? 0}%
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Cancellations</div>
              <div className="text-2xl font-bold font-mono text-amber-600 mt-1">
                {appointmentReport?.cancelledCount ?? 0}
              </div>
              <div className="text-[11px] text-amber-700 mt-1">
                Rate: {appointmentReport?.cancellationRatePercentage ?? 0}%
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">No-Show Encounters</div>
              <div className="text-2xl font-bold font-mono text-rose-600 mt-1">
                {appointmentReport?.noShowCount ?? 0}
              </div>
              <div className="text-[11px] text-rose-600 mt-1 font-medium">
                No-show rate: {appointmentReport?.noShowRatePercentage ?? 0}%
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Avg. Waiting Time</div>
              <div className="text-2xl font-bold font-mono text-teal-700 mt-1">
                {appointmentReport?.averageWaitingTimeMinutes ?? 14} min
              </div>
              <div className="text-[11px] text-slate-500 mt-1">From check-in to chair start</div>
            </div>
          </div>

          {/* Utilization Grid: Dentists & Chairs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dentist Utilization */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-teal-600" />
                Dentist Clinical Chair Utilization
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Dentist</th>
                      <th className="py-2 px-2 text-center">Appts</th>
                      <th className="py-2 px-2 text-center">Completed</th>
                      <th className="py-2 px-2 text-right">Chair Hrs</th>
                      <th className="py-2 px-3 text-right">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {appointmentReport?.dentistUtilization.map((d, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{d.dentistName}</div>
                          <div className="text-[10px] text-slate-400">{d.specialization}</div>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-medium">{d.totalAppointments}</td>
                        <td className="py-2.5 px-2 text-center font-mono text-emerald-700 font-bold">
                          {d.completedAppointments}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">{d.completedHours} hrs</td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="font-bold text-teal-700 font-mono">{d.utilizationPercentage}%</div>
                          <div className="w-16 ml-auto bg-slate-100 rounded-full h-1.5 mt-0.5">
                            <div
                              className="bg-teal-600 h-1.5 rounded-full"
                              style={{ width: `${Math.min(100, d.utilizationPercentage)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Chair Operatory Utilization */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Operatory / Dental Chair Utilization
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Chair / Room</th>
                      <th className="py-2 px-2 text-center">Appts</th>
                      <th className="py-2 px-2 text-right">Occupied Hrs</th>
                      <th className="py-2 px-2 text-right">Capacity</th>
                      <th className="py-2 px-3 text-right">Occupancy %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {appointmentReport?.chairUtilization.map((c, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {c.chairName}
                          <span className="text-[10px] text-slate-400 block">{c.roomNumber}</span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">{c.totalAppointments}</td>
                        <td className="py-2.5 px-2 text-right font-mono">{c.totalOccupiedHours} hrs</td>
                        <td className="py-2.5 px-2 text-right font-mono">{c.capacityHours} hrs</td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="font-bold text-indigo-700 font-mono">{c.utilizationPercentage}%</div>
                          <div className="w-16 ml-auto bg-slate-100 rounded-full h-1.5 mt-0.5">
                            <div
                              className="bg-indigo-600 h-1.5 rounded-full"
                              style={{ width: `${Math.min(100, c.utilizationPercentage)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Daily Schedule Detailed Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Appointment Logs & Schedule Records</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Appt No</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Dentist</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Time / Duration</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3 text-center">Priority</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointmentReport?.dailySchedule.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{a.appointmentNumber}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{a.patientName}</td>
                      <td className="py-2.5 px-3">{a.dentistName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{a.date}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        {a.startTime} ({a.durationMinutes}m)
                      </td>
                      <td className="py-2.5 px-3">{a.type}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            a.priority === 'Emergency'
                              ? 'bg-rose-100 text-rose-800'
                              : a.priority === 'Urgent'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {a.priority}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            a.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : a.status === 'Cancelled'
                              ? 'bg-amber-100 text-amber-800'
                              : a.status === 'In Chair'
                              ? 'bg-teal-100 text-teal-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- TAB 3: CLINICAL ----------------- */}
      {activeTab === 'clinical' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Procedures Performed</div>
              <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {clinicalReport?.totalProceduresPerformed ?? 0}
              </div>
              <div className="text-[11px] text-teal-600 mt-1 font-medium">CDT coded treatments</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Completed Encounters</div>
              <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                {clinicalReport?.totalCompletedEncounters ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Clinical visit documentations</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Treatment Pipeline Value</div>
              <div className="text-2xl font-bold font-mono text-indigo-700 mt-1">
                LKR {(clinicalReport?.totalTreatmentValuePipeline ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {clinicalReport?.totalTreatmentPlansCount ?? 0} plans in pipeline
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Recall Follow-Up Rate</div>
              <div className="text-2xl font-bold font-mono text-teal-700 mt-1">
                {clinicalReport?.followUpCompletion.completionRatePercentage ?? 0}%
              </div>
              <div className="text-[11px] text-teal-600 mt-1 font-medium">
                {clinicalReport?.followUpCompletion.completedAppointmentsCount ?? 0} recalls fulfilled
              </div>
            </div>
          </div>

          {/* Procedures & Categories Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Procedure Categories Breakdown */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-600" />
                Procedure Categories
              </h3>
              <div className="space-y-3">
                {clinicalReport?.procedureCategories.map((c, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">{c.category}</span>
                      <span className="text-slate-900 font-bold font-mono">{c.count} procedures</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-teal-600 h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (c.count / (clinicalReport?.totalProceduresPerformed || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CDT Procedures Table */}
            <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-indigo-600" />
                CDT Dental Procedures Volume & Billed Revenue
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">CDT Code</th>
                      <th className="py-2.5 px-3">Procedure Name</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-2 text-center">Volume</th>
                      <th className="py-2.5 px-3 text-right">Total Billed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {clinicalReport?.proceduresPerformed.map((p, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-teal-700">{p.code}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{p.name}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                            {p.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold">{p.count}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          LKR {p.totalBilledAmount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Outstanding Treatment Plans Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Outstanding / Unfinished Treatment Plans</h3>
              <p className="text-xs text-slate-500">
                Track active treatment pipelines, remaining patient copays, and age of uncompleted care plans.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Plan Number</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Dentist</th>
                    <th className="py-2.5 px-3">Date Created</th>
                    <th className="py-2.5 px-3 text-center">Age (Days)</th>
                    <th className="py-2.5 px-3 text-right">Total Value</th>
                    <th className="py-2.5 px-3 text-right">Patient Due</th>
                    <th className="py-2.5 px-3 text-center">Plan Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clinicalReport?.outstandingTreatmentPlans.map((tp, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{tp.planNumber}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{tp.patientName}</td>
                      <td className="py-2.5 px-3">{tp.dentistName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{tp.createdDate}</td>
                      <td className="py-2.5 px-3 text-center font-mono">{tp.ageInDays} d</td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium">LKR {tp.totalCost.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-700">
                        LKR {tp.totalPatientDue.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800">
                          {tp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- TAB 4: FINANCIAL ----------------- */}
      {activeTab === 'financial' && (
        <div className="space-y-6">
          {/* Integrity Banner */}
          <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold">Accounting Integrity Standard: </span>
              Invoiced revenue, collected payments, refunds, and receivables are strictly separated into distinct ledgers.
              Collections are NEVER added into invoiced revenue, eliminating double counting.
            </div>
          </div>

          {/* Primary Revenue Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Invoiced Revenue</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                LKR {(financialReport?.totalInvoicedRevenue ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Total billed in period</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Collected Payments</div>
              <div className="text-xl font-bold font-mono text-teal-700 mt-1">
                LKR {(financialReport?.totalCollectedPayments ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-teal-700 mt-1 font-medium">Receipted funds</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Refunds Issued</div>
              <div className="text-xl font-bold font-mono text-rose-600 mt-1">
                LKR {(financialReport?.totalRefunds ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-rose-600 mt-1">Disbursements / Credits</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Net Cash Flow</div>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
                LKR {(financialReport?.netCashFlow ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-emerald-700 mt-1 font-medium">Net drawer intake</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Outstanding Receivables</div>
              <div className="text-xl font-bold font-mono text-amber-700 mt-1">
                LKR {(financialReport?.totalOutstandingReceivables ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-amber-700 mt-1">Aging balance due</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Insurance Receivables</div>
              <div className="text-xl font-bold font-mono text-indigo-700 mt-1">
                LKR {(financialReport?.totalInsuranceReceivables ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-indigo-700 mt-1">Pending claims adjudication</div>
            </div>
          </div>

          {/* Aging Receivables Breakdown Buckets */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              Accounts Receivable Aging Analysis
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                <div className="text-[11px] text-emerald-800 font-semibold uppercase">0 - 30 Days (Current)</div>
                <div className="text-lg font-bold font-mono text-emerald-900 mt-1">
                  LKR {(financialReport?.outstandingAging.current0To30 ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg">
                <div className="text-[11px] text-blue-800 font-semibold uppercase">31 - 60 Days</div>
                <div className="text-lg font-bold font-mono text-blue-900 mt-1">
                  LKR {(financialReport?.outstandingAging.aging31To60 ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                <div className="text-[11px] text-amber-800 font-semibold uppercase">61 - 90 Days</div>
                <div className="text-lg font-bold font-mono text-amber-900 mt-1">
                  LKR {(financialReport?.outstandingAging.aging61To90 ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg">
                <div className="text-[11px] text-rose-800 font-semibold uppercase">90+ Days (Overdue)</div>
                <div className="text-lg font-bold font-mono text-rose-900 mt-1">
                  LKR {(financialReport?.outstandingAging.aging90Plus ?? 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Revenue by Dentist & Revenue by Branch Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Dentist */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-teal-600" />
                Revenue & Commissions by Dentist
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Dentist</th>
                      <th className="py-2.5 px-2 text-center">Visits</th>
                      <th className="py-2.5 px-3 text-right">Invoiced</th>
                      <th className="py-2.5 px-3 text-right">Collected</th>
                      <th className="py-2.5 px-3 text-right">Commission (30%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {financialReport?.revenueByDentist.map((d, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{d.dentistName}</td>
                        <td className="py-2.5 px-2 text-center font-mono">{d.encountersCount}</td>
                        <td className="py-2.5 px-3 text-right font-mono">LKR {d.totalInvoiced.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-teal-700">
                          LKR {d.totalCollected.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-700">
                          LKR {d.estimatedCommission.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Revenue by Branch */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Revenue Performance by Branch
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Branch</th>
                      <th className="py-2.5 px-3 text-right">Invoiced</th>
                      <th className="py-2.5 px-3 text-right">Collected</th>
                      <th className="py-2.5 px-3 text-right">Receivables</th>
                      <th className="py-2.5 px-2 text-right">Collection %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {financialReport?.revenueByBranch.map((b, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{b.branchName}</td>
                        <td className="py-2.5 px-3 text-right font-mono">LKR {b.totalInvoiced.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-teal-700">
                          LKR {b.totalCollected.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-amber-700">
                          LKR {b.outstandingReceivables.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">
                          {b.collectionRatePercentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Payment Methods & Cashier Drawer Closing Summaries */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Payment Methods Breakdown */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-teal-600" />
                Payment Methods Distribution
              </h3>
              <div className="space-y-3">
                {financialReport?.paymentMethods.map((pm, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">{pm.paymentMethod}</span>
                      <span className="font-mono font-bold text-slate-900">
                        LKR {pm.totalAmount.toLocaleString()} ({pm.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-teal-600 h-2 rounded-full"
                        style={{ width: `${Math.min(100, pm.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cashier Drawer Reconciliation Table */}
            <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Cashier Drawer Closing Summaries & Float Balancing
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Cashier</th>
                      <th className="py-2 px-3 text-right">Cash</th>
                      <th className="py-2 px-3 text-right">Card / Transfer</th>
                      <th className="py-2 px-3 text-right">Refunds</th>
                      <th className="py-2 px-3 text-right">Net in Drawer</th>
                      <th className="py-2 px-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {financialReport?.cashierClosingSummaries.map((c, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-[11px]">{c.date}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{c.cashierName}</td>
                        <td className="py-2.5 px-3 text-right font-mono">LKR {c.cashCollected.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          LKR {(c.cardCollected + c.bankTransferCollected).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-600">
                          -LKR {c.refundsIssued.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          LKR {c.netCashInDrawer.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- TAB 5: INVENTORY ----------------- */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Total Stock Items</div>
              <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {inventoryReport?.totalStockItemsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Active SKU catalogs</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Inventory Valuation</div>
              <div className="text-2xl font-bold font-mono text-teal-700 mt-1">
                LKR {(inventoryReport?.totalInventoryValuation ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-teal-600 mt-1 font-medium">At weighted cost price</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Low Stock Alerts</div>
              <div className="text-2xl font-bold font-mono text-amber-600 mt-1">
                {inventoryReport?.lowStockItemsCount ?? 0}
              </div>
              <div className="text-[11px] text-amber-700 mt-1 font-medium">Below reorder threshold</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Expiring (60 Days)</div>
              <div className="text-2xl font-bold font-mono text-orange-600 mt-1">
                {inventoryReport?.expiringWithin60DaysCount ?? 0}
              </div>
              <div className="text-[11px] text-orange-700 mt-1 font-medium">Requires priority usage</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Expired Stock</div>
              <div className="text-2xl font-bold font-mono text-rose-600 mt-1">
                {inventoryReport?.expiredItemsCount ?? 0}
              </div>
              <div className="text-[11px] text-rose-600 mt-1 font-medium">Quarantined for disposal</div>
            </div>
          </div>

          {/* Current Stock Valuation Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Current Stock Inventory Valuation Register</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Branch Location</th>
                    <th className="py-2.5 px-2 text-right">Current Stock</th>
                    <th className="py-2.5 px-2 text-right">Min Stock</th>
                    <th className="py-2.5 px-3 text-right">Cost Price</th>
                    <th className="py-2.5 px-3 text-right">Valuation</th>
                    <th className="py-2.5 px-3 text-center">Stock Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventoryReport?.currentStockList.map((item, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{item.sku}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{item.name}</td>
                      <td className="py-2.5 px-3">{item.category}</td>
                      <td className="py-2.5 px-3">{item.branchName}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">
                        {item.currentStock} {item.unit}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-400">{item.minStockLevel}</td>
                      <td className="py-2.5 px-3 text-right font-mono">LKR {item.costPrice.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-teal-700">
                        LKR {item.valuation.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            item.status === 'Critical Low'
                              ? 'bg-rose-100 text-rose-800'
                              : item.status === 'Reorder Soon'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Stock Movement Ledger & Supplier Spend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Stock Movement Ledger */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-600" />
                Stock Movement Ledger (Audit Track)
              </h3>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Item</th>
                      <th className="py-2 px-2 text-center">Type</th>
                      <th className="py-2 px-2 text-right">Delta</th>
                      <th className="py-2 px-2 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inventoryReport?.stockMovementLedger.map((m, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono text-[11px]">{m.date}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{m.itemName}</td>
                        <td className="py-2 px-2 text-center text-[10px]">{m.movementType}</td>
                        <td
                          className={`py-2 px-2 text-right font-mono font-bold ${
                            m.quantityDelta > 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-900">{m.balanceAfter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Supplier Performance */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Supplier Reliability & Spend Analysis
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Supplier Name</th>
                      <th className="py-2.5 px-2 text-center">Orders</th>
                      <th className="py-2.5 px-2 text-right">On-Time %</th>
                      <th className="py-2.5 px-3 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inventoryReport?.supplierPerformance.map((s, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{s.supplierName}</td>
                        <td className="py-2.5 px-2 text-center font-mono">{s.totalOrders}</td>
                        <td className="py-2.5 px-2 text-right font-mono text-emerald-700 font-bold">
                          {s.onTimeDeliveryRatePercentage}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          LKR {s.totalSpend.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- TAB 6: AUDIT TRAIL ----------------- */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-teal-600" />
                <span>Tamper-Evident Security & Report Export Audit Trail</span>
              </h3>
              <p className="text-xs text-slate-500">
                All report exports and sensitive data access operations are permanently logged with operator ID and parameters.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-64">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user, action, details..."
                  value={logSearch}
                  onChange={e => setLogSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-teal-600"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={logFilter}
                  onChange={e => setLogFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-teal-600"
                >
                  <option value="all">All Actions</option>
                  <option value="ReportExported">Report Exports Only</option>
                  <option value="Created">Create Operations</option>
                  <option value="Updated">Update Operations</option>
                  <option value="Deleted">Delete Operations</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700 uppercase border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Timestamp (UTC)</th>
                  <th className="py-2.5 px-3">Operator</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity Scope</th>
                  <th className="py-2.5 px-4">Audit Details & Parameters</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap text-[11px]">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{log.userName}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                        {log.userRole}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.action === 'ReportExported'
                            ? 'bg-purple-100 text-purple-800'
                            : log.action.includes('Delete')
                            ? 'bg-rose-100 text-rose-700'
                            : log.action.includes('Update')
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-700">{log.entityType}</td>
                    <td className="py-2.5 px-4 text-slate-600 break-words max-w-md">{log.details}</td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No audit log records match the selected query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
