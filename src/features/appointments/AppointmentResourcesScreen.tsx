import React, { useMemo, useState } from 'react';
import { CalendarClock, Clock, Pencil, Plus, Save, Search, Stethoscope, Trash2, UserPlus, UserRound, X } from 'lucide-react';
import { Appointment, Branch, DentalChair, User } from '../../types/dental';
import { api, AppointmentBoardPayload } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DEPARTMENTS = ['General', 'Hygiene', 'Restorative', 'Endodontics', 'Surgery', 'Prosthodontics', 'Orthodontics', 'Pediatric'];
const input = 'mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2.5 text-xs';
const actionBtn = 'relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-md border border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_1px_2px_rgba(15,23,42,0.16)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent hover:brightness-105';
const screenTitle = 'relative flex h-9 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const card = 'rounded-none border border-slate-400 bg-white shadow-[1px_2px_0_rgba(15,23,42,0.16),0_4px_10px_rgba(15,23,42,0.14)]';

type ShiftRow = { key: string; workDay: number; startTime: string; endTime: string; status: string };
type Draft = {
  id?: string;
  status: string;
  branchId: string;
  name: string;
  dentistId: string;
  chairId: string;
  slotMinutes: string;
  patientsPerSlot: string;
  isOnline: boolean;
  departments: string[];
  shifts: ShiftRow[];
  visitTypeIds: string[];
};

function blank(branchId: string): Draft {
  return { status: 'Active', branchId, name: '', dentistId: '', chairId: '', slotMinutes: '15', patientsPerSlot: '1', isOnline: false, departments: ['General'], shifts: [], visitTypeIds: [] };
}

