import React, { useState } from 'react';
import { X, Settings, Check, AlertCircle, ShieldAlert, Receipt } from 'lucide-react';
import { Branch, BranchSettings } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface BranchSettingsModalProps {
  branch: Branch | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveSettings: (branchId: string, settings: BranchSettings) => Promise<void>;
}

export const BranchSettingsModal: React.FC<BranchSettingsModalProps> = ({
  branch,
  isOpen,
  onClose,
  onSaveSettings,
}) => {
  if (!isOpen || !branch) return null;

  const currentSettings = branch.settings || {
    invoicePrefix: `INV-${branch.code}-`,
    patientPrefix: `PT-${branch.code}-`,
    appointmentIntervalMinutes: 30,
    taxRatePercentage: 8.0,
    allowCrossBranchBooking: true,
    autoApproveTransfersBelow: 50000.0,
    requireCrossBranchVerification: false,
    receiptHeader: branch.name,
    receiptFooter: 'Thank you for choosing our dental services.',
  };

  const [invoicePrefix, setInvoicePrefix] = useState(currentSettings.invoicePrefix);
  const [patientPrefix, setPatientPrefix] = useState(currentSettings.patientPrefix);
  const [appointmentIntervalMinutes, setAppointmentIntervalMinutes] = useState(currentSettings.appointmentIntervalMinutes);
  const [taxRatePercentage, setTaxRatePercentage] = useState(currentSettings.taxRatePercentage);
  const [allowCrossBranchBooking, setAllowCrossBranchBooking] = useState(currentSettings.allowCrossBranchBooking);
  const [autoApproveTransfersBelow, setAutoApproveTransfersBelow] = useState(currentSettings.autoApproveTransfersBelow);
  const [requireCrossBranchVerification, setRequireCrossBranchVerification] = useState(currentSettings.requireCrossBranchVerification);
  const [receiptHeader, setReceiptHeader] = useState(currentSettings.receiptHeader);
  const [receiptFooter, setReceiptFooter] = useState(currentSettings.receiptFooter);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await onSaveSettings(branch.id, {
        invoicePrefix,
        patientPrefix,
        appointmentIntervalMinutes: Number(appointmentIntervalMinutes),
        taxRatePercentage: Number(taxRatePercentage),
        allowCrossBranchBooking,
        autoApproveTransfersBelow: Number(autoApproveTransfersBelow),
        requireCrossBranchVerification,
        receiptHeader,
        receiptFooter,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save branch settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Settings className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h3 className="text-base font-bold">Branch Parameters & Billing Rules</h3>
              <p className="text-xs text-slate-300">
                {branch.name} ({branch.code})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Invoice Number Prefix
              </label>
              <input
                type="text"
                required
                value={invoicePrefix}
                onChange={e => setInvoicePrefix(e.target.value)}
                placeholder="e.g. INV-CEN-"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400">Sample: {invoicePrefix}2026-0042</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Patient MRN / ID Prefix
              </label>
              <input
                type="text"
                required
                value={patientPrefix}
                onChange={e => setPatientPrefix(e.target.value)}
                placeholder="e.g. PT-CEN-"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400">Sample: {patientPrefix}0891</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Default Chair Appointment Slot (Minutes)
              </label>
              <select
                value={appointmentIntervalMinutes}
                onChange={e => setAppointmentIntervalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              >
                <option value={15}>15 Minutes</option>
                <option value={20}>20 Minutes</option>
                <option value={30}>30 Minutes (Recommended)</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Branch Statutory Tax / VAT Rate (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  required
                  value={taxRatePercentage}
                  onChange={e => setTaxRatePercentage(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
                <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Auto-Approve Stock Transfers Below (LKR)
              </label>
              <input
                type="number"
                step="1000"
                min="0"
                value={autoApproveTransfersBelow}
                onChange={e => setAutoApproveTransfersBelow(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400">Requests above this amount require accountant authorization.</span>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowCrossBranchBooking}
                  onChange={e => setAllowCrossBranchBooking(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                />
                <span className="font-semibold text-slate-700">Allow Cross-Branch Patient Booking</span>
              </label>
              <p className="text-[10px] text-slate-400 pl-6">
                Permits receptionists at other branches to schedule appointments at this branch.
              </p>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={requireCrossBranchVerification}
                  onChange={e => setRequireCrossBranchVerification(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <span className="font-semibold text-slate-700">Require Clinical Reason for Cross-Branch EHR</span>
              </label>
              <p className="text-[10px] text-slate-400 pl-6">
                Forces practitioners to log justification before viewing patient history from other branches.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-slate-500" />
                Receipt & Invoice Print Header
              </label>
              <input
                type="text"
                value={receiptHeader}
                onChange={e => setReceiptHeader(e.target.value)}
                placeholder="Apex Dental Hospital — Central Flagship"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-slate-500" />
                Receipt & Invoice Print Footer
              </label>
              <textarea
                rows={2}
                value={receiptFooter}
                onChange={e => setReceiptFooter(e.target.value)}
                placeholder="Excellence in Dental Care. ISO 9001:2015 Accredited Dental Facility."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden resize-none"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>Saving Settings...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Save Branch Settings
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
