import React, { useState } from 'react';
import {
  X,
  Printer,
  DollarSign,
  Building2,
  Calendar,
  CheckCircle2,
  User,
  CreditCard,
  Percent,
} from 'lucide-react';
import { StaffPayroll, Branch } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface PayslipModalProps {
  payroll: StaffPayroll | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus?: (id: string, status: 'Draft' | 'Approved' | 'Paid') => Promise<void>;
  canApprove?: boolean;
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  payroll,
  isOpen,
  onClose,
  onUpdateStatus,
  canApprove = true,
}) => {
  if (!isOpen || !payroll) return null;

  let breakdown: any = {};
  try {
    if (payroll.itemsBreakdownJson) {
      breakdown = JSON.parse(payroll.itemsBreakdownJson);
    }
  } catch {
    breakdown = {};
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-slate-900/20 md:left-16 md:top-12 print:static print:bg-white" onClick={onClose}>
      <div className="flex h-full min-h-0 w-[720px] max-w-full shrink-0 flex-col bg-white text-slate-800 shadow-[0_10px_28px_rgba(15,23,42,0.16)] print:w-full print:shadow-none" onClick={event => event.stopPropagation()}>
        <div className="relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] print:hidden">
          <h3 className="relative truncate text-[15px] font-bold text-white">Payslip {payroll.payrollNumber}</h3>
          <button type="button" onClick={handlePrint} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D]">
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button type="button" title="Close" onClick={onClose} className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 print:overflow-visible print:p-0">
          {/* Clinic Branding */}
          <div className="flex items-start justify-between border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-black text-sm">
                  DF
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">DentFlow Dental Hospital</h2>
                  <p className="text-[11px] text-slate-500">Apex Healthcare Group & Clinic Network</p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Payslip Advice</span>
              <span className="text-sm font-mono font-bold text-slate-900">{payroll.payrollNumber}</span>
              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-1 ${
                payroll.paymentStatus === 'Paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : payroll.paymentStatus === 'Approved'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {payroll.paymentStatus}
              </span>
            </div>
          </div>

          {/* Employee & Period Details */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            <div className="space-y-1.5">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Employee Name:</span>
                <span className="font-bold text-slate-900 text-sm">{payroll.staffName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Department & Role:</span>
                <span className="font-semibold text-slate-800">{payroll.department} — {payroll.role}</span>
              </div>
            </div>
            <div className="space-y-1.5 text-right">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Pay Period:</span>
                <span className="font-bold text-slate-900">{payroll.startDate} to {payroll.endDate}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Payment Method & Bank:</span>
                <span className="font-semibold text-slate-800">
                  {payroll.paymentMethod} {payroll.bankAccountNumber ? `(${payroll.bankAccountNumber})` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Itemized Earnings & Deductions Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="grid grid-cols-2 bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
              <span>Earnings & Compensations</span>
              <span className="text-right">Deductions & Withholdings</span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-200 text-xs">
              {/* Earnings column */}
              <div className="p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Base Salary:</span>
                  <span className="font-semibold text-slate-900">Rs. {payroll.baseSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                {payroll.allowances > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Allowances (Housing/Transport/Med):</span>
                    <span className="font-semibold text-slate-900">Rs. {payroll.allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {payroll.commissionAmount > 0 && (
                  <div className="flex justify-between text-teal-700 font-semibold">
                    <span>Clinical Treatment Commissions:</span>
                    <span>Rs. {payroll.commissionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {payroll.overtimePay > 0 && (
                  <div className="flex justify-between text-indigo-700 font-semibold">
                    <span>Overtime Pay:</span>
                    <span>Rs. {payroll.overtimePay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Gross Earnings:</span>
                  <span>Rs. {payroll.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Deductions column */}
              <div className="p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Statutory Tax Withholding:</span>
                  <span className="font-semibold text-rose-700">Rs. {payroll.taxDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">EPF/Pension Deductions:</span>
                  <span className="font-semibold text-rose-700">Rs. {payroll.otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Total Deductions:</span>
                  <span className="text-rose-700">Rs. {(payroll.taxDeductions + payroll.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Net Pay Highlight */}
            <div className="bg-emerald-50 border-t border-emerald-200 px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-extrabold text-emerald-900 block">Total Net Remuneration</span>
                <span className="text-[11px] text-emerald-700">Disbursed into account via electronic fund transfer</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-black text-emerald-800">
                  Rs. {payroll.netSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Notes & Approval Signoff */}
          <div className="border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 bg-slate-50/50">
            <span className="font-semibold text-slate-900 block mb-0.5">Authorizing Remarks:</span>
            <span>{payroll.payslipNotes || 'Monthly clinic remuneration. Approved by Medical Directorate & Practice Accounts.'}</span>
          </div>

          <div className="grid grid-cols-2 pt-6 text-xs text-slate-500 border-t border-slate-200">
            <div>
              <p className="font-semibold text-slate-900">Prepared by Accounts</p>
              <p className="mt-4 text-[11px]">Authorized Signatory</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-slate-900">Employee Acknowledgment</p>
              <p className="mt-4 text-[11px]">{payroll.staffName}</p>
            </div>
          </div>
        </div>

        <div className="flex h-12 shrink-0 items-center justify-end border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] px-4 print:hidden">
          {canApprove && payroll.paymentStatus !== 'Paid' && onUpdateStatus && (
            <button
              type="button"
              onClick={() => onUpdateStatus(payroll.id, 'Paid')}
              className="flex items-center gap-1.5 rounded-md bg-[#05825D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#03553c]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark as paid
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface GeneratePayrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (month: number, year: number) => Promise<void>;
}

export const GeneratePayrollModal: React.FC<GeneratePayrollModalProps> = ({
  isOpen,
  onClose,
  onGenerate,
}) => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      await onGenerate(month, year);
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to generate payroll');
    } finally {
      setIsSubmitting(false);
    }
  };

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Generate Monthly Payroll Run</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            This will calculate monthly base salaries, doctor surgical commissions, overtime hours, and EPF/tax withholdings across all clinic dentists and staff.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pay Period Month</label>
              <select
                value={month}
                onChange={e => setMonth(parseInt(e.target.value, 10))}
                className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-medium"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pay Period Year</label>
              <select
                value={year}
                onChange={e => setYear(parseInt(e.target.value, 10))}
                className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-medium"
              >
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
                <option value={2027}>2027</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
            >
              {isSubmitting ? 'Calculating...' : 'Run Automated Payroll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
