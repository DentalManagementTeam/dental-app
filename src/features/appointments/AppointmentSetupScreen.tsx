import React, { useEffect, useState } from 'react';
import { Building2, Clock, Pencil, Save, Search, X } from 'lucide-react';
import { Branch } from '../../types/dental';
import { api, AppointmentBoardPayload } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const DAYS = [
  { code: 0, label: 'Sunday' },
  { code: 1, label: 'Monday' },
  { code: 2, label: 'Tuesday' },
  { code: 3, label: 'Wednesday' },
  { code: 4, label: 'Thursday' },
  { code: 5, label: 'Friday' },
  { code: 6, label: 'Saturday' },
];
const STATUS_ROWS = [
  ['Scheduled', 'Pending'],
  ['Confirmed', 'Confirmed'],
  ['Checked In', 'Check-In'],
  ['In Chair', 'In Chair'],
  ['Completed', 'Check-Out'],
  ['Cancelled', 'Cancel'],
  ['No Show', 'No-Show'],
  ['Rescheduled', 'Reschedule'],
] as const;
const CATEGORIES = ['Diagnostic', 'Hygiene', 'Restorative', 'Endodontics', 'Surgery', 'Prosthodontics', 'Orthodontics', 'Pediatric', 'Emergency'];
const FONTS = ['Segoe UI', 'Arial', 'Calibri', 'Tahoma', 'Verdana', 'Times New Roman'];
const input = 'mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2.5 text-xs';
const actionBtn = 'relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-md border border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_1px_2px_rgba(15,23,42,0.16)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent hover:brightness-105';
const screenTitle = 'relative flex h-9 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const card = 'rounded-none border border-slate-400 bg-white shadow-[1px_2px_0_rgba(15,23,42,0.16),0_4px_10px_rgba(15,23,42,0.14)]';

type DayRow = { workingDay: number; isOpen: boolean; openTime: string; closeTime: string };
type Draft = {
  branchId: string;
  status: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  patientsPerSlot: number;
  bufferMinutes: number;
  cancelHours: number;
  advanceDays: number;
  online: boolean;
  overbook: boolean;
  days: DayRow[];
  cellHeight: number;
  cellWidth: number;
  cellFont: string;
  cellFontSize: number;
  headerFont: string;
  headerFontSize: number;
  refreshMinutes: number;
  statusColors: Record<string, string>;
  visitColors: Record<string, string>;
  categoryColors: Record<string, string>;
};

const hhmm = (value: string) => (value || '08:00').slice(0, 5);
const minutes = (value: string) => {
  const [hour, minute] = hhmm(value).split(':').map(Number);
  return (hour || 0) * 60 + (minute || 0);
};
const clock = (value: string) => {
  const total = minutes(value);
  const suffix = total >= 12 * 60 ? 'PM' : 'AM';
  const hour = Math.floor(total / 60) % 12 || 12;
  return `${hour}:${String(total % 60).padStart(2, '0')} ${suffix}`;
};

const draftFrom = (source: AppointmentBoardPayload): Draft => ({
  branchId: source.branchId,
  status: source.settingStatus === 'Inactive' ? 'Inactive' : 'Active',
  openTime: hhmm(source.openTime || '08:00'),
  closeTime: hhmm(source.closeTime || '20:00'),
  slotMinutes: source.slotMinutes || 15,
  patientsPerSlot: source.patientsPerSlot || 1,
  bufferMinutes: source.bufferMinutes || 0,
  cancelHours: source.cancellationWindowHours ?? 4,
  advanceDays: source.maxAdvanceDays || 90,
  online: source.onlineBookingEnabled,
  overbook: source.allowOverbooking,
  days: DAYS.map(day => {
    const stored = source.workingDays?.find(item => item.workingDay === day.code);
    return {
      workingDay: day.code,
      isOpen: stored?.isOpen ?? day.code !== 0,
      openTime: hhmm(stored?.openTime || source.openTime || '08:00'),
      closeTime: hhmm(stored?.closeTime || source.closeTime || '20:00'),
    };
  }),
  cellHeight: source.cellHeight || 32,
  cellWidth: source.cellWidth || 156,
  cellFont: source.cellFont || 'Segoe UI',
  cellFontSize: source.cellFontSize || 11,
  headerFont: source.headerFont || 'Segoe UI',
  headerFontSize: source.headerFontSize || 14,
  refreshMinutes: Math.min(10, Math.max(1, Math.round((source.refreshSeconds || 60) / 60))),
  statusColors: Object.fromEntries(STATUS_ROWS.map(([key]) => [key, source.colors.find(item => item.status === key)?.colorCode || '#cccccc'])),
  visitColors: Object.fromEntries((source.visitTypes || []).map(item => [item.id, item.colorCode || '#0F766E'])),
  categoryColors: Object.fromEntries(CATEGORIES.map(name => [name, source.categoryColors?.find(item => item.status === name)?.colorCode || '#0F766E'])),
});

