import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Clock,
  Eye,
  History,
  Printer,
  Search,
  Stethoscope,
} from 'lucide-react';
import { StatusBadge, type StatusTone } from '../../../components/ui';
import { getErrorMessage } from '../../../lib/errors';
import { api } from '../../../services/api';
import type { Appointment, AppointmentStatus, Branch, ClinicalEncounter, Patient } from '../../../types/dental';
import { escapeHtml, printSlip } from './printSlip';
import { SummaryDialog } from './SummaryDialog';

interface VisitsEncountersPanelProps {
  patient: Patient;
  appointments: Appointment[];
  encounters: ClinicalEncounter[];
  branches: Branch[];
  canManageAppointments: boolean;
  onBookAppointment: () => void;
  onAppointmentChanged: (appointment: Appointment) => void;
  onOpenEncounter: (encounter: ClinicalEncounter) => void;
}

const CLOSED_STATUSES: AppointmentStatus[] = ['Completed', 'Cancelled', 'No Show'];
const STATUS_OPTIONS: AppointmentStatus[] = ['Scheduled', 'Confirmed', 'Checked In', 'In Chair', 'Completed', 'Cancelled', 'No Show'];

const statusTone: Record<AppointmentStatus, StatusTone> = {
  Scheduled: 'warning',
  Confirmed: 'info',
  'Checked In': 'info',
  'In Chair': 'success',
  Completed: 'success',
  Cancelled: 'danger',
  'No Show': 'neutral',
};

const localToday = () => new Date().toLocaleDateString('en-CA');

const formatDate = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
};

const formatTime = (time?: string) => {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h)) return time;
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

const chairLabel = (chairId?: string) => (chairId ? chairId.replace(/^c-/, 'Chair ') : 'Not assigned');

const reasonOf = (appointment: Appointment) => appointment.chiefComplaint || appointment.notes || '';

