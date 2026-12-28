import React from 'react';
import { Printer, X, CheckCircle2, ShieldCheck, Building2, UserCheck, Calendar, Receipt } from 'lucide-react';
import { Invoice, Payment, Branch } from '../../types/dental';

interface ReceiptPrintModalProps {
  receipt: {
    payment: Payment;
    invoice?: Invoice | null;
  };
  branch?: Branch | null;
  onClose: () => void;
}

export const ReceiptPrintModal: React.FC<ReceiptPrintModalProps> = ({
  receipt,
  branch,
  onClose,
}) => {
  const { payment, invoice } = receipt;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Bar - Hidden when printing */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold">Official Dental Payment Receipt</h2>
              <p className="text-[11px] text-slate-300">Print or export clinical transaction record</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div className="flex-1 overflow-y-auto p-8 text-slate-800 text-xs font-sans print:p-0 print:m-0 print:overflow-visible" id="printable-receipt">
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-5 mb-5 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-teal-800 text-white flex items-center justify-center font-bold text-lg font-serif">
                  D
                </div>
                <div>
                  <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                    Apex Dental Care & Implantology
                  </h1>
                  <p className="text-[11px] text-slate-500 font-medium">Ministry of Health Reg: PV-98241 / SLMC Authorized</p>
                </div>
              </div>
              <div className="text-[11px] text-slate-600 space-y-0.5 mt-2">
                <p className="flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  <span>{branch?.name || 'Main Dental Specialist Hospital'}, {branch?.address || '142 Galle Road, Colombo 03'}</span>
                </p>
                <p>Hotline: {branch?.phone || '+94 11 258 9632'} · Email: billing@apexdental.lk</p>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider mb-2">
                Official Tax Receipt
              </div>
              <div className="text-base font-black font-mono text-slate-900">{payment.receiptNumber}</div>
              <div className="text-[11px] text-slate-500 font-mono">Date: {payment.date}</div>
            </div>
          </div>

          {/* Patient & Transaction Summary Card */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                Patient Details
              </span>
              <div className="text-sm font-bold text-slate-900">{payment.patientName || invoice?.patientName || 'Patient'}</div>
              <div className="text-[11px] text-slate-600 font-mono">
                Patient ID: {invoice?.patientNumber || payment.patientId}
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                Transaction Meta
              </span>
              <div className="grid grid-cols-2 text-[11px] gap-y-1">
                <span className="text-slate-500">Payment Method:</span>
                <span className="font-semibold text-slate-900">{payment.paymentMethod}</span>
                <span className="text-slate-500">Transaction Type:</span>
                <span className="font-semibold text-slate-900">{payment.transactionType || 'Payment'}</span>
                {payment.referenceNumber && (
                  <>
                    <span className="text-slate-500">Reference / Auth #:</span>
                    <span className="font-mono font-medium text-slate-800">{payment.referenceNumber}</span>
                  </>
                )}
                <span className="text-slate-500">Received By:</span>
                <span className="text-slate-800">{payment.recordedBy}</span>
              </div>
            </div>
          </div>

          {/* Allocation & Services Breakdown */}
          {invoice && invoice.items && invoice.items.length > 0 ? (
            <div className="mb-6">
              <div className="text-xs font-bold text-slate-900 mb-2 flex items-center justify-between">
                <span>Services Invoiced ({invoice.invoiceNumber})</span>
                {invoice.status && (
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                    Status: {invoice.status}
                  </span>
                )}
              </div>
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Tooth / Area</th>
                    <th className="py-2 px-3">Procedure Description</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    <th className="py-2 px-3 text-right">Unit Price</th>
                    <th className="py-2 px-3 text-right">Total (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 font-mono font-semibold text-slate-600">
                        {item.toothNumber ? `#${item.toothNumber} ${item.surfaces ? `(${item.surfaces})` : ''}` : 'General'}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900">{item.description}</div>
                        {item.procedureCode && (
                          <div className="text-[10px] font-mono text-slate-500">Code: {item.procedureCode}</div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-center font-mono">{item.quantity}</td>
                      <td className="py-2 px-3 text-right font-mono">
                        {(item.unitPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {(item.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : payment.allocations && payment.allocations.length > 0 ? (
            <div className="mb-6">
              <div className="text-xs font-bold text-slate-900 mb-2">Payment Allocation Breakdown</div>
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Invoice #</th>
                    <th className="py-2 px-3">Notes</th>
                    <th className="py-2 px-3 text-right">Allocated Amount (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payment.allocations.map((alloc, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-mono font-bold text-slate-900">{alloc.invoiceNumber || alloc.invoiceId}</td>
                      <td className="py-2 px-3 text-slate-600">{alloc.notes || 'Settlement'}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">
                        {(alloc.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* Payment Financial Summary Box */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
            <div className="space-y-1 text-slate-600">
              {invoice && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Invoice Subtotal:</span>
                    <span className="font-mono font-semibold">LKR {invoice.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  {invoice.discount > 0 && (
                    <div className="flex items-center gap-2 text-rose-600">
                      <span>Authorized Discount:</span>
                      <span className="font-mono font-semibold">-LKR {invoice.discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  {invoice.tax > 0 && (
                    <div className="flex items-center gap-2 text-slate-700">
                      <span>Tax ({invoice.taxRuleName || `${invoice.taxRatePercent}%`}):</span>
                      <span className="font-mono font-semibold">+LKR {invoice.tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Invoice Total:</span>
                    <span className="font-mono">LKR {invoice.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-right border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                Total Amount Received
              </div>
              <div className="text-2xl font-black font-mono text-emerald-800">
                LKR {payment.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {invoice && (
                <div className="text-[11px] text-slate-600 mt-1 font-mono">
                  {invoice.balanceDue <= 0 ? (
                    <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded">
                      ✓ Settled in Full
                    </span>
                  ) : (
                    <span>Remaining Balance: <strong>LKR {invoice.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Refund Notice (if applicable) */}
          {payment.transactionType === 'Refund' && (
            <div className="mb-6 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800">
              <div className="font-bold">Official Refund / Credit Note Notice</div>
              <p className="text-[11px] mt-0.5">Reason: {payment.refundReason || 'Settlement Adjustment'}</p>
              {payment.authorizedBy && (
                <p className="text-[10px] text-rose-600 mt-1">Authorized By: {payment.authorizedBy}</p>
              )}
            </div>
          )}

          {/* Signatures & Legal Disclaimer */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-[11px] text-slate-500">
            <div>
              <p className="font-semibold text-slate-700 mb-10">Patient / Authorized Representative:</p>
              <div className="border-b border-slate-400 w-48"></div>
              <span className="text-[10px] text-slate-400">Signature</span>
            </div>

            <div className="text-right">
              <p className="font-semibold text-slate-700 mb-10">Authorized Cashier / Finance Desk:</p>
              <div className="border-b border-slate-400 w-48 ml-auto"></div>
              <span className="text-[10px] text-slate-400">{payment.recordedBy || 'Accounts Officer'}</span>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400">
            Thank you for trusting Apex Dental Hospitals. This is a computer-generated tax receipt. No physical stamp is legally required for electronic records.
          </div>
        </div>
      </div>
    </div>
  );
};
