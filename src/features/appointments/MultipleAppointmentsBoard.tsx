import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import { Appointment } from '../../types/dental';
import { api, BoardBlock } from '../../services/api';
import type { MakeSave } from './AppointmentMakeBlock';
import { getErrorMessage } from '../../lib/errors';

export type MultipleDraft = Omit<MakeSave, 'startTime'> & { dentistId: string };

type PickSlot = { id: number; date: string; startTime: string };

const openSlot = 'border border-[#b8ebb0] bg-gradient-to-b from-[#fbfff6] via-[#e7fcd8] to-[#c4f0b8] text-[#053824]';
const selectedSlot = 'border border-[#c026d3] bg-gradient-to-b from-[#fd9afc] to-[#f970f6] text-slate-900';
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function parseIso(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}
function toIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function addDays(value: string, days: number) {
  const date = parseIso(value);
  date.setDate(date.getDate() + days);
  return toIso(date);
}
function addMonths(value: string, months: number) {
  const date = parseIso(value);
  date.setMonth(date.getMonth() + months);
  return toIso(date);
}
function minutes(value: string) {
  const [hour, minute] = (value || '00:00').split(':').map(Number);
  return (hour || 0) * 60 + (minute || 0);
}
function fromMinutes(total: number) {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function clock(value: string) {
  const total = minutes(value);
  const suffix = total >= 720 ? 'PM' : 'AM';
  const hour = Math.floor(total / 60) % 12 || 12;
  return `${hour}:${String(total % 60).padStart(2, '0')} ${suffix}`;
}
function displayDate(value: string) {
  const [year, month, day] = value.split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}
function datesBetween(from: string, to: string) {
  const end = to < from ? from : to;
  const list: string[] = [];
  let cursor = from;
  while (cursor <= end && list.length < 62) {
    list.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return list;
}
function ahead(date: string, time: string) {
  const today = todayIso();
  if (date > today) return true;
  if (date < today) return false;
  const now = new Date();
  return minutes(time) > now.getHours() * 60 + now.getMinutes();
}

export const MultipleAppointmentsBoard: React.FC<{
  draft: MultipleDraft;
  dentistName: string;
  patientName: string;
  branchId: string;
  appointments: Appointment[];
  workingDays: { workingDay: number; isOpen: boolean; openTime: string; closeTime: string }[];
  shifts: { workDay: number; startTime: string; endTime: string; status?: string }[];
  slotMinutes: number;
  patientsPerSlot: number;
  onLeave?: boolean;
  onClose: () => void;
  onBooked: () => Promise<void>;
}> = (props) => {
  const step = Math.min(60, Math.max(5, props.slotMinutes || 15));
  const duration = props.draft.durationMinutes || step;
  const steps = Math.max(1, Math.round(duration / step));
  const [fromDate, setFromDate] = useState(props.draft.date || todayIso());
  const [toDate, setToDate] = useState(() => addMonths(props.draft.date || todayIso(), 1));
  const [picks, setPicks] = useState<PickSlot[]>([]);
  const [blocks, setBlocks] = useState<BoardBlock[]>([]);
  const [cursorMonth, setCursorMonth] = useState(() => parseIso(props.draft.date || todayIso()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dates = useMemo(() => datesBetween(fromDate, toDate), [fromDate, toDate]);

  useEffect(() => {
    let cancel = false;
    api.getBoardBlocks(props.branchId, dates[0], dates[dates.length - 1] || dates[0], props.draft.dentistId)
      .then(rows => { if (!cancel) setBlocks(rows); })
      .catch(() => { if (!cancel) setBlocks([]); });
    return () => { cancel = true; };
  }, [props.branchId, props.draft.dentistId, dates]);

  const times = useMemo(() => {
    let start = 24 * 60;
    let end = 0;
    props.workingDays.forEach(day => {
      if (!day.isOpen) return;
      start = Math.min(start, minutes(day.openTime || '08:00'));
      end = Math.max(end, minutes(day.closeTime || '20:00'));
    });
    if (end <= start) {
      start = 8 * 60;
      end = 20 * 60;
    }
    const list: string[] = [];
    for (let cursor = start; cursor + step <= end; cursor += step) list.push(fromMinutes(cursor));
    return list;
  }, [props.workingDays, step]);

  const dayWindow = (date: string) => {
    const weekday = parseIso(date).getDay();
    const clinic = props.workingDays.find(day => day.workingDay === weekday);
    const open = clinic ? clinic.isOpen : true;
    const shifts = props.shifts.filter(shift => shift.workDay === weekday && shift.status !== 'Inactive');
    return {
      open: open && !props.onLeave,
      start: minutes(clinic?.openTime || '08:00'),
      end: minutes(clinic?.closeTime || '20:00'),
      shifts,
    };
  };

  const onDuty = (date: string, time: string) => {
    const window = dayWindow(date);
    if (!window.open) return false;
    const at = minutes(time);
    if (at < window.start || at + step > window.end) return false;
    if (window.shifts.length === 0) return true;
    return window.shifts.some(shift => at >= minutes(shift.startTime) && at + step <= minutes(shift.endTime));
  };

  const sameDentist = (date: string) => props.appointments.filter(item => item.date === date && item.dentistId === props.draft.dentistId && item.status !== 'Cancelled');
  const visitsAt = (date: string, start: number, length: number) => sameDentist(date).filter(item => {
    const visitStart = minutes(item.startTime);
    return visitStart >= start && visitStart < start + length;
  });
  const coveredAt = (date: string, start: number, length: number) => sameDentist(date).some(item => {
    const visitStart = minutes(item.startTime);
    return visitStart >= start && visitStart < start + length;
  });

  const blockedAt = (date: string, start: number, length: number) => blocks.some(block => {
    if (block.date !== date || block.dentistId !== props.draft.dentistId) return false;
    return start < minutes(block.endTime) && minutes(block.startTime) < start + length;
  });

  const selectedAt = (date: string, start: number) => picks.some(slot => slot.date === date && start >= minutes(slot.startTime) && start < minutes(slot.startTime) + duration);

  const addSlot = (date: string, time: string) => {
    const start = minutes(time);
    if (picks.some(slot => slot.date === date && slot.startTime === time)) {
      setError('This time slot is already selected');
      return;
    }
    if (!ahead(date, time)) {
      setError('Selected time slot is expired');
      return;
    }
    const span = steps * step;
    if (!onDuty(date, time) || !Array.from({ length: steps }, (_, index) => onDuty(date, fromMinutes(start + index * step))).every(Boolean)) {
      setError('Selected time slot not available for new appointment');
      return;
    }
    for (let index = 0; index < steps; index += 1) {
      const piece = start + index * step;
      const taken = visitsAt(date, piece, step);
      if (coveredAt(date, piece, step) && taken.length === 0) {
        setError('That dentist already has a patient in this time.');
        return;
      }
      const pending = picks.filter(slot => slot.date === date && piece < minutes(slot.startTime) + duration && minutes(slot.startTime) < piece + step);
      const samePatient = taken.some(item => item.patientId === props.draft.patientId)
        || props.appointments.some(item => item.patientId === props.draft.patientId && item.status !== 'Cancelled' && item.date === date && piece < minutes(item.endTime) && minutes(item.startTime) < piece + step);
      if (pending.length > 0) {
        setError('That time overlaps a selected appointment.');
        return;
      }
      if (blockedAt(date, piece, step) || samePatient || taken.length >= props.patientsPerSlot) {
        setError(samePatient ? 'This time slot already booked by this patient' : 'Selected time slot not available for new appointment');
        return;
      }
    }
    setPicks(current => [...current, { id: Date.now() + current.length, date, startTime: time }]);
    setError(null);
  };

  const save = async () => {
    if (picks.length === 0) {
      setError('Please select at least one slot');
      return;
    }
    setSaving(true);
    setError(null);
    const ordered = [...picks].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
    try {
      for (const slot of ordered) {
        const created = await api.bookBoardAppointment({
          branchId: props.branchId,
          dentistId: props.draft.dentistId,
          patientId: props.draft.patientId,
          chairId: props.draft.chairId,
          date: slot.date,
          startTime: slot.startTime,
          durationMinutes: duration,
          visitType: props.draft.visitType,
          priority: props.draft.priority,
          notes: props.draft.notes,
        });
        if (props.draft.status === 'Confirmed') await api.setBoardAppointmentStatus(created.id, 'Confirmed');
        if (props.draft.remind) await api.remindBoardAppointment(created.id);
        setPicks(current => current.filter(item => item.id !== slot.id));
      }
      await props.onBooked();
      props.onClose();
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'Those appointments were not saved.');
      await props.onBooked().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (picks.length > 0 && !window.confirm('Discard the selected appointments?')) return;
    props.onClose();
  };
  const jump = (next: string) => {
    setToDate(next);
    setFromDate(current => (current > next ? next : current));
    setCursorMonth(parseIso(next));
  };
  const monthStart = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth(), 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(1 - monthStart.getDay());
  const monthDays = Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index));

  return (
    <div className="absolute inset-0 z-[70] flex flex-col bg-[#d7eef8]" onMouseDown={event => event.stopPropagation()}>
      <div className="relative flex h-9 shrink-0 items-center gap-2 border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white">
        <h3 className="text-sm font-bold">Make Multiple Appointments</h3>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" title="Reset" disabled={picks.length === 0} onClick={() => { setPicks([]); setError(null); }} className="grid h-7 w-7 place-items-center rounded-md bg-white text-[#05825D] disabled:opacity-40"><RotateCcw className="h-3.5 w-3.5" /></button>
          <button type="button" title="Save" disabled={picks.length === 0 || saving} onClick={() => void save()} className="grid h-7 w-7 place-items-center rounded-md bg-white text-[#05825D] disabled:opacity-40"><Save className="h-4 w-4" /></button>
          <button type="button" title="Close" onClick={close} className="grid h-7 w-7 place-items-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-1 bg-[#03553c] px-3 py-1.5 text-[12px] text-white">
        <span>Patient: {props.patientName}</span>
        <span>Visit: {props.draft.visitType}</span>
        <span>Status: {props.draft.status === 'Scheduled' ? 'Pending' : 'Confirmed'}</span>
        <span>Duration: {duration} min</span>
        <span>Dentist: {props.dentistName}</span>
      </div>
      {error && <p className="shrink-0 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">{error}</p>}
      <div className="flex min-h-0 flex-1 gap-2 p-2">
        <div className="min-w-0 flex-1 overflow-auto rounded border border-slate-400 bg-white">
          <div className="flex min-w-max">
            <div className="sticky left-0 z-10 w-[88px] shrink-0 border-r border-[#3dae78] bg-gradient-to-b from-[#d4f5e4] to-[#49b583] text-[#053824]">
              <div className="sticky top-0 flex h-12 items-end border-b border-[#3dae78] bg-gradient-to-b from-[#b7ebcf] to-[#2f9a68] px-2 pb-1 text-[11px] font-bold">Time</div>
              {times.map(time => <div key={time} className="flex h-8 items-center border-b border-white/40 px-2 text-[11px] font-bold">{clock(time)}</div>)}
            </div>
            {dates.map(date => (
              <div key={date} className="w-[112px] shrink-0 border-r border-slate-200">
                <div className="sticky top-0 z-[1] flex h-12 flex-col justify-center border-b border-[#3dae78] bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#49b583] px-1 text-center text-[#053824]">
                  <span className="text-[11px] font-bold">{parseIso(date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  <span className="text-[10px] font-semibold">{displayDate(date)}</span>
                </div>
                {times.map(time => {
                  const start = minutes(time);
                  if (!onDuty(date, time)) {
                    return <div key={time} className="h-8 border-b border-white bg-[repeating-linear-gradient(45deg,#e2e8f0,#e2e8f0_4px,#f8fafc_4px,#f8fafc_8px)]" />;
                  }
                  if (blockedAt(date, start, step)) {
                    return <div key={time} className="flex h-8 items-center border-b border-white bg-[#d9e2e8] px-1 text-[10px] text-slate-600">Blocked</div>;
                  }
                  const taken = visitsAt(date, start, step);
                  const selected = selectedAt(date, start);
                  if (taken.length > 0) {
                    return (
                      <button key={time} type="button" onClick={() => addSlot(date, time)} className={`h-8 w-full truncate border-b border-white px-1 text-left text-[10px] font-semibold ${selected ? selectedSlot : 'bg-[#FF92CC] text-slate-900'}`}>
                        {taken[0].patientName}
                      </button>
                    );
                  }
                  return (
                    <button key={time} type="button" onClick={() => addSlot(date, time)} className={`h-8 w-full border-b border-white px-1 text-left text-[10px] font-semibold ${selected ? selectedSlot : openSlot}`}>
                      {clock(time)}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <aside className="flex w-[300px] shrink-0 flex-col gap-2">
          <div className="min-h-0 flex-1 overflow-auto rounded border border-slate-400 bg-white">
            <p className="bg-gradient-to-b from-[#3dae78] to-[#03553c] px-2 py-1.5 text-[12px] font-bold text-white">Appointments</p>
            <table className="w-full text-[11px]">
              <thead className="bg-[#edf7f2] text-left text-[#03553c]">
                <tr><th className="w-14 px-2 py-1" /><th className="px-2 py-1">Date</th><th className="px-2 py-1">Start</th></tr>
              </thead>
              <tbody>
                {picks.map(slot => (
                  <tr key={slot.id} className="border-t border-slate-100">
                    <td className="px-2 py-1"><button type="button" onClick={() => setPicks(current => current.filter(item => item.id !== slot.id))} className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Delete</button></td>
                    <td className="px-2 py-1">{displayDate(slot.date)}</td>
                    <td className="px-2 py-1">{clock(slot.startTime)}</td>
                  </tr>
                ))}
                {picks.length === 0 && <tr><td colSpan={3} className="px-2 py-4 text-slate-500">Click an open time. Each column is a day.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="rounded bg-[#03553c] p-2 text-white">
            <div className="mb-1 flex items-center gap-1 text-[11px]">
              <span className="w-12">Week</span>
              {[1, 2, 3, 4, 5, 6].map(amount => <button key={`w${amount}`} type="button" onClick={() => jump(addDays(todayIso(), amount * 7))} className="h-6 min-w-6 rounded border border-[#024832] bg-gradient-to-b from-[#d9f6e8] to-[#49b583] font-bold text-[#053824]">{amount}</button>)}
            </div>
            <div className="flex items-center gap-1 text-[11px]">
              <span className="w-12">Month</span>
              {[1, 2, 3, 4, 5, 6].map(amount => <button key={`m${amount}`} type="button" onClick={() => jump(addMonths(todayIso(), amount))} className="h-6 min-w-6 rounded border border-[#024832] bg-gradient-to-b from-[#d9f6e8] to-[#49b583] font-bold text-[#053824]">{amount}</button>)}
            </div>
          </div>
          <div className="rounded border border-slate-300 bg-white p-2">
            <div className="mb-1 flex items-center justify-between text-[12px] font-semibold text-slate-700">
              <button type="button" onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1))} className="px-1">‹</button>
              <span>{cursorMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              <button type="button" onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1))} className="px-1">›</button>
            </div>
            <div className="grid grid-cols-7 text-center text-[10px] text-slate-400">{WEEKDAYS.map(label => <span key={label}>{label}</span>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-0.5">
              {monthDays.map(date => {
                const iso = toIso(date);
                const inMonth = date.getMonth() === cursorMonth.getMonth();
                return (
                  <button key={iso + date.getMonth()} type="button" onClick={() => { setFromDate(iso); setToDate(current => (current < iso ? addMonths(iso, 1) : current)); setCursorMonth(new Date(date.getFullYear(), date.getMonth(), 1)); }} className={`h-6 rounded-sm text-[11px] font-semibold ${iso === fromDate ? 'bg-[#05825D] text-white' : inMonth ? 'text-slate-800 hover:bg-[#edf7f2]' : 'text-slate-300'}`}>
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
