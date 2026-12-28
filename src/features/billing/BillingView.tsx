import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  DollarSign,
  Printer,
  CheckCircle2,
  AlertCircle,
  Search,
  Receipt,
  ArrowUpRight,
  Filter,
  Layers,
  Split,
  Calendar,
  RotateCcw,
  Ban,
  ShieldCheck,
  Building2,
  Lock,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Branch, Invoice, Patient, Payment, ClinicalEncounter } from '../../types/dental';
import { api } from '../../services/api';
import { CreateInvoiceModal } from './CreateInvoiceModal';
import { RecordPaymentModal } from './RecordPaymentModal';
import { RefundModal } from './RefundModal';
import { PaymentPlanModal } from './PaymentPlanModal';
import { CancelInvoiceModal } from './CancelInvoiceModal';
import { ReceiptPrintModal } from './ReceiptPrintModal';
import { PatientLedgerDrawer } from './PatientLedgerDrawer';
import { getErrorMessage } from '../../lib/errors';

interface BillingViewProps {
  invoices: Invoice[];
  payments: Payment[];
  patients: Patient[];
  branches: Branch[];
  activeBranchId: string;
  encounters?: ClinicalEncounter[];
  onCreateInvoice?: (invoice: any) => Promise<void>;
  onRecordPayment?: (invoiceId: string, amount: number, paymentMethod: any, ref?: string, notes?: string) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
  onRefreshData?: () => Promise<void>;
}

