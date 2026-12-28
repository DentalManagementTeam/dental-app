import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pencil, RotateCcw, Save, TriangleAlert, X } from 'lucide-react';
import { Appointment, DentalChair, Patient } from '../../types/dental';
import { PatientLookup } from './PatientLookup';
import { BoardBlock, BoardVisitType } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

type OpenList = 'patient' | 'visit' | 'status' | 'duration' | 'schedule' | 'reason' | 'end' | 'chair' | 'priority' | null;
type ScheduleKind = 'Once' | 'Daily' | 'Weekly' | 'Biweekly' | 'Monthly';

const input = 'mt-0.5 h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900 focus:bg-white focus:outline-none';
const locked = 'mt-0.5 h-8 w-full cursor-not-allowed rounded-md border border-slate-300 bg-slate-50 px-2 text-xs text-slate-600';
const label = 'text-xs font-semibold text-slate-700';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const tool = 'inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#22c55e] text-white shadow-[0_1px_3px_rgba(21,128,61,0.4)] hover:bg-[#16a34a] disabled:cursor-not-allowed disabled:bg-white disabled:text-[#8aa898] disabled:shadow-none';
const FALLBACK_REASONS = ['Meeting', 'Lunch', 'Vacation', 'Training', 'Personal', 'Procedure'];
const SCHEDULES: ScheduleKind[] = ['Once', 'Daily', 'Weekly', 'Biweekly', 'Monthly'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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
function overlaps(start: number, end: number, otherStart: number, otherEnd: number) {
  return start < otherEnd && otherStart < end;
}

function Unsaved({ onSave, onDiscard, onStay }: { onSave: () => void; onDiscard: () => void; onStay: () => void }) {
  return (
    <div className="w-[480px] overflow-hidden rounded-sm border border-slate-300 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.35)]" onMouseDown={event => event.stopPropagation()}>
      <div className="flex h-10 items-center border-b border-slate-200 px-3">
        <span className="flex-1 text-sm font-semibold text-slate-900">Confirmation</span>
        <button type="button" aria-label="Close" onClick={onStay} className="inline-flex h-6 w-6 items-center justify-center text-rose-600 hover:bg-rose-50"><X size={16} /></button>
      </div>
      <div className="px-4 py-4">
        <p className="flex items-start gap-2 text-sm text-slate-900">
          <TriangleAlert className="mt-0.5 shrink-0 text-amber-500" size={18} />
          <span>WARNING: You have unsaved changes. do you want to save these changes?</span>
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" onClick={onDiscard} className="inline-flex h-8 min-w-[76px] items-center justify-center gap-1 bg-[#e11d2e] px-3 text-sm font-semibold text-white hover:bg-[#c81e2e]"><X size={16} /> No</button>
          <button type="button" onClick={onSave} className="inline-flex h-8 min-w-[76px] items-center justify-center gap-1 bg-[#22a34a] px-3 text-sm font-semibold text-white hover:bg-[#1b8a3e]"><Check size={16} /> Yes</button>
        </div>
      </div>
    </div>
  );
}

function Sheet({
  title,
  dirty,
  editing,
  canSave,
  saving,
  onReset,
  onEdit,
  onClose,
  onSave,
  sideTitle,
  sideWidth = 'w-[260px]',
  side,
  children,
}: {
  title: string;
  dirty: boolean;
  editing: boolean;
  canSave: boolean;
  saving?: boolean;
  onReset: () => void;
  onEdit: () => void;
  onClose: () => void;
  onSave: () => void;
  sideTitle?: string;
  sideWidth?: string;
  side?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [ask, setAsk] = useState(false);
  const close = () => {
    if (dirty) { setAsk(true); return; }
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={close}>
      <div className="flex h-full w-max max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)]" onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">{title}</span>
          <button type="button" title="Reset" aria-label="Reset" disabled={!dirty} onClick={onReset} className={tool}><RotateCcw size={14} /></button>
          <button type="button" title="Edit" aria-label="Edit" disabled={editing} onClick={onEdit} className={tool}><Pencil size={14} /></button>
          <button type="button" title="Save" disabled={!dirty || !canSave || saving} onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824] disabled:cursor-not-allowed disabled:opacity-60"><Save size={14} /> Save</button>
          <button type="button" title="Close" onClick={close} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="min-h-0 w-[600px] shrink-0 overflow-y-auto p-3">{children}</div>
          {side && <div className={`flex ${sideWidth} shrink-0 flex-col self-start border-l border-slate-200 bg-white pt-1`} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}><div className={titleBar}>{sideTitle}</div>{side}</div>}
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
      {ask && <div className="flex flex-1 items-start justify-start pl-4 pt-4"><Unsaved onStay={() => setAsk(false)} onDiscard={onClose} onSave={() => { setAsk(false); onSave(); }} /></div>}
    </div>
  );
}

function Rows({ children }: { children: React.ReactNode }) {
  return <div className="max-h-72 overflow-y-auto bg-white py-0.5">{children}</div>;
}

function Row({ active, index, onClick, children }: { active: boolean; index: number; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824] ${active ? 'bg-[#d4f5e4] font-semibold shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 === 1 ? 'bg-[#edf7f2] hover:bg-[#d4f5e4]' : 'bg-[#f7fff9] hover:bg-[#d4f5e4]'}`}>{children}</button>;
}

export type MakeSave = {
  patientId: string;
  chairId: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  visitType: string;
  priority: string;
  notes: string;
  status: 'Scheduled' | 'Confirmed';
  remind: boolean;
};

export const MakeAppointmentPanel: React.FC<{
  date: string;
  time: string;
  dentistId: string;
  dentistName: string;
  patients: Patient[];
  chairs: DentalChair[];
  visitTypes: BoardVisitType[];
  appointments: Appointment[];
  blocks: BoardBlock[];
  shifts: { workDay: number; startTime: string; endTime: string }[];
  workingDays: { workingDay: number; isOpen: boolean; openTime: string; closeTime: string }[];
  slotMinutes: number;
  patientsPerSlot: number;
  allowOverbooking: boolean;
  onLeave?: boolean;
  coveringName?: string;
  initialChairId?: string;
  initialPatientId?: string;
  existing?: Appointment;
  readOnly?: boolean;
  purpose?: 'view' | 'edit' | 'reschedule';
  onClose: () => void;
  onSave: (payload: MakeSave) => Promise<void>;
  onMultiple: (draft: Omit<MakeSave, 'startTime'>) => void;
}> = (props) => {
  const step = Math.min(60, Math.max(5, props.slotMinutes || 15));
  const [patientId, setPatientId] = useState(props.initialPatientId || props.existing?.patientId || '');
  const [picked, setPicked] = useState<Patient | null>(null);
  const [patientQuery, setPatientQuery] = useState('');
  const [visitType, setVisitType] = useState(props.existing?.type || props.visitTypes[0]?.name || '');
  const [visitQuery, setVisitQuery] = useState('');
  const [status, setStatus] = useState<'Scheduled' | 'Confirmed'>(props.existing?.status === 'Confirmed' ? 'Confirmed' : 'Scheduled');
  const [duration, setDuration] = useState(props.existing?.durationMinutes || step);
  const [schedule, setSchedule] = useState<'Once' | 'Multiple'>('Once');
  const [aptDate, setAptDate] = useState(props.existing?.date || props.date);
  const [selected, setSelected] = useState(props.existing?.startTime || props.time);
  const [chairId, setChairId] = useState(props.existing?.chairId || props.initialChairId || props.chairs[0]?.id || '');
  const [priority, setPriority] = useState(props.existing?.priority || 'Routine');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState(props.existing?.notes || '');
  const [remind, setRemind] = useState(true);
  const [override, setOverride] = useState(false);
  const [openList, setOpenList] = useState<OpenList>(props.readOnly || props.existing ? null : 'patient');
  const [editing, setEditing] = useState(!props.readOnly);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const patientRef = useRef<HTMLInputElement>(null);
  const visitRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!props.readOnly && !props.existing) patientRef.current?.focus();
  }, [props.existing, props.readOnly]);
  const patient = (picked && picked.id === patientId ? picked : null) || props.patients.find(item => item.id === patientId);
  const visitChoices = props.visitTypes.filter(item => !visitQuery.trim() || `${item.code} ${item.name}`.toLowerCase().includes(visitQuery.trim().toLowerCase()));
  const durations = [1, 2, 3, 4].map(count => count * step);
  const day = parseIso(aptDate).getDay();
  const working = props.workingDays.find(item => item.workingDay === day);
  const windowStart = minutes(working?.openTime || '08:00');
  const windowEnd = minutes(working?.closeTime || '20:00');
  const shiftWindows = props.shifts.filter(item => item.workDay === day);
  const hasShifts = props.shifts.length > 0;
  const onDuty = !props.onLeave && working?.isOpen !== false && (!hasShifts || shiftWindows.length > 0);
  const dutyReason = props.onLeave ? 'This dentist is on leave.' : working?.isOpen === false ? 'The clinic is closed that day.' : 'This dentist has no shift that day.';

  const slots = useMemo(() => {
    if (!onDuty) return [] as { start: string; end: string; full: boolean }[];
    const visits = props.appointments.filter(item => item.date === aptDate && item.dentistId === props.dentistId && item.id !== props.existing?.id && item.status !== 'Cancelled');
    const dayBlocks = props.blocks.filter(item => item.date === aptDate && item.dentistId === props.dentistId && item.id !== props.existing?.id);
    const rows: { start: string; end: string; full: boolean }[] = [];
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    for (let cursor = windowStart; cursor + duration <= windowEnd; cursor += step) {
      const end = cursor + duration;
      const insideShift = !hasShifts || shiftWindows.some(item => cursor >= minutes(item.startTime) && end <= minutes(item.endTime));
      if (!insideShift) continue;
      if (!props.existing && (aptDate < todayIso() || (aptDate === todayIso() && cursor <= nowMinutes))) continue;
      if (dayBlocks.some(item => overlaps(cursor, end, minutes(item.startTime), minutes(item.endTime)))) continue;
      const count = visits.filter(item => minutes(item.startTime) === cursor).length;
      const full = count >= Math.max(1, props.patientsPerSlot);
      if (full && !props.allowOverbooking) continue;
      rows.push({ start: fromMinutes(cursor), end: fromMinutes(end), full });
    }
    return rows;
  }, [aptDate, duration, hasShifts, onDuty, props.allowOverbooking, props.appointments, props.blocks, props.dentistId, props.existing, props.patientsPerSlot, shiftWindows, step, windowEnd, windowStart]);

  const chosen = slots.find(item => item.start === selected);
  const expired = !props.existing && (aptDate < todayIso() || (aptDate === todayIso() && minutes(selected) <= new Date().getHours() * 60 + new Date().getMinutes()));
  const canSave = editing && onDuty && Boolean(patientId) && Boolean(visitType) && Boolean(chairId) && Boolean(chosen) && !expired && !(chosen?.full && !(props.allowOverbooking && override));
  const baseVisit = props.existing?.type || props.visitTypes[0]?.name || '';
  const baseDuration = props.existing?.durationMinutes || step;
  const baseStatus = props.existing?.status === 'Confirmed' ? 'Confirmed' : 'Scheduled';
  const baseChair = props.existing?.chairId || props.initialChairId || props.chairs[0]?.id || '';
  const dirty = patientId !== (props.initialPatientId || props.existing?.patientId || '') || reason.trim() !== '' || notes !== (props.existing?.notes || '') || aptDate !== (props.existing?.date || props.date) || selected !== (props.existing?.startTime || props.time) || visitType !== baseVisit || duration !== baseDuration || status !== baseStatus || chairId !== baseChair || priority !== (props.existing?.priority || 'Routine') || schedule !== 'Once';
  const title = props.purpose === 'view' ? 'View Appointment' : props.purpose === 'edit' ? 'Edit Appointment' : props.purpose === 'reschedule' ? 'Reschedule' : 'Make Appointment';
  const chairName = props.chairs.find(item => item.id === chairId)?.name || '';
  const sideTitle = openList === 'patient' ? 'Patient' : openList === 'visit' ? 'Visit type' : openList === 'status' ? 'Status' : openList === 'duration' ? 'Duration' : openList === 'schedule' ? 'Schedule Type' : openList === 'chair' ? 'Chair' : openList === 'priority' ? 'Priority' : undefined;

  const save = async () => {
    if (!canSave) return;
    if (!reason.trim() && !notes.trim()) {
      setError('Enter the reason for the visit.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await props.onSave({
        patientId,
        chairId,
        date: aptDate,
        startTime: selected,
        durationMinutes: duration,
        visitType,
        priority,
        notes: [reason.trim(), notes.trim()].filter(Boolean).join('\n'),
        status,
        remind: !props.existing && remind,
      });
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'That appointment was not saved.');
      setSaving(false);
    }
  };

  const refresh = () => {
    setPicked(null);
    setPatientId(props.initialPatientId || props.existing?.patientId || '');
    setPatientQuery('');
    setVisitType(baseVisit);
    setVisitQuery('');
    setStatus(baseStatus);
    setDuration(baseDuration);
    setSchedule('Once');
    setReason('');
    setNotes(props.existing?.notes || '');
    setOverride(false);
    setOpenList(props.existing ? null : 'patient');
    setSelected(props.existing?.startTime || props.time);
    setAptDate(props.existing?.date || props.date);
    setChairId(baseChair);
    setPriority(props.existing?.priority || 'Routine');
    setError(null);
    if (!props.existing) window.setTimeout(() => patientRef.current?.focus(), 0);
  };
  const choosePatient = (item: Patient) => {
    setPicked(item);
    setPatientId(item.id);
    setPatientQuery(`${item.lastName}, ${item.firstName}`);
    setVisitQuery('');
    setOpenList('visit');
    window.setTimeout(() => visitRef.current?.focus(), 0);
  };

  const openPicker = (list: OpenList) => { if (editing) setOpenList(list); };
  return (
    <Sheet title={title} dirty={dirty} editing={editing} canSave={canSave} saving={saving} onReset={refresh} onEdit={() => setEditing(true)} onClose={props.onClose} onSave={() => void save()} sideTitle={sideTitle} sideWidth={openList === 'patient' ? 'w-[520px]' : 'w-[260px]'} side={openList === 'patient' ? (
        <PatientLookup keyword={patientQuery} selectedId={patientId} onSelect={choosePatient} />
      ) : openList ? (
      <Rows>
        {openList === 'visit' && visitChoices.map((item, index) => (
          <Row key={item.id} index={index} active={item.name === visitType} onClick={() => { setVisitType(item.name); setOpenList(null); }}>{item.code} — {item.name}</Row>
        ))}
        {openList === 'status' && (['Scheduled', 'Confirmed'] as const).map((item, index) => (
          <Row key={item} index={index} active={item === status} onClick={() => { setStatus(item); setOpenList(null); }}>{item === 'Scheduled' ? 'Pending' : 'Confirmed'}</Row>
        ))}
        {openList === 'duration' && durations.map((item, index) => (
          <Row key={item} index={index} active={item === duration} onClick={() => { setDuration(item); setOpenList('schedule'); }}>{item}</Row>
        ))}
        {openList === 'chair' && props.chairs.map((item, index) => (
          <Row key={item.id} index={index} active={item.id === chairId} onClick={() => { setChairId(item.id); setOpenList(null); }}>{item.name}</Row>
        ))}
        {openList === 'priority' && (['Routine', 'Urgent', 'Emergency'] as const).map((item, index) => (
          <Row key={item} index={index} active={item === priority} onClick={() => { setPriority(item); setOpenList(null); }}>{item}</Row>
        ))}
        {openList === 'schedule' && (['Once', 'Multiple'] as const).map((item, index) => (
          <Row key={item} index={index} active={item === schedule} onClick={() => {
            if (item === 'Multiple') {
              if (!patientId) { setError('Choose the patient before booking several dates.'); setOpenList('patient'); return; }
              if (!chairId) { setError('Choose a chair before booking several dates.'); return; }
              if (!visitType) { setError('Choose a visit type before booking several dates.'); setOpenList('visit'); return; }
              props.onMultiple({
                patientId,
                chairId,
                date: aptDate,
                visitType,
                durationMinutes: duration,
                priority,
                notes: [reason.trim(), notes.trim()].filter(Boolean).join('\n'),
                status,
                remind,
              });
              return;
            }
            setSchedule('Once');
            setOpenList(null);
          }}>{item}</Row>
        ))}
      </Rows>
    ) : undefined}>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <fieldset disabled={!editing} className="grid grid-cols-2 gap-2 border-0 p-0">
          {error && <p className="col-span-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</p>}
          <label className="col-span-2 block"><span className={label}>Patient <span className="text-rose-600">*</span></span>
            <input ref={patientRef} data-lookup="" value={openList === 'patient' ? patientQuery : patient ? `${patient.lastName}, ${patient.firstName}` : ''} onFocus={() => { setOpenList('patient'); setPatientQuery(patient ? `${patient.lastName}, ${patient.firstName}` : ''); }} onChange={event => { setPatientQuery(event.target.value); setPatientId(''); setOpenList('patient'); }} placeholder="Last name, first name, account or phone" className={input} />
          </label>
          <label className="col-span-2 block"><span className={label}>Visit type <span className="text-rose-600">*</span></span>
            <input ref={visitRef} data-lookup="" value={openList === 'visit' ? visitQuery : visitType} onFocus={() => { setOpenList('visit'); setVisitQuery(''); }} onChange={event => { setVisitQuery(event.target.value); setOpenList('visit'); }} className={input} />
          </label>
          <label className="block"><span className={label}>Dentist</span>
            <input disabled value={props.dentistName} className={locked} />
            {props.coveringName && <p className="mt-1 text-[11px] text-slate-500">Covering today: {props.coveringName}</p>}
          </label>
          <label className="block"><span className={label}>Chair <span className="text-rose-600">*</span></span>
            <input readOnly value={chairName} onFocus={() => openPicker('chair')} onMouseDown={() => openPicker('chair')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} />
          </label>
          <label className="block"><span className={label}>Date</span><input type="date" min={props.existing ? undefined : todayIso()} value={aptDate} onChange={event => setAptDate(event.target.value)} className={input} /></label>
          <label className="block"><span className={label}>Status</span><input readOnly value={status === 'Scheduled' ? 'Pending' : 'Confirmed'} onFocus={() => openPicker('status')} onMouseDown={() => openPicker('status')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} /></label>
          <label className="block"><span className={label}>Duration</span><input readOnly value={String(duration)} onFocus={() => openPicker('duration')} onMouseDown={() => openPicker('duration')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} /></label>
          {!props.existing && <label className="block"><span className={label}>Schedule Type</span><input readOnly value={schedule} onFocus={() => openPicker('schedule')} onMouseDown={() => openPicker('schedule')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} /></label>}
          <label className="col-span-2 block"><span className={label}>Priority</span>
            <input readOnly value={priority} onFocus={() => openPicker('priority')} onMouseDown={() => openPicker('priority')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} />
          </label>
          {!onDuty && <p className="col-span-2 rounded border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900"><span className="font-bold">Dentist off duty on this date.</span> {dutyReason}</p>}
          {onDuty && (
            <div className="col-span-2">
              <div className="mb-1 flex justify-between"><span className={label}>Time · {duration} min</span><span className="text-[11px] text-slate-400">{slots.length} open</span></div>
              {slots.length === 0 ? <p className="rounded border border-dashed border-slate-300 p-3 text-xs text-slate-500">No open times remain. Earlier times, full slots, and blocked times are hidden.</p> : (
                <div className="grid grid-cols-4 gap-2 border border-slate-300 p-2">
                  {slots.map(slot => (
                    <button key={slot.start} type="button" onClick={() => { setSelected(slot.start); setOverride(false); }} className={`border px-1 py-1.5 text-center text-[10px] font-bold ${selected === slot.start ? 'border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] text-white' : slot.full ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-white text-slate-700'}`}>
                      <span className="block">{clock(slot.start)}</span><span className="block text-[9px]">– {clock(slot.end)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {chosen?.full && (
            <label className="col-span-2 flex items-start gap-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
              <input type="checkbox" checked={override} onChange={event => setOverride(event.target.checked)} />
              This slot already has {props.patientsPerSlot} patients. Authorize overbooking.
            </label>
          )}
          <label className="col-span-2 block"><span className={label}>Reason</span><input value={reason} onFocus={() => setOpenList(null)} onChange={event => setReason(event.target.value)} placeholder="Why is the patient coming in?" className={input} /></label>
          <label className="col-span-2 block"><span className={label}>Notes</span><textarea value={notes} onFocus={() => setOpenList(null)} onChange={event => setNotes(event.target.value)} rows={3} className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs" /></label>
          {!props.existing && <label className="col-span-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={remind} onChange={event => setRemind(event.target.checked)} className="accent-[#05825D]" /> In-app reminder</label>}
        </fieldset>
      </form>
    </Sheet>
  );
};

export type BlockSaveRow = { date: string; startTime: string; durationMinutes: number; reason: string; note?: string };

export const BlockSchedulePanel: React.FC<{
  date: string;
  time: string;
  dentistName: string;
  slotMinutes: number;
  closeTime: string;
  reasons: { name: string; category: string }[];
  existing?: BoardBlock;
  readOnly?: boolean;
  onClose: () => void;
  onSave: (rows: BlockSaveRow[]) => Promise<void>;
}> = ({ date, time, dentistName, slotMinutes, closeTime, reasons, existing, readOnly, onClose, onSave }) => {
  const step = Math.min(60, Math.max(5, slotMinutes || 15));
  const start = minutes(existing?.startTime || time);
  const initialEnd = existing ? minutes(existing.endTime) : start + step;
  const catalog = [...reasons.filter(item => item.category === 'Block').map(item => item.name), ...FALLBACK_REASONS].filter((item, index, list) => list.indexOf(item) === index);
  const [reason, setReason] = useState(existing?.reason || '');
  const [reasonQuery, setReasonQuery] = useState('');
  const [end, setEnd] = useState(initialEnd);
  const [note, setNote] = useState(existing?.note || '');
  const [schedule, setSchedule] = useState<ScheduleKind>('Once');
  const [endDate, setEndDate] = useState(date);
  const [dailyMode, setDailyMode] = useState<'every' | 'work'>('every');
  const [weekdays, setWeekdays] = useState<number[]>([parseIso(date).getDay()]);
  const [openList, setOpenList] = useState<OpenList>(readOnly ? null : 'reason');
  const [editing, setEditing] = useState(!readOnly);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choices = catalog.filter(item => item.toLowerCase().includes((openList === 'reason' ? reasonQuery : reason).trim().toLowerCase()));
  const endChoices = useMemo(() => {
    const last = Math.min(minutes(closeTime || '20:00'), start + 480);
    const list: number[] = [];
    for (let minute = start + step; minute <= last; minute += step) list.push(minute);
    return list.length ? list : [start + step];
  }, [closeTime, start, step]);
  const dirty = reason !== (existing?.reason || '') || note !== (existing?.note || '') || end !== initialEnd || schedule !== 'Once' || dailyMode !== 'every' || endDate !== date;

  const datesFor = () => {
    if (schedule === 'Once' || existing) return [date];
    const finish = endDate < date ? date : endDate;
    const cursor = parseIso(date);
    const last = parseIso(finish);
    const startWeek = Math.floor(parseIso(date).getTime() / 604800000);
    const chosen = weekdays.length ? weekdays : [parseIso(date).getDay()];
    const dates: string[] = [];
    while (cursor <= last && dates.length < 90) {
      const weekday = cursor.getDay();
      const week = Math.floor(cursor.getTime() / 604800000);
      const keep = schedule === 'Daily' ? dailyMode === 'every' || (weekday !== 0 && weekday !== 6)
        : schedule === 'Weekly' ? chosen.includes(weekday)
          : schedule === 'Biweekly' ? chosen.includes(weekday) && (week - startWeek) % 2 === 0
            : cursor.getDate() === parseIso(date).getDate();
      if (keep) dates.push(toIso(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return dates;
  };

  const reset = () => {
    setReason(existing?.reason || '');
    setReasonQuery('');
    setEnd(initialEnd);
    setNote(existing?.note || '');
    setSchedule('Once');
    setEndDate(date);
    setDailyMode('every');
    setWeekdays([parseIso(date).getDay()]);
    setOpenList(existing ? null : 'reason');
    setError(null);
  };
  const save = async () => {
    if (!editing) return;
    if (!reason.trim()) { setError('Select a reason.'); setOpenList('reason'); return; }
    if (schedule !== 'Once' && endDate < date) { setError('The end date is before the start date.'); return; }
    const dates = datesFor();
    if (!dates.length) { setError('No dates match that schedule.'); return; }
    setSaving(true);
    setError(null);
    try {
      await onSave(dates.map(day => ({ date: day, startTime: fromMinutes(start), durationMinutes: Math.max(step, end - start), reason: reason.trim(), note: note.trim() || undefined })));
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'That block was not saved.');
      setSaving(false);
    }
  };

  const blockTitle = readOnly && !editing ? 'View Block' : existing ? 'Edit Block' : 'Block Appointment';
  const sideTitle = openList === 'reason' ? 'Reason' : openList === 'end' ? 'End Time' : openList === 'schedule' ? 'Schedule Type' : undefined;
  return (
    <Sheet title={existing ? blockTitle : 'Block Appointment'} dirty={dirty} editing={editing} canSave={editing && dirty && Boolean(reason.trim())} saving={saving} onReset={reset} onEdit={() => setEditing(true)} onClose={onClose} onSave={() => void save()} sideTitle={sideTitle} side={openList ? (
      <Rows>
        {openList === 'reason' && choices.map((item, index) => <Row key={item} index={index} active={item === reason} onClick={() => { setReason(item); setReasonQuery(''); setOpenList('end'); }}>{item}</Row>)}
        {openList === 'reason' && choices.length === 0 && <p className="px-3 py-3 text-xs text-slate-500">No reasons match. The typed reason will be saved.</p>}
        {openList === 'end' && endChoices.map((minute, index) => <Row key={minute} index={index} active={minute === end} onClick={() => { setEnd(minute); setOpenList(existing ? null : 'schedule'); }}>{clock(fromMinutes(minute))}</Row>)}
        {openList === 'schedule' && SCHEDULES.map((item, index) => <Row key={item} index={index} active={item === schedule} onClick={() => { setSchedule(item); setOpenList(null); }}>{item}</Row>)}
      </Rows>
    ) : undefined}>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <fieldset disabled={!editing} className="grid grid-cols-2 gap-2 border-0 p-0">
          {error && <p className="col-span-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</p>}
          <label className="col-span-2 block"><span className={label}>Reason <span className="text-rose-600">*</span></span>
            <input value={openList === 'reason' ? reasonQuery : reason} onFocus={() => { setOpenList('reason'); setReasonQuery(reason); }} onChange={event => { setReasonQuery(event.target.value); setReason(event.target.value); setOpenList('reason'); }} className={input} />
          </label>
          <label className="block"><span className={label}>Start Time</span><input disabled value={clock(fromMinutes(start))} className={locked} /></label>
          <label className="block"><span className={label}>End Time</span><input readOnly value={clock(fromMinutes(end))} onFocus={() => setOpenList('end')} onMouseDown={() => setOpenList('end')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} /></label>
          <p className="col-span-2 text-[11px] text-slate-500">Duration {Math.max(step, end - start)} min · slot length {step} min</p>
          <label className="col-span-2 block"><span className={label}>Note</span><textarea value={note} maxLength={500} rows={4} onFocus={() => setOpenList(null)} onChange={event => setNote(event.target.value)} className="mt-0.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs" /></label>
          {!existing && (
            <label className="col-span-2 block"><span className={label}>Schedule Type</span><input readOnly value={schedule} onFocus={() => setOpenList('schedule')} onMouseDown={() => setOpenList('schedule')} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} className={input} /></label>
          )}
          <label className="block"><span className={label}>{schedule === 'Once' ? 'Date' : 'Date Start'}</span><input disabled value={date} className={locked} /></label>
          {!existing && schedule !== 'Once' && <label className="block"><span className={label}>Date End</span><input type="date" value={endDate} min={date} max={addMonths(date, 6)} onChange={event => setEndDate(event.target.value)} className={input} /></label>}
          {!existing && schedule === 'Daily' && (
            <div className="col-span-2 space-y-1 text-xs">
              <label className="flex items-center gap-2"><input type="radio" checked={dailyMode === 'every'} onChange={() => setDailyMode('every')} /> Every day</label>
              <label className="flex items-center gap-2"><input type="radio" checked={dailyMode === 'work'} onChange={() => setDailyMode('work')} /> Every work day</label>
            </div>
          )}
          {!existing && (schedule === 'Weekly' || schedule === 'Biweekly') && (
            <div className="col-span-2 grid grid-cols-2 gap-1 text-xs">
              {WEEKDAYS.map((name, index) => (
                <label key={name} className="flex items-center gap-2"><input type="checkbox" checked={weekdays.includes(index)} onChange={event => setWeekdays(current => event.target.checked ? [...current, index] : current.filter(item => item !== index))} />{name}</label>
              ))}
            </div>
          )}
          {!existing && schedule === 'Monthly' && <p className="col-span-2 text-[11px] text-slate-500">Repeats on day {parseIso(date).getDate()} of each month through the end date.</p>}
          <label className="col-span-2 block"><span className={label}>Dentist</span><input disabled value={dentistName} className={locked} /></label>
        </fieldset>
      </form>
    </Sheet>
  );
};
