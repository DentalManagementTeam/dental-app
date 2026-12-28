import React, { useCallback, useEffect, useState } from 'react';
import { PhoneCall, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

export interface QueueTicket {
  id: string;
  queueNumber: string;
  patientName: string;
  appointmentTime?: string;
  arrivalTimeUtc: string;
  queueEntryTimeUtc: string;
  waitingMinutes: number;
  elapsedServiceMinutes?: number;
  visitType: string;
  priority: string;
  status: string;
  dentistId?: string;
  dentistName?: string;
  chairId?: string;
  chairName?: string;
  recallCount: number;
  recommendation?: string;
}

export interface QueueDashboard {
  branchId: string;
  date: string;
  nextRecommendation?: string;
  kpis: {
    checkedIn: number;
    waiting: number;
    called: number;
    inConsultation: number;
    inTreatment: number;
    completed: number;
    averageWaitMinutes: number;
    longestWaitMinutes: number;
    availableDentists: number;
    availableChairs: number;
    emergency: number;
    noShow: number;
  };
  waiting: QueueTicket[];
  active: QueueTicket[];
  chairs: { id: string; name: string; status: string; occupantName?: string; queueNumber?: string }[];
  dentists: { id: string; name: string }[];
  visitTypes: string[];
}

const card = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const field = 'h-8 w-full border border-slate-300 bg-white px-2 text-xs';
const priorities = ['Emergency', 'Clinically urgent', 'Priority assistance', 'Scheduled appointment', 'Standard walk-in'];

function clock(value?: string) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function minutes(value: number) {
  if (value < 60) return `${value} min`;
  return `${Math.floor(value / 60)}h ${value % 60}m`;
}

export function QueueDashboardView({ branchId }: { branchId: string }) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [date, setDate] = useState(today);
  const [dentistId, setDentistId] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [visitType, setVisitType] = useState('');
  const [board, setBoard] = useState<QueueDashboard | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [assignDentist, setAssignDentist] = useState('');
  const [assignChair, setAssignChair] = useState('');
  const [nextPriority, setNextPriority] = useState('Clinically urgent');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!branchId) return;
    const data = await api.getQueueDashboard({ branchId, date, dentistId, status, priority, visitType });
    setBoard(data);
    setSelectedId(current => data.waiting.some(item => item.id === current) || data.active.some(item => item.id === current) ? current : data.waiting[0]?.id || data.active[0]?.id || '');
  }, [branchId, date, dentistId, status, priority, visitType]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    load().catch(err => { if (!cancelled) setError(getErrorMessage(err) || 'The queue could not be loaded.'); });
    const timer = window.setInterval(() => { load().catch(() => undefined); }, 20000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [load]);

  const selected = board?.waiting.find(item => item.id === selectedId) || board?.active.find(item => item.id === selectedId);

  async function run(work: () => Promise<unknown>) {
    try {
      setBusy(true);
      setError('');
      await work();
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'That queue action failed.');
    } finally {
      setBusy(false);
    }
  }

  const kpis = board?.kpis;
  const metrics = [
    ['Checked in', kpis?.checkedIn ?? 0],
    ['Waiting', kpis?.waiting ?? 0],
    ['Called', kpis?.called ?? 0],
    ['In consultation', kpis?.inConsultation ?? 0],
    ['In treatment', kpis?.inTreatment ?? 0],
    ['Completed', kpis?.completed ?? 0],
    ['Average wait', kpis ? minutes(kpis.averageWaitMinutes) : '0 min'],
    ['Longest wait', kpis ? minutes(kpis.longestWaitMinutes) : '0 min'],
    ['Dentists free', kpis?.availableDentists ?? 0],
    ['Chairs free', kpis?.availableChairs ?? 0],
    ['Emergency', kpis?.emergency ?? 0],
    ['No show', kpis?.noShow ?? 0],
  ];

  return (
    <div className="space-y-3 text-slate-800">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#053824]">Patient Queue</h1>
          <p className="text-xs text-slate-500">Tickets are created when a patient is checked in. Completing a ticket does not close the clinical note.</p>
        </div>
        <button type="button" onClick={() => load().catch(err => setError(getErrorMessage(err)))} className="flex h-8 items-center gap-1 border border-slate-300 bg-white px-2 text-xs font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className={`${card} grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6`}>
        <label className="text-[11px] text-slate-600">Date<input type="date" value={date} onChange={event => setDate(event.target.value)} className={field} /></label>
        <label className="text-[11px] text-slate-600">Dentist
          <select value={dentistId} onChange={event => setDentistId(event.target.value)} className={field}>
            <option value="">All dentists</option>
            {board?.dentists.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="text-[11px] text-slate-600">Status
          <select value={status} onChange={event => setStatus(event.target.value)} className={field}>
            <option value="">All open</option>
            {['Waiting', 'Called', 'Arrived at Chair', 'In Consultation', 'Treatment In Progress', 'Temporarily On Hold', 'Transferred'].map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-[11px] text-slate-600">Priority
          <select value={priority} onChange={event => setPriority(event.target.value)} className={field}>
            <option value="">All priorities</option>
            {priorities.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-[11px] text-slate-600">Visit
          <select value={visitType} onChange={event => setVisitType(event.target.value)} className={field}>
            <option value="">All visits</option>
            {board?.visitTypes.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="button" disabled={busy || !branchId} onClick={() => run(() => api.callNextQueuePatient(branchId, date))} className="flex h-8 w-full items-center justify-center gap-1 bg-[#05825D] px-2 text-xs font-semibold text-white disabled:opacity-50">
            <PhoneCall className="h-3.5 w-3.5" /> Call next
          </button>
        </div>
      </div>

      {board?.nextRecommendation && <div className="border border-[#8fd4ae] bg-[#edf7f2] px-3 py-2 text-xs text-[#053824]">{board.nextRecommendation}</div>}
      {error && <div className="border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
        {metrics.map(([label, value]) => (
          <div key={label} className={card}>
            <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
            <div className="text-lg font-bold text-[#053824]">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_280px]">
        <section className={`${card} min-w-0`}>
          <h2 className="mb-2 text-sm font-semibold">Waiting</h2>
          <div className="space-y-2">
            {board?.waiting.length ? board.waiting.map(ticket => (
              <button key={ticket.id} type="button" onClick={() => setSelectedId(ticket.id)} className={`block w-full border p-2 text-left ${selectedId === ticket.id ? 'border-[#8fd4ae] bg-[#d4f5e4]' : 'border-slate-300 bg-white'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold">{ticket.queueNumber}</span>
                  <span className="text-[10px] font-semibold text-[#05825D]">{ticket.status}</span>
                </div>
                <div className="text-xs font-semibold">{ticket.patientName}</div>
                <div className="text-[11px] text-slate-500">{ticket.visitType || 'Visit'} · {ticket.priority}</div>
                <div className="text-[11px] text-slate-500">Appointment {ticket.appointmentTime || '—'} · Arrived {clock(ticket.arrivalTimeUtc)} · Wait {minutes(ticket.waitingMinutes)}</div>
                <div className="text-[11px] text-slate-500">{ticket.dentistName || 'Unassigned'}{ticket.chairName ? ` · ${ticket.chairName}` : ''}</div>
                {ticket.recommendation && <div className="mt-1 text-[11px] font-medium text-[#053824]">{ticket.recommendation}</div>}
              </button>
            )) : <p className="text-xs text-slate-500">No one is waiting for this filter. Check a patient in to open a ticket.</p>}
          </div>
        </section>

        <section className={`${card} min-w-0`}>
          <h2 className="mb-2 text-sm font-semibold">Active treatment</h2>
          <div className="space-y-2">
            {board?.active.length ? board.active.map(ticket => (
              <button key={ticket.id} type="button" onClick={() => setSelectedId(ticket.id)} className={`block w-full border p-2 text-left ${selectedId === ticket.id ? 'border-[#8fd4ae] bg-[#d4f5e4]' : 'border-slate-300 bg-white'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{ticket.dentistName || 'Dentist'}</span>
                  <span className="font-mono text-xs">{ticket.queueNumber}</span>
                </div>
                <div className="text-xs">{ticket.patientName} · {ticket.chairName || 'No chair'}</div>
                <div className="text-[11px] text-slate-500">{ticket.visitType} · {ticket.status}</div>
                <div className="text-[11px] text-slate-500">In chair {ticket.elapsedServiceMinutes ?? 0} min</div>
              </button>
            )) : <p className="text-xs text-slate-500">No chair is in use for this filter.</p>}
          </div>
        </section>

        <section className={`${card} space-y-2`}>
          <h2 className="text-sm font-semibold">Actions</h2>
          <p className="text-[11px] text-slate-500">{selected ? `${selected.queueNumber} · ${selected.patientName}` : 'Select a ticket.'}</p>
          <div className="grid grid-cols-2 gap-1">
            {[
              ['call', 'Call'],
              ['recall', 'Recall'],
              ['skip', 'Skip'],
              ['arrive', 'At chair'],
              ['start', 'Start consult'],
              ['treatment', 'Start treatment'],
              ['hold', 'Hold'],
              ['resume', 'Resume'],
              ['complete', 'Complete'],
              ['noshow', 'No show'],
            ].map(([action, label]) => (
              <button key={action} type="button" disabled={busy || !selected} onClick={() => selected && run(() => api.actOnQueueTicket(selected.id, action, { reason }))} className="h-8 border border-slate-300 bg-white text-[11px] font-semibold hover:bg-[#edf7f2] disabled:opacity-40">
                {label}
              </button>
            ))}
          </div>
          <label className="block text-[11px] text-slate-600">Reason
            <input value={reason} onChange={event => setReason(event.target.value)} className={field} placeholder="Required for hold, cancel, and priority" />
          </label>
          <button type="button" disabled={busy || !selected} onClick={() => selected && run(() => api.actOnQueueTicket(selected.id, 'cancel', { reason }))} className="h-8 w-full bg-rose-600 text-[11px] font-semibold text-white disabled:opacity-40">Cancel ticket</button>
          <label className="block text-[11px] text-slate-600">Assign dentist
            <select value={assignDentist} onChange={event => setAssignDentist(event.target.value)} className={field}>
              <option value="">Choose</option>
              {board?.dentists.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="block text-[11px] text-slate-600">Assign chair
            <select value={assignChair} onChange={event => setAssignChair(event.target.value)} className={field}>
              <option value="">Choose</option>
              {board?.chairs.map(item => <option key={item.id} value={item.id}>{item.name} ({item.status})</option>)}
            </select>
          </label>
          <button type="button" disabled={busy || !selected} onClick={() => selected && run(() => api.actOnQueueTicket(selected.id, 'assign', { dentistId: assignDentist || undefined, chairId: assignChair || undefined, reason }))} className="h-8 w-full bg-[#05825D] text-[11px] font-semibold text-white disabled:opacity-40">Assign</button>
          <label className="block text-[11px] text-slate-600">Priority
            <select value={nextPriority} onChange={event => setNextPriority(event.target.value)} className={field}>
              {priorities.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy || !selected} onClick={() => selected && run(() => api.actOnQueueTicket(selected.id, 'priority', { priority: nextPriority, reason }))} className="h-8 w-full border border-[#05825D] text-[11px] font-semibold text-[#05825D] disabled:opacity-40">Change priority</button>
        </section>
      </div>
    </div>
  );
}
