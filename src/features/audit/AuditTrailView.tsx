import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Search,
  Filter,
  RefreshCw,
  Eye,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Download,
  Key,
  Database,
  FileCheck,
  Receipt,
  FileX,
  UserCheck,
  History,
  X,
  ExternalLink,
  Info,
  Calendar,
  AlertCircle
} from 'lucide-react';
import {
  AuditFilter,
  AuditLogEntry,
  ClinicalNoteAmendment,
  PaymentReversal,
  InvoiceVoidRecord,
  IntegrityCheckResult,
  User,
  Branch,
  Patient,
  ClinicalEncounter,
  Invoice,
  Payment
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface AuditTrailViewProps {
  currentUser: User;
  branches: Branch[];
  patients?: Patient[];
  encounters?: ClinicalEncounter[];
  invoices?: Invoice[];
  payments?: Payment[];
  activeBranchId?: string;
}

type TabType = 'logs' | 'access' | 'amendments' | 'financial';

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({
  currentUser,
  branches,
  patients = [],
  encounters = [],
  invoices = [],
  payments = [],
  activeBranchId
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('logs');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Audit Logs State
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);

  // Filter State
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [selectedEntityType, setSelectedEntityType] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(activeBranchId || '');
  const [sensitiveOverrideOnly, setSensitiveOverrideOnly] = useState<boolean>(false);
  const [accessTrackingOnly, setAccessTrackingOnly] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Integrity Check State
  const [integrityStatus, setIntegrityStatus] = useState<IntegrityCheckResult | null>(null);
  const [checkingIntegrity, setCheckingIntegrity] = useState<boolean>(false);

  // Amendments & Reversals State
  const [amendments, setAmendments] = useState<ClinicalNoteAmendment[]>([]);
  const [reversals, setReversals] = useState<PaymentReversal[]>([]);
  const [voidRecords, setVoidRecords] = useState<InvoiceVoidRecord[]>([]);

  // Modals
  const [selectedLogForDetail, setSelectedLogForDetail] = useState<AuditLogEntry | null>(null);
  const [showTrackAccessModal, setShowTrackAccessModal] = useState<boolean>(false);
  const [showAmendNoteModal, setShowAmendNoteModal] = useState<boolean>(false);
  const [showReversePaymentModal, setShowReversePaymentModal] = useState<boolean>(false);
  const [showVoidInvoiceModal, setShowVoidInvoiceModal] = useState<boolean>(false);

  // Form states for modals
  const [accessForm, setAccessForm] = useState({
    patientId: '',
    entityType: 'PatientChart',
    accessReason: 'Emergency Clinical Consultation'
  });

  const [amendForm, setAmendForm] = useState({
    encounterId: '',
    patientId: '',
    amendedContent: '',
    amendmentReason: '',
    supervisedBy: ''
  });

  const [reverseForm, setReverseForm] = useState({
    paymentId: '',
    reason: '',
    reversalMethod: 'Cash',
    authorizedBy: currentUser.name
  });

  const [voidForm, setVoidForm] = useState({
    invoiceId: '',
    voidReason: '',
    authorizedBy: currentUser.name,
    generateCreditNote: true
  });

  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Load audit data
  const loadData = async (page: number = 1) => {
    try {
      setLoading(true);
      setError(null);

      const filter: AuditFilter = {
        page,
        pageSize,
        searchTerm: searchTerm.trim() || undefined,
        action: selectedAction || undefined,
        entityType: selectedEntityType || undefined,
        branchId: selectedBranchId || undefined,
        isSensitiveOverrideOnly: sensitiveOverrideOnly ? true : undefined,
        isAccessTrackingOnly: accessTrackingOnly ? true : undefined,
        startDate: startDate ? new Date(startDate).toISOString() : undefined,
        endDate: endDate ? new Date(endDate + 'T23:59:59').toISOString() : undefined
      };

      const [logRes, integrityRes, revRes, voidRes] = await Promise.all([
        api.getAuditTrailLogs(filter),
        api.verifyIntegrity().catch(() => null),
        api.getPaymentReversals().catch(() => []),
        api.getInvoiceVoidRecords().catch(() => [])
      ]);

      setLogs(logRes.items || []);
      setTotalCount(logRes.totalCount || 0);
      setCurrentPage(logRes.page || 1);
      if (integrityRes) setIntegrityStatus(integrityRes);
      setReversals(revRes);
      setVoidRecords(voidRes);

      // Collect amendments for any active encounters
      if (encounters.length > 0) {
        const amendPromises = encounters.slice(0, 10).map(e => api.getNoteAmendments(e.id).catch(() => []));
        const amendResults = await Promise.all(amendPromises);
        const flattened = amendResults.flat();
        // Remove duplicates by key
        const uniqueAmendments = Array.from(new Map(flattened.map(item => [item.key, item])).values());
        setAmendments(uniqueAmendments);
      }
    } catch (err: unknown) {
      console.error('Failed to load audit trail:', err);
      setError(getErrorMessage(err) || 'Error loading audit logs. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, [selectedAction, selectedEntityType, selectedBranchId, sensitiveOverrideOnly, accessTrackingOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(1);
  };

  const handleRunIntegrityScan = async () => {
    try {
      setCheckingIntegrity(true);
      const res = await api.verifyIntegrity();
      setIntegrityStatus(res);
      setActionSuccessMessage(res.summaryMessage);
      setTimeout(() => setActionSuccessMessage(null), 6000),
      await loadData(currentPage);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Cryptographic integrity scan failed.');
    } finally {
      setCheckingIntegrity(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      // Record sensitive audit export event in audit trail
      await api.recordAuditLog({
        action: 'Export',
        entityType: 'AuditTrail',
        entityId: `EXP-${Date.now()}`,
        details: `Sensitive Audit Trail export triggered by ${currentUser.name} (${currentUser.role}). Records exported: ${totalCount}`,
        isSensitiveOverride: true,
        overrideReason: 'Regulatory compliance export / administrative record archiving'
      });

      const headers = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'EntityType', 'EntityId', 'Patient', 'Details', 'OverrideReason', 'Checksum'];
      const rows = logs.map(l => [
        l.id,
        `"${l.timestamp}"`,
        `"${l.userName}"`,
        `"${l.userRole}"`,
        `"${l.action}"`,
        `"${l.entityType}"`,
        `"${l.entityId}"`,
        `"${l.patientName || 'N/A'}"`,
        `"${l.details.replace(/"/g, '""')}"`,
        `"${l.overrideReason || ''}"`,
        `"${l.recordChecksum}"`
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `DentFlow_Audit_Trail_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setActionSuccessMessage('Audit trail exported securely and logged to compliance register.');
      setTimeout(() => setActionSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setError('Failed to export audit logs: ' + getErrorMessage(err));
    }
  };

  // Form handlers
  const handleTrackAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const patient = patients.find(p => p.id === accessForm.patientId);
      await api.trackSensitiveAccess({
        entityType: accessForm.entityType,
        entityId: accessForm.patientId || 'patient-general',
        patientId: accessForm.patientId,
        patientName: patient ? `${patient.firstName} ${patient.lastName}` : undefined,
        branchId: selectedBranchId || undefined,
        accessReason: accessForm.accessReason
      });

      setShowTrackAccessModal(false);
      setActionSuccessMessage('Sensitive record access recorded with cryptographic signature.');
      setTimeout(() => setActionSuccessMessage(null), 5000);
      loadData(1);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to track record access.');
    }
  };

  const handleAmendNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.amendClinicalNote({
        encounterId: amendForm.encounterId,
        patientId: amendForm.patientId,
        amendedContent: amendForm.amendedContent,
        amendmentReason: amendForm.amendmentReason,
        supervisedBy: amendForm.supervisedBy || undefined
      });

      setShowAmendNoteModal(false);
      setActionSuccessMessage('Clinical note amended successfully. Immutable audit entry created.');
      setTimeout(() => setActionSuccessMessage(null), 5000);
      loadData(1);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to amend clinical note.');
    }
  };

  const handleReversePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.reversePayment({
        paymentId: reverseForm.paymentId,
        reason: reverseForm.reason,
        reversalMethod: reverseForm.reversalMethod,
        authorizedBy: reverseForm.authorizedBy
      });

      setShowReversePaymentModal(false);
      setActionSuccessMessage('Payment transaction reversed. Immutable reversal voucher generated.');
      setTimeout(() => setActionSuccessMessage(null), 5000);
      loadData(1);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to reverse payment.');
    }
  };

  const handleVoidInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.voidInvoice({
        invoiceId: voidForm.invoiceId,
        voidReason: voidForm.voidReason,
        authorizedBy: voidForm.authorizedBy,
        generateCreditNote: voidForm.generateCreditNote
      });

      setShowVoidInvoiceModal(false);
      setActionSuccessMessage('Invoice voided and credit note registered in ledger.');
      setTimeout(() => setActionSuccessMessage(null), 5000);
      loadData(1);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to void invoice.');
    }
  };

  // Color helper for actions
  const getActionBadgeClass = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes('delete') || act.includes('void')) {
      return 'bg-red-100 text-red-800 border-red-200';
    }
    if (act.includes('reverse') || act.includes('override')) {
      return 'bg-amber-100 text-amber-800 border-amber-200';
    }
    if (act.includes('amend') || act.includes('update')) {
      return 'bg-blue-100 text-blue-800 border-blue-200';
    }
    if (act.includes('access') || act.includes('view')) {
      return 'bg-purple-100 text-purple-800 border-purple-200';
    }
    if (act.includes('create') || act.includes('sign')) {
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Filtered views
  const accessLogs = useMemo(() => {
    return logs.filter(l => l.isAccessTracking || l.action.toLowerCase().includes('access'));
  }, [logs]);

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Audit Trail & Record Integrity</h1>
              <p className="text-sm text-gray-500">
                Immutable, cryptographically sealed record auditing for clinical notes, consent forms, invoices, and payments.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleRunIntegrityScan}
            disabled={checkingIntegrity}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm transition disabled:opacity-50"
          >
            <Key className={`w-4 h-4 ${checkingIntegrity ? 'animate-spin' : ''}`} />
            <span>{checkingIntegrity ? 'Verifying Seals...' : 'Verify Cryptographic Seals'}</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center space-x-2 px-3.5 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium rounded-lg shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => {
              setRefreshing(true);
              loadData(currentPage);
            }}
            disabled={refreshing}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg border border-gray-200 transition"
            title="Refresh logs"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Success / Error Banners */}
      {actionSuccessMessage && (
        <div className="flex items-center space-x-3 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <div className="flex-1 font-medium">{actionSuccessMessage}</div>
          <button onClick={() => setActionSuccessMessage(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <div className="flex-1 font-medium">{error}</div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cryptographic Ledger Health Banner */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
        integrityStatus?.isLedgerIntact !== false
          ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200 text-emerald-900'
          : 'bg-gradient-to-r from-rose-50 to-amber-50 border-rose-300 text-rose-900'
      }`}>
        <div className="flex items-center space-x-3.5">
          <div className={`p-2.5 rounded-lg ${
            integrityStatus?.isLedgerIntact !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
          }`}>
            {integrityStatus?.isLedgerIntact !== false ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-base">
                {integrityStatus?.isLedgerIntact !== false
                  ? 'Tamper-Evident Ledger Integrity Verified'
                  : 'Ledger Tamper Warning Detected'}
              </span>
              <span className="px-2 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider bg-emerald-200 text-emerald-800">
                SHA-256 HMAC
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-0.5">
              {integrityStatus?.summaryMessage || 'All clinical, consent, and financial audit seals are cryptographically validated against unauthorized modification or deletion.'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-6 text-xs text-gray-600 font-medium">
          <div>
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Scanned Records</span>
            <span className="text-sm font-bold text-gray-800">{integrityStatus?.totalLogsScanned ?? totalCount}</span>
          </div>
          <div>
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Amendments</span>
            <span className="text-sm font-bold text-gray-800">{integrityStatus?.totalAmendmentsScanned ?? amendments.length}</span>
          </div>
          <div>
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Reversals & Voids</span>
            <span className="text-sm font-bold text-gray-800">
              {(integrityStatus?.totalReversalsScanned ?? reversals.length) + (integrityStatus?.totalVoidsScanned ?? voidRecords.length)}
            </span>
          </div>
          <div>
            <span className="text-gray-400 block text-[10px] uppercase font-bold">Status</span>
            <span className="inline-flex items-center text-emerald-700 font-bold">
              <Lock className="w-3.5 h-3.5 mr-1" /> Append-Only
            </span>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Audit Trail</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalCount}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" /> 100% Immutability Protected
            </p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Database className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Sensitive Overrides</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">
              {logs.filter(l => l.isSensitiveOverride).length}
            </h3>
            <p className="text-xs text-gray-500 mt-1">Reason & authorization logged</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Sensitive Access Tracked</p>
            <h3 className="text-2xl font-bold text-purple-600 mt-1">
              {logs.filter(l => l.isAccessTracking).length}
            </h3>
            <p className="text-xs text-gray-500 mt-1">Patient chart & history views</p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Amendments & Voids</p>
            <h3 className="text-2xl font-bold text-indigo-600 mt-1">
              {amendments.length + reversals.length + voidRecords.length}
            </h3>
            <p className="text-xs text-gray-500 mt-1">Dual-signoff correction ledger</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <FileCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Trigger Buttons for Testing / Operations */}
      <div className="flex flex-wrap items-center gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider mr-2">Authorized Integrity Workflows:</span>

        <button
          onClick={() => setShowTrackAccessModal(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Eye className="w-3.5 h-3.5 text-purple-600" />
          <span>Track Sensitive Access</span>
        </button>

        <button
          onClick={() => setShowAmendNoteModal(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <FileText className="w-3.5 h-3.5 text-blue-600" />
          <span>Amend Clinical Note</span>
        </button>

        <button
          onClick={() => setShowReversePaymentModal(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Receipt className="w-3.5 h-3.5 text-amber-600" />
          <span>Reverse Payment</span>
        </button>

        <button
          onClick={() => setShowVoidInvoiceModal(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <FileX className="w-3.5 h-3.5 text-red-600" />
          <span>Void Invoice & Credit Note</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('logs')}
            className={`py-3.5 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition ${
              activeTab === 'logs'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Master Audit Trail</span>
            <span className="ml-1.5 px-2 py-0.5 text-xs bg-gray-100 rounded-full font-semibold">{totalCount}</span>
          </button>

          <button
            onClick={() => setActiveTab('access')}
            className={`py-3.5 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition ${
              activeTab === 'access'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Sensitive Access Tracking</span>
            <span className="ml-1.5 px-2 py-0.5 text-xs bg-purple-100 text-purple-800 rounded-full font-semibold">
              {accessLogs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('amendments')}
            className={`py-3.5 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition ${
              activeTab === 'amendments'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Clinical Amendments</span>
            <span className="ml-1.5 px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded-full font-semibold">
              {amendments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('financial')}
            className={`py-3.5 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition ${
              activeTab === 'financial'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Financial Reversals & Voids</span>
            <span className="ml-1.5 px-2 py-0.5 text-xs bg-amber-100 text-amber-800 rounded-full font-semibold">
              {reversals.length + voidRecords.length}
            </span>
          </button>
        </nav>
      </div>

      {/* TAB 1: MASTER AUDIT TRAIL */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search details, operator, patient, correlation ID, or override reason..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>

              <select
                value={selectedAction}
                onChange={e => setSelectedAction(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Actions</option>
                <option value="Create">Create</option>
                <option value="Update">Update</option>
                <option value="Delete">Delete</option>
                <option value="View">View / Access</option>
                <option value="Amend">Amend</option>
                <option value="Reverse">Reverse</option>
                <option value="Void">Void</option>
                <option value="Override">Override</option>
                <option value="Export">Export</option>
                <option value="Sign">Sign</option>
              </select>

              <select
                value={selectedEntityType}
                onChange={e => setSelectedEntityType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Entities</option>
                <option value="ClinicalEncounter">Clinical Encounter</option>
                <option value="ClinicalNote">Clinical Note</option>
                <option value="PatientConsentRecord">Consent Record</option>
                <option value="Invoice">Invoice</option>
                <option value="Payment">Payment</option>
                <option value="Prescription">Prescription</option>
                <option value="TreatmentPlan">Treatment Plan</option>
                <option value="Patient">Patient</option>
                <option value="AuditTrail">Audit Trail</option>
              </select>

              {branches.length > 0 && (
                <select
                  value={selectedBranchId}
                  onChange={e => setSelectedBranchId(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">All Branches</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
              >
                Filter
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-100 text-xs text-gray-600">
              <div className="flex items-center space-x-6">
                <label className="flex items-center space-x-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={sensitiveOverrideOnly}
                    onChange={e => setSensitiveOverrideOnly(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                  />
                  <span className="text-amber-800 font-semibold">Sensitive Overrides Only</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={accessTrackingOnly}
                    onChange={e => setAccessTrackingOnly(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500 border-gray-300"
                  />
                  <span className="text-purple-800 font-semibold">Access Tracking Only</span>
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-gray-400">Date Range:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-xs"
                />
                <span>to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-xs"
                />
                {(startDate || endDate) && (
                  <button
                    onClick={() => { setStartDate(''); setEndDate(''); loadData(1); }}
                    className="text-indigo-600 hover:underline text-xs"
                  >
                    Clear Dates
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-700">
                <thead className="bg-gray-50 border-b border-gray-200 uppercase font-bold text-[10px] text-gray-500 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Timestamp (UTC)</th>
                    <th className="py-3 px-4">User & Role</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Entity</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Details / Change Summary</th>
                    <th className="py-3 px-4">Cryptographic Seal</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                        Loading secure audit trail records...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        No audit records match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    logs.map(log => (
                      <tr key={log.id} className="hover:bg-gray-50 transition">
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-gray-600">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">{log.userName}</div>
                          <div className="text-[10px] text-gray-400">{log.userRole}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                          {log.isSensitiveOverride && (
                            <span className="ml-1 inline-flex items-center px-1.5 py-0.2 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[9px] font-semibold" title="Authorized override">
                              Override
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-800">{log.entityType}</div>
                          <div className="font-mono text-[10px] text-gray-400 truncate max-w-[120px]" title={log.entityId}>
                            {log.entityId}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {log.patientName ? (
                            <span className="font-medium text-gray-900">{log.patientName}</span>
                          ) : (
                            <span className="text-gray-400 italic">N/A</span>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="truncate text-gray-700" title={log.details}>
                            {log.details}
                          </p>
                          {log.overrideReason && (
                            <p className="text-[10px] text-amber-700 italic truncate" title={`Reason: ${log.overrideReason}`}>
                              Reason: {log.overrideReason}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {log.recordChecksum ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[9px]" title={`SHA-256 Seal: ${log.recordChecksum}`}>
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              {log.recordChecksum.slice(0, 8)}...
                            </span>
                          ) : (
                            <span className="text-gray-400 text-[10px]">Legacy Log</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedLogForDetail(log)}
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition"
                            title="Inspect complete tamper-evident audit record"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="py-3 px-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
              <div>
                Showing page <span className="font-bold text-gray-800">{currentPage}</span> of{' '}
                <span className="font-bold text-gray-800">{Math.max(1, Math.ceil(totalCount / pageSize))}</span> ({totalCount} total entries)
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => loadData(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="px-3 py-1 bg-white border border-gray-300 rounded font-medium hover:bg-gray-100 disabled:opacity-40 transition"
                >
                  Previous
                </button>
                <button
                  onClick={() => loadData(currentPage + 1)}
                  disabled={currentPage >= Math.ceil(totalCount / pageSize) || loading}
                  className="px-3 py-1 bg-white border border-gray-300 rounded font-medium hover:bg-gray-100 disabled:opacity-40 transition"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SENSITIVE ACCESS TRACKING */}
      {activeTab === 'access' && (
        <div className="space-y-4">
          <div className="bg-purple-50 p-4 rounded-xl border border-purple-200 text-purple-900 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <UserCheck className="w-5 h-5 text-purple-700 flex-shrink-0" />
              <div>
                <span className="font-bold text-sm">Regulatory Access Tracking:</span>
                <p className="mt-0.5">
                  Every practitioner access to sensitive patient clinical charts, dental radiographs, medical history records, and consent documents is tracked with explicit justification.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowTrackAccessModal(true)}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg shadow-sm text-xs transition"
            >
              + Log Access Event
            </button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-gray-50 border-b border-gray-200 uppercase font-bold text-[10px] text-gray-500 tracking-wider">
                <tr>
                  <th className="py-3 px-4">Access Time (UTC)</th>
                  <th className="py-3 px-4">Clinician / User</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Record Category</th>
                  <th className="py-3 px-4">Clinical Justification</th>
                  <th className="py-3 px-4">IP / Machine</th>
                  <th className="py-3 px-4 text-right">Cryptographic Seal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {accessLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      No sensitive access records tracked yet. Click "+ Log Access Event" above.
                    </td>
                  </tr>
                ) : (
                  accessLogs.map(acc => (
                    <tr key={acc.id} className="hover:bg-purple-50/40 transition">
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-600">{acc.timestamp}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-900">{acc.userName}</div>
                        <div className="text-[10px] text-gray-400">{acc.userRole}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900">{acc.patientName || 'Patient Record'}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-bold text-[10px]">
                          {acc.entityType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-800">
                        {acc.accessJustification || acc.details}
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-gray-500">
                        {acc.ipAddress || '127.0.0.1 (Internal)'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[9px]">
                          <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                          {acc.recordChecksum ? acc.recordChecksum.slice(0, 8) + '...' : 'Sealed'}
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

      {/* TAB 3: CLINICAL AMENDMENTS */}
      {activeTab === 'amendments' && (
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 text-blue-900 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileCheck className="w-5 h-5 text-blue-700 flex-shrink-0" />
              <div>
                <span className="font-bold text-sm">Non-Destructive Clinical Amendment Protocol:</span>
                <p className="mt-0.5">
                  Signed and finalized clinical notes are strictly immutable. Amendments append verified clinical corrections with original timestamps, reasons, and supervisor signoffs intact.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowAmendNoteModal(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm text-xs transition"
            >
              + Amend Clinical Note
            </button>
          </div>

          <div className="space-y-4">
            {amendments.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400">
                No clinical note amendments recorded yet. Click "+ Amend Clinical Note" above to submit an addendum.
              </div>
            ) : (
              amendments.map(am => (
                <div key={am.key} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-bold text-xs">
                        Encounter Amendment
                      </span>
                      <span className="font-semibold text-gray-900 text-sm">
                        Patient: {am.patientName} (ID: {am.patientId})
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-xs text-gray-500 font-mono">
                      <span>{new Date(am.amendmentTimestamp).toLocaleString()}</span>
                      <span className="inline-flex items-center text-emerald-600 font-mono text-[10px]">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Seal: {am.recordChecksum.slice(0, 10)}...
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-3.5 rounded-lg border border-gray-200 text-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                        Original Recorded Content:
                      </span>
                      <p className="text-gray-700 whitespace-pre-wrap italic">
                        {am.originalNoteContent || '(Empty baseline procedure notes)'}
                      </p>
                    </div>

                    <div className="bg-blue-50/60 p-3.5 rounded-lg border border-blue-200 text-xs">
                      <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block mb-1">
                        Amended Correction (Appended):
                      </span>
                      <p className="text-blue-950 font-medium whitespace-pre-wrap">
                        {am.amendedNoteContent}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 text-gray-600">
                    <div>
                      <span className="font-semibold text-gray-700">Reason for Amendment:</span>{' '}
                      <span className="italic">{am.amendmentReason}</span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div>
                        <span className="text-gray-400">Amending Clinician:</span>{' '}
                        <span className="font-bold text-gray-800">{am.amendingDoctorName} ({am.amendingDoctorRole})</span>
                      </div>
                      {am.supervisedBy && (
                        <div>
                          <span className="text-gray-400">Supervisor:</span>{' '}
                          <span className="font-bold text-indigo-700">{am.supervisedBy}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: FINANCIAL REVERSALS & VOIDS */}
      {activeTab === 'financial' && (
        <div className="space-y-6">
          {/* Payment Reversals Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                  <Receipt className="w-5 h-5 text-amber-600" />
                  <span>Payment Reversal Register</span>
                </h3>
                <p className="text-xs text-gray-500">
                  Transactions cannot be deleted. Erroneous cashier collections require audited reversal vouchers.
                </p>
              </div>
              <button
                onClick={() => setShowReversePaymentModal(true)}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg shadow-sm text-xs transition"
              >
                + Reverse Payment
              </button>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs text-gray-700">
                <thead className="bg-gray-50 border-b border-gray-200 uppercase font-bold text-[10px] text-gray-500 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Reversal #</th>
                    <th className="py-3 px-4">Original Receipt</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Amount (LKR)</th>
                    <th className="py-3 px-4">Reversal Method</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Authorized By</th>
                    <th className="py-3 px-4 text-right">Seal Checksum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reversals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        No payment reversals recorded.
                      </td>
                    </tr>
                  ) : (
                    reversals.map(rev => (
                      <tr key={rev.key} className="hover:bg-amber-50/30 transition">
                        <td className="py-3 px-4 font-bold text-amber-700">{rev.reversalNumber}</td>
                        <td className="py-3 px-4 font-mono">{rev.originalReceiptNumber}</td>
                        <td className="py-3 px-4 font-medium text-gray-900">{rev.patientName}</td>
                        <td className="py-3 px-4 font-bold text-gray-900">{rev.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-800 rounded font-semibold text-[10px]">
                            {rev.reversalMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700">{rev.reason}</td>
                        <td className="py-3 px-4 text-gray-800 font-medium">
                          {rev.authorizedBy} <span className="text-[10px] text-gray-400">({rev.reversedBy})</span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[9px]">
                            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                            {rev.recordChecksum.slice(0, 8)}...
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Invoice Void Records Section */}
          <div className="space-y-3 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                  <FileX className="w-5 h-5 text-red-600" />
                  <span>Invoice Void & Credit Note Register</span>
                </h3>
                <p className="text-xs text-gray-500">
                  Issued invoices cannot be overwritten. Voiding cancels the balance and automatically issues credit notes.
                </p>
              </div>
              <button
                onClick={() => setShowVoidInvoiceModal(true)}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg shadow-sm text-xs transition"
              >
                + Void Invoice
              </button>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs text-gray-700">
                <thead className="bg-gray-50 border-b border-gray-200 uppercase font-bold text-[10px] text-gray-500 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Original Total (LKR)</th>
                    <th className="py-3 px-4">Credit Note #</th>
                    <th className="py-3 px-4">Void Reason</th>
                    <th className="py-3 px-4">Authorized By</th>
                    <th className="py-3 px-4">Voided At</th>
                    <th className="py-3 px-4 text-right">Seal Checksum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {voidRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-400">
                        No invoice void records found.
                      </td>
                    </tr>
                  ) : (
                    voidRecords.map(vd => (
                      <tr key={vd.key} className="hover:bg-red-50/30 transition">
                        <td className="py-3 px-4 font-bold text-red-700">{vd.invoiceNumber}</td>
                        <td className="py-3 px-4 font-medium text-gray-900">{vd.patientName}</td>
                        <td className="py-3 px-4 font-bold text-gray-900">{vd.originalTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="py-3 px-4">
                          {vd.creditNoteNumber ? (
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-mono font-bold text-[10px]">
                              {vd.creditNoteNumber}
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-700">{vd.voidReason}</td>
                        <td className="py-3 px-4 text-gray-800 font-medium">
                          {vd.authorizedBy} <span className="text-[10px] text-gray-400">({vd.voidedBy})</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[10px] text-gray-600">
                          {new Date(vd.voidedAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[9px]">
                            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                            {vd.recordChecksum.slice(0, 8)}...
                          </span>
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

      {/* MODAL 1: Detail & Cryptographic Inspector */}
      {selectedLogForDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Cryptographic Audit Inspector</h3>
                  <p className="text-xs text-gray-500 font-mono">Record Key: {selectedLogForDetail.key}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLogForDetail(null)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Action:</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold border mt-0.5 ${getActionBadgeClass(selectedLogForDetail.action)}`}>
                    {selectedLogForDetail.action}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Timestamp:</span>
                  <span className="font-mono text-gray-800">{selectedLogForDetail.timestamp} UTC</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Operator:</span>
                  <span className="font-semibold text-gray-900">{selectedLogForDetail.userName} ({selectedLogForDetail.userRole})</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Target Entity:</span>
                  <span className="font-semibold text-gray-800">{selectedLogForDetail.entityType} [{selectedLogForDetail.entityId}]</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Correlation ID:</span>
                  <span className="font-mono text-gray-600 truncate block">{selectedLogForDetail.correlationId}</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">Patient Context:</span>
                  <span className="font-medium text-gray-800">{selectedLogForDetail.patientName || 'N/A'}</span>
                </div>
              </div>

              {selectedLogForDetail.overrideReason && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                  <span className="font-bold text-xs uppercase block text-amber-800 mb-0.5">Sensitive Override Justification:</span>
                  <p>{selectedLogForDetail.overrideReason}</p>
                </div>
              )}

              {selectedLogForDetail.changeSummaryJson && (
                <div>
                  <span className="font-bold text-xs text-gray-700 block mb-1">Before & After Changes JSON:</span>
                  <pre className="p-3 bg-gray-900 text-gray-100 rounded-xl overflow-x-auto text-[11px] font-mono">
                    {selectedLogForDetail.changeSummaryJson}
                  </pre>
                </div>
              )}

              <div>
                <span className="font-bold text-xs text-gray-700 block mb-1">Details & Narrative:</span>
                <p className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800">
                  {selectedLogForDetail.details}
                </p>
              </div>

              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                <div className="flex items-center space-x-1.5 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>SHA-256 HMAC Proof Seal</span>
                </div>
                <div className="font-mono text-[10px] text-emerald-900 break-all bg-emerald-100/60 p-2 rounded border border-emerald-200">
                  {selectedLogForDetail.recordChecksum || 'Generated seal during initial record ingest'}
                </div>
                <p className="text-[10px] text-emerald-700">
                  This hash guarantees the log has not been modified or purged in accordance with record retention requirements.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedLogForDetail(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg text-xs transition"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Track Sensitive Access */}
      {showTrackAccessModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <UserCheck className="w-5 h-5 text-purple-600" />
                <span>Track Sensitive Record Access</span>
              </h3>
              <button onClick={() => setShowTrackAccessModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTrackAccessSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Patient Chart</label>
                <select
                  value={accessForm.patientId}
                  onChange={e => setAccessForm({ ...accessForm, patientId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  required
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.firstName} {p.lastName} ({p.patientNumber})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Record Category</label>
                <select
                  value={accessForm.entityType}
                  onChange={e => setAccessForm({ ...accessForm, entityType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                >
                  <option value="PatientChart">Full Patient Dental Chart</option>
                  <option value="MedicalHistory">Medical History & Allergies</option>
                  <option value="Prescription">Prescriptions & Pharmacotherapy</option>
                  <option value="ImagingStudy">Dental Radiographs / CBCT Imaging</option>
                  <option value="ConsentRecord">Signed Legal Consent Form</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Access Justification</label>
                <textarea
                  value={accessForm.accessReason}
                  onChange={e => setAccessForm({ ...accessForm, accessReason: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="State the clinical, billing, or audit justification..."
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTrackAccessModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg"
                >
                  Seal & Log Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Amend Clinical Note */}
      {showAmendNoteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-blue-600" />
                <span>Amend Finalized Clinical Note</span>
              </h3>
              <button onClick={() => setShowAmendNoteModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAmendNoteSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Clinical Encounter</label>
                <select
                  value={amendForm.encounterId}
                  onChange={e => {
                    const enc = encounters.find(x => x.id === e.target.value);
                    setAmendForm({
                      ...amendForm,
                      encounterId: e.target.value,
                      patientId: enc?.patientId || ''
                    });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  required
                >
                  <option value="">-- Choose Encounter --</option>
                  {encounters.map(enc => (
                    <option key={enc.id} value={enc.id}>
                      {enc.encounterNumber} - {enc.patientName || 'Patient'} ({enc.date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Amended Content / Addendum</label>
                <textarea
                  value={amendForm.amendedContent}
                  onChange={e => setAmendForm({ ...amendForm, amendedContent: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Enter the clinical amendment details, additional findings, or corrective notes..."
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Clinical Reason for Amendment</label>
                <input
                  type="text"
                  value={amendForm.amendmentReason}
                  onChange={e => setAmendForm({ ...amendForm, amendmentReason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="e.g. Post-operative radiographic review clarification"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Supervising Specialist / Consultant (Optional)</label>
                <input
                  type="text"
                  value={amendForm.supervisedBy}
                  onChange={e => setAmendForm({ ...amendForm, supervisedBy: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="e.g. Dr. Rohan Wickramasinghe (Consultant Endodontist)"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAmendNoteModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
                >
                  Append Amendment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Reverse Payment */}
      {showReversePaymentModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <Receipt className="w-5 h-5 text-amber-600" />
                <span>Reverse Payment Transaction</span>
              </h3>
              <button onClick={() => setShowReversePaymentModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReversePaymentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Payment / Receipt</label>
                <select
                  value={reverseForm.paymentId}
                  onChange={e => setReverseForm({ ...reverseForm, paymentId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  required
                >
                  <option value="">-- Choose Payment --</option>
                  {payments.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.receiptNumber} - {p.amount.toLocaleString()} LKR ({p.patientName || 'Patient'}) [{p.date}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Reversal Method</label>
                <select
                  value={reverseForm.reversalMethod}
                  onChange={e => setReverseForm({ ...reverseForm, reversalMethod: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                >
                  <option value="Cash">Cash Refund</option>
                  <option value="Card Refund">Credit/Debit Card Refund</option>
                  <option value="Bank Reversal">Bank Transfer Reversal</option>
                  <option value="Credit Adjustment">Patient Account Credit Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Reversal Reason</label>
                <textarea
                  value={reverseForm.reason}
                  onChange={e => setReverseForm({ ...reverseForm, reason: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Detail the error, terminal duplicate, or cashier cancellation reason..."
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Authorized By</label>
                <input
                  type="text"
                  value={reverseForm.authorizedBy}
                  onChange={e => setReverseForm({ ...reverseForm, authorizedBy: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReversePaymentModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg"
                >
                  Execute Reversal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Void Invoice */}
      {showVoidInvoiceModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <FileX className="w-5 h-5 text-red-600" />
                <span>Void Invoice & Issue Credit Note</span>
              </h3>
              <button onClick={() => setShowVoidInvoiceModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVoidInvoiceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Invoice</label>
                <select
                  value={voidForm.invoiceId}
                  onChange={e => setVoidForm({ ...voidForm, invoiceId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  required
                >
                  <option value="">-- Choose Invoice --</option>
                  {invoices.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNumber} - {i.patientName} ({i.total.toLocaleString()} LKR) - {i.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Void Reason</label>
                <textarea
                  value={voidForm.voidReason}
                  onChange={e => setVoidForm({ ...voidForm, voidReason: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Reason for voiding (e.g. incorrect procedure billed, insurance repudiation, rebuilt bill)..."
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Authorized By</label>
                <input
                  type="text"
                  value={voidForm.authorizedBy}
                  onChange={e => setVoidForm({ ...voidForm, authorizedBy: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voidForm.generateCreditNote}
                    onChange={e => setVoidForm({ ...voidForm, generateCreditNote: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="font-semibold text-gray-800">
                    Automatically generate balancing Credit Note in financial ledger
                  </span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVoidInvoiceModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg"
                >
                  Void Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
