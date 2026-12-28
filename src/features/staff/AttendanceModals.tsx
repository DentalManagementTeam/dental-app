import React, { useState } from 'react';
import { X, Clock, CheckCircle2, User, Building2 } from 'lucide-react';
import { StaffProfile, DentistProfile, Branch, StaffAttendance } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ClockInModalProps {
  staffList: StaffProfile[];
  dentists: DentistProfile[];
  branches: Branch[];
  currentUserId?: string;
  isOpen: boolean;
  onClose: () => void;
  onPunch: (staffId: string, action: 'ClockIn' | 'ClockOut', branchId?: string, notes?: string) => Promise<void>;
}

export const ClockInModal: React.FC<ClockInModalProps> = ({
  staffList,
  dentists,
  branches,
  currentUserId,
  isOpen,
  onClose,
  onPunch,
}) => {
  const allPersons = [
    ...dentists.map(d => ({ id: d.userId, name: d.fullName, role: 'Dentist' })),
    ...staffList.map(s => ({ id: s.userId, name: s.fullName, role: s.role })),
  ];

  const [staffId, setStaffId] = useState(currentUserId || (allPersons[0]?.id || ''));
  const [action, setAction] = useState<'ClockIn' | 'ClockOut'>('ClockIn');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'b-central');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      await onPunch(staffId, action, branchId, notes);
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to record attendance punch');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Staff Attendance Terminal</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 text-center">
            <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">Live Terminal Clock</span>
            <span className="text-2xl font-black text-indigo-900 font-mono tracking-tight">{currentTime}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Staff / Practitioner *</label>
            <select
              value={staffId}
              onChange={e => setStaffId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium"
            >
              {allPersons.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.role})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Punch Action *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAction('ClockIn')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  action === 'ClockIn'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Clock In (Arrival)
              </button>
              <button
                type="button"
                onClick={() => setAction('ClockOut')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  action === 'ClockOut'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Clock Out (Departure)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Active Clinic Branch</label>
            <select
              value={branchId}
              onChange={e => setBranchId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Shift Notes / Station</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Chair 1 surgery setup or front desk morning intake"
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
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
              className={`px-5 py-2 text-xs font-bold text-white rounded-xl transition-colors shadow-xs ${
                action === 'ClockIn' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isSubmitting ? 'Recording...' : `Confirm ${action === 'ClockIn' ? 'Clock In' : 'Clock Out'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