export const AppointmentResourcesScreen: React.FC<{
  board: AppointmentBoardPayload;
  appointments: Appointment[];
  dentists: User[];
  chairs: DentalChair[];
  branches: Branch[];
  date: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}> = ({ board, appointments, dentists, chairs, branches, date, onClose, onSaved }) => {
  const [query, setQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(board.resources[0]?.id || '');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tab, setTab] = useState<'general' | 'shift' | 'visit'>('general');
  const [shiftDay, setShiftDay] = useState(1);
  const [shiftStart, setShiftStart] = useState('08:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');
  const [shiftStatus, setShiftStatus] = useState('Active');
  const [editingShift, setEditingShift] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const departments = useMemo(() => Array.from(new Set([...DEPARTMENTS, ...board.resources.flatMap(item => item.departments || [item.department])])).sort(), [board.resources]);
  const filtered = board.resources.filter(item => {
    const haystack = `${item.name} ${item.department} ${(item.departments || []).join(' ')}`.toLowerCase();
    const matchQuery = !query.trim() || haystack.includes(query.trim().toLowerCase());
    const matchDepartment = departmentFilter === 'all' || item.department === departmentFilter || item.departments?.includes(departmentFilter);
    return matchQuery && matchDepartment;
  });
  const selected = filtered.find(item => item.id === selectedId) || filtered[0];
  const today = appointments.filter(item => item.date === date && item.dentistId === selected?.dentistId && item.status !== 'Cancelled');
  const branch = branches.find(item => item.id === board.branchId);
  const dentistName = (id: string) => dentists.find(item => item.id === id)?.name || '—';
  const chairName = (id: string) => chairs.find(item => item.id === id)?.name || '—';

  const openEdit = (resource = selected) => {
    if (!resource) {
      setDraft(blank(board.branchId));
    } else {
      setDraft({
        id: resource.id,
        status: resource.status || 'Active',
        branchId: board.branchId,
        name: resource.name,
        dentistId: resource.dentistId,
        chairId: resource.chairId,
        slotMinutes: String(resource.slotMinutes || board.slotMinutes || 15),
        patientsPerSlot: String(resource.patientsPerSlot || 1),
        isOnline: resource.isOnline,
        departments: resource.departments?.length ? resource.departments : [resource.department || 'General'],
        shifts: board.shifts.filter(shift => shift.resourceId === resource.id).map(shift => ({ key: `${shift.workDay}-${shift.startTime}`, workDay: shift.workDay, startTime: shift.startTime, endTime: shift.endTime, status: shift.status || 'Active' })),
        visitTypeIds: resource.visitTypeIds || [],
      });
    }
    setTab('general');
    setError(null);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await api.saveBoardResource({
        branchId: draft.branchId,
        name: draft.name,
        dentistId: draft.dentistId,
        chairId: draft.chairId,
        status: draft.status,
        isOnline: draft.isOnline,
        slotMinutes: Number(draft.slotMinutes),
        patientsPerSlot: Number(draft.patientsPerSlot),
        departments: draft.departments,
        shifts: draft.shifts.map(shift => ({ resourceId: draft.id || '', workDay: shift.workDay, startTime: shift.startTime, endTime: shift.endTime, status: shift.status })),
        visitTypeIds: draft.visitTypeIds,
      }, draft.id);
      await onSaved();
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'Could not save the resource.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-slate-50">
      <div className={screenTitle}>
        <h2 className="relative text-[15px] font-bold text-white">Appointment Resources</h2>
        <span className="relative rounded-sm border border-white/50 bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Board columns</span>
        <button type="button" onClick={onClose} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-3 xl:grid-cols-12">
        <div className={`flex min-h-0 flex-col overflow-hidden xl:col-span-5 ${card}`}>
          <div className="space-y-2 border-b p-3">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-2 top-2 h-4 w-4 text-slate-400" />
                <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search resource, department, chair..." className="h-8 w-full rounded-md border border-slate-200 pl-8 pr-2 text-sm shadow-2xs" />
              </div>
              <button type="button" onClick={() => openEdit(undefined)} className={actionBtn}><UserPlus className="h-3.5 w-3.5" /> Add resource</button>
            </div>
            <label className="block text-[11px] font-semibold text-slate-600">Department
              <select className="mt-1 h-8 w-full rounded-md border px-2 text-xs" value={departmentFilter} onChange={event => setDepartmentFilter(event.target.value)}>
                <option value="all">All departments</option>
                {departments.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <div className="min-h-0 flex-1 divide-y overflow-auto">
            {filtered.map(item => (
              <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className={`flex w-full items-start gap-3 p-3 text-left ${selected?.id === item.id ? 'border-l-4 border-l-[#05825D] bg-[#edf7f2]' : ''}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3f5ec] text-xs font-bold text-[#05825D]">{item.name.replace(/[^A-Z]/g, '').slice(0, 2) || 'DR'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{item.name}</span>
                  <span className="block truncate text-[11px] text-slate-500">{(item.departments || [item.department]).join(' · ')} · {item.slotMinutes || board.slotMinutes} min · {item.patientsPerSlot || 1}/slot</span>
                  <span className="block truncate text-[11px] text-slate-400">{chairName(item.chairId)}</span>
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{item.status || 'Active'}</span>
              </button>
            ))}
            {filtered.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No resources match this search.</p>}
          </div>
        </div>
        <div className="min-h-0 overflow-auto xl:col-span-7">
          {!selected ? <p className={`${card} p-10 text-center text-sm`}>No resource selected</p> : (
            <div className="space-y-4">
              <div className={`${card} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">{selected.name}</h3>
                    <p className="text-xs text-slate-500">This resource is one column on the appointment board.</p>
                  </div>
                  <button type="button" onClick={() => openEdit(selected)} className={actionBtn}><Pencil className="h-3.5 w-3.5" /> Edit resource</button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs lg:grid-cols-3">
                  <Fact icon={UserRound} label="Location" value={branch?.name || '—'} />
                  <Fact icon={Stethoscope} label="Provider" value={dentistName(selected.dentistId)} />
                  <Fact icon={UserRound} label="Department" value={(selected.departments || [selected.department]).join(' · ')} />
                  <Fact icon={Clock} label="Time slot" value={`${selected.slotMinutes || board.slotMinutes} minutes`} />
                  <Fact icon={CalendarClock} label="Patients per slot" value={String(selected.patientsPerSlot || 1)} />
                  <Fact icon={UserRound} label="Chair" value={chairName(selected.chairId)} />
                </div>
                <table className="mt-4 w-full border border-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="px-2 py-1">Day</th><th>Start</th><th>End</th><th>Status</th></tr></thead>
                  <tbody>
                    {board.shifts.filter(shift => shift.resourceId === selected.id).map(shift => (
                      <tr key={`${shift.workDay}-${shift.startTime}`} className="border-t"><td className="px-2 py-1">{DAYS[shift.workDay]}</td><td>{shift.startTime}</td><td>{shift.endTime}</td><td>{shift.status || 'Active'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <Stat label="Today's appointments" value={today.length} />
                <Stat label="Patients per slot" value={selected.patientsPerSlot || 1} />
                <Stat label="Slot minutes" value={selected.slotMinutes || board.slotMinutes} />
                <Stat label="Visit types" value={selected.visitTypeIds?.length || 0} />
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div className={`${card} p-3`}>
                  <p className="text-xs font-bold">Today's appointments</p>
                  {today.length === 0 && <p className="mt-2 text-xs text-slate-500">No appointments on this resource today.</p>}
                  {today.map(item => <p key={item.id} className="mt-2 text-xs">{item.startTime} · {item.patientName} · {item.status}</p>)}
                </div>
                <div className={`${card} p-3`}>
                  <p className="text-xs font-bold">Allowed visit types</p>
                  {(selected.visitTypeIds || []).length === 0 && <p className="mt-2 text-xs text-slate-500">All visit types are allowed until you limit them.</p>}
                  {board.visitTypes.filter(item => selected.visitTypeIds?.includes(item.id)).map(item => <p key={item.id} className="mt-2 text-xs"><span className="font-semibold">{item.code}</span> · {item.name}</p>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {draft && (
        <div className="absolute inset-0 z-10 flex bg-slate-900/20" onClick={() => setDraft(null)}>
          <form className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); void save(); }}>
            <div className={`${screenTitle} px-3`}>
              <h3 className="relative text-sm font-bold text-white">{draft.id ? 'Appointment Resource' : 'Create Appointment Resource'}</h3>
              <button type="submit" disabled={saving} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#05825D]"><Save className="h-4 w-4" /></button>
              <button type="button" onClick={() => setDraft(null)} className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
            </div>
            {error && <p className="bg-rose-50 px-3 py-1 text-xs text-rose-800">{error}</p>}
            <div className="flex gap-1 border-b px-3">
              {([['general', 'General'], ['shift', 'Shift'], ['visit', 'Visit Types']] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setTab(id)} className={`px-3 py-2 text-xs font-medium ${tab === id ? 'border-b-2 border-[#05825D] text-[#05825D]' : 'text-slate-500'}`}>{label}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-3">
              {tab === 'general' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-[11px] font-medium text-slate-600">Status
                    <select className={input} value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })}>{['Active', 'On Leave', 'Inactive'].map(item => <option key={item}>{item}</option>)}</select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Online appointments
                    <select className={input} value={draft.isOnline ? 'Yes' : 'No'} onChange={event => setDraft({ ...draft, isOnline: event.target.value === 'Yes' })}><option>No</option><option>Yes</option></select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Location
                    <input readOnly className={`${input} bg-slate-50`} value={branch?.name || ''} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Location short name
                    <input readOnly className={`${input} bg-slate-50`} value={branch?.code || ''} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Name
                    <input className={input} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Provider
                    <select className={input} value={draft.dentistId} onChange={event => { const dentist = dentists.find(item => item.id === event.target.value); setDraft({ ...draft, dentistId: event.target.value, name: draft.name || dentist?.name || '' }); }}>
                      <option value="">Not set</option>
                      {dentists.filter(item => item.branchId === board.branchId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Time slot (minutes)
                    <input type="number" min={5} max={240} className={input} value={draft.slotMinutes} onChange={event => setDraft({ ...draft, slotMinutes: event.target.value })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Patients per slot
                    <input type="number" min={1} max={20} className={input} value={draft.patientsPerSlot} onChange={event => setDraft({ ...draft, patientsPerSlot: event.target.value })} />
                  </label>
                  <label className="col-span-2 text-[11px] font-medium text-slate-600">Chair
                    <select className={input} value={draft.chairId} onChange={event => setDraft({ ...draft, chairId: event.target.value })}>
                      <option value="">Not set</option>
                      {chairs.filter(item => item.branchId === board.branchId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <div className="col-span-2">
                    <p className="text-[11px] font-medium text-slate-600">Departments</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {departments.map(name => (
                        <label key={name} className="flex items-center gap-1 rounded border px-2 py-1 text-xs">
                          <input type="checkbox" checked={draft.departments.includes(name)} onChange={event => setDraft({ ...draft, departments: event.target.checked ? [...draft.departments, name] : draft.departments.filter(item => item !== name) })} />
                          {name}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {tab === 'shift' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 gap-2 rounded-xl border p-2">
                    <label className="text-[11px]">Day<select className={input} value={shiftDay} onChange={event => setShiftDay(Number(event.target.value))}>{DAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
                    <label className="text-[11px]">Status<select className={input} value={shiftStatus} onChange={event => setShiftStatus(event.target.value)}><option>Active</option><option>Inactive</option></select></label>
                    <label className="text-[11px]">Start<input type="time" className={input} value={shiftStart} onChange={event => setShiftStart(event.target.value)} /></label>
                    <label className="text-[11px]">End<input type="time" className={input} value={shiftEnd} onChange={event => setShiftEnd(event.target.value)} /></label>
                    <button type="button" className="mt-4 inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#05825D] text-[11px] font-semibold text-[#05825D]" onClick={() => {
                      if (!shiftStart || !shiftEnd || shiftEnd <= shiftStart) return;
                      const next = editingShift
                        ? draft.shifts.map(row => row.key === editingShift ? { ...row, workDay: shiftDay, startTime: shiftStart, endTime: shiftEnd, status: shiftStatus } : row)
                        : [...draft.shifts, { key: `${Date.now()}`, workDay: shiftDay, startTime: shiftStart, endTime: shiftEnd, status: shiftStatus }];
                      setDraft({ ...draft, shifts: next });
                      setEditingShift(null);
                    }}>{editingShift ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} {editingShift ? 'Update' : 'Add shift'}</button>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50"><tr><th className="px-2 py-1" /><th>Day</th><th>Start</th><th>End</th><th>Status</th></tr></thead>
                    <tbody>
                      {draft.shifts.map(row => (
                        <tr key={row.key} className="border-t">
                          <td className="px-2 py-1">
                            <button type="button" onClick={() => { setEditingShift(row.key); setShiftDay(row.workDay); setShiftStart(row.startTime); setShiftEnd(row.endTime); setShiftStatus(row.status); }}><Pencil className="h-3.5 w-3.5 text-[#05825D]" /></button>
                            <button type="button" onClick={() => setDraft({ ...draft, shifts: draft.shifts.filter(item => item.key !== row.key) })}><Trash2 className="ml-1 h-3.5 w-3.5 text-rose-500" /></button>
                          </td>
                          <td>{DAYS[row.workDay]}</td><td>{row.startTime}</td><td>{row.endTime}</td><td>{row.status}</td>
                        </tr>
                      ))}
                      {draft.shifts.length === 0 && <tr><td colSpan={5} className="px-2 py-3 text-center text-slate-400">No shifts yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
              {tab === 'visit' && (
                <div>
                  <p className="text-xs font-semibold">Visit types this resource can book</p>
                  <div className="mt-2 space-y-1">
                    {board.visitTypes.map(item => (
                      <label key={item.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={draft.visitTypeIds.includes(item.id)} onChange={event => setDraft({ ...draft, visitTypeIds: event.target.checked ? [...draft.visitTypeIds, item.id] : draft.visitTypeIds.filter(id => id !== item.id) })} />
                        <span className="font-semibold">{item.code}</span> {item.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const Fact: React.FC<{ icon: React.ElementType; label: string; value: string }> = ({ icon: Icon, label, value }) => (
  <div className="rounded-none border border-slate-300 bg-slate-50/80 p-2.5 shadow-[1px_1px_0_rgba(15,23,42,0.08)]">
    <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400"><Icon className="h-3 w-3" />{label}</p>
    <p className="mt-1 text-xs font-semibold">{value}</p>
  </div>
);

const Stat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className={`${card} p-3`}><p className="text-xl font-bold">{value}</p><p className="text-[10px] font-semibold text-slate-500">{label}</p></div>
);
