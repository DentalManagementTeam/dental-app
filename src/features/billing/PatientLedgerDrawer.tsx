import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  Receipt,
  RotateCcw,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  X,
  FileText,
  Printer,
  ShieldAlert,
  Layers,
  Split,
  Ban,
} from 'lucide-react';
import { Patient, Invoice, Payment, PatientBillingSummary } from '../../types/dental';
import { api } from '../../services/api';

interface PatientLedgerDrawerProps {
  patient: Patient;
  invoices: Invoice[];
  payments: Payment[];
  onClose: () => void;
  onOpenRecordPayment: (invoice?: Invoice) => void;
  onOpenCreateInvoice: () => void;
  onOpenRefund: (payment: Payment) => void;
  onOpenPaymentPlan: (invoice: Invoice) => void;
  onOpenCancelInvoice: (invoice: Invoice) => void;
  onPrintReceipt: (payment: Payment, invoice?: Invoice) => void;
}

export const PatientLedgerDrawer: React.FC<PatientLedgerDrawerProps> = ({
  patient,
  invoices,
  payments,
  onClose,
  onOpenRecordPayment,
  onOpenCreateInvoice,
  onOpenRefund,
  onOpenPaymentPlan,
  onOpenCancelInvoice,
  onPrintReceipt,
}) => {
  const [activeTab, setActiveTab] = useState<'ledger' | 'invoices' | 'payments'>('ledger');
  const [summary, setSummary] = useState<PatientBillingSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filter for this patient
  const patientInvoices = invoices.filter(i => i.patientId === patient.id);
  const patientPayments = payments.filter(p => p.patientId === patient.id);

  const loadSummary = async () => {
    try {
      setLoading(true);
      const res = await api.getPatientBillingSummary(patient.id);
      setSummary(res);
    } catch (err) {
      console.error('Failed to load patient billing summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [patient.id, invoices.length, payments.length]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-3xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
          {/* Header */}
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center font-bold text-white text-base">
                {patient.firstName[0]}{patient.lastName[0]}
              </div>
              <div>
                <h2 className="text-base font-bold">
                  {patient.firstName} {patient.lastName}
                </h2>
                <p className="text-xs text-emerald-100 font-mono">
                  Patient #{patient.patientNumber} · Financial Account & Patient Ledger
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onOpenCreateInvoice}
                className="px-3 py-1.5 bg-white text-teal-800 hover:bg-emerald-50 text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Invoice</span>
              </button>
              <button
                onClick={onClose}
                className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Top Financial KPI Metrics */}
          <div className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Net Balance Due</span>
              <div className="text-xl font-bold font-mono text-rose-600 mt-1">
                LKR {(summary?.netBalanceDue ?? patient.balanceDue ?? 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500">Unsettled copays</span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Invoiced</span>
              <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                LKR {(summary?.totalInvoiced ?? 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500">{patientInvoices.length} invoices issued</span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Collected</span>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
                LKR {(summary?.totalPaid ?? 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500">{patientPayments.length} transactions</span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Unallocated Deposits</span>
              <div className="text-xl font-bold font-mono text-teal-700 mt-1">
                LKR {(summary?.unallocatedDeposits ?? 0).toLocaleString()}
              </div>
              <div className="mt-1">
                <button
                  onClick={() => onOpenRecordPayment()}
                  className="text-[10px] font-bold text-teal-800 hover:underline"
                >
                  + Add Deposit
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 bg-white px-5 gap-6 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('ledger')}
              className={`py-3 border-b-2 transition-colors ${
                activeTab === 'ledger'
                  ? 'border-teal-700 text-teal-800 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Chronological Ledger ({summary?.ledger?.length ?? 0})
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`py-3 border-b-2 transition-colors ${
                activeTab === 'invoices'
                  ? 'border-teal-700 text-teal-800 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Invoices ({patientInvoices.length})
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`py-3 border-b-2 transition-colors ${
                activeTab === 'payments'
                  ? 'border-teal-700 text-teal-800 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Payments & Receipts ({patientPayments.length})
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-5 text-xs">
            {/* TAB 1: LEDGER */}
            {activeTab === 'ledger' && (
              <div className="space-y-3">
                {(!summary?.ledger || summary.ledger.length === 0) ? (
                  <div className="text-center py-12 text-slate-400">
                    No financial ledger history recorded for this patient.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Type</th>
                          <th className="py-2.5 px-3">Reference / Description</th>
                          <th className="py-2.5 px-3 text-right">Debit (Charge)</th>
                          <th className="py-2.5 px-3 text-right">Credit (Payment)</th>
                          <th className="py-2.5 px-3 text-right">Running Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {summary.ledger.map((entry, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60 text-xs">
                            <td className="py-2.5 px-3 text-slate-600">{entry.date}</td>
                            <td className="py-2.5 px-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                entry.type === 'Invoice' ? 'bg-amber-100 text-amber-800' :
                                entry.type === 'Payment' ? 'bg-emerald-100 text-emerald-800' :
                                entry.type === 'Deposit' ? 'bg-teal-100 text-teal-800' :
                                entry.type === 'Refund' ? 'bg-rose-100 text-rose-800' :
                                'bg-slate-100 text-slate-800'
                              }`}>
                                {entry.type}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-sans text-slate-800">
                              <span className="font-mono font-bold">{entry.referenceNumber}</span>
                              {entry.description && (
                                <span className="text-[11px] text-slate-500 block">{entry.description}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                              {entry.debit > 0 ? `LKR ${entry.debit.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                              {entry.credit > 0 ? `LKR ${entry.credit.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                              LKR {entry.runningBalance.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: INVOICES */}
            {activeTab === 'invoices' && (
              <div className="space-y-3">
                {patientInvoices.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    No invoices generated for this patient yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {patientInvoices.map(inv => (
                      <div
                        key={inv.id}
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-sm text-slate-900">{inv.invoiceNumber}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                                inv.status === 'Partially Paid' ? 'bg-amber-100 text-amber-800' :
                                inv.status === 'Finalized' ? 'bg-blue-100 text-blue-800' :
                                inv.status === 'Cancelled' ? 'bg-slate-200 text-slate-600 line-through' :
                                'bg-purple-100 text-purple-800'
                              }`}>
                                {inv.status}
                              </span>
                              {inv.isLocked && (
                                <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                                  🔒 Locked
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Issued: {inv.date} · Due: {inv.dueDate} · Branch: {inv.branchName || 'Main'}
                            </div>
                          </div>

                          <div className="text-right font-mono">
                            <div className="text-sm font-bold text-slate-900">
                              Total: LKR {inv.total.toLocaleString()}
                            </div>
                            <div className="text-xs">
                              {inv.balanceDue > 0 ? (
                                <span className="text-rose-600 font-bold">
                                  Due: LKR {inv.balanceDue.toLocaleString()}
                                </span>
                              ) : (
                                <span className="text-emerald-600 font-bold">Settled in Full</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Items preview */}
                        {inv.items && inv.items.length > 0 && (
                          <div className="bg-slate-50 rounded-lg p-2.5 text-[11px] space-y-1">
                            {inv.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-slate-700">
                                <span>
                                  {item.toothNumber ? `#${item.toothNumber} ` : ''}{item.description}
                                </span>
                                <span className="font-mono font-medium">LKR {item.totalPrice.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Action Toolbar */}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                          {inv.balanceDue > 0 && inv.status !== 'Cancelled' && (
                            <>
                              <button
                                onClick={() => onOpenRecordPayment(inv)}
                                className="px-3 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded text-xs font-semibold shadow-xs"
                              >
                                Record Payment
                              </button>
                              <button
                                onClick={() => onOpenPaymentPlan(inv)}
                                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-xs font-medium"
                              >
                                Payment Plan
                              </button>
                            </>
                          )}
                          {inv.status !== 'Cancelled' && (
                            <button
                              onClick={() => onOpenCancelInvoice(inv)}
                              className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded text-xs font-medium"
                            >
                              Void / Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PAYMENTS */}
            {activeTab === 'payments' && (
              <div className="space-y-3">
                {patientPayments.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    No payment transactions recorded for this patient.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {patientPayments.map(p => (
                      <div
                        key={p.id}
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-slate-900">{p.receiptNumber}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              p.transactionType === 'Deposit' ? 'bg-teal-100 text-teal-800' :
                              p.transactionType === 'Refund' ? 'bg-rose-100 text-rose-800' :
                              'bg-emerald-100 text-emerald-800'
                            }`}>
                              {p.transactionType || 'Payment'}
                            </span>
                            <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                              {p.paymentMethod}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            Date: {p.date} · Recorded by: {p.recordedBy}
                            {p.referenceNumber && ` · Ref: ${p.referenceNumber}`}
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right font-mono">
                            <div className="text-base font-bold text-slate-900">
                              LKR {p.amount.toLocaleString()}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                const relatedInv = invoices.find(i => i.id === p.invoiceId);
                                onPrintReceipt(p, relatedInv);
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                            {p.transactionType !== 'Refund' && (
                              <button
                                onClick={() => onOpenRefund(p)}
                                className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded text-xs font-medium"
                              >
                                Refund
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