export const AppointmentSetupScreen: React.FC<{
  board: AppointmentBoardPayload;
  branches: Branch[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}> = ({ board, branches, onClose, onSaved }) => {
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<AppointmentBoardPayload[]>([board]);
  const [selectedId, setSelectedId] = useState(board.branchId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [visitTypes, setVisitTypes] = useState(board.visitTypes || []);
  const [tab, setTab] = useState<'general' | 'display'>('general');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    void Promise.all(branches.map(async item => {
      if (item.id === board.branchId) return board;
      try {
        return await api.getAppointmentBoard(item.id, board.date);
      } catch {
        return null;
      }
    })).then(loaded => {
      if (!cancel) setRows(loaded.filter((item): item is AppointmentBoardPayload => item !== null));
    });
    return () => { cancel = true; };
  }, [board.branchId, board.date, branches]);

  const filtered = branches.filter(item => {
    const haystack = `${item.name} ${item.code}`.toLowerCase();
    return !query.trim() || haystack.includes(query.trim().toLowerCase());
  });
  const selectedBranch = filtered.find(item => item.id === selectedId) || filtered[0];
  const selected = rows.find(item => item.branchId === selectedBranch?.id);

  const openEdit = async (branchId: string) => {
    setError(null);
    setSaving(true);
    try {
      const next = await api.getAppointmentBoard(branchId, board.date);
      setRows(current => current.some(item => item.branchId === next.branchId) ? current.map(item => item.branchId === next.branchId ? next : item) : [...current, next]);
      setSelectedId(branchId);
      setVisitTypes(next.visitTypes || []);
      setDraft(draftFrom(next));
      setTab('general');
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'Could not open that location.');
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    if (minutes(draft.closeTime) <= minutes(draft.openTime)) {
      setError('Close time must be after open time.');
      return;
    }
    if (!draft.days.some(day => day.isOpen)) {
      setError('Please enter working days.');
      return;
    }
    const outside = draft.days.find(day => day.isOpen && (minutes(day.openTime) < minutes(draft.openTime) || minutes(day.closeTime) > minutes(draft.closeTime) || minutes(day.closeTime) <= minutes(day.openTime)));
    if (outside) {
      const name = DAYS.find(day => day.code === outside.workingDay)?.label;
      setError(minutes(outside.closeTime) <= minutes(outside.openTime)
        ? `${name} needs a close time after its open time.`
        : `${name} hours must stay inside the location open and close.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await api.saveBoardSettings({
        branchId: draft.branchId,
        status: draft.status,
        openTime: draft.openTime,
        closeTime: draft.closeTime,
        slotMinutes: draft.slotMinutes,
        patientsPerSlot: draft.patientsPerSlot,
        cellHeight: draft.cellHeight,
        cellWidth: draft.cellWidth,
        cellFont: draft.cellFont,
        cellFontSize: draft.cellFontSize,
        headerFont: draft.headerFont,
        headerFontSize: draft.headerFontSize,
        refreshSeconds: draft.refreshMinutes * 60,
        bufferMinutes: draft.bufferMinutes,
        cancellationWindowHours: draft.cancelHours,
        maxAdvanceDays: draft.advanceDays,
        onlineBookingEnabled: draft.online,
        allowOverbooking: draft.overbook,
        workingDays: draft.days,
        colors: Object.entries(draft.statusColors).map(([status, colorCode]) => ({ status, colorCode })),
        visitColors: Object.entries(draft.visitColors).map(([status, colorCode]) => ({ status, colorCode })),
        categoryColors: Object.entries(draft.categoryColors).map(([status, colorCode]) => ({ status, colorCode })),
      });
      setRows(current => current.map(item => item.branchId === saved.branchId ? saved : item));
      setVisitTypes(saved.visitTypes || []);
      setDraft(null);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? getErrorMessage(err) : 'Could not save appointment setup.');
    } finally {
      setSaving(false);
    }
  };

  const patch = (next: Partial<Draft>) => setDraft(current => current ? { ...current, ...next } : current);
  const openDays = selected?.workingDays?.filter(day => day.isOpen) || [];

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-slate-50">
      <div className={screenTitle}>
        <h2 className="relative text-[15px] font-bold text-white">Appointment Setup</h2>
        <span className="relative rounded-sm border border-white/50 bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">One per location</span>
        <button type="button" onClick={onClose} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-3.5 w-3.5" /></button>
      </div>
      {error && !draft && <p className="bg-rose-50 px-3 py-1 text-xs text-rose-800">{error}</p>}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-3 xl:grid-cols-12">
        <div className={`flex min-h-0 flex-col overflow-hidden xl:col-span-5 ${card}`}>
          <div className="border-b p-3">
            <div className="relative">
              <Search className="absolute left-2 top-2 h-4 w-4 text-slate-400" />
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search location..." className="h-8 w-full rounded-md border border-slate-200 pl-8 pr-2 text-sm shadow-2xs" />
            </div>
          </div>
          <div className="min-h-0 flex-1 divide-y overflow-auto">
            {filtered.map(item => {
              const row = rows.find(entry => entry.branchId === item.id);
              const active = selectedBranch?.id === item.id;
              return (
                <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className={`flex w-full items-start gap-3 p-3 text-left ${active ? 'border-l-4 border-l-[#05825D] bg-[#edf7f2]' : ''}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3f5ec] text-xs font-bold text-[#05825D]">{item.code.slice(0, 2).toUpperCase() || 'LC'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{item.name}</span>
                    <span className="block truncate text-[11px] text-slate-500">{row ? `${clock(row.openTime)} – ${clock(row.closeTime)} · ${row.slotMinutes} min · ${row.patientsPerSlot}/slot` : 'Open to load this location'}</span>
                    <span className="block truncate text-[11px] text-slate-400">{item.code}</span>
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${row?.settingStatus === 'Inactive' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{row?.settingStatus === 'Inactive' ? 'Inactive' : 'Active'}</span>
                </button>
              );
            })}
            {filtered.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No locations match this search.</p>}
          </div>
        </div>
        <div className="min-h-0 overflow-auto xl:col-span-7">
          {!selectedBranch ? <p className={`${card} p-10 text-center text-sm`}>No location selected</p> : (
            <div className="space-y-4">
              <div className={`${card} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">{selectedBranch.name}</h3>
                    <p className="text-xs text-slate-500">This location has one appointment setup. The day board uses these hours.</p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => void openEdit(selectedBranch.id)} className={actionBtn}><Pencil className="h-3.5 w-3.5" /> Edit setup</button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs lg:grid-cols-3">
                  <Fact icon={Building2} label="Location" value={selectedBranch.name} />
                  <Fact icon={Building2} label="Short name" value={selectedBranch.code || '—'} />
                  <Fact icon={Clock} label="Status" value={selected?.settingStatus === 'Inactive' ? 'Inactive' : 'Active'} />
                  <Fact icon={Clock} label="Open" value={selected ? clock(selected.openTime) : '—'} />
                  <Fact icon={Clock} label="Close" value={selected ? clock(selected.closeTime) : '—'} />
                  <Fact icon={Clock} label="Time slot" value={selected ? `${selected.slotMinutes} minutes` : '—'} />
                  <Fact icon={Clock} label="Patients per slot" value={selected ? String(selected.patientsPerSlot) : '—'} />
                  <Fact icon={Clock} label="Refresh" value={selected ? `${Math.max(1, Math.round((selected.refreshSeconds || 60) / 60))} minutes` : '—'} />
                </div>
                <table className="mt-4 w-full border border-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="px-2 py-1">Day</th><th>Open</th><th>Close</th><th>Status</th></tr></thead>
                  <tbody>
                    {DAYS.map(day => {
                      const row = selected?.workingDays?.find(item => item.workingDay === day.code);
                      return (
                        <tr key={day.code} className="border-t">
                          <td className="px-2 py-1">{day.label}</td>
                          <td>{row?.isOpen ? clock(row.openTime) : '—'}</td>
                          <td>{row?.isOpen ? clock(row.closeTime) : '—'}</td>
                          <td>{row?.isOpen ? 'Open' : 'Closed'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <Stat label="Open days" value={openDays.length} />
                <Stat label="Time slot" value={selected?.slotMinutes || 0} />
                <Stat label="Patients per slot" value={selected?.patientsPerSlot || 0} />
                <Stat label="Book ahead" value={selected?.maxAdvanceDays || 0} />
              </div>
            </div>
          )}
        </div>
      </div>
      {draft && (
        <div className="absolute inset-0 z-10 flex bg-slate-900/20" onClick={() => setDraft(null)}>
          <form className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); void save(); }}>
            <div className={`${screenTitle} px-3`}>
              <h3 className="relative text-sm font-bold text-white">Appointment Setup</h3>
              <button type="submit" disabled={saving} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#05825D]"><Save className="h-4 w-4" /></button>
              <button type="button" onClick={() => setDraft(null)} className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
            </div>
            {error && <p className="bg-rose-50 px-3 py-1 text-xs text-rose-800">{error}</p>}
            <div className="flex gap-1 border-b px-3">
              {([['general', 'General'], ['display', 'Display Settings']] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setTab(id)} className={`px-3 py-2 text-xs font-medium ${tab === id ? 'border-b-2 border-[#05825D] text-[#05825D]' : 'text-slate-500'}`}>{label}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-3">
              {tab === 'general' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-[11px] font-medium text-slate-600">Status
                    <select className={input} value={draft.status} onChange={event => patch({ status: event.target.value })}><option>Active</option><option>Inactive</option></select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Location
                    <input readOnly className={`${input} bg-slate-50`} value={branches.find(item => item.id === draft.branchId)?.name || ''} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Open
                    <input type="time" className={input} value={draft.openTime} onChange={event => patch({ openTime: event.target.value })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Close
                    <input type="time" className={input} value={draft.closeTime} onChange={event => patch({ closeTime: event.target.value })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Time slot (minutes)
                    <select className={input} value={draft.slotMinutes} onChange={event => patch({ slotMinutes: Number(event.target.value) })}>
                      {Array.from({ length: 24 }, (_, index) => (index + 1) * 5).map(value => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Patients per slot
                    <select className={input} value={draft.patientsPerSlot} onChange={event => patch({ patientsPerSlot: Number(event.target.value) })}>
                      {Array.from({ length: 15 }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Buffer (minutes)
                    <input type="number" min={0} className={input} value={draft.bufferMinutes} onChange={event => patch({ bufferMinutes: Number(event.target.value) || 0 })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Cancel window (hours)
                    <input type="number" min={0} className={input} value={draft.cancelHours} onChange={event => patch({ cancelHours: Number(event.target.value) || 0 })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Book up to (days)
                    <input type="number" min={1} className={input} value={draft.advanceDays} onChange={event => patch({ advanceDays: Number(event.target.value) || 90 })} />
                  </label>
                  <label className="text-[11px] font-medium text-slate-600">Refresh (minutes)
                    <select className={input} value={draft.refreshMinutes} onChange={event => patch({ refreshMinutes: Number(event.target.value) })}>
                      {Array.from({ length: 10 }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                  <label className="col-span-2 flex items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-2"><input type="checkbox" checked={draft.overbook} onChange={event => patch({ overbook: event.target.checked })} /> Allow overbook</span>
                    <span className="flex items-center gap-2"><input type="checkbox" checked={draft.online} onChange={event => patch({ online: event.target.checked })} /> Public online booking</span>
                  </label>
                  <div className="col-span-2">
                    <p className="text-[11px] font-medium text-slate-600">Working days</p>
                    <table className="mt-1 w-full border border-slate-200 text-xs">
                      <thead className="bg-slate-50 text-left text-slate-500"><tr><th className="w-10 px-2 py-1" /><th className="px-2 py-1">Day</th><th>Open</th><th>Close</th></tr></thead>
                      <tbody>
                        {draft.days.map(day => (
                          <tr key={day.workingDay} className="border-t">
                            <td className="px-2 py-1 text-center"><input type="checkbox" checked={day.isOpen} onChange={event => patch({ days: draft.days.map(item => item.workingDay === day.workingDay ? { ...item, isOpen: event.target.checked } : item) })} /></td>
                            <td className="px-2 py-1 font-semibold">{DAYS.find(item => item.code === day.workingDay)?.label}</td>
                            <td className="py-1"><input type="time" disabled={!day.isOpen} className="h-7 rounded border px-1 disabled:bg-slate-100" value={day.openTime} onChange={event => patch({ days: draft.days.map(item => item.workingDay === day.workingDay ? { ...item, openTime: event.target.value } : item) })} /></td>
                            <td className="py-1"><input type="time" disabled={!day.isOpen} className="h-7 rounded border px-1 disabled:bg-slate-100" value={day.closeTime} onChange={event => patch({ days: draft.days.map(item => item.workingDay === day.workingDay ? { ...item, closeTime: event.target.value } : item) })} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {tab === 'display' && (
                <div className="space-y-3">
                  <ColorTable title="Appointment status colors" rows={STATUS_ROWS.map(([key, label]) => ({ key, label }))} colors={draft.statusColors} onChange={(key, color) => patch({ statusColors: { ...draft.statusColors, [key]: color } })} />
                  <ColorTable title="Visit type colors" rows={visitTypes.map(item => ({ key: item.id, label: `${item.code} · ${item.name}` }))} colors={draft.visitColors} onChange={(key, color) => patch({ visitColors: { ...draft.visitColors, [key]: color } })} />
                  <ColorTable title="Visit type category colors" rows={CATEGORIES.map(name => ({ key: name, label: name }))} colors={draft.categoryColors} onChange={(key, color) => patch({ categoryColors: { ...draft.categoryColors, [key]: color } })} />
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[11px] font-medium text-slate-600">Cell height<input type="number" min={24} max={120} className={input} value={draft.cellHeight} onChange={event => patch({ cellHeight: Number(event.target.value) || 32 })} /></label>
                    <label className="text-[11px] font-medium text-slate-600">Cell width<input type="number" min={80} max={280} className={input} value={draft.cellWidth} onChange={event => patch({ cellWidth: Number(event.target.value) || 156 })} /></label>
                    <label className="text-[11px] font-medium text-slate-600">Cell font<select className={input} value={draft.cellFont} onChange={event => patch({ cellFont: event.target.value })}>{FONTS.map(name => <option key={name}>{name}</option>)}</select></label>
                    <label className="text-[11px] font-medium text-slate-600">Cell font size<input type="number" min={9} max={18} className={input} value={draft.cellFontSize} onChange={event => patch({ cellFontSize: Number(event.target.value) || 11 })} /></label>
                    <label className="text-[11px] font-medium text-slate-600">Header font<select className={input} value={draft.headerFont} onChange={event => patch({ headerFont: event.target.value })}>{FONTS.map(name => <option key={name}>{name}</option>)}</select></label>
                    <label className="text-[11px] font-medium text-slate-600">Header font size<input type="number" min={9} max={18} className={input} value={draft.headerFontSize} onChange={event => patch({ headerFontSize: Number(event.target.value) || 14 })} /></label>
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

const Fact: React.FC<{ icon: React.FC<{ className?: string }>; label: string; value: string }> = ({ icon: Icon, label, value }) => (
  <div className="rounded-none border border-slate-300 p-2 shadow-[1px_1px_0_rgba(15,23,42,0.08)]">
    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500"><Icon className="h-3 w-3" /> {label}</p>
    <p className="mt-1 text-xs font-semibold">{value}</p>
  </div>
);

const Stat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className={`${card} p-3`}><p className="text-xl font-bold">{value}</p><p className="text-[10px] font-semibold text-slate-500">{label}</p></div>
);

const ColorTable: React.FC<{ title: string; rows: { key: string; label: string }[]; colors: Record<string, string>; onChange: (key: string, color: string) => void }> = ({ title, rows, colors, onChange }) => (
  <div className="overflow-hidden rounded-none border border-slate-300">
    <div className="bg-slate-50 px-2 py-1.5 text-[11px] font-bold text-slate-700">{title}</div>
    <table className="w-full text-xs">
      <tbody>
        {rows.map(row => (
          <tr key={row.key} className="border-t border-slate-200">
            <td className="px-2 py-1 font-semibold">{row.label}</td>
            <td className="w-12 px-2 py-1"><input type="color" value={/^#[0-9a-fA-F]{6}$/.test(colors[row.key] || '') ? colors[row.key] : '#cccccc'} onChange={event => onChange(row.key, event.target.value)} /></td>
            <td className="w-28 px-2 py-1"><input className="h-7 w-full rounded border px-2" value={colors[row.key] || ''} onChange={event => onChange(row.key, event.target.value)} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
