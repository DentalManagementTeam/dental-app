import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  Receipt,
  X,
  AlertCircle,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Invoice, Payment, Patient, PaymentAllocation, PaymentMethodType, TransactionType } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface RecordPaymentModalProps {
  initialInvoice?: Invoice | null;
  patient?: Patient | null;
  patients: Patient[];
  invoices: Invoice[];
  onPaymentCompleted: (payment: Payment, invoice?: Invoice) => void;
  onClose: () => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  initialInvoice,
  patient: initialPatient,
  patients,
  invoices,
  onPaymentCompleted,
  onClose,
}) => {
  // Target patient selection
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    initialInvoice?.patientId || initialPatient?.id || patients[0]?.id || ''
  );

  // Payment mode: 'direct' (to single or multiple invoices) or 'deposit' (advance deposit)
  const [isDepositMode, setIsDepositMode] = useState<boolean>(!initialInvoice && false);

  // Filter open invoices for the chosen patient
  const patientInvoices = invoices.filter(
    inv => inv.patientId === selectedPatientId && inv.balanceDue > 0 && inv.status !== 'Cancelled'
  );

  // Form fields
  const [amount, setAmount] = useState<number>(initialInvoice ? initialInvoice.balanceDue : 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('Cash');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Multi-invoice allocations state: invoiceId -> amount
  const [allocations, setAllocations] = useState<{ [invoiceId: string]: number }>({});

  // Patient billing summary
  const [patientSummary, setPatientSummary] = useState<{
    unallocatedDeposits: number;
    totalBalanceDue: number;
  }>({ unallocatedDeposits: 0, totalBalanceDue: 0 });

  // Generate unique idempotency key once per form load
  useEffect(() => {
    setIdempotencyKey(`pay-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
  }, []);

  // Fetch patient billing summary to check advance deposits
  useEffect(() => {
    if (selectedPatientId) {
      api.getPatientBillingSummary(selectedPatientId)
        .then(summary => {
          setPatientSummary({
            unallocatedDeposits: summary.unallocatedDeposits,
            totalBalanceDue: summary.totalBalanceDue,
          });
        })
        .catch(() => {
          // Fallback calculation from client data
          const openBal = invoices
            .filter(i => i.patientId === selectedPatientId && i.status !== 'Cancelled')
            .reduce((s, i) => s + i.balanceDue, 0);
          setPatientSummary({ unallocatedDeposits: 0, totalBalanceDue: openBal });
        });
    }
  }, [selectedPatientId, invoices]);

  // If initial invoice changes or patient changes
  useEffect(() => {
    if (initialInvoice && initialInvoice.patientId === selectedPatientId) {
      setAmount(initialInvoice.balanceDue);
      setAllocations({ [initialInvoice.id]: initialInvoice.balanceDue });
    } else if (patientInvoices.length > 0 && !isDepositMode) {
      // Default to first open invoice
      const first = patientInvoices[0];
      setAmount(first.balanceDue);
      setAllocations({ [first.id]: first.balanceDue });
    }
  }, [selectedPatientId, isDepositMode]);

  const handleInvoiceAllocationChange = (invId: string, val: number) => {
    const updated = { ...allocations, [invId]: Math.max(0, val) };
    setAllocations(updated);
    const sum = Object.values(updated).reduce((acc, curr) => acc + curr, 0);
    setAmount(sum);
  };

  const handleAutoDistribute = () => {
    let remaining = amount;
    const newAlloc: { [id: string]: number } = {};
    for (const inv of patientInvoices) {
      if (remaining <= 0) {
        newAlloc[inv.id] = 0;
      } else {
        const alloc = Math.min(remaining, inv.balanceDue);
        newAlloc[inv.id] = alloc;
        remaining -= alloc;
      }
    }
    setAllocations(newAlloc);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }

    if (!isDepositMode && patientInvoices.length === 0) {
      setError('Patient has no open invoices to allocate payment. Please switch to Advance Deposit mode.');
      return;
    }

    try {
      setLoading(true);

      if (isDepositMode) {
        // Record as Patient Advance Deposit
        const createdPayment = await api.recordPayment({
          patientId: selectedPatientId,
          amount,
          paymentMethod,
          transactionType: 'Deposit',
          referenceNumber,
          notes: notes || 'Advance deposit credit towards future dental treatment',
          idempotencyKey,
        });
        onPaymentCompleted(createdPayment);
      } else {
        // Build allocation array
        const allocList: PaymentAllocation[] = [];
        let primaryInvoiceId = initialInvoice?.id;

        Object.entries(allocations).forEach(([invId, allocAmount]) => {
          if (allocAmount > 0) {
            const inv = patientInvoices.find(i => i.id === invId);
            allocList.push({
              invoiceId: invId,
              invoiceNumber: inv?.invoiceNumber,
              amount: allocAmount,
              notes: `Settlement towards #${inv?.invoiceNumber || invId}`,
            });
            if (!primaryInvoiceId) primaryInvoiceId = invId;
          }
        });

        if (allocList.length === 0 && initialInvoice) {
          allocList.push({
            invoiceId: initialInvoice.id,
            invoiceNumber: initialInvoice.invoiceNumber,
            amount,
            notes: `Full/partial settlement of #${initialInvoice.invoiceNumber}`,
          });
          primaryInvoiceId = initialInvoice.id;
        }

        const createdPayment = await api.recordPayment({
          patientId: selectedPatientId,
          invoiceId: primaryInvoiceId,
          amount,
          paymentMethod,
          transactionType: paymentMethod === 'Advance Deposit Allocation' ? 'DepositAllocation' : 'Payment',
          referenceNumber,
          notes,
          idempotencyKey,
          allocations: allocList,
        });

        const updatedInvoice = primaryInvoiceId ? invoices.find(i => i.id === primaryInvoiceId) : undefined;
        onPaymentCompleted(createdPayment, updatedInvoice);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Payment error:', err);
      setError(getErrorMessage(err) || 'Failed to process payment. Please verify network and server logs.');
    } finally {
      setLoading(false);
    }
  };

  const selectedPatientObj = patients.find(p => p.id === selectedPatientId);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
          {/* Header */}
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold text-white">Record Clinical Payment</h3>
                <p className="text-xs text-emerald-100">
                  {isDepositMode ? 'Credit Advance Deposit to Patient Ledger' : 'Allocate payment to open invoices'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
            >
              ✕ Close
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Mode Toggle: Invoice Settlement vs Advance Deposit */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setIsDepositMode(false)}
                className={`py-2 px-3 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  !isDepositMode
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Allocate to Invoices</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDepositMode(true)}
                className={`py-2 px-3 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  isDepositMode
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Patient Advance Deposit</span>
              </button>
            </div>

            {/* Patient Selector */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Target Patient *</label>
              <select
                disabled={!!initialInvoice}
                value={selectedPatientId}
                onChange={e => setSelectedPatientId(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.patientNumber})
                  </option>
                ))}
              </select>

              {/* Patient balance & deposit badges */}
              <div className="mt-2 flex items-center gap-2 text-[11px]">
                <span className="text-slate-500">Net Arrears:</span>
                <span className="font-mono font-bold text-rose-700">
                  LKR {patientSummary.totalBalanceDue.toLocaleString()}
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-500">Unallocated Deposits:</span>
                <span className="font-mono font-bold text-emerald-700">
                  LKR {patientSummary.unallocatedDeposits.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Invoice Allocation Section (when not in deposit mode) */}
            {!isDepositMode && (
              <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <span>Open Invoices ({patientInvoices.length})</span>
                  </span>
                  {patientInvoices.length > 1 && (
                    <button
                      type="button"
                      onClick={handleAutoDistribute}
                      className="text-[11px] text-teal-700 font-bold hover:underline"
                    >
                      Auto-distribute payment
                    </button>
                  )}
                </div>

                {patientInvoices.length === 0 ? (
                  <div className="py-4 text-center text-slate-500 text-xs bg-white rounded-lg border border-dashed border-slate-300">
                    No outstanding invoices found for this patient.
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={() => setIsDepositMode(true)}
                        className="text-teal-700 font-bold underline"
                      >
                        Switch to Advance Deposit Mode
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {patientInvoices.map(inv => (
                      <div
                        key={inv.id}
                        className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-slate-500">
                            Issued: {inv.date} · Due: LKR {inv.balanceDue.toLocaleString()}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-mono">LKR</span>
                          <input
                            type="number"
                            min={0}
                            max={inv.balanceDue}
                            value={allocations[inv.id] ?? 0}
                            onChange={e => handleInvoiceAllocationChange(inv.id, Number(e.target.value))}
                            className="w-24 p-1.5 border border-slate-300 rounded text-right font-mono font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Total Amount & Payment Method */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {isDepositMode ? 'Deposit Amount (LKR) *' : 'Total Payment (LKR) *'}
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2.5 text-slate-400 font-mono font-bold">LKR</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setAmount(val);
                      if (initialInvoice) {
                        setAllocations({ [initialInvoice.id]: val });
                      }
                    }}
                    className="w-full pl-12 pr-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-base text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Method *</label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as PaymentMethodType)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  <option value="Cash">Cash (Physical Counter)</option>
                  <option value="Credit Card">Credit Card (POS Terminal)</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                  <option value="Online Payment Gateway">Online Payment Gateway</option>
                  <option value="Insurance Claim">Insurance Direct Pay</option>
                  <option value="Cheque">Cheque</option>
                  {patientSummary.unallocatedDeposits > 0 && !isDepositMode && (
                    <option value="Advance Deposit Allocation">
                      Allocate from Patient Deposit (LKR {patientSummary.unallocatedDeposits.toLocaleString()} avail)
                    </option>
                  )}
                </select>
              </div>
            </div>

            {/* Reference Number */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Reference / Auth Code / Cheque #
              </label>
              <input
                type="text"
                placeholder="POS Auth Code, Bank Slip Ref, Insurance Approval #, Cheque #"
                value={referenceNumber}
                onChange={e => setReferenceNumber(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-mono text-xs"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Remarks</label>
              <input
                type="text"
                placeholder="Front desk receipt remarks, patient instructions..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            {/* Idempotency Key Notice */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[10px] text-slate-500 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Idempotency Protection Active</span>
              </span>
              <span className="font-mono text-slate-400 truncate max-w-[200px]">{idempotencyKey}</span>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {loading ? 'Processing...' : isDepositMode ? 'Deposit Funds' : 'Confirm Payment & Issue Receipt'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
