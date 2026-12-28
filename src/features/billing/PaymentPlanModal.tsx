import React, { useState, useMemo } from 'react';
import { Calendar, DollarSign, Clock, CheckCircle2, AlertCircle, X, Split } from 'lucide-react';
import { Invoice } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface PaymentPlanModalProps {
  invoice: Invoice;
  onPlanCreated: (updatedInvoice: Invoice) => void;
  onClose: () => void;
}

export const PaymentPlanModal: React.FC<PaymentPlanModalProps> = ({
  invoice,
  onPlanCreated,
  onClose,
}) => {
  const [totalInstallments, setTotalInstallments] = useState<number>(3);
  const [frequency, setFrequency] = useState<string>('Monthly');
  const [firstDueDate, setFirstDueDate] = useState<string>(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Calculate schedule preview
  const schedulePreview = useMemo(() => {
    const list = [];
    const balance = invoice.balanceDue;
    const baseAmount = Math.floor(balance / totalInstallments);
    const remainder = balance - (baseAmount * totalInstallments);

    let currentDate = new Date(firstDueDate);

    for (let i = 1; i <= totalInstallments; i++) {
      const installmentAmount = i === 1 ? baseAmount + remainder : baseAmount;
      const formattedDate = currentDate.toISOString().split('T')[0];

      list.push({
        installmentNumber: i,
        dueDate: formattedDate,
        amount: installmentAmount,
        status: 'Pending',
      });

      // Advance date based on frequency
      if (frequency === 'Weekly') {
        currentDate.setDate(currentDate.getDate() + 7);
      } else if (frequency === 'Bi-weekly') {
        currentDate.setDate(currentDate.getDate() + 14);
      } else {
        // Monthly
        currentDate.setMonth(currentDate.getMonth() + 1);
      }
    }
    return list;
  }, [invoice.balanceDue, totalInstallments, frequency, firstDueDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (totalInstallments < 2 || totalInstallments > 24) {
      setError('Installments must be between 2 and 24.');
      return;
    }

    try {
      setLoading(true);
      const updated = await api.setupPaymentPlan(invoice.id, {
        totalInstallments,
        frequency,
        firstDueDate,
      });

      onPlanCreated(updated);
      onClose();
    } catch (err: unknown) {
      console.error('Payment plan error:', err);
      setError(getErrorMessage(err) || 'Failed to setup installment payment plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-lg bg-white shadow-2xl border-l-2 border-teal-600 flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <Split className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Installment Payment Plan</h3>
                <p className="text-xs text-emerald-100">
                  Invoice #{invoice.invoiceNumber} · Balance: LKR {invoice.balanceDue.toLocaleString()}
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

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Invoice Overview */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <div className="flex justify-between items-center text-slate-700">
                <span className="font-semibold">Patient:</span>
                <span className="font-bold text-slate-900">{invoice.patientName}</span>
              </div>
              <div className="flex justify-between items-center text-slate-700">
                <span className="font-semibold">Total Fee:</span>
                <span className="font-mono">LKR {invoice.total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-slate-700">
                <span className="font-semibold">Already Paid:</span>
                <span className="font-mono text-emerald-700">LKR {invoice.amountPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-slate-900 font-bold border-t border-slate-200 pt-1.5">
                <span>Remaining Balance Due:</span>
                <span className="font-mono text-teal-800 text-sm">
                  LKR {invoice.balanceDue.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Plan Configuration */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Number of Installments *
                </label>
                <select
                  value={totalInstallments}
                  onChange={e => setTotalInstallments(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
                >
                  <option value={2}>2 Installments</option>
                  <option value={3}>3 Installments</option>
                  <option value={4}>4 Installments</option>
                  <option value={6}>6 Installments</option>
                  <option value={10}>10 Installments</option>
                  <option value={12}>12 Installments</option>
                  <option value={18}>18 Installments</option>
                  <option value={24}>24 Installments</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Frequency *</label>
                <select
                  value={frequency}
                  onChange={e => setFrequency(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Weekly">Weekly</option>
                  <option value="Bi-weekly">Bi-weekly (Fortnightly)</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">First Installment Due Date *</label>
              <input
                type="date"
                required
                value={firstDueDate}
                onChange={e => setFirstDueDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>

            {/* Schedule Preview Table */}
            <div>
              <div className="font-bold text-slate-800 mb-2 flex items-center justify-between">
                <span>Calculated Installment Schedule</span>
                <span className="text-[10px] text-slate-400">Total: {totalInstallments} payments</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Due Date</th>
                      <th className="py-2 px-3 text-right">Amount (LKR)</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schedulePreview.map(item => (
                      <tr key={item.installmentNumber} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-mono font-bold text-slate-600">
                          #{item.installmentNumber}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">{item.dueDate}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Scheduled
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Activating...' : 'Activate Payment Plan'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
