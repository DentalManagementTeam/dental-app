import React, { useState } from 'react';
import { X, Building2, Clock, Check, AlertCircle } from 'lucide-react';
import { Branch, BranchOperatingHour } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface BranchEditModalProps {
  branch?: Branch | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Branch>) => Promise<void>;
}

const DEFAULT_DAYS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export const BranchEditModal: React.FC<BranchEditModalProps> = ({
  branch,
  isOpen,
  onClose,
  onSave,
}) => {
  if (!isOpen) return null;

  const [name, setName] = useState(branch?.name || '');
  const [code, setCode] = useState(branch?.code || '');
  const [address, setAddress] = useState(branch?.address || '');
  const [phone, setPhone] = useState(branch?.phone || '');
  const [email, setEmail] = useState(branch?.email || '');
  const [managerName, setManagerName] = useState(branch?.managerName || '');
  const [managerPhone, setManagerPhone] = useState(branch?.managerPhone || '');
  const [taxRegistrationNumber, setTaxRegistrationNumber] = useState(branch?.taxRegistrationNumber || '');
  const [currency, setCurrency] = useState(branch?.currency || 'LKR');
  const [timezone, setTimezone] = useState(branch?.timezone || 'Asia/Colombo');
  const [status, setStatus] = useState(branch?.status || 'Active');
  const [chairsCount, setChairsCount] = useState(branch?.chairsCount || 3);
  const [operatingHoursSummary, setOperatingHoursSummary] = useState(branch?.operatingHours || 'Mon-Sat: 08:30 - 17:30');

  // Operating Hours schedule
  const [schedule, setSchedule] = useState<BranchOperatingHour[]>(() => {
    if (branch?.operatingHoursSchedule && branch.operatingHoursSchedule.length > 0) {
      return branch.operatingHoursSchedule;
    }
    return DEFAULT_DAYS.map(day => ({
      day,
      openTime: day === 'Sunday' ? '00:00' : '08:30',
      closeTime: day === 'Sunday' ? '00:00' : '17:30',
      breakStart: '13:00',
      breakEnd: '14:00',
      isClosed: day === 'Sunday',
      emergencyOnCall: day === 'Saturday' || day === 'Sunday',
    }));
  });

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'hours'>('general');
  const [error, setError] = useState<string | null>(null);

  const handleHourChange = (index: number, field: keyof BranchOperatingHour, value: any) => {
    setSchedule(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setError('Branch Name and Branch Code are required.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onSave({
        id: branch?.id,
        name,
        code,
        address,
        phone,
        email,
        managerName,
        managerPhone,
        taxRegistrationNumber,
        currency,
        timezone,
        status,
        chairsCount: Number(chairsCount),
        operatingHours: operatingHoursSummary,
        operatingHoursSchedule: schedule,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save branch');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-teal-800 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Building2 className="w-5 h-5 text-teal-200" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {branch ? `Edit Branch: ${branch.name}` : 'Register New Clinic Branch'}
              </h3>
              <p className="text-xs text-teal-100">
                Multi-branch enterprise setup & chair provisioning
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

        {/* Tab switch */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'general'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Branch Details & Contact
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hours')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'hours'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Operating Hours & Shifts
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

          {activeTab === 'general' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Apex Smiles Clinic — Westside Satellite"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ADH-02"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono uppercase focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Full Physical Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="e.g. 45 High Level Road, Nugegoda, Colombo"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Hotline Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+94 11 289 1234"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Official Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="westside@dentflow.clinic"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Medical Director / Manager</label>
                <input
                  type="text"
                  value={managerName}
                  onChange={e => setManagerName(e.target.value)}
                  placeholder="e.g. Dr. Marcus Lee"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Manager Direct Phone</label>
                <input
                  type="text"
                  value={managerPhone}
                  onChange={e => setManagerPhone(e.target.value)}
                  placeholder="+94 71 223 3445"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tax / VAT Registration #</label>
                <input
                  type="text"
                  value={taxRegistrationNumber}
                  onChange={e => setTaxRegistrationNumber(e.target.value)}
                  placeholder="TIN-40918237-SUB"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Dental Chairs Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={chairsCount}
                  onChange={e => setChairsCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Currency Code</label>
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                >
                  <option value="LKR">LKR (Sri Lankan Rupee)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="GBP">GBP (British Pound)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="AED">AED (UAE Dirham)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch Operational Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                >
                  <option value="Active">Active (Accepting Patients)</option>
                  <option value="Under Renovation">Under Renovation</option>
                  <option value="Inactive">Inactive / Suspended</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Hours Overview Label</label>
                <input
                  type="text"
                  value={operatingHoursSummary}
                  onChange={e => setOperatingHoursSummary(e.target.value)}
                  placeholder="Mon-Sat: 08:30 - 17:30"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Configure opening, closing, and break hours for each day of the week. Emergency on-call flags enable triage booking outside regular clinic hours.
              </p>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Day</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Open</th>
                      <th className="py-2.5 px-2">Close</th>
                      <th className="py-2.5 px-2">Lunch Break</th>
                      <th className="py-2.5 px-2 text-center">On-Call Duty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schedule.map((slot, idx) => (
                      <tr key={slot.day} className={slot.isClosed ? 'bg-slate-50/70 text-slate-400' : 'hover:bg-teal-50/30'}>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {slot.day}
                        </td>
                        <td className="py-2 px-2">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={slot.isClosed}
                              onChange={e => handleHourChange(idx, 'isClosed', e.target.checked)}
                              className="rounded text-teal-600 focus:ring-teal-500"
                            />
                            <span className="text-[11px] font-medium">{slot.isClosed ? 'Closed' : 'Open'}</span>
                          </label>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="time"
                            disabled={slot.isClosed}
                            value={slot.openTime}
                            onChange={e => handleHourChange(idx, 'openTime', e.target.value)}
                            className="px-1.5 py-1 border border-slate-300 rounded-lg text-xs font-mono disabled:opacity-40"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="time"
                            disabled={slot.isClosed}
                            value={slot.closeTime}
                            onChange={e => handleHourChange(idx, 'closeTime', e.target.value)}
                            className="px-1.5 py-1 border border-slate-300 rounded-lg text-xs font-mono disabled:opacity-40"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <div className="flex items-center gap-1 text-[11px]">
                            <input
                              type="time"
                              disabled={slot.isClosed}
                              value={slot.breakStart}
                              onChange={e => handleHourChange(idx, 'breakStart', e.target.value)}
                              className="px-1 py-1 border border-slate-300 rounded-lg font-mono disabled:opacity-40"
                            />
                            <span>-</span>
                            <input
                              type="time"
                              disabled={slot.isClosed}
                              value={slot.breakEnd}
                              onChange={e => handleHourChange(idx, 'breakEnd', e.target.value)}
                              className="px-1 py-1 border border-slate-300 rounded-lg font-mono disabled:opacity-40"
                            />
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={slot.emergencyOnCall}
                            onChange={e => handleHourChange(idx, 'emergencyOnCall', e.target.checked)}
                            className="rounded text-rose-600 focus:ring-rose-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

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
              className="px-5 py-2 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>Saving Branch...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Save Branch Configuration
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