export const VisitsEncountersPanel: React.FC<VisitsEncountersPanelProps> = ({
  patient,
  appointments,
  encounters,
  branches,
  canManageAppointments,
  onBookAppointment,
  onAppointmentChanged,
  onOpenEncounter,
}) => {
  const today = localToday();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [viewing, setViewing] = useState<Appointment | null>(null);
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const branchName = (branchId: string) => branches.find(b => b.id === branchId)?.name || 'Main clinic';

  const { upcoming, past, current } = useMemo(() => {
    const isOpen = (a: Appointment) => a.date >= today && !CLOSED_STATUSES.includes(a.status);
    const byStart = (a: Appointment, b: Appointment) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`);
    return {
      upcoming: appointments.filter(isOpen).sort(byStart),
      past: appointments.filter(a => !isOpen(a)).sort((a, b) => byStart(b, a)),
      current: appointments.filter(a => a.date === today && a.status !== 'Completed' && a.status !== 'Cancelled').sort(byStart)[0],
    };
  }, [appointments, today]);

  const matches = (a: Appointment) => {
    const term = search.trim().toLowerCase();
    const textMatch = !term || [a.dentistName, a.type, reasonOf(a), a.appointmentNumber].some(v => v?.toLowerCase().includes(term));
    return textMatch && (statusFilter === 'All' || a.status === statusFilter);
  };
  const filteredUpcoming = upcoming.filter(matches);
  const filteredPast = past.filter(matches);
  const lastVisit = past.find(a => a.status === 'Completed') ?? past[0];
  const nextVisit = upcoming.find(a => a.date > today) ?? upcoming.find(a => a !== current);

  const closeDialogs = () => {
    setRescheduling(null);
    setCancelling(null);
    setReason('');
    setError('');
  };

  const openReschedule = (a: Appointment) => {
    setRescheduling(a);
    setNewDate(a.date);
    setNewTime(a.startTime);
    setReason('');
    setError('');
  };

  const saveReschedule = async () => {
    if (!rescheduling) return;
    if (!newDate || !newTime) {
      setError('Choose the new date and time.');
      return;
    }
    if (newDate < today) {
      setError('The new date cannot be in the past.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await api.rescheduleBoardAppointment(rescheduling.id, {
        date: newDate,
        startTime: newTime,
        durationMinutes: rescheduling.durationMinutes,
        dentistId: rescheduling.dentistId,
        chairId: rescheduling.chairId,
        reason: reason.trim() || undefined,
        visitType: rescheduling.type,
        notes: rescheduling.notes,
        priority: rescheduling.priority,
      });
      onAppointmentChanged(updated);
      closeDialogs();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'The appointment could not be rescheduled.'));
    } finally {
      setSaving(false);
    }
  };

  const saveCancel = async () => {
    if (!cancelling) return;
    if (!reason.trim()) {
      setError('Enter the reason for cancelling.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await api.setBoardAppointmentStatus(cancelling.id, 'Cancelled', reason.trim());
      onAppointmentChanged(updated);
      closeDialogs();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'The appointment could not be cancelled.'));
    } finally {
      setSaving(false);
    }
  };

  const printAppointment = (a: Appointment) => {
    printSlip(
      `Appointment ${a.appointmentNumber}`,
      `<div class="head"><div><h1>Appointment Slip</h1><div class="sub">${escapeHtml(branchName(a.branchId))}</div></div><div class="sub">${escapeHtml(a.appointmentNumber)}</div></div>
       <div class="grid">
         <div><div class="label">Patient</div><div class="value">${escapeHtml(`${patient.firstName} ${patient.lastName}`)}</div></div>
         <div><div class="label">Patient No.</div><div class="value">${escapeHtml(patient.patientNumber)}</div></div>
         <div><div class="label">Date</div><div class="value">${escapeHtml(formatDate(a.date))}</div></div>
         <div><div class="label">Time</div><div class="value">${escapeHtml(`${formatTime(a.startTime)} – ${formatTime(a.endTime)} (${a.durationMinutes} min)`)}</div></div>
         <div><div class="label">Dentist</div><div class="value">${escapeHtml(a.dentistName)}</div></div>
         <div><div class="label">Chair</div><div class="value">${escapeHtml(chairLabel(a.chairId))}</div></div>
         <div><div class="label">Visit type</div><div class="value">${escapeHtml(a.type)}</div></div>
         <div><div class="label">Status</div><div class="value">${escapeHtml(a.status)}</div></div>
       </div>
       ${reasonOf(a) ? `<div class="note"><div class="label">Reason / notes</div>${escapeHtml(reasonOf(a))}</div>` : ''}
       <div class="note">Please arrive 10 minutes before your appointment time.</div>`
    );
  };

  const summaryCard = (
    label: string,
    caption: string,
    icon: React.ReactNode,
    appointment: Appointment | undefined,
    emptyTitle: string,
    emptyText: string,
    badge?: React.ReactNode
  ) => (
    <div className="rounded-sm border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
          <div className="text-[13px] font-semibold text-slate-900">{appointment ? formatDate(appointment.date) : emptyTitle}</div>
          <div className="text-[10px] text-slate-500">{caption}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-[#edf7f2] text-[#05825D]">{icon}</span>
          {badge}
        </div>
      </div>
      <div className="mt-2 border-t border-slate-100 pt-2 text-[11px]">
        {appointment ? (
          <div className="space-y-0.5">
            <div className="font-semibold text-slate-800">{formatTime(appointment.startTime)} · {appointment.type}</div>
            <div className="text-slate-500">{appointment.dentistName} · {chairLabel(appointment.chairId)}</div>
            <StatusBadge label={appointment.status} tone={statusTone[appointment.status]} />
          </div>
        ) : (
          <span className="text-slate-400">{emptyText}</span>
        )}
      </div>
    </div>
  );

  const actionButton = (title: string, icon: React.ReactNode, onClick: () => void, danger = false) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`grid h-6 w-6 place-items-center rounded-sm border ${danger ? 'border-rose-200 text-rose-600 hover:bg-rose-50' : 'border-slate-200 text-slate-600 hover:bg-[#edf7f2] hover:text-[#05825D]'}`}
    >
      {icon}
    </button>
  );

  const emptyBlock = (title: string, text?: string) => (
    <div className="flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center">
      <CalendarDays className="h-6 w-6 text-slate-300" />
      <div className="text-[12px] font-semibold text-slate-600">{title}</div>
      {text && <div className="text-[11px] text-slate-400">{text}</div>}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {summaryCard('Past appointment', 'Previous encounter', <History className="h-4 w-4" />, lastVisit, 'No past visits', 'No past visits recorded')}
        {summaryCard(
          'Current appointment',
          current ? 'Today' : 'None today',
          <CalendarCheck2 className="h-4 w-4" />,
          current,
          'None Today',
          'No appointments scheduled for today',
          <span className={`rounded px-1.5 text-[9px] font-black ${current ? 'bg-[#05825D] text-white' : 'bg-slate-100 text-slate-500'}`}>{current ? 'TODAY' : 'NONE TODAY'}</span>
        )}
        {summaryCard('Next appointment', 'Upcoming visit', <CalendarClock className="h-4 w-4" />, nextVisit, 'Not booked', 'No upcoming appointment booked')}
      </div>

      <div className="flex flex-col gap-2 rounded-sm border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.06)] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[13px] font-semibold text-slate-900">Patient Appointments Schedule & History</div>
          <div className="text-[11px] text-slate-500">Consultations, reviews, follow-ups, and procedure visits</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search dentist/reason..."
              className="h-8 w-52 rounded-sm border border-slate-300 pl-7 pr-2 text-[11px] outline-none focus:border-[#05825D]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'All' | AppointmentStatus)}
            className="h-8 rounded-sm border border-slate-300 px-2 text-[11px] outline-none focus:border-[#05825D]"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {canManageAppointments && (
            <button
              type="button"
              onClick={onBookAppointment}
              className="flex h-8 items-center gap-1.5 rounded-sm border border-[#036348] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[11px] font-semibold text-white"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Book Appointment
            </button>
          )}
        </div>
      </div>

      <section className="rounded-sm border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#f6fbf8] px-3 py-2">
          <div>
            <div className="text-[12px] font-semibold text-slate-900">Upcoming & Active Appointments ({filteredUpcoming.length})</div>
            <div className="text-[10px] text-slate-500">Scheduled visits and patients currently in the clinic</div>
          </div>
        </div>
        <div className="p-3">
          {filteredUpcoming.length === 0 ? (
            emptyBlock('No upcoming appointments scheduled', canManageAppointments ? 'Click "Book Appointment" to schedule a visit.' : undefined)
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[11px]">
                <thead className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5">Date & Time</th>
                    <th className="px-2 py-1.5">Dentist</th>
                    <th className="px-2 py-1.5">Branch</th>
                    <th className="px-2 py-1.5">Visit Type</th>
                    <th className="px-2 py-1.5">Chair</th>
                    <th className="px-2 py-1.5">Status</th>
                    <th className="px-2 py-1.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUpcoming.map(a => (
                    <tr key={a.id} className="hover:bg-[#f6fbf8]">
                      <td className="px-2 py-1.5">
                        <div className="font-semibold text-slate-900">{formatDate(a.date)}</div>
                        <div className="flex items-center gap-1 text-slate-500"><Clock className="h-3 w-3" />{formatTime(a.startTime)} · {a.durationMinutes} min</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="font-semibold text-slate-800">{a.dentistName}</div>
                        {reasonOf(a) && <div className="max-w-[220px] truncate text-slate-500">{reasonOf(a)}</div>}
                      </td>
                      <td className="px-2 py-1.5 text-slate-600">{branchName(a.branchId)}</td>
                      <td className="px-2 py-1.5 text-slate-700">{a.type}</td>
                      <td className="px-2 py-1.5 text-slate-600">{chairLabel(a.chairId)}</td>
                      <td className="px-2 py-1.5"><StatusBadge label={a.status} tone={statusTone[a.status]} /></td>
                      <td className="px-2 py-1.5">
                        <div className="flex justify-end gap-1">
                          {actionButton('View', <Eye className="h-3.5 w-3.5" />, () => setViewing(a))}
                          {actionButton('Print slip', <Printer className="h-3.5 w-3.5" />, () => printAppointment(a))}
                          {canManageAppointments && (a.status === 'Scheduled' || a.status === 'Confirmed') && (
                            <>
                              {actionButton('Reschedule', <CalendarClock className="h-3.5 w-3.5" />, () => openReschedule(a))}
                              {actionButton('Cancel', <Ban className="h-3.5 w-3.5" />, () => { setCancelling(a); setReason(''); setError(''); }, true)}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-sm border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-200 bg-[#f6fbf8] px-3 py-2">
          <div className="text-[12px] font-semibold text-slate-900">Appointment History ({filteredPast.length})</div>
          <div className="text-[10px] text-slate-500">Past visits, completions, cancellations, and no-shows</div>
        </div>
        <div className="p-3">
          {filteredPast.length === 0 ? (
            emptyBlock('No prior appointment records found.')
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[11px]">
                <thead className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5">Date</th>
                    <th className="px-2 py-1.5">Dentist & Branch</th>
                    <th className="px-2 py-1.5">Visit Type</th>
                    <th className="px-2 py-1.5">Reason</th>
                    <th className="px-2 py-1.5">Outcome / Notes</th>
                    <th className="px-2 py-1.5">Status</th>
                    <th className="px-2 py-1.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPast.map(a => (
                    <tr key={a.id} className="hover:bg-[#f6fbf8]">
                      <td className="px-2 py-1.5">
                        <div className="font-semibold text-slate-900">{formatDate(a.date)}</div>
                        <div className="text-slate-500">{formatTime(a.startTime)}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="font-semibold text-slate-800">{a.dentistName}</div>
                        <div className="text-slate-500">{branchName(a.branchId)}</div>
                      </td>
                      <td className="px-2 py-1.5 text-slate-700">{a.type}</td>
                      <td className="max-w-[180px] truncate px-2 py-1.5 text-slate-600">{a.chiefComplaint || '—'}</td>
                      <td className="max-w-[200px] truncate px-2 py-1.5 text-slate-600">{a.notes || '—'}</td>
                      <td className="px-2 py-1.5"><StatusBadge label={a.status} tone={statusTone[a.status]} /></td>
                      <td className="px-2 py-1.5">
                        <div className="flex justify-end gap-1">
                          {actionButton('View', <Eye className="h-3.5 w-3.5" />, () => setViewing(a))}
                          {actionButton('Print slip', <Printer className="h-3.5 w-3.5" />, () => printAppointment(a))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-sm border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-200 bg-[#f6fbf8] px-3 py-2">
          <div className="text-[12px] font-semibold text-slate-900">Clinical Encounters ({encounters.length})</div>
          <div className="text-[10px] text-slate-500">Examination notes, diagnoses, and signed consultation records</div>
        </div>
        <div className="space-y-2 p-3">
          {encounters.length === 0 ? (
            emptyBlock('No clinical encounters recorded.')
          ) : (
            [...encounters].sort((a, b) => b.date.localeCompare(a.date)).map(enc => (
              <button
                key={enc.id}
                type="button"
                onClick={() => onOpenEncounter(enc)}
                className="flex w-full items-start justify-between gap-3 rounded-sm border border-slate-200 px-3 py-2 text-left hover:border-[#8fd4ae] hover:bg-[#f6fbf8]"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-[#05825D]" />
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-semibold text-slate-900">{enc.chiefComplaint || enc.encounterNumber}</div>
                    {enc.diagnoses?.length > 0 && <div className="truncate text-[11px] text-slate-600">{enc.diagnoses.join(', ')}</div>}
                  </div>
                </div>
                <div className="shrink-0 text-right text-[11px] text-slate-500">
                  <div className="font-semibold text-slate-700">{formatDate(enc.date)}</div>
                  <div>{enc.dentistName}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      {viewing && (
        <SummaryDialog
          title={`Appointment Slip · ${viewing.appointmentNumber}`}
          icon={<CalendarDays className="h-4 w-4" />}
          onClose={() => setViewing(null)}
          onSave={() => printAppointment(viewing)}
          saveLabel="Print"
          saveIcon={<Printer className="h-3.5 w-3.5" />}
          footer={branchName(viewing.branchId)}
        >
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Date', formatDate(viewing.date)],
              ['Time', `${formatTime(viewing.startTime)} – ${formatTime(viewing.endTime)}`],
              ['Duration', `${viewing.durationMinutes} min`],
              ['Dentist', viewing.dentistName],
              ['Visit type', viewing.type],
              ['Chair', chairLabel(viewing.chairId)],
              ['Priority', viewing.priority],
              ['Check-in', viewing.checkInNumber || '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-[10px] font-bold uppercase text-slate-500">{label}</div>
                <div className="font-semibold text-slate-900">{value}</div>
              </div>
            ))}
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Status</div>
              <StatusBadge label={viewing.status} tone={statusTone[viewing.status]} />
            </div>
          </div>
          {viewing.chiefComplaint && (
            <div className="mt-3 rounded-sm border border-slate-200 bg-slate-50 p-2">
              <div className="text-[10px] font-bold uppercase text-slate-500">Chief complaint</div>
              {viewing.chiefComplaint}
            </div>
          )}
          {viewing.notes && (
            <div className="mt-2 whitespace-pre-wrap rounded-sm border border-slate-200 bg-slate-50 p-2">
              <div className="text-[10px] font-bold uppercase text-slate-500">Notes</div>
              {viewing.notes}
            </div>
          )}
        </SummaryDialog>
      )}

      {rescheduling && (
        <SummaryDialog
          title={`Reschedule · ${rescheduling.appointmentNumber}`}
          icon={<CalendarClock className="h-4 w-4" />}
          onClose={closeDialogs}
          onSave={() => void saveReschedule()}
          saveLabel="Reschedule"
          saving={saving}
          footer="Chair and dentist availability is checked by the appointment board."
        >
          <div className="mb-3 rounded-sm border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-600">
            Current: <strong className="text-slate-900">{formatDate(rescheduling.date)} at {formatTime(rescheduling.startTime)}</strong> with {rescheduling.dentistName}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500">New date</span>
              <input type="date" min={today} value={newDate} onChange={e => setNewDate(e.target.value)} className="h-8 w-full rounded-sm border border-slate-300 px-2 outline-none focus:border-[#05825D]" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500">New time</span>
              <input type="time" step={300} value={newTime} onChange={e => setNewTime(e.target.value)} className="h-8 w-full rounded-sm border border-slate-300 px-2 outline-none focus:border-[#05825D]" />
            </label>
          </div>
          <label className="mt-3 block space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Reason</span>
            <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} maxLength={500} className="w-full rounded-sm border border-slate-300 p-2 outline-none focus:border-[#05825D]" placeholder="Why is this visit being moved?" />
          </label>
          {error && <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600"><AlertCircle className="h-3.5 w-3.5" />{error}</div>}
        </SummaryDialog>
      )}

      {cancelling && (
        <SummaryDialog
          title={`Cancel · ${cancelling.appointmentNumber}`}
          icon={<Ban className="h-4 w-4" />}
          onClose={closeDialogs}
          onSave={() => void saveCancel()}
          saveLabel="Cancel Visit"
          saveIcon={<Ban className="h-3.5 w-3.5" />}
          saving={saving}
          footer="The clinic cancellation rules are applied when you save."
        >
          <div className="mb-3 rounded-sm border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-800">
            {formatDate(cancelling.date)} at {formatTime(cancelling.startTime)} · {cancelling.type} with {cancelling.dentistName}
          </div>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Cancellation reason</span>
            <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} maxLength={500} className="w-full rounded-sm border border-slate-300 p-2 outline-none focus:border-[#05825D]" placeholder="Patient request, clinic change, illness..." />
          </label>
          {error && <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600"><AlertCircle className="h-3.5 w-3.5" />{error}</div>}
        </SummaryDialog>
      )}
    </div>
  );
};
