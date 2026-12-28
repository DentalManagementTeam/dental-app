import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ClipboardList, LogOut, Menu, Search, X } from 'lucide-react';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';
import type { Appointment, AppointmentStatus } from '../../types/dental';

type View = 'noshow' | 'in' | 'out' | 'all';

const inStatuses: AppointmentStatus[] = ['Checked In', 'In Chair'];
const outStatuses: AppointmentStatus[] = ['Completed'];
const cols = 'grid grid-cols-[148px_72px_72px_minmax(160px,1.3fr)_128px_minmax(140px,1fr)_72px_52px_52px_52px_124px_72px] items-center gap-1';

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function bucket(status: AppointmentStatus): View | 'other' {
  if (inStatuses.includes(status)) return 'in';
  if (outStatuses.includes(status)) return 'out';
  if (status === 'No Show') return 'noshow';
  return 'other';
}

function showDate(value: string) {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${month}/${day}/${year}`;
}

function Switch({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
      <span className={`relative h-4 w-7 rounded-full transition-colors ${on ? 'bg-[#22a34a]' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow ${on ? 'left-3.5' : 'left-0.5'}`} />
      </span>
      {label}
      <span className="tabular-nums">{count}</span>
    </button>
  );
}

type MenuColumn = { label: string; items: { id: number; name: string; label: string; url?: string; disabled: boolean }[] };

export function PracticeBoardView({
  branchId,
  onOpenChart,
  onOpenOrders,
  onNavigate,
}: {
  branchId: string;
  onOpenChart: (patientId: string) => void;
  onOpenOrders: (patientId: string) => void;
  onNavigate: (path: string, patientId?: string) => void;
}) {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayIso);
  const [view, setView] = useState<View>('in');
  const [query, setQuery] = useState('');
  const [patient, setPatient] = useState<{ id: string; label: string } | null>(null);
  const [matches, setMatches] = useState<{ id: string; label: string }[]>([]);
  const [searchNote, setSearchNote] = useState('');
  const [providerId, setProviderId] = useState('');
  const [visitType, setVisitType] = useState('');
  const [rows, setRows] = useState<Appointment[]>([]);
  const [rooms, setRooms] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menu, setMenu] = useState<MenuColumn[]>([]);

  const load = useCallback(async () => {
    const collected: Appointment[] = [];
    const base = patient ? {} : { date, branchId: branchId || undefined };
    const first = await api.getAppointmentsPaged({ ...base, page: 1, pageSize: 100 });
    collected.push(...first.items);
    const last = Math.min(first.totalPages || 1, 5);
    for (let index = 2; index <= last; index += 1) {
      const next = await api.getAppointmentsPaged({ ...base, page: index, pageSize: 100 });
      collected.push(...next.items);
    }
    setRows(patient ? collected.filter(item => item.patientId === patient.id) : collected);
  }, [branchId, date, patient]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    load().catch(err => { if (!cancelled) setError(getErrorMessage(err) || 'The practice board could not be loaded.'); });
    api.getChairs(branchId || undefined).then(chairs => {
      if (cancelled) return;
      setRooms(Object.fromEntries(chairs.map(chair => [chair.id, chair.roomNumber || chair.name])));
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [load, branchId]);

  const visits = useMemo(() => rows.filter(row => bucket(row.status) !== 'other'), [rows]);
  const counts = useMemo(() => ({
    noshow: visits.filter(row => bucket(row.status) === 'noshow').length,
    in: visits.filter(row => bucket(row.status) === 'in').length,
    out: visits.filter(row => bucket(row.status) === 'out').length,
    all: visits.filter(row => bucket(row.status) === 'in' || bucket(row.status) === 'out').length,
  }), [visits]);

  const providers = useMemo(() => {
    const map = new Map<string, string>();
    visits.forEach(row => { if (row.dentistId) map.set(row.dentistId, row.dentistName || row.dentistId); });
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [visits]);

  const visitTypes = useMemo(() => [...new Set(visits.map(row => row.type).filter(Boolean))].sort(), [visits]);

  const filtered = useMemo(() => {
    return visits
      .filter(row => view === 'all' ? bucket(row.status) !== 'noshow' : bucket(row.status) === view)
      .filter(row => !providerId || row.dentistId === providerId)
      .filter(row => !visitType || row.type === visitType)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [visits, view, providerId, visitType]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const from = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;

  useEffect(() => { setPage(1); }, [view, providerId, visitType, patient, date, pageSize]);

  useEffect(() => {
    let cancelled = false;
    api.getPracticeMenu(Boolean(patient), Boolean(selectedId), selectedId || undefined)
      .then(columns => { if (!cancelled) setMenu(columns); })
      .catch(() => { if (!cancelled) setMenu([]); });
    return () => { cancelled = true; };
  }, [patient, selectedId]);

  async function searchPatients() {
    const text = query.trim();
    if (!text) {
      setMatches([]);
      setSearchNote('Please enter the search value.');
      return;
    }
    setSearchNote('');
    try {
      const result = await api.getPatientsPaged({ search: text, page: 1, pageSize: 20 });
      const found = result.items.map(item => ({
        id: item.id,
        label: `${item.lastName}, ${item.firstName} · ${item.patientNumber}${item.phone ? ` · ${item.phone}` : ''}`,
      }));
      setMatches(found);
      if (found.length === 1) choosePatient(found[0]);
      if (found.length === 0) setSearchNote('No patient matched that search.');
    } catch (err: unknown) {
      setSearchNote(getErrorMessage(err) || 'Patient search failed.');
    }
  }

  function choosePatient(next: { id: string; label: string }) {
    setPatient(next);
    setQuery(next.label);
    setMatches([]);
    setSearchNote('');
    setView('all');
  }

  function clearPatient() {
    setPatient(null);
    setQuery('');
    setMatches([]);
    setSearchNote('');
    setView('in');
    setDate(todayIso());
    setSelectedId('');
    setMenuOpen(false);
  }

  async function removeVisit(row: Appointment) {
    if (row.id === 'apt-1793645564284') {
      setError('This check-in is kept and cannot be deleted.');
      return;
    }
    try {
      setBusyId(row.id);
      setError('');
      await api.updateAppointmentStatus(row.id, 'Cancelled');
      setSelectedId('');
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'The check-in could not be deleted.');
    } finally {
      setBusyId('');
    }
  }

  function runMenuItem(item: MenuColumn['items'][number]) {
    if (item.disabled) return;
    setMenuOpen(false);
    const row = rows.find(entry => entry.id === selectedId);
    const patientId = row?.patientId || patient?.id;
    if (item.url === 'checkout') {
      if (row) void checkOut(row);
      return;
    }
    if (item.url === 'delete-checkin') {
      if (row) void removeVisit(row);
      return;
    }
    if (item.url) onNavigate(item.url, patientId);
  }

  async function checkOut(row: Appointment) {
    try {
      setBusyId(row.id);
      setError('');
      await api.updateAppointmentStatus(row.id, 'Completed');
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Check-out failed.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#3dae78] bg-gradient-to-b from-[#f7fff9] via-[#b7e6cc] to-[#6fbf96] px-2 py-1.5 shadow-[inset_0_1px_0_#ffffff,inset_0_-2px_0_rgba(5,56,36,0.28),0_2px_3px_rgba(5,40,28,0.16)]">
        <div className="relative">
          <button type="button" aria-label="Open board menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#8fd4ae] bg-white text-[#053824] hover:bg-[#edf7f2]">
            <Menu size={16} />
          </button>
          {menuOpen && (
            <div className="absolute left-0 top-9 z-30 flex max-w-[720px] overflow-hidden rounded-md border border-[#8fd4ae] bg-white shadow-lg" onMouseDown={event => event.stopPropagation()}>
              {menu.length === 0 && <p className="px-4 py-3 text-xs text-slate-500">No menu items for this selection.</p>}
              {menu.map(column => (
                <div key={column.label} className="min-w-[180px] border-r border-[#d4f5e4] last:border-r-0">
                  <div className="border-b border-[#d4f5e4] bg-[#edf7f2] px-3 py-1.5 text-xs font-semibold text-[#053824]">{column.label}</div>
                  {column.items.map(item => (
                    <button key={item.id} type="button" disabled={item.disabled} onClick={() => runMenuItem(item)} className="block w-full px-3 py-1.5 text-left text-xs text-slate-800 hover:bg-[#d4f5e4] disabled:text-slate-300">{item.label}</button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={clearPatient} className="h-8 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50">Today</button>
        <span className="text-xs font-semibold text-slate-700">Patient</span>
        <div className="relative min-w-[240px] flex-1">
          <input
            value={query}
            onChange={event => { setQuery(event.target.value); setPatient(null); setSearchNote(''); }}
            onKeyDown={event => { if (event.key === 'Enter') void searchPatients(); }}
            placeholder="Name, MRN, DOS, or phone"
            className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
          />
          {(matches.length > 0 || searchNote) && (
            <div className="absolute left-0 right-0 top-9 z-20 max-h-64 overflow-auto rounded-md border border-slate-300 bg-white shadow-lg">
              {searchNote && <p className="px-3 py-2 text-xs text-slate-600">{searchNote}</p>}
              {matches.map(item => (
                <button key={item.id} type="button" onClick={() => choosePatient(item)} className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[#d4f5e4]">{item.label}</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" aria-label="Clear patient search" onClick={clearPatient} className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-600 text-white hover:bg-rose-700">
          <X size={14} />
        </button>
        <button type="button" aria-label="Search patients" onClick={() => void searchPatients()} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50">
          <Search size={14} />
        </button>
        <div className="ml-1 flex flex-wrap items-center gap-3">
          <Switch label="NoShow" count={counts.noshow} on={view === 'noshow'} onClick={() => setView('noshow')} />
          <Switch label="IN" count={counts.in} on={view === 'in'} onClick={() => setView('in')} />
          <Switch label="OUT" count={counts.out} on={view === 'out'} onClick={() => setView('out')} />
          <Switch label="ALL" count={counts.all} on={view === 'all'} onClick={() => setView('all')} />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="min-w-[1180px]">
          <div className={`${cols} border-b border-[#3dae78] bg-gradient-to-b from-[#e7f8ef] via-[#9ed9b8] to-[#5eae88] px-2 py-1 text-[11px] font-semibold text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-2px_0_rgba(5,56,36,0.22)]`}>
            <div>
              <div>Provider</div>
              <select value={providerId} onChange={event => setProviderId(event.target.value)} className="mt-0.5 h-7 w-full rounded border border-slate-300 bg-white px-1 text-xs font-normal">
                <option value="">All</option>
                {providers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>Room</div>
            <div>Nurse</div>
            <div>Patient</div>
            <div>
              <div>Visit</div>
              <select value={visitType} onChange={event => setVisitType(event.target.value)} className="mt-0.5 h-7 w-full rounded border border-slate-300 bg-white px-1 text-xs font-normal">
                <option value="">All</option>
                {visitTypes.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>Employer / Insurance</div>
            <div>Telemed</div>
            <div>EHR</div>
            <div>ORD</div>
            <div>OUT</div>
            <div>
              <div>DOS / LOC</div>
              <input
                type="date"
                value={patient ? '' : date}
                onChange={event => { setPatient(null); setQuery(''); setView('in'); setDate(event.target.value || todayIso()); }}
                className="mt-0.5 h-7 w-full rounded border border-slate-300 bg-white px-1 text-xs font-normal"
              />
            </div>
            <div>Time</div>
          </div>

          {error && <p className="px-3 py-2 text-xs text-rose-700">{error}</p>}

          {visible.length === 0 && !error && (
            <p className="px-6 py-16 text-center text-sm text-slate-500">No visits in this view. Check a patient in from the appointment board and they will appear here.</p>
          )}

          {visible.map(row => {
            const open = bucket(row.status) === 'in' || bucket(row.status) === 'out';
            const canLeave = bucket(row.status) === 'in';
            return (
              <div
                key={row.id}
                onClick={() => setSelectedId(row.id)}
                className={`${cols} cursor-pointer border-b border-slate-100 px-2 py-1.5 text-xs ${selectedId === row.id ? 'bg-[#d4f5e4]' : 'hover:bg-[#edf7f2]'}`}
              >
                <div className="truncate">{row.dentistName || '—'}</div>
                <div className="truncate">{rooms[row.chairId] || '—'}</div>
                <div>—</div>
                <div className="truncate font-medium text-slate-800">{row.patientName}</div>
                <div className="truncate">{row.type}</div>
                <div className="truncate text-slate-500">—</div>
                <div className="text-slate-500">—</div>
                <div>
                  <button type="button" title={open ? 'Open EHR' : 'Check the visit in before opening the chart'} disabled={!open} onClick={event => { event.stopPropagation(); navigate(`/ehr/${row.id}`); }} className={`inline-flex h-6 items-center rounded px-1.5 text-[10px] font-bold ${open ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-slate-200 text-slate-400'}`}>
                    EHR
                  </button>
                </div>
                <div>
                  <button type="button" title="Open treatment plan" disabled={!open} onClick={event => { event.stopPropagation(); onOpenOrders(row.patientId); }} className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-white text-[#05825D] disabled:text-slate-300">
                    <ClipboardList size={13} />
                  </button>
                </div>
                <div>
                  <button type="button" title={canLeave ? 'Check out' : 'Checked out'} disabled={!canLeave || busyId === row.id} onClick={event => { event.stopPropagation(); void checkOut(row); }} className={`inline-flex h-6 w-6 items-center justify-center rounded border ${bucket(row.status) === 'out' ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-slate-300 bg-white text-slate-700'} disabled:text-slate-300`}>
                    <LogOut size={13} />
                  </button>
                </div>
                <div>{showDate(row.date)}</div>
                <div>{row.startTime}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex h-8 shrink-0 items-center justify-center gap-3 border-t border-slate-200 text-xs text-slate-500">
        <span>{from} of {filtered.length}</span>
        <button type="button" aria-label="First page" disabled={safePage <= 1} onClick={() => setPage(1)} className="disabled:text-slate-300"><ChevronsLeft size={14} /></button>
        <button type="button" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="disabled:text-slate-300"><ChevronLeft size={14} /></button>
        <button type="button" aria-label="Next page" disabled={safePage >= pages} onClick={() => setPage(value => value + 1)} className="disabled:text-slate-300"><ChevronRight size={14} /></button>
        <button type="button" aria-label="Last page" disabled={safePage >= pages} onClick={() => setPage(pages)} className="disabled:text-slate-300"><ChevronsRight size={14} /></button>
        <select value={pageSize} onChange={event => setPageSize(Number(event.target.value))} className="h-6 rounded border border-slate-300 bg-white px-1">
          {[15, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </div>
    </div>
  );
}