export const BillingView: React.FC<BillingViewProps> = ({
  invoices,
  payments,
  patients,
  branches,
  activeBranchId,
  encounters = [],
  onCreateInvoice,
  onRecordPayment,
  onSelectPatient,
  onRefreshData,
}) => {
  const navigate = useNavigate();
  // Navigation & Filtering
  const [activeTab, setActiveTab] = useState<'invoices' | 'payments' | 'deposits' | 'plans'>('invoices');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [branchFilter, setBranchFilter] = useState<string>('All');

  // Modal States
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState<boolean>(false);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState<boolean>(false);
  const [paymentPlanInvoice, setPaymentPlanInvoice] = useState<Invoice | null>(null);
  const [cancelModalInvoice, setCancelModalInvoice] = useState<Invoice | null>(null);
  const [refundModalPayment, setRefundModalPayment] = useState<Payment | null>(null);
  const [printableReceipt, setPrintableReceipt] = useState<{ payment: Payment; invoice?: Invoice | null } | null>(null);
  const [ledgerPatient, setLedgerPatient] = useState<Patient | null>(null);

  // Financial KPIs
  const metrics = useMemo(() => {
    const validInvoices = invoices.filter(i => i.status !== 'Cancelled');
    const totalBilled = validInvoices.reduce((sum, i) => sum + (i.total || 0), 0);
    const totalCollected = payments
      .filter(p => p.transactionType !== 'Refund')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalRefunded = payments
      .filter(p => p.transactionType === 'Refund')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const netCollected = totalCollected - totalRefunded;
    const totalOutstanding = validInvoices.reduce((sum, i) => sum + (i.balanceDue || 0), 0);

    const deposits = payments.filter(p => p.transactionType === 'Deposit');
    const depositAllocations = payments.filter(p => p.transactionType === 'DepositAllocation');
    const totalDeposits = deposits.reduce((s, p) => s + p.amount, 0);
    const totalAllocated = depositAllocations.reduce((s, p) => s + p.amount, 0);
    const unallocatedDeposits = Math.max(0, totalDeposits - totalAllocated);

    const todayStr = new Date().toISOString().split('T')[0];
    const overdueCount = validInvoices.filter(i => i.balanceDue > 0 && i.dueDate < todayStr).length;

    return {
      totalBilled,
      netCollected,
      totalOutstanding,
      unallocatedDeposits,
      overdueCount,
      totalInvoicesCount: validInvoices.length,
      paidCount: validInvoices.filter(i => i.status === 'Paid').length,
    };
  }, [invoices, payments]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const matchSearch =
        searchTerm === '' ||
        inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inv.patientNumber && inv.patientNumber.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchBranch = branchFilter === 'All' || inv.branchId === branchFilter;

      let matchStatus = true;
      if (statusFilter === 'Overdue') {
        const todayStr = new Date().toISOString().split('T')[0];
        matchStatus = inv.balanceDue > 0 && inv.dueDate < todayStr && inv.status !== 'Cancelled';
      } else if (statusFilter !== 'All') {
        matchStatus = inv.status === statusFilter;
      }

      return matchSearch && matchBranch && matchStatus;
    });
  }, [invoices, searchTerm, branchFilter, statusFilter]);

  // Filtered Payments
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const matchSearch =
        searchTerm === '' ||
        p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.patientName && p.patientName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.referenceNumber && p.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchSearch;
    });
  }, [payments, searchTerm]);

  // Filtered Deposits
  const depositsList = useMemo(() => {
    return payments.filter(p => p.transactionType === 'Deposit');
  }, [payments]);

  // Filtered Payment Plans
  const paymentPlansList = useMemo(() => {
    return invoices.filter(i => i.paymentPlan != null && i.status !== 'Cancelled');
  }, [invoices]);

  // Fast finalize action
  const handleFinalizeInvoice = async (invoice: Invoice) => {
    try {
      await api.finalizeInvoice(invoice.id, {
        taxRatePercent: invoice.taxRatePercent || 0,
        taxRuleName: invoice.taxRuleName,
        dueDate: invoice.dueDate,
      });
      if (onRefreshData) await onRefreshData();
    } catch (err: unknown) {
      alert(`Failed to finalize invoice: ${getErrorMessage(err) || 'Server error'}`);
    }
  };

  const handleInvoiceCreated = async (newInv: Invoice) => {
    if (onRefreshData) await onRefreshData();
  };

  const handlePaymentCompleted = async (newPay: Payment, relatedInv?: Invoice) => {
    if (onRefreshData) await onRefreshData();
    // Auto-open printable receipt
    setPrintableReceipt({ payment: newPay, invoice: relatedInv || null });
  };

  const activeBranchObj = branches.find(b => b.id === activeBranchId);

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & METRIC BAR */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
            <CreditCard className="w-6 h-6 text-teal-700" />
            <span>Dental Billing, Invoicing & Financial Operations</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage multi-tier dental invoices, copays, installment payment plans, advance deposits, and audit-controlled reversals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/insurance')}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold rounded-xl border border-indigo-200 shadow-2xs flex items-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Insurance & Claims</span>
          </button>

          <button
            onClick={() => {
              setPaymentModalInvoice(null);
              setShowRecordPaymentModal(true);
            }}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <DollarSign className="w-4 h-4" />
            <span>Record Payment / Deposit</span>
          </button>

          <button
            onClick={() => setShowCreateInvoiceModal(true)}
            className="px-4 py-2 bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Treatment Invoice</span>
          </button>
        </div>
      </div>

      {/* 2. STATS KPI DASHBOARD */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Invoiced</span>
            <span className="p-1.5 rounded-lg bg-teal-50 text-teal-700">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-slate-900 mt-2">
            LKR {metrics.totalBilled.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">
            {metrics.totalInvoicesCount} invoices issued
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Collected</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-emerald-700 mt-2">
            LKR {metrics.netCollected.toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-600 mt-1 font-medium">
            Settled revenues across chairs
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Outstanding Due</span>
            <span className="p-1.5 rounded-lg bg-rose-50 text-rose-700">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-rose-600 mt-2">
            LKR {metrics.totalOutstanding.toLocaleString()}
          </div>
          <div className="text-[10px] text-rose-500 mt-1 font-medium">
            Patient arrears balance
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Advance Deposits</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-blue-700 mt-2">
            LKR {metrics.unallocatedDeposits.toLocaleString()}
          </div>
          <div className="text-[10px] text-blue-600 mt-1 font-medium">
            Unallocated patient credit held
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Overdue Invoices</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-amber-600 mt-2">
            {metrics.overdueCount}
          </div>
          <div className="text-[10px] text-amber-600 mt-1 font-medium">
            Past due payment date
          </div>
        </div>
      </div>

      {/* 3. TABS AND SEARCH / FILTER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          {/* Main Module Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
            <button
              onClick={() => setActiveTab('invoices')}
              className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                activeTab === 'invoices'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Invoices ({invoices.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                activeTab === 'payments'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Payments & Receipts ({payments.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('deposits')}
              className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                activeTab === 'deposits'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Advance Deposits ({depositsList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('plans')}
              className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                activeTab === 'plans'
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>Payment Plans ({paymentPlansList.length})</span>
            </button>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Search Box */}
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search invoice, patient, receipt..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>

            {/* Status Filter (for invoices) */}
            {activeTab === 'invoices' && (
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-xl bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Finalized">Finalized</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid in Full</option>
                <option value="Overdue">Overdue Arrears</option>
                <option value="Cancelled">Cancelled / Void</option>
              </select>
            )}

            {/* Branch Filter */}
            <select
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
              className="p-2 border border-slate-300 rounded-xl bg-white text-xs font-medium text-slate-700"
            >
              <option value="All">All Branches</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* 4. TAB CONTENTS */}

        {/* TAB 1: INVOICES TABLE */}
        {activeTab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Patient Name & ID</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Issue / Due Date</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                  <th className="py-3 px-4 text-right">Tax / Disc</th>
                  <th className="py-3 px-4 text-right">Total Fee</th>
                  <th className="py-3 px-4 text-right">Amount Paid</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center py-12 text-slate-400">
                      No matching invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map(inv => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    const isOverdue = inv.balanceDue > 0 && inv.dueDate < todayStr && inv.status !== 'Cancelled';
                    const targetPatient = patients.find(p => p.id === inv.patientId);

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Invoice # */}
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-slate-900 block">{inv.invoiceNumber}</span>
                          {inv.isLocked && (
                            <span className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                          {inv.paymentPlan && (
                            <span className="text-[9px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                              Plan ({inv.paymentPlan.frequency})
                            </span>
                          )}
                        </td>

                        {/* Patient Name */}
                        <td className="py-3 px-4">
                          <button
                            onClick={() => {
                              if (targetPatient) setLedgerPatient(targetPatient);
                              else onSelectPatient(inv.patientId);
                            }}
                            className="font-bold text-slate-900 hover:text-teal-700 text-left block"
                          >
                            {inv.patientName}
                          </button>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {inv.patientNumber || 'Patient'}
                          </span>
                        </td>

                        {/* Branch */}
                        <td className="py-3 px-4 text-slate-600">
                          {inv.branchName || 'Main'}
                        </td>

                        {/* Issue & Due Date */}
                        <td className="py-3 px-4 text-slate-500">
                          <div>{inv.date}</div>
                          <div className={`text-[10px] ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                            Due: {inv.dueDate} {isOverdue && '⚠️ Overdue'}
                          </div>
                        </td>

                        {/* Subtotal */}
                        <td className="py-3 px-4 text-right font-mono text-slate-700">
                          LKR {(inv.subtotal || 0).toLocaleString()}
                        </td>

                        {/* Tax / Disc */}
                        <td className="py-3 px-4 text-right font-mono text-[11px]">
                          {inv.discount > 0 && (
                            <div className="text-rose-600">-LKR {inv.discount.toLocaleString()}</div>
                          )}
                          {inv.tax > 0 && (
                            <div className="text-slate-500">+LKR {inv.tax.toLocaleString()}</div>
                          )}
                          {inv.discount === 0 && inv.tax === 0 && <span className="text-slate-400">—</span>}
                        </td>

                        {/* Total Fee */}
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          LKR {inv.total.toLocaleString()}
                        </td>

                        {/* Amount Paid */}
                        <td className="py-3 px-4 text-right font-mono text-emerald-700 font-semibold">
                          LKR {inv.amountPaid.toLocaleString()}
                        </td>

                        {/* Balance Due */}
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {inv.balanceDue > 0 ? (
                            <span className="text-rose-600">LKR {inv.balanceDue.toLocaleString()}</span>
                          ) : (
                            <span className="text-emerald-600 font-bold">Settled</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 text-center">
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                            inv.status === 'Partially Paid' ? 'bg-amber-100 text-amber-800' :
                            inv.status === 'Finalized' ? 'bg-blue-100 text-blue-800' :
                            inv.status === 'Cancelled' ? 'bg-slate-200 text-slate-600 line-through' :
                            'bg-purple-100 text-purple-800'
                          }`}>
                            {inv.status}
                          </span>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Finalize button if Draft */}
                            {inv.status === 'Draft' && (
                              <button
                                onClick={() => handleFinalizeInvoice(inv)}
                                title="Finalize & Lock Invoice"
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] rounded shadow-xs"
                              >
                                Finalize
                              </button>
                            )}

                            {/* Receive Payment */}
                            {inv.balanceDue > 0 && inv.status !== 'Cancelled' && (
                              <button
                                onClick={() => {
                                  setPaymentModalInvoice(inv);
                                  setShowRecordPaymentModal(true);
                                }}
                                className="px-2.5 py-1 bg-teal-800 hover:bg-teal-900 text-white font-semibold text-[11px] rounded shadow-xs"
                              >
                                Pay
                              </button>
                            )}

                            {/* Setup Payment Plan */}
                            {inv.balanceDue > 0 && inv.status !== 'Cancelled' && !inv.paymentPlan && (
                              <button
                                onClick={() => setPaymentPlanInvoice(inv)}
                                title="Setup Installment Payment Plan"
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] rounded"
                              >
                                Plan
                              </button>
                            )}

                            {/* Void / Cancel */}
                            {inv.status !== 'Cancelled' && (
                              <button
                                onClick={() => setCancelModalInvoice(inv)}
                                title="Void or Cancel Invoice"
                                className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                              >
                                <Ban className="w-3.5 h-3.5" />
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
        )}

        {/* TAB 2: PAYMENTS & RECEIPTS TABLE */}
        {activeTab === 'payments' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Reference #</th>
                  <th className="py-3 px-4 text-right">Amount (LKR)</th>
                  <th className="py-3 px-4">Recorded By</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      No payments recorded.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map(p => {
                    const relatedInv = invoices.find(i => i.id === p.invoiceId);
                    const targetPatient = patients.find(pat => pat.id === p.patientId);

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {p.receiptNumber}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => {
                              if (targetPatient) setLedgerPatient(targetPatient);
                              else onSelectPatient(p.patientId);
                            }}
                            className="font-bold text-slate-900 hover:text-teal-700 text-left block"
                          >
                            {p.patientName || targetPatient?.firstName || 'Patient'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-mono">{p.date}</td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.transactionType === 'Deposit' ? 'bg-blue-100 text-blue-800' :
                            p.transactionType === 'Refund' ? 'bg-rose-100 text-rose-800' :
                            p.transactionType === 'DepositAllocation' ? 'bg-purple-100 text-purple-800' :
                            'bg-emerald-100 text-emerald-800'
                          }`}>
                            {p.transactionType || 'Payment'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-800">{p.paymentMethod}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                          {p.referenceNumber || '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          {p.transactionType === 'Refund' ? (
                            <span className="text-rose-600">-LKR {p.amount.toLocaleString()}</span>
                          ) : (
                            <span className="text-emerald-700">LKR {p.amount.toLocaleString()}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{p.recordedBy}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setPrintableReceipt({ payment: p, invoice: relatedInv })}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] rounded flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>

                            {p.transactionType !== 'Refund' && (
                              <button
                                onClick={() => setRefundModalPayment(p)}
                                className="px-2 py-1 text-rose-600 hover:bg-rose-50 text-[11px] font-medium rounded"
                              >
                                Refund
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
        )}

        {/* TAB 3: ADVANCE DEPOSITS TABLE */}
        {activeTab === 'deposits' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Deposit Date</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4 text-right">Deposit Amount</th>
                  <th className="py-3 px-4">Recorded By</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {depositsList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      No patient advance deposits recorded.
                    </td>
                  </tr>
                ) : (
                  depositsList.map(dep => {
                    const targetPatient = patients.find(p => p.id === dep.patientId);

                    return (
                      <tr key={dep.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{dep.receiptNumber}</td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => {
                              if (targetPatient) setLedgerPatient(targetPatient);
                              else onSelectPatient(dep.patientId);
                            }}
                            className="font-bold text-slate-900 hover:text-teal-700 text-left block"
                          >
                            {dep.patientName || targetPatient?.firstName || 'Patient'}
                          </button>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">{dep.date}</td>
                        <td className="py-3 px-4 text-slate-800">{dep.paymentMethod}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{dep.referenceNumber || '—'}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-teal-800">
                          LKR {dep.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{dep.recordedBy}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              if (targetPatient) setLedgerPatient(targetPatient);
                              else onSelectPatient(dep.patientId);
                            }}
                            className="px-3 py-1 bg-teal-800 hover:bg-teal-900 text-white font-semibold text-[11px] rounded shadow-xs"
                          >
                            Allocate in Ledger
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: PAYMENT PLANS TABLE */}
        {activeTab === 'plans' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Plan Frequency</th>
                  <th className="py-3 px-4 text-center">Installments</th>
                  <th className="py-3 px-4 text-right">Total Plan Value</th>
                  <th className="py-3 px-4 text-right">Remaining Balance</th>
                  <th className="py-3 px-4">Next Due Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paymentPlansList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      No active installment payment plans configured.
                    </td>
                  </tr>
                ) : (
                  paymentPlansList.map(inv => {
                    const plan = inv.paymentPlan!;
                    const nextPending = plan.installments?.find(i => i.status === 'Pending');

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{inv.patientName}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
                            {plan.frequency}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono">
                          {plan.installments?.filter(i => i.status === 'Paid').length || 0} / {plan.totalInstallments}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          LKR {inv.total.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                          LKR {inv.balanceDue.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {nextPending?.dueDate || 'All Cleared'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setPaymentModalInvoice(inv);
                              setShowRecordPaymentModal(true);
                            }}
                            className="px-3 py-1 bg-teal-800 hover:bg-teal-900 text-white font-semibold text-[11px] rounded shadow-xs"
                          >
                            Collect Next Installment
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Create Invoice */}
      {showCreateInvoiceModal && (
        <CreateInvoiceModal
          patients={patients}
          branches={branches}
          activeBranchId={activeBranchId}
          encounters={encounters}
          onInvoiceCreated={handleInvoiceCreated}
          onClose={() => setShowCreateInvoiceModal(false)}
        />
      )}

      {/* MODAL 2: Record Payment / Deposit */}
      {showRecordPaymentModal && (
        <RecordPaymentModal
          initialInvoice={paymentModalInvoice}
          patients={patients}
          invoices={invoices}
          onPaymentCompleted={handlePaymentCompleted}
          onClose={() => {
            setShowRecordPaymentModal(false);
            setPaymentModalInvoice(null);
          }}
        />
      )}

      {/* MODAL 3: Setup Payment Plan */}
      {paymentPlanInvoice && (
        <PaymentPlanModal
          invoice={paymentPlanInvoice}
          onPlanCreated={async () => {
            if (onRefreshData) await onRefreshData();
          }}
          onClose={() => setPaymentPlanInvoice(null)}
        />
      )}

      {/* MODAL 4: Cancel / Void Invoice */}
      {cancelModalInvoice && (
        <CancelInvoiceModal
          invoice={cancelModalInvoice}
          onInvoiceCancelled={async () => {
            if (onRefreshData) await onRefreshData();
          }}
          onClose={() => setCancelModalInvoice(null)}
        />
      )}

      {/* MODAL 5: Issue Refund / Credit Note */}
      {refundModalPayment && (
        <RefundModal
          payment={refundModalPayment}
          onRefundCompleted={async (refundPayment) => {
            if (onRefreshData) await onRefreshData();
            setPrintableReceipt({ payment: refundPayment });
          }}
          onClose={() => setRefundModalPayment(null)}
        />
      )}

      {/* MODAL 6: Printable Official Dental Tax Receipt */}
      {printableReceipt && (
        <ReceiptPrintModal
          receipt={printableReceipt}
          branch={activeBranchObj}
          onClose={() => setPrintableReceipt(null)}
        />
      )}

      {/* DRAWER 7: Patient Financial Ledger */}
      {ledgerPatient && (
        <PatientLedgerDrawer
          patient={ledgerPatient}
          invoices={invoices}
          payments={payments}
          onClose={() => setLedgerPatient(null)}
          onOpenRecordPayment={(inv) => {
            setPaymentModalInvoice(inv || null);
            setShowRecordPaymentModal(true);
          }}
          onOpenCreateInvoice={() => setShowCreateInvoiceModal(true)}
          onOpenRefund={(p) => setRefundModalPayment(p)}
          onOpenPaymentPlan={(inv) => setPaymentPlanInvoice(inv)}
          onOpenCancelInvoice={(inv) => setCancelModalInvoice(inv)}
          onPrintReceipt={(p, inv) => setPrintableReceipt({ payment: p, invoice: inv })}
        />
      )}
    </div>
  );
};
