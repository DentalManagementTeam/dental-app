import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Appointment, DentalChair, Patient } from '../../types/dental';
import { api, AppointmentBoardPayload, BoardBlock, BoardReportRow } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

export type SheetId =
  | 'setup' | 'reasons' | 'visit-types' | 'resources' | 'today'
  | 'daily' | 'history' | 'noshow' | 'incident' | 'schedule' | 'tracking'
  | 'rescheduled' | 'patient-future' | 'resource-future' | 'blocks';

export const MENU_GROUPS: { title: string; items: [SheetId, string][] }[] = [
  { title: 'Setup', items: [['resources', 'Resources'], ['reasons', 'Reason'], ['visit-types', 'Visit types'], ['setup', 'Setup'], ['today', 'Today Resource']] },
  { title: 'Reports', items: [
    ['daily', 'Daily Sheet'],
    ['history', 'Appointment History'],
    ['noshow', 'No Show'],
    ['incident', 'Daily Sheet with Appointment Number'],
    ['schedule', 'Daily Schedule Sheet'],
    ['tracking', 'Appointment by tracking'],
    ['rescheduled', 'Re Schedule'],
    ['patient-future', 'Patient Future Appointments'],
    ['resource-future', 'Resource Future Appointments'],
    ['blocks', 'Block History'],
  ] },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function message(err: unknown) {
  return err instanceof Error ? getErrorMessage(err) : 'That change was not saved.';
}

export const ToolsMenu: React.FC<{ onPick: (id: SheetId) => void; onBook: () => void; onBlock: () => void; onMultiple: () => void; onWalkIn: () => void; onClose: () => void }> = ({ onPick, onBook, onBlock, onMultiple, onWalkIn, onClose }) => (
  <div className="absolute right-[324px] top-2 z-40 w-[460px] rounded-lg border border-sky-200 bg-white p-3 text-[12px] shadow-xl">
    <div className="mb-2 flex items-center justify-between">
      <p className="font-bold text-sky-950">Appointment</p>
      <button type="button" onClick={onClose}><X className="h-3.5 w-3.5" /></button>
    </div>
    <div className="flex gap-3">
      {MENU_GROUPS.map(group => (
        <div key={group.title} className="min-w-0 flex-1">
          <p className="mb-1 font-bold text-sky-950">{group.title}</p>
          {group.items.map(([id, label]) => (
            <button key={id} type="button" className="block w-full rounded px-1 py-1 text-left hover:bg-sky-50" onClick={() => onPick(id)}>{label}</button>
          ))}
        </div>
      ))}
    </div>
    <div className="mt-2 flex gap-2">
      <button type="button" className="rounded bg-[#05825D] px-2 py-1 font-semibold text-white" onClick={onBook}>Make appointment</button>
      <button type="button" className="rounded border border-[#05825D] px-2 py-1 font-semibold text-[#053824]" onClick={onBlock}>Block appointment</button>
      <button type="button" className="rounded border border-sky-300 px-2 py-1 font-semibold text-sky-900" onClick={onMultiple}>Multiple appointments</button>
      <button type="button" className="rounded border border-sky-300 px-2 py-1 font-semibold text-sky-900" onClick={onWalkIn}>Walk-in</button>
    </div>
  </div>
);

const Frame: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
    <div className={`flex max-h-full w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} flex-col overflow-hidden rounded-xl bg-white shadow-xl`}>
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-semibold">{title}</h2>
        <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">{children}</div>
    </div>
  </div>
);

