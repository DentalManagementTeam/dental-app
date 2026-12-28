import React, { useState } from 'react';
import { X, Save, Calendar } from 'lucide-react';
import { StaffProfile, DentistProfile, StaffLeave } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ApplyLeaveModalProps {
  staffList: StaffProfile[];
  dentists: DentistProfile[];
  currentUserId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    staffId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    coveringStaffId?: string;
    coveringStaffName?: string;
    branchId?: string;
  }) => Promise<void>;
}

export const ApplyLeaveModal: React.FC<ApplyLeaveModalProps> = ({
  staffList,
  dentists,
  currentUserId,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [staffId, setStaffId] = useState(currentUserId || (staffList[0]?.userId || dentists[0]?.userId || ''));
  const [leaveType, setLeaveType] = useState('Annual');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [totalDays, setTotalDays] = useState(1);
  const [reason, setReason] = useState('');
  const [coveringStaffId, setCoveringStaffId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const allPersons = [
    ...dentists.map(d => ({ id: d.userId, name: d.fullName, role: 'Dentist' })),
    ...staffList.map(s => ({ id: s.userId, name: s.fullName, role: s.role })),
  ];

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (new Date(endDate) < new Date(val)) {
      setEndDate(val);
      setTotalDays(1);
    } else {
      const diff = Math.ceil((new Date(endDate).getTime() - new Date(val).getTime()) / (1000 * 3600 * 24)) + 1;
      setTotalDays(diff > 0 ? diff : 1);
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    const diff = Math.ceil((new Date(val).getTime() - new Date(startDate).getTime()) / (1000 * 3600 * 24)) + 1;
    setTotalDays(diff > 0 ? diff : 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) {
      alert('Please provide a reason for the leave request.');
      return;
    }

    try {
      setIsSubmitting(true);
      const coveringPerson = allPersons.find(p => p.id === coveringStaffId);
      await onSubmit({
        staffId,
        leaveType,
        startDate,
        endDate,
        totalDays,
        reason,
        coveringStaffId,
        coveringStaffName: coveringPerson?.name,
      });
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
        <div className="relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
          <h3 className="relative truncate text-[15px] font-bold text-white">Apply for Leave</h3>
          <button type="submit" form="apply-leave-form" disabled={isSubmitting} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
            <Save className="h-4 w-4" />{isSubmitting ? 'Saving' : 'Save'}
          </button>
          <button type="button" onClick={onClose} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form id="apply-leave-form" onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto p-3 [&_input]:mt-0.5 [&_input]:h-8 [&_input]:rounded-md [&_input]:border [&_input]:border-slate-300 [&_input]:px-2.5 [&_input]:py-0 [&_input]:text-xs [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:px-2.5 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:p-2 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600">
          <div className="space-y-3 rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]"><Calendar className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Leave request</h4>
            </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Applying Staff / Clinician *</label>
            <select
              value={staffId}
              onChange={e => setStaffId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-medium"
            >
              {allPersons.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Leave Category *</label>
            <select
              value={leaveType}
              onChange={e => setLeaveType(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            >
              <option value="Annual">Annual Vacation Leave</option>
              <option value="Sick">Sick / Medical Leave</option>
              <option value="Casual">Casual / Personal Leave</option>
              <option value="Clinical Conference">Clinical Dental Conference / CME Training</option>
              <option value="Maternity">Maternity / Paternity Leave</option>
              <option value="Unpaid">Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={e => handleStartDateChange(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={e => handleEndDateChange(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border border-[#8fd4ae] bg-[#edf7f2] px-3 py-2 text-xs">
            <span className="font-semibold text-[#053824]">Total Working Days Requested</span>
            <span className="font-bold text-[#05825D]">{totalDays} Day{totalDays > 1 ? 's' : ''}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Covering Staff / Colleague</label>
            <select
              value={coveringStaffId}
              onChange={e => setCoveringStaffId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            >
              <option value="">-- None / Direct Relief --</option>
              {allPersons.filter(p => p.id !== staffId).map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.role})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason & Notes *</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="Provide reason for absence and handover details..."
              className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          </div>
        </form>
        <div className="h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]" />
      </div>
    </div>
  );
};

interface ReviewLeaveModalProps {
  leave: StaffLeave | null;
  isOpen: boolean;
  onClose: () => void;
  onReview: (id: string, decision: 'Approved' | 'Rejected', notes: string) => Promise<void>;
}

export const ReviewLeaveModal: React.FC<ReviewLeaveModalProps> = ({
  leave,
  isOpen,
  onClose,
  onReview,
}) => {
  const [decision, setDecision] = useState<'Approved' | 'Rejected'>('Approved');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !leave) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      await onReview(leave.id, decision, notes);
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to review leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Review Leave Request {leave.leaveNumber}</h3>
            <p className="text-xs text-slate-300">{leave.staffName} ({leave.role})</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Leave Type:</span>
              <span className="font-semibold text-slate-900">{leave.leaveType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dates:</span>
              <span className="font-semibold text-slate-900">{leave.startDate} to {leave.endDate} ({leave.totalDays} days)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reason:</span>
              <span className="font-medium text-slate-700">{leave.reason}</span>
            </div>
            {leave.coveringStaffName && (
              <div className="flex justify-between">
                <span className="text-slate-500">Covering Colleague:</span>
                <span className="font-semibold text-slate-900">{leave.coveringStaffName}</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Manager Decision *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDecision('Approved')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  decision === 'Approved'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Approve Leave
              </button>
              <button
                type="button"
                onClick={() => setDecision('Rejected')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  decision === 'Rejected'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Reject Leave
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Decision Comments</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Approved. Relief schedule confirmed."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:ring-2 focus:ring-slate-900 focus:outline-hidden"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-4 py-1.5 text-xs font-bold text-white rounded-lg transition-colors ${
                decision === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isSubmitting ? 'Saving...' : `Confirm ${decision}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
