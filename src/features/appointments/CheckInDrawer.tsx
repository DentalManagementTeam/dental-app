import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Appointment, Patient } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

function ageLabel(dob?: string) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}/.test(dob)) return '';
  const [by, bm, bd] = dob.slice(0, 10).split('-').map(Number);
  const now = new Date();
  let years = now.getFullYear() - by;
  let months = now.getMonth() + 1 - bm;
  let days = now.getDate() - bd;
  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  return `${years}y ${months}m ${days}d`;
}

function clock(value: string) {
  const [h, m] = (value || '00:00').split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0);
  const suffix = total >= 12 * 60 ? 'PM' : 'AM';
  const hour = Math.floor(total / 60) % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(total % 60).padStart(2, '0')} ${suffix}`;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{value || '—'}</span>
    </p>
  );
}

export function CheckInDrawer({
  visit,
  patient,
  branchName,
  chairName,
  onClose,
  onConfirm,
}: {
  visit: Appointment;
  patient?: Patient | null;
  branchName: string;
  chairName: string;
  onClose: () => void;
  onConfirm: (chiefComplaint: string, notes: string) => Promise<void>;
}) {
  const [chiefComplaint, setChiefComplaint] = useState(visit.chiefComplaint || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const name = patient ? `${patient.firstName} ${patient.lastName}` : visit.patientName;
  const age = ageLabel(patient?.dateOfBirth);
  const address = patient ? [patient.address, patient.city, patient.district].filter(Boolean).join(', ') : '';
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  return (
    <div className="absolute inset-0 z-[60] flex bg-slate-900/20" onMouseDown={onClose}>
      <div
        className="flex h-full min-h-0 w-[560px] max-w-full shrink-0 flex-col bg-white text-slate-800 shadow-[0_10px_28px_rgba(15,23,42,0.16)]"
        onMouseDown={event => event.stopPropagation()}
        onClick={event => event.stopPropagation()}
      >
        <div className="relative flex h-[33px] shrink-0 items-center justify-between overflow-hidden bg-gradient-to-b from-[#7ddea8] via-[#05825D] to-[#03553c] pl-3 pr-1 text-white">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/40 via-white/10 to-transparent" />
          <h3 className="relative text-[14px] font-semibold leading-none">Check-In</h3>
          <div className="relative flex items-center gap-1">
            <button type="submit" form="check-in-form" disabled={saving} className="cursor-pointer rounded-md border border-white/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#053824] shadow-sm hover:bg-[#edf7f2] disabled:opacity-50">
              Confirm check-in
            </button>
            <button type="button" title="Close" onClick={onClose} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-rose-500 text-white hover:bg-rose-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="bg-gradient-to-r from-[#03553c] via-[#05825D] to-[#3dae78] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              {patient?.photoUrl ? (
                <img src={patient.photoUrl} alt="" className="h-14 w-14 rounded-full border-2 border-white/70 object-cover" />
              ) : (
                <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-white/70 bg-[#053824] text-sm font-bold">{initials || 'P'}</span>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{name}</p>
                <p className="text-xs text-[#d4f5e4]">{patient?.patientNumber || visit.appointmentNumber}</p>
              </div>
            </div>
          </div>
          {error && <p className="bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-xs">
            <Fact label="Gender" value={patient?.gender || '—'} />
            <Fact label="Age" value={age || (patient?.age ? `${patient.age}y` : '—')} />
            <Fact label="Date of birth" value={patient?.dateOfBirth || '—'} />
            <Fact label="Blood group" value={patient?.bloodGroup || '—'} />
            <Fact label="NIC / Passport" value={patient?.nationalId || '—'} />
            <Fact label="Marital status" value={patient?.maritalStatus || '—'} />
            <Fact label="Phone" value={patient?.phone || visit.patientPhone || '—'} />
            <Fact label="Email" value={patient?.email || '—'} />
            <Fact label="Language" value={patient?.preferredLanguage || '—'} />
            <Fact label="Occupation" value={patient?.occupation || '—'} />
            <div className="col-span-2">
              <Fact label="Address" value={address || '—'} />
            </div>
          </div>
          <div className="mx-4 border-t border-slate-100" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-xs">
            <Fact label="Dentist" value={visit.dentistName || '—'} />
            <Fact label="Clinic" value={branchName || '—'} />
            <Fact label="Visit" value={visit.type || '—'} />
            <Fact label="Date" value={visit.date || '—'} />
            <Fact label="Time" value={clock(visit.startTime)} />
            <Fact label="Chair" value={chairName || '—'} />
            <Fact label="Status" value={visit.status || '—'} />
            <Fact label="Appointment" value={visit.appointmentNumber || '—'} />
          </div>
          <form
            id="check-in-form"
            className="space-y-2 px-4 pb-4"
            onSubmit={event => {
              event.preventDefault();
              setSaving(true);
              setError(null);
              onConfirm(chiefComplaint.trim(), notes.trim())
                .catch(err => {
                  setError(err instanceof Error ? getErrorMessage(err) : 'Check-in was not saved.');
                  setSaving(false);
                });
            }}
          >
            <label className="block text-[11px] font-semibold text-slate-500">
              Chief Complaint
              <textarea value={chiefComplaint} onChange={event => setChiefComplaint(event.target.value)} rows={3} placeholder="Why the patient is here" className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[#05825D]" />
            </label>
            <label className="block text-[11px] font-semibold text-slate-500">
              Check-In Notes
              <textarea value={notes} onChange={event => setNotes(event.target.value)} rows={3} placeholder="Arrival notes for the front desk" className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[#05825D]" />
            </label>
          </form>
        </div>
      </div>
    </div>
  );
}