export const SetupSheet: React.FC<{ board: AppointmentBoardPayload; onClose: () => void; onSaved: () => Promise<void> }> = ({ board, onClose, onSaved }) => {
  const [openTime, setOpenTime] = useState(board.openTime);
  const [closeTime, setCloseTime] = useState(board.closeTime);
  const [slotMinutes, setSlotMinutes] = useState(board.slotMinutes);
  const [days, setDays] = useState(board.workingDays);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    try {
      await api.saveBoardSettings({ branchId: board.branchId, openTime, closeTime, slotMinutes, cellHeight: board.cellHeight, workingDays: days, colors: board.colors });
      await onSaved();
      onClose();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title="Appointment setup" onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
        <label>Opens<input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={openTime} onChange={event => setOpenTime(event.target.value)} /></label>
        <label>Closes<input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={closeTime} onChange={event => setCloseTime(event.target.value)} /></label>
        <label>Slot
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={slotMinutes} onChange={event => setSlotMinutes(Number(event.target.value))}>
            {[15, 20, 30, 45, 60].map(value => <option key={value} value={value}>{value} min</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3 space-y-1">
        {days.map(day => (
          <label key={day.workingDay} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={day.isOpen} onChange={event => setDays(days.map(item => item.workingDay === day.workingDay ? { ...item, isOpen: event.target.checked } : item))} />
            <span className="w-28">{DAYS[day.workingDay]}</span>
            <input className="h-7 w-20 rounded border px-1 text-xs" value={day.openTime} onChange={event => setDays(days.map(item => item.workingDay === day.workingDay ? { ...item, openTime: event.target.value } : item))} />
            <input className="h-7 w-20 rounded border px-1 text-xs" value={day.closeTime} onChange={event => setDays(days.map(item => item.workingDay === day.workingDay ? { ...item, closeTime: event.target.value } : item))} />
          </label>
        ))}
      </div>
      <button type="button" onClick={() => void save()} className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white">Save setup</button>
    </Frame>
  );
};

export const CatalogSheet: React.FC<{ board: AppointmentBoardPayload; kind: 'reasons' | 'visit-types'; onClose: () => void; onSaved: () => Promise<void> }> = ({ board, kind, onClose, onSaved }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(kind === 'reasons' ? 'Cancel' : 'General');
  const [classification, setClassification] = useState('New');
  const [minutes, setMinutes] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    try {
      if (kind === 'reasons') await api.saveBoardReason({ name, category });
      else await api.saveBoardVisitType({ name, category, classification, defaultDurationMinutes: minutes });
      setName('');
      await onSaved();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title={kind === 'reasons' ? 'Reasons' : 'Visit types'} onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <ul className="max-h-48 space-y-1 overflow-auto text-sm">
        {kind === 'reasons'
          ? board.reasons.map(item => <li key={item.id}>{item.category}: {item.name}</li>)
          : board.visitTypes.map(item => <li key={item.id}>{item.name} · {item.classification || 'New'} · {item.defaultDurationMinutes} min</li>)}
      </ul>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
        <label className="col-span-2">Name<input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={name} onChange={event => setName(event.target.value)} /></label>
        <label>Category
          {kind === 'reasons'
            ? <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={category} onChange={event => setCategory(event.target.value)}>{['Cancel', 'NoShow', 'Reschedule', 'Block'].map(item => <option key={item}>{item}</option>)}</select>
            : <input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={category} onChange={event => setCategory(event.target.value)} />}
        </label>
        {kind === 'visit-types' && <label>Opens
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={classification} onChange={event => setClassification(event.target.value)}>
            <option value="New">New case</option>
            <option value="FollowUp">Follow-up</option>
            <option value="NoShow">No-show</option>
            <option value="Other">Other</option>
          </select>
        </label>}
        {kind === 'visit-types' && <label>Minutes<input type="number" min={15} step={15} className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={minutes} onChange={event => setMinutes(Number(event.target.value))} /></label>}
      </div>
      <button type="button" disabled={!name.trim()} onClick={() => void save()} className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Add</button>
    </Frame>
  );
};

export const ResourceSheet: React.FC<{ board: AppointmentBoardPayload; onClose: () => void; onSaved: () => Promise<void> }> = ({ board, onClose, onSaved }) => {
  const [resourceId, setResourceId] = useState(board.resources[0]?.id || '');
  const [rows, setRows] = useState(board.shifts.filter(shift => shift.resourceId === resourceId));
  const [error, setError] = useState<string | null>(null);
  const resource = board.resources.find(item => item.id === resourceId);
  const load = (id: string) => {
    setResourceId(id);
    setRows(board.shifts.filter(shift => shift.resourceId === id));
  };
  const toggle = (day: number) => {
    setRows(current => current.some(row => row.workDay === day)
      ? current.filter(row => row.workDay !== day)
      : [...current, { resourceId, workDay: day, startTime: '08:00', endTime: '17:00' }]);
  };
  const save = async () => {
    setError(null);
    try {
      await api.saveBoardShifts(resourceId, rows.map(row => ({ workDay: row.workDay, startTime: row.startTime, endTime: row.endTime })));
      await onSaved();
      onClose();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title="Resources" onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <select className="h-8 w-full rounded-md border px-2 text-sm" value={resourceId} onChange={event => load(event.target.value)}>
        {board.resources.map(item => <option key={item.id} value={item.id}>{item.name} · {item.department}</option>)}
      </select>
      <p className="mt-2 text-xs text-slate-500">Chair {resource?.chairId || '—'} · {resource?.slotMinutes || board.slotMinutes} min slots</p>
      <div className="mt-2 space-y-1">
        {DAYS.map((label, day) => {
          const row = rows.find(item => item.workDay === day);
          return (
            <label key={label} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(row)} onChange={() => toggle(day)} />
              <span className="w-28">{label}</span>
              <input className="h-7 w-20 rounded border px-1 text-xs" disabled={!row} value={row?.startTime || ''} onChange={event => setRows(rows.map(item => item.workDay === day ? { ...item, startTime: event.target.value } : item))} />
              <input className="h-7 w-20 rounded border px-1 text-xs" disabled={!row} value={row?.endTime || ''} onChange={event => setRows(rows.map(item => item.workDay === day ? { ...item, endTime: event.target.value } : item))} />
            </label>
          );
        })}
      </div>
      <button type="button" disabled={!resourceId} onClick={() => void save()} className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white">Save shifts</button>
    </Frame>
  );
};

export const TodaySheet: React.FC<{ board: AppointmentBoardPayload; date: string; onClose: () => void; onSaved: () => Promise<void> }> = ({ board, date, onClose, onSaved }) => {
  const day = new Date(`${date}T00:00:00`).getDay();
  const [resourceId, setResourceId] = useState(board.resources[0]?.id || '');
  const [coverId, setCoverId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    try {
      await api.substituteBoardResource({ branchId: board.branchId, resourceId, substituteResourceId: coverId, date });
      await onSaved();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title={`Today resource · ${date}`} onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <table className="w-full text-left text-sm">
        <tbody>
          {board.resources.map(resource => {
            const shift = board.shifts.find(item => item.resourceId === resource.id && item.workDay === day);
            const cover = board.substitutions.find(item => item.resourceId === resource.id);
            const coverName = board.resources.find(item => item.id === cover?.substituteResourceId)?.name;
            return (
              <tr key={resource.id} className="border-b">
                <td className="py-1">{resource.name}</td>
                <td>{shift ? `${shift.startTime}–${shift.endTime}` : 'Off'}</td>
                <td>{coverName ? `Covered by ${coverName}` : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
        <label>Resource
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={resourceId} onChange={event => setResourceId(event.target.value)}>
            {board.resources.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>Covered by
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={coverId} onChange={event => setCoverId(event.target.value)}>
            <option value="">Select</option>
            {board.resources.filter(item => item.id !== resourceId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <button type="button" disabled={!coverId} onClick={() => void save()} className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Save cover</button>
    </Frame>
  );
};

const TITLES: Record<string, string> = {
  daily: 'Daily Sheet',
  history: 'Appointment History',
  noshow: 'No Show',
  incident: 'Daily Sheet with Appointment Number',
  schedule: 'Daily Schedule Sheet',
  tracking: 'Appointment by tracking',
  rescheduled: 'Re Schedule',
  'patient-future': 'Patient Future Appointments',
  'resource-future': 'Resource Future Appointments',
  blocks: 'Block History',
};

export const ReportSheet: React.FC<{ kind: SheetId; board: AppointmentBoardPayload; date: string; dentistId: string; patientId?: string; onClose: () => void; onOpenDate: (date: string) => void }> = ({ kind, board, date, dentistId, patientId, onClose, onOpenDate }) => {
  const [rows, setRows] = useState<BoardReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.getBoardReport(board.branchId, date, kind, dentistId, patientId).then(setRows).catch(err => setError(message(err)));
  }, [board.branchId, date, kind, dentistId, patientId]);
  return (
    <Frame title={TITLES[kind] || 'Report'} onClose={onClose} wide>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      {kind === 'patient-future' && !patientId && <p className="mb-2 text-sm text-slate-500">Choose a patient on the board to limit this list.</p>}
      <table className="w-full text-left text-xs">
        <thead><tr className="border-b text-slate-500"><th className="py-1">When</th><th>Number</th><th>Patient</th><th>Dentist</th><th>Status</th><th>Detail</th></tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b">
              <td className="py-1"><button type="button" className="text-sky-700" onClick={() => row.date && onOpenDate(row.date)}>{row.when || row.time}</button></td>
              <td>{row.appointmentNumber}</td>
              <td>{row.patientName}</td>
              <td>{row.dentistName}</td>
              <td>{row.status}</td>
              <td>{row.detail}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="py-3 text-slate-500">Nothing for this report.</td></tr>}
        </tbody>
      </table>
      <button type="button" onClick={() => window.print()} className="mt-3 rounded-md border px-3 py-1.5 text-sm">Print</button>
    </Frame>
  );
};

export const BlockForm: React.FC<{
  date: string;
  time: string;
  dentistName: string;
  reasons: AppointmentBoardPayload['reasons'];
  existing?: BoardBlock;
  readOnly?: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}> = ({ date, time, dentistName, reasons, existing, readOnly, onClose, onSave }) => {
  const start = existing?.startTime || time;
  const [reason, setReason] = useState(existing?.reason || reasons.find(item => item.category === 'Block')?.name || 'Blocked');
  const [note, setNote] = useState(existing?.note || '');
  const [duration, setDuration] = useState(() => {
    if (!existing?.endTime || !existing.startTime || existing.endTime.length < 5 || existing.startTime.length < 5) return 30;
    const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    return Math.max(15, minutes(existing.endTime) - minutes(existing.startTime));
  });
  const [repeat, setRepeat] = useState(false);
  const [until, setUntil] = useState(date);
  const [error, setError] = useState<string | null>(null);
  return (
    <Frame title={readOnly ? 'Blocked time' : existing ? 'Edit block' : 'Block time'} onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <p className="text-xs text-slate-500">{dentistName} · {date} · {start}</p>
      <label className="mt-3 block text-xs font-semibold">Reason
        <input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" list="block-reasons" value={reason} readOnly={readOnly} onChange={event => setReason(event.target.value)} />
        <datalist id="block-reasons">{reasons.filter(item => item.category === 'Block').map(item => <option key={item.id} value={item.name} />)}</datalist>
      </label>
      <label className="mt-2 block text-xs font-semibold">Minutes
        <input type="number" min={15} step={15} className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={duration} readOnly={readOnly} onChange={event => setDuration(Number(event.target.value))} />
      </label>
      <label className="mt-2 block text-xs font-semibold">Note
        <textarea className="mt-1 w-full rounded-md border px-2 py-1 text-sm font-normal" rows={2} value={note} readOnly={readOnly} onChange={event => setNote(event.target.value)} />
      </label>
      {!existing && !readOnly && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={repeat} onChange={event => setRepeat(event.target.checked)} /> Repeat weekly until
          <input type="date" className="h-8 rounded-md border px-2" value={until} onChange={event => setUntil(event.target.value)} />
        </label>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm">{readOnly ? 'Close' : 'Cancel'}</button>
        {!readOnly && <button type="button" className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white" onClick={() => void onSave({ reason, note, durationMinutes: duration, startTime: start, date, repeatWeekly: repeat, repeatUntil: until }).catch(err => setError(message(err)))}>Save</button>}
      </div>
    </Frame>
  );
};

export const StatusPrompt: React.FC<{
  visit: Appointment;
  status: 'Checked In' | 'Cancelled' | 'No Show';
  reasons: AppointmentBoardPayload['reasons'];
  classification?: string;
  loadIncidents?: (patientId: string) => Promise<{ id: string; incidentNumber: number; status: string }[]>;
  onClose: () => void;
  onSave: (reason: string, incident?: { incidentId?: string; newCase?: boolean }) => Promise<void>;
}> = ({ visit, status, reasons, classification, loadIncidents, onClose, onSave }) => {
  const category = status === 'Cancelled' ? 'Cancel' : 'NoShow';
  const options = reasons.filter(item => item.category === category);
  const [reason, setReason] = useState(options[0]?.name || '');
  const [error, setError] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<{ id: string; incidentNumber: number; status: string }[]>([]);
  const [choice, setChoice] = useState('new');
  const [ready, setReady] = useState(status !== 'Checked In');
  useEffect(() => {
    if (status !== 'Checked In' || !loadIncidents) {
      setReady(true);
      return;
    }
    let cancel = false;
    setReady(false);
    loadIncidents(visit.patientId).then(rows => {
      if (cancel) return;
      const open = rows.filter(item => item.status === 'In Treatment');
      setIncidents(open);
      if (classification === 'FollowUp' && open[0]) setChoice(open[0].id);
    }).catch(() => undefined).finally(() => { if (!cancel) setReady(true); });
    return () => { cancel = true; };
  }, [classification, loadIncidents, status, visit.patientId]);
  return (
    <Frame title={status === 'Checked In' ? 'Check in' : status} onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <p className="text-sm">{visit.patientName}</p>
      <p className="text-xs text-slate-500">{visit.appointmentNumber} · {visit.date} {visit.startTime} · {visit.type}</p>
      {status === 'Checked In' && (
        <fieldset className="mt-3 space-y-1 text-sm">
          <legend className="text-xs font-semibold">Case</legend>
          <label className="flex items-center gap-2"><input type="radio" name="case" checked={choice === 'new'} onChange={() => setChoice('new')} /> New case</label>
          {incidents.map(item => (
            <label key={item.id} className="flex items-center gap-2">
              <input type="radio" name="case" checked={choice === item.id} onChange={() => setChoice(item.id)} />
              Open case #{item.incidentNumber}
            </label>
          ))}
          {incidents.length === 0 && <p className="text-xs text-slate-500">No open case. Check-in will open one.</p>}
        </fieldset>
      )}
      {status !== 'Checked In' && (
        <label className="mt-3 block text-xs font-semibold">Reason
          <input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" list="status-reasons" value={reason} onChange={event => setReason(event.target.value)} />
          <datalist id="status-reasons">{options.map(item => <option key={item.id} value={item.name} />)}</datalist>
        </label>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm">Cancel</button>
        <button type="button" disabled={!ready} className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void onSave(reason, status === 'Checked In' ? (choice === 'new' ? { newCase: true } : { incidentId: choice }) : undefined).catch(err => setError(message(err)))}>{status === 'Checked In' ? 'Check in' : 'Save'}</button>
      </div>
    </Frame>
  );
};

export const CasesSheet: React.FC<{ patient: Patient; onClose: () => void }> = ({ patient, onClose }) => {
  const [rows, setRows] = useState<{ id: string; incidentNumber: number; status: string }[]>([]);
  const [keepId, setKeepId] = useState('');
  const [foldId, setFoldId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const load = () => api.getPatientIncidents(patient.id).then(items => {
    const ordered = [...items].sort((a, b) => a.incidentNumber - b.incidentNumber);
    setRows(ordered);
    setKeepId(ordered[0]?.id || '');
    setFoldId(ordered[ordered.length - 1]?.id || '');
  }).catch(err => setError(message(err)));
  useEffect(() => { void load(); }, [patient.id]);
  const discharge = async (id: string) => {
    setError(null);
    try { await api.dischargeIncident(id); await load(); } catch (err) { setError(message(err)); }
  };
  const merge = async () => {
    setError(null);
    try {
      await api.mergeIncidents(foldId, keepId);
      await load();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title="Cases" onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <p className="mb-2 text-sm">{patient.lastName}, {patient.firstName}</p>
      <ul className="space-y-2 text-sm">
        {rows.map(item => (
          <li key={item.id} className="flex items-center justify-between gap-2">
            <span>#{item.incidentNumber} · {item.status}</span>
            {item.status === 'In Treatment' && <button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => void discharge(item.id)}>Discharge</button>}
          </li>
        ))}
        {rows.length === 0 && <li className="text-slate-500">No cases yet. A check-in opens the first one.</li>}
      </ul>
      {rows.length > 1 && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
          <label>Keep
            <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={keepId} onChange={event => setKeepId(event.target.value)}>
              {rows.map(item => <option key={item.id} value={item.id}>#{item.incidentNumber}</option>)}
            </select>
          </label>
          <label>Fold into it
            <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={foldId} onChange={event => setFoldId(event.target.value)}>
              {rows.map(item => <option key={item.id} value={item.id}>#{item.incidentNumber}</option>)}
            </select>
          </label>
          <button type="button" disabled={!keepId || !foldId || keepId === foldId} className="col-span-2 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void merge()}>Merge</button>
        </div>
      )}
    </Frame>
  );
};

export const WalkInSheet: React.FC<{
  branchId: string;
  patients: Patient[];
  dentists: { id: string; name: string }[];
  chairs: DentalChair[];
  visitTypes: AppointmentBoardPayload['visitTypes'];
  onClose: () => void;
  onSaved: () => Promise<void>;
}> = ({ branchId, patients, dentists, chairs, visitTypes, onClose, onSaved }) => {
  const bookable = visitTypes.filter(item => item.classification !== 'NoShow');
  const [query, setQuery] = useState('');
  const [patientId, setPatientId] = useState('');
  const [dentistId, setDentistId] = useState(dentists[0]?.id || '');
  const [chairId, setChairId] = useState(chairs[0]?.id || '');
  const [visitType, setVisitType] = useState(bookable[0]?.name || '');
  const [choice, setChoice] = useState('new');
  const [incidents, setIncidents] = useState<{ id: string; incidentNumber: number; status: string }[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const matches = patients.filter(item => `${item.lastName} ${item.firstName}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8);
  const selectedType = bookable.find(item => item.name === visitType);
  useEffect(() => {
    if (!patientId) { setIncidents([]); setChoice('new'); return; }
    let cancel = false;
    api.getPatientIncidents(patientId).then(rows => {
      if (cancel) return;
      const open = rows.filter(item => item.status === 'In Treatment');
      setIncidents(open);
      setChoice(selectedType?.classification === 'FollowUp' && open[0] ? open[0].id : 'new');
    }).catch(() => undefined);
    return () => { cancel = true; };
  }, [patientId, selectedType?.classification]);
  const save = async () => {
    setError(null);
    try {
      await api.walkInCheckIn({
        branchId,
        patientId,
        dentistId,
        chairId: chairId || undefined,
        visitType,
        notes,
        newCase: choice === 'new',
        incidentId: choice === 'new' ? undefined : choice,
      });
      await onSaved();
      onClose();
    } catch (err) { setError(message(err)); }
  };
  return (
    <Frame title="Walk-in" onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <label className="block text-xs font-semibold">Patient
        <input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name" />
      </label>
      <ul className="mt-1 max-h-28 overflow-auto text-sm">
        {matches.map(item => (
          <li key={item.id}>
            <button type="button" className={`w-full rounded px-2 py-1 text-left ${patientId === item.id ? 'bg-[#edf7f2]' : ''}`} onClick={() => { setPatientId(item.id); setQuery(`${item.lastName}, ${item.firstName}`); }}>{item.lastName}, {item.firstName}</button>
          </li>
        ))}
      </ul>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
        <label>Dentist
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={dentistId} onChange={event => setDentistId(event.target.value)}>
            {dentists.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>Chair
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={chairId} onChange={event => setChairId(event.target.value)}>
            <option value="">None</option>
            {chairs.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="col-span-2">Visit type
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={visitType} onChange={event => setVisitType(event.target.value)}>
            {bookable.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="mt-3 space-y-1 text-sm">
        <legend className="text-xs font-semibold">Case</legend>
        <label className="flex items-center gap-2"><input type="radio" name="walk-case" checked={choice === 'new'} onChange={() => setChoice('new')} /> New case</label>
        {incidents.map(item => (
          <label key={item.id} className="flex items-center gap-2">
            <input type="radio" name="walk-case" checked={choice === item.id} onChange={() => setChoice(item.id)} />
            Open case #{item.incidentNumber}
          </label>
        ))}
      </fieldset>
      <label className="mt-3 block text-xs font-semibold">Notes
        <input className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={notes} onChange={event => setNotes(event.target.value)} />
      </label>
      <button type="button" disabled={!patientId || !dentistId || !visitType} className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void save()}>Check in</button>
    </Frame>
  );
};

export const VisitsSheet: React.FC<{ patient: Patient; visits: Appointment[]; kind: 'future' | 'past'; date: string; onClose: () => void; onOpen: (visit: Appointment) => void }> = ({ patient, visits, kind, date, onClose, onOpen }) => {
  const rows = visits
    .filter(item => item.patientId === patient.id && item.status !== 'Cancelled' && (kind === 'future' ? (item.date || '') > date : (item.date || '') < date))
    .sort((a, b) => kind === 'future' ? (a.date || '').localeCompare(b.date || '') : (b.date || '').localeCompare(a.date || ''));
  return (
    <Frame title={kind === 'future' ? 'Future appointments' : 'Appointment history'} onClose={onClose}>
      <p className="mb-2 text-sm">{patient.lastName}, {patient.firstName}</p>
      <ul className="space-y-1 text-sm">
        {rows.map(item => (
          <li key={item.id}>
            <button type="button" className="text-left text-sky-800" onClick={() => onOpen(item)}>{item.date} {item.startTime} · {item.dentistName} · {item.type} · {item.status}</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-slate-500">No visits.</li>}
      </ul>
    </Frame>
  );
};

export const MultipleSheet: React.FC<{
  date: string;
  time: string;
  dentistName: string;
  patients: Patient[];
  chairs: DentalChair[];
  visitTypes: AppointmentBoardPayload['visitTypes'];
  initialPatientId?: string;
  onClose: () => void;
  onSave: (payloads: Record<string, unknown>[]) => Promise<void>;
}> = ({ date, time, dentistName, patients, chairs, visitTypes, initialPatientId, onClose, onSave }) => {
  const [patientId, setPatientId] = useState(initialPatientId || patients[0]?.id || '');
  const [chairId, setChairId] = useState(chairs[0]?.id || '');
  const [visitType, setVisitType] = useState(visitTypes[0]?.name || 'Consultation');
  const [duration, setDuration] = useState(visitTypes[0]?.defaultDurationMinutes || 30);
  const [until, setUntil] = useState(date);
  const [error, setError] = useState<string | null>(null);
  const dates = () => {
    const list = [date];
    const end = new Date(`${until}T00:00:00`);
    const cursor = new Date(`${date}T00:00:00`);
    cursor.setDate(cursor.getDate() + 7);
    let guard = 0;
    while (cursor <= end && guard < 26) {
      list.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`);
      cursor.setDate(cursor.getDate() + 7);
      guard += 1;
    }
    return list;
  };
  return (
    <Frame title="Multiple appointments" onClose={onClose}>
      {error && <p className="mb-2 text-sm text-rose-700">{error}</p>}
      <p className="text-xs text-slate-500">{dentistName} · {time} · weekly through {until}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold">
        <label className="col-span-2">Patient
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={patientId} onChange={event => setPatientId(event.target.value)}>
            {patients.map(patient => <option key={patient.id} value={patient.id}>{patient.lastName}, {patient.firstName}</option>)}
          </select>
        </label>
        <label>Visit
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={visitType} onChange={event => { setVisitType(event.target.value); const found = visitTypes.find(item => item.name === event.target.value); if (found) setDuration(found.defaultDurationMinutes); }}>
            {visitTypes.map(item => <option key={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>Chair
          <select className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={chairId} onChange={event => setChairId(event.target.value)}>
            {chairs.map(chair => <option key={chair.id} value={chair.id}>{chair.name}</option>)}
          </select>
        </label>
        <label>Minutes<input type="number" min={15} step={15} className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={duration} onChange={event => setDuration(Number(event.target.value))} /></label>
        <label>Repeat until<input type="date" className="mt-1 h-8 w-full rounded-md border px-2 text-sm font-normal" value={until} onChange={event => setUntil(event.target.value)} /></label>
      </div>
      <p className="mt-2 text-xs text-slate-500">{dates().length} visits</p>
      <button type="button" className="mt-3 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-semibold text-white" onClick={() => void onSave(dates().map(day => ({ patientId, chairId, visitType, durationMinutes: duration, date: day, startTime: time, priority: 'Routine' }))).catch(err => setError(message(err)))}>Book all</button>
    </Frame>
  );
};
