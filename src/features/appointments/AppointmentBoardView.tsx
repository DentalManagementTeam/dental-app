import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Eye, Menu, Printer, Settings, UserRound, X } from 'lucide-react';
import { Appointment, Branch, DentalChair, Patient, User } from '../../types/dental';
import { api, AppointmentBoardPayload, BoardBlock, BoardHistoryRow } from '../../services/api';
import { CatalogSheet, CasesSheet, ReportSheet, SheetId, StatusPrompt, TodaySheet, ToolsMenu, VisitsSheet, WalkInSheet } from './AppointmentBoardPanels';
import { BlockSchedulePanel, MakeAppointmentPanel } from './AppointmentMakeBlock';
import { MultipleAppointmentsBoard, type MultipleDraft } from './MultipleAppointmentsBoard';
import { CheckInDrawer } from './CheckInDrawer';
import { AppointmentSetupScreen } from './AppointmentSetupScreen';
import { AppointmentResourcesScreen } from './AppointmentResourcesScreen';
import { PatientListView } from '../patients/PatientListView';
import { getErrorMessage } from '../../lib/errors';

interface AppointmentBoardProps {
  appointments: Appointment[];
  patients: Patient[];
  dentists: User[];
  chairs: DentalChair[];
  branches: Branch[];
  activeBranchId: string;
  onChanged: () => Promise<void> | void;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
  appointmentsWarning?: string | null;
  preselectedPatientId?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const raised = 'relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_0_rgba(0,0,0,0.28),1px_1px_0_rgba(15,23,42,0.22)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/50 before:to-transparent active:translate-y-px active:shadow-[inset_0_2px_3px_rgba(0,0,0,0.35)]';
const glass = 'relative overflow-hidden border-[#b8ebb0] bg-gradient-to-b from-[#fbfff6] via-[#e7fcd8] to-[#c4f0b8] text-[#053824] shadow-[inset_0_1px_0_#fff,inset_0_-2px_0_rgba(50,130,40,0.16),0_1px_2px_rgba(15,23,42,0.08)] before:pointer-events-none before:absolute before:inset-x-[3px] before:top-[2px] before:h-[55%] before:rounded-[2px] before:bg-gradient-to-b before:from-white/90 before:via-white/45 before:to-transparent after:pointer-events-none after:absolute after:inset-x-1 after:top-0 after:h-px after:bg-white active:translate-y-px active:shadow-[inset_0_2px_4px_rgba(40,120,30,0.22)]';
const COLORS: Record<string, string> = {
  Scheduled: '#FF92CC',
  Confirmed: '#D4CDCA',
  'Checked In': '#DBC3DF',
  'In Chair': '#C9F8EA',
  Completed: '#4BE34B',
  Cancelled: '#E1EEAD',
  'No Show': '#EA8AAC',
  Rescheduled: '#C2CD87',
};
const LEGEND = [
  ['Pending', '#FF92CC'],
  ['Confirmed', '#D4CDCA'],
  ['Check In', '#DBC3DF'],
  ['Seen', '#C9F8EA'],
  ['Check Out', '#4BE34B'],
  ['Cancel', '#E1EEAD'],
  ['No Show', '#EA8AAC'],
  ['Reschedule', '#C2CD87'],
] as const;

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function parseIso(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function toIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function shiftDate(iso: string, days: number) {
  const date = parseIso(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
}
function addMonths(iso: string, count: number) {
  const date = parseIso(iso);
  date.setMonth(date.getMonth() + count);
  return toIso(date);
}
function minutes(value: string) {
  const [h, m] = (value || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

type SlotMenuEntry = { key: string; label: string; children?: SlotMenuEntry[]; run?: () => void };

function isSlotAhead(date: string, time: string) {
  const today = todayIso();
  if (date > today) return true;
  if (date < today) return false;
  const now = new Date();
  return minutes(time) > now.getHours() * 60 + now.getMinutes();
}

function isTodayOrFuture(date: string) {
  return (date || '').slice(0, 10) >= todayIso();
}

function isClosedVisit(status: string) {
  return status === 'No Show' || status === 'Completed' || status === 'Cancelled';
}

function isArrivalLocked(status: string) {
  return status === 'Checked In' || status === 'In Chair' || isClosedVisit(status);
}

function visitMenuLabel(appointment: Appointment) {
  return appointment.type ? `${appointment.patientName} - ${appointment.type}` : appointment.patientName;
}
function clock(value: string) {
  const total = minutes(value);
  const suffix = total >= 12 * 60 ? 'PM' : 'AM';
  const hour = Math.floor(total / 60) % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(total % 60).padStart(2, '0')} ${suffix}`;
}
function usDate(iso?: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${m}/${d}/${y}` : '';
}

export const AppointmentBoardView: React.FC<AppointmentBoardProps> = ({
  appointments, patients, dentists, chairs, branches, activeBranchId, onChanged, onUpdatePatient, preselectedPatientId, appointmentsWarning,
}) => {
  const [date, setDate] = useState(todayIso());
  const [view, setView] = useState<'Day' | 'Week' | 'Month'>('Day');
  const [board, setBoard] = useState<AppointmentBoardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resourceId, setResourceId] = useState('all');
  const [lookup, setLookup] = useState('');
  const [pickedPatient, setPickedPatient] = useState<Patient | null>(null);
  const [cursorMonth, setCursorMonth] = useState(() => parseIso(todayIso()));
  const [menu, setMenu] = useState<{ key: string; x: number; y: number; dentistId: string; time: string } | null>(null);
  const [book, setBook] = useState<{ dentistId: string; time: string; visit?: Appointment; purpose?: 'view' | 'edit' | 'reschedule' } | null>(null);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const [history, setHistory] = useState<BoardHistoryRow[] | null>(null);
  const [patientMode, setPatientMode] = useState(false);
  const [clip, setClip] = useState<{ mode: 'copy' | 'cut'; visit: Appointment } | null>(null);
  const [blockForm, setBlockForm] = useState<{ dentistId: string; time: string; block?: BoardBlock; readOnly?: boolean } | null>(null);
  const [prompt, setPrompt] = useState<{ visit: Appointment; status: 'Cancelled' | 'No Show' } | null>(null);
  const [checkInVisit, setCheckInVisit] = useState<Appointment | null>(null);
  const [visitsFor, setVisitsFor] = useState<{ patientId: string; kind: 'future' | 'past' } | null>(null);
  const [casesPatientId, setCasesPatientId] = useState<string | null>(null);
  const [recordPatientId, setRecordPatientId] = useState<string | null>(null);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [multiple, setMultiple] = useState<MultipleDraft | null>(null);
  const headerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeBranchId) return;
    let cancel = false;
    let timer = 0;
    const load = (attempt = 0) => {
      api.getAppointmentBoard(activeBranchId, date).then(next => {
        if (cancel) return;
        setBoard(next);
        setError(null);
      }).catch(err => {
        if (cancel) return;
        const message = err instanceof Error ? getErrorMessage(err) : 'The board could not be loaded.';
        if (message.includes('429') && attempt < 4) {
          timer = window.setTimeout(() => load(attempt + 1), 1500 * (attempt + 1));
          return;
        }
        setError(message);
      });
    };
    load();
    return () => { cancel = true; window.clearTimeout(timer); };
  }, [activeBranchId, date]);

  useEffect(() => { setCursorMonth(parseIso(date)); }, [date]);
  useEffect(() => {
    const seconds = board?.refreshSeconds || 0;
    if (!activeBranchId || seconds < 15) return;
    const timer = window.setInterval(() => {
      api.getAppointmentBoard(activeBranchId, date).then(next => { setBoard(next); setError(null); }).catch(() => undefined);
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [board?.refreshSeconds, activeBranchId, date]);
  useEffect(() => {
    if (!preselectedPatientId) return;
    const patient = patients.find(item => item.id === preselectedPatientId);
    if (patient) setPickedPatient(patient);
  }, [preselectedPatientId, patients]);

  const step = board?.slotMinutes && board.slotMinutes >= 5 ? board.slotMinutes : 15;
  const cellWidth = board?.cellWidth && board.cellWidth >= 80 ? board.cellWidth : 156;
  const cellHeight = board?.cellHeight && board.cellHeight >= 24 ? board.cellHeight : 32;
  const cellFont = board?.cellFontSize && board.cellFontSize >= 9 ? board.cellFontSize : 11;
  const headerFont = board?.headerFontSize && board.headerFontSize >= 9 ? board.headerFontSize : 14;
  const cellFamily = board?.cellFont || 'Segoe UI';
  const headerFamily = board?.headerFont || 'Segoe UI';
  const weekday = parseIso(date).getDay();
  const todayHours = board?.workingDays?.find(item => item.workingDay === weekday);
  const open = todayHours?.openTime || board?.openTime || '08:00';
  const close = todayHours?.closeTime || board?.closeTime || '20:00';
  const times = useMemo(() => {
    const rows: string[] = [];
    for (let cursor = minutes(open); cursor < minutes(close); cursor += step) {
      rows.push(`${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`);
    }
    return rows;
  }, [open, close, step]);

  const allColumns = board?.providers.length
    ? board.providers.filter(provider => provider.status !== 'Inactive').map(provider => ({
        id: provider.dentistId,
        name: provider.displayName,
        resourceKey: provider.resourceKey,
        patientsPerSlot: provider.patientsPerSlot || board.patientsPerSlot || 1,
        status: provider.status || 'Active',
      }))
    : dentists.filter(d => d.branchId === activeBranchId).map(d => ({ id: d.id, name: d.name, resourceKey: '', patientsPerSlot: board?.patientsPerSlot || 1, status: 'Active' }));
  const columns = allColumns.filter(column => resourceId === 'all' || column.id === resourceId);

  const dayVisits = appointments.filter(item => {
    if ((item.date || '').slice(0, 10) !== date) return false;
    if (item.status === 'Cancelled') return false;
    if (patientMode && pickedPatient && item.patientId !== pickedPatient.id) return false;
    return true;
  });

  const onShift = (column: { resourceKey: string; status?: string }, time: string) => {
    if (column.status === 'On Leave') return false;
    const day = parseIso(date).getDay();
    const shifts = (board?.shifts || []).filter(shift => shift.resourceId === column.resourceKey && shift.workDay === day && shift.status !== 'Inactive');
    if (!column.resourceKey || shifts.length === 0) return true;
    const at = minutes(time);
    return shifts.some(shift => at >= minutes(shift.startTime) && at < minutes(shift.endTime));
  };
  const covering = (dentistId: string, time: string) => dayVisits.filter(item => item.dentistId === dentistId && minutes(item.startTime) === minutes(time));
  const seatsLeft = (column: { id: string; patientsPerSlot: number }, time: string) => column.patientsPerSlot - covering(column.id, time).length;
  const blockAt = (dentistId: string, time: string) => board?.blocks.find(item => item.dentistId === dentistId && minutes(item.startTime) <= minutes(time) && minutes(time) < minutes(item.endTime));

  const reload = async () => {
    await onChanged();
    if (activeBranchId) setBoard(await api.getAppointmentBoard(activeBranchId, date));
  };
  const act = async (work: () => Promise<void>) => {
    setError(null);
    setMenu(null);
    try { await work(); await reload(); } catch (err) { setError(err instanceof Error ? getErrorMessage(err) : 'That change was not saved.'); }
  };

  const matches = lookup.trim().length < 2 ? [] : patients.filter(patient => {
    const haystack = `${patient.lastName} ${patient.firstName} ${patient.phone} ${patient.nationalId || ''} ${patient.patientNumber} ${patient.dateOfBirth}`.toLowerCase();
    return haystack.includes(lookup.trim().toLowerCase());
  }).slice(0, 8);

  const patientVisits = pickedPatient ? appointments.filter(item => item.patientId === pickedPatient.id && item.status !== 'Cancelled') : [];
  const lastVisit = [...patientVisits].filter(item => (item.date || '') < date).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const nextVisit = [...patientVisits].filter(item => (item.date || '') > date).sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];

  const monthStart = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth(), 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(1 - gridStart.getDay());
  const monthCells = Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index));
  const years = Array.from({ length: 7 }, (_, index) => cursorMonth.getFullYear() - 3 + index);
  const branchName = branches.find(item => item.id === activeBranchId)?.name || 'Clinic';
  const dateLabel = usDate(date);
  const dayLabel = parseIso(date).toLocaleDateString('en-US', { weekday: 'long' });
  const clinicOpen = board?.isOpen !== false;
  const paintFor = (status: string) => board?.colors.find(item => item.status === status)?.colorCode || COLORS[status] || '#FF92CC';
  const openSheet = (id: SheetId) => { setToolsOpen(false); setSheet(id); };
  const oneOrMany = (key: string, label: string, rows: Appointment[], run: (appointment: Appointment) => void): SlotMenuEntry | null => {
    if (rows.length === 0) return null;
    if (rows.length === 1) return { key, label, run: () => run(rows[0]) };
    return { key, label, children: rows.map(row => ({ key: `${key}-${row.id}`, label: visitMenuLabel(row), run: () => run(row) })) };
  };
  const openSlotMenu = (event: React.MouseEvent, dentistId: string, time: string) => {
    const key = `${dentistId}-${time}`;
    if (menu?.key === key) {
      setMenu(null);
      return;
    }
    if (clip) {
      const starting = dayVisits.filter(item => item.dentistId === dentistId && minutes(item.startTime) === minutes(time));
      const already = starting.some(item => item.patientId === clip.visit.patientId);
      const column = columns.find(item => item.id === dentistId) || { id: dentistId, patientsPerSlot: board?.patientsPerSlot || 1 };
      const free = !blockAt(dentistId, time) && seatsLeft(column, time) > 0;
      if (already) setError('The patient is already scheduled for this time slot.');
      else if (isSlotAhead(date, time) && !free) setError('Cannot paste. The selected slot is not free.');
      else setError(null);
    }
    setMenu({ key, x: event.clientX, y: event.clientY, dentistId, time });
  };
  const slotMenuEntries = (): SlotMenuEntry[] => {
    if (!menu) return [];
    const column = columns.find(item => item.id === menu.dentistId) || { id: menu.dentistId, patientsPerSlot: board?.patientsPerSlot || 1 };
    const starting = dayVisits.filter(item => item.dentistId === menu.dentistId && minutes(item.startTime) === minutes(menu.time));
    const block = starting.length === 0 ? blockAt(menu.dentistId, menu.time) : undefined;
    const ahead = isSlotAhead(date, menu.time);
    const live = isTodayOrFuture(date);
    const seats = seatsLeft(column, menu.time) > 0;
    const close: SlotMenuEntry = { key: 'close', label: 'Close' };
    const make = () => setBook({ dentistId: menu.dentistId, time: menu.time });
    if (clip) {
      const already = starting.some(item => item.patientId === clip.visit.patientId);
      if (already || !ahead || !seats || block) return [close];
      return [{ key: 'paste', label: 'Paste', run: () => pasteAt(menu.dentistId, menu.time) }, close];
    }
    if (block) {
      const items: SlotMenuEntry[] = [];
      if (live) items.push({ key: 'edit', label: 'Edit', run: () => setBlockForm({ dentistId: menu.dentistId, time: menu.time, block }) });
      items.push({ key: 'view', label: 'View', run: () => setBlockForm({ dentistId: menu.dentistId, time: menu.time, block, readOnly: true }) });
      if (live) items.push({ key: 'delete', label: 'Delete', run: () => { void act(() => api.removeBoardBlock(block.id).then(() => undefined)); } });
      items.push(close);
      return items;
    }
    const items: SlotMenuEntry[] = [];
    if (starting.length === 0) {
      if (seats && ahead) {
        items.push({ key: 'make', label: 'Make appointment', run: make });
        items.push({ key: 'block', label: 'Block appointment', run: () => setBlockForm({ dentistId: menu.dentistId, time: menu.time }) });
      }
      items.push(close);
      return items;
    }
    if (seats && ahead) items.push({ key: 'make', label: 'Make appointment', run: make });
    const stillOpen = starting.filter(item => !isArrivalLocked(item.status));
    const checkInRows = stillOpen.filter(item => ['Scheduled', 'Confirmed', 'Rescheduled'].includes(item.status) && isTodayOrFuture(item.date));
    const checkIn = oneOrMany('checkin', 'Check-In', checkInRows, item => setCheckInVisit(item));
    if (checkIn) items.push(checkIn);
    const inChair = oneOrMany('chair', 'In Chair', starting.filter(item => item.status === 'Checked In'), item => { void act(() => api.setBoardAppointmentStatus(item.id, 'In Chair').then(() => undefined)); });
    if (inChair) items.push(inChair);
    const completed = oneOrMany('done', 'Completed', starting.filter(item => item.status === 'In Chair'), item => { void act(() => api.setBoardAppointmentStatus(item.id, 'Completed').then(() => undefined)); });
    if (completed) items.push(completed);
    const view = oneOrMany('view', 'View', starting, item => setBook({ dentistId: menu.dentistId, time: item.startTime, visit: item, purpose: 'view' }));
    if (view) items.push(view);
    if (live) {
      const edit = oneOrMany('edit', 'Edit', stillOpen, item => setBook({ dentistId: menu.dentistId, time: item.startTime, visit: item, purpose: 'edit' }));
      if (edit) items.push(edit);
      const remove = oneOrMany('delete', 'Delete', stillOpen, item => setPrompt({ visit: item, status: 'Cancelled' }));
      if (remove) items.push(remove);
    }
    const duplicate = oneOrMany('duplicate', 'Duplicate', starting, item => setClip({ mode: 'copy', visit: item }));
    if (duplicate) items.push(duplicate);
    if (live) {
      const branches = stillOpen.map(item => ({
        item,
        choices: [
          { key: `${item.id}-pending`, label: 'Pending', run: () => { void act(() => api.setBoardAppointmentStatus(item.id, 'Scheduled').then(() => undefined)); } },
          { key: `${item.id}-confirmed`, label: 'Confirmed', run: () => { void act(() => api.setBoardAppointmentStatus(item.id, 'Confirmed').then(() => undefined)); } },
          { key: `${item.id}-cancel`, label: 'Cancel', run: () => setPrompt({ visit: item, status: 'Cancelled' }) },
          { key: `${item.id}-reschedule`, label: 'Reschedule', run: () => setBook({ dentistId: menu.dentistId, time: item.startTime, visit: item, purpose: 'reschedule' }) },
          { key: `${item.id}-noshow`, label: 'No Show', run: () => setPrompt({ visit: item, status: 'No Show' }) },
        ] as SlotMenuEntry[],
      }));
      if (branches.length === 1) items.push({ key: 'status', label: 'Status Update', children: branches[0].choices });
      else if (branches.length > 1) {
        items.push({
          key: 'status',
          label: 'Status Update',
          children: branches.flatMap(row => row.choices.map(choice => ({ ...choice, key: choice.key, label: `${visitMenuLabel(row.item)} · ${choice.label}` }))),
        });
      }
    }
    const future = oneOrMany('future', 'Future Appointments', starting, item => setVisitsFor({ patientId: item.patientId, kind: 'future' }));
    if (future) items.push(future);
    const historyItem = oneOrMany('history', 'Appointment History', starting, item => setVisitsFor({ patientId: item.patientId, kind: 'past' }));
    if (historyItem) items.push(historyItem);
    const patient = oneOrMany('patient', 'Patient', starting, item => setRecordPatientId(item.patientId));
    if (patient) items.push(patient);
    const casesItem = oneOrMany('cases', 'Cases', starting, item => setCasesPatientId(item.patientId));
    if (casesItem) items.push(casesItem);
    if (live) {
      const remind = oneOrMany('remind', 'Send Reminder', starting, item => { void act(() => api.remindBoardAppointment(item.id).then(() => undefined)); });
      if (remind) items.push(remind);
    }
    const tracking = oneOrMany('tracking', 'Tracking', starting, item => { void api.getBoardAppointmentHistory(item.id).then(setHistory); });
    if (tracking) items.push(tracking);
    items.push(close);
    return items;
  };
  const openMultiple = (draft: MultipleDraft) => {
    setBook(null);
    setMenu(null);
    setToolsOpen(false);
    setError(null);
    setMultiple(draft);
  };
  const pasteAt = (dentistId: string, time: string) => {
    if (!clip) return;
    const visit = clip.visit;
    if (!visit?.id || !visit.patientId || !dentistId || !time) {
      setError('That appointment is missing a patient, dentist, or time.');
      return;
    }
    if (clip.mode === 'cut') {
      void act(() => api.rescheduleBoardAppointment(visit.id, { date, startTime: time, durationMinutes: visit.durationMinutes, dentistId, chairId: visit.chairId, visitType: visit.type, notes: visit.notes, priority: visit.priority }).then(() => { setClip(null); }));
      return;
    }
    if (!visit.chairId || !activeBranchId) {
      setError('That appointment is missing a chair or clinic.');
      return;
    }
    void act(() => api.bookBoardAppointment({ branchId: activeBranchId, patientId: visit.patientId, dentistId, chairId: visit.chairId, date, startTime: time, durationMinutes: visit.durationMinutes || 15, visitType: visit.type, notes: visit.notes, priority: visit.priority }).then(() => undefined));
  };

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(null); };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const weekColumns = Array.from({ length: 7 }, (_, index) => {
    const start = parseIso(date);
    start.setDate(start.getDate() - start.getDay() + index);
    return toIso(start);
  });

  return (
    <div className="relative flex h-full min-h-0 flex-1 overflow-hidden bg-[#d7eef8]">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden border border-slate-400 bg-white shadow-[1px_2px_0_rgba(15,23,42,0.14)]">
        {(error || appointmentsWarning) && <p className="bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">{error || appointmentsWarning}</p>}
        {!clinicOpen && <p className="bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">This day is closed for the clinic.</p>}
        {board?.settingStatus === 'Inactive' && <p className="bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">Appointment setup for this location is inactive. New bookings are turned off.</p>}
        {clip && <p className="bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900">{clip.mode === 'cut' ? 'Moving' : 'Copying'} {clip.visit.patientName}. Open a free slot and choose Paste. <button type="button" className="underline" onClick={() => setClip(null)}>Clear</button></p>}
        {view === 'Day' && (
          <>
            <div ref={headerRef} className="z-20 flex shrink-0 overflow-hidden border-b border-indigo-100 bg-white">
              <div className="sticky left-0 z-10 flex h-12 w-[104px] shrink-0 flex-col items-center justify-center bg-gradient-to-b from-[#b7ebcf] via-[#5fbf8c] to-[#2f9a68] text-center leading-none text-[#053824]">
                <p className="text-[13px] font-bold">{dateLabel}</p>
                <p className="text-[12px] font-semibold">{dayLabel}</p>
              </div>
              {columns.map(column => {
                const openCount = times.filter(time => onShift(column, time) && seatsLeft(column, time) > 0 && !blockAt(column.id, time)).length;
                return (
                  <div key={column.id} className="shrink-0 pl-1" style={{ width: cellWidth }}>
                    <button type="button" onClick={() => setResourceId(column.id)} className="flex h-12 w-full items-center justify-between border-2 border-[#3dae78] bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#49b583] px-1.5 text-[#053824]">
                      <span className="truncate font-bold" style={{ fontSize: headerFont, fontFamily: headerFamily }}>{column.name}</span>
                      <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-[#053824]" title="Open slots">{openCount}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="min-h-0 flex-1 overflow-auto" onScroll={event => { if (headerRef.current) headerRef.current.scrollLeft = event.currentTarget.scrollLeft; }}>
              {times.map(time => (
                <div key={time} className="mt-1 flex">
                  <div className="sticky left-0 z-10 flex w-[104px] shrink-0 items-center border-2 border-[#3dae78] bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#49b583] px-2 font-bold text-[#053824]" style={{ height: cellHeight, fontSize: cellFont, fontFamily: cellFamily }}>{clock(time)}</div>
                  {columns.map(column => {
                    const startingHere = covering(column.id, time);
                    const block = blockAt(column.id, time);
                    const inside = onShift(column, time);
                    const lead = startingHere[0];
                    const left = seatsLeft(column, time);
                    if ((!clinicOpen || !inside) && !lead && !block) {
                      return <div key={column.id} className="shrink-0 pl-1" style={{ width: cellWidth, height: cellHeight }}><div className="h-full border-2 border-slate-300 bg-[repeating-linear-gradient(45deg,#e2e8f0,#e2e8f0_4px,#f8fafc_4px,#f8fafc_8px)]" /></div>;
                    }
                    const paint = lead ? paintFor(lead.status) : undefined;
                    const visitType = lead ? board?.visitTypes.find(item => item.name === lead.type || item.id === lead.type) : undefined;
                    const categoryPaint = visitType ? board?.categoryColors?.find(item => item.status === visitType.category)?.colorCode || visitType.colorCode : undefined;
                    return (
                      <div key={column.id} className="relative shrink-0 pl-1" style={{ width: cellWidth }}>
                        <button
                          type="button"
                          onClick={event => openSlotMenu(event, column.id, time)}
                          onContextMenu={event => { event.preventDefault(); openSlotMenu(event, column.id, time); }}
                          style={{ height: cellHeight, fontSize: cellFont, fontFamily: cellFamily, ...(paint ? { backgroundColor: paint, borderColor: paint } : {}), ...(categoryPaint ? { borderLeftColor: categoryPaint, borderLeftWidth: 6 } : {}) }}
                          className={`flex w-full items-center justify-between border-2 px-2 text-left ${paint ? 'text-slate-900' : block ? 'border-[#8ea0ad] bg-[#d9e2e8] text-slate-600' : glass}`}
                        >
                          <span className="relative truncate font-semibold">{lead ? startingHere.map(item => `${item.patientName}${item.incidentNumber ? ` #${item.incidentNumber}` : ''}`).join(' · ') : block ? `Blocked · ${block.reason}` : clock(time)}</span>
                          {!block && left > 0 && (
                            <span className={`relative ml-1 flex items-center gap-0.5 font-bold ${paint ? 'text-slate-900' : 'text-[#053824]'}`}><UserRound className="relative h-3.5 w-3.5" />{left}</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </>
        )}
        {view === 'Week' && (
          <div className="grid min-h-0 flex-1 grid-cols-7 gap-1 overflow-auto p-2">
            {weekColumns.map(day => {
              const rows = appointments.filter(item => (item.date || '').slice(0, 10) === day && item.status !== 'Cancelled' && (resourceId === 'all' || item.dentistId === resourceId)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              return (
                <button key={day} type="button" onClick={() => { setDate(day); setView('Day'); }} className={`min-h-24 rounded border p-2 text-left ${day === date ? 'border-sky-600 bg-sky-50' : 'border-slate-200 bg-white'}`}>
                  <p className="text-[11px] font-bold text-sky-900">{usDate(day)}</p>
                  <ul className="mt-1 space-y-0.5">
                    {rows.slice(0, 8).map(item => <li key={item.id} className="truncate text-[11px] text-slate-700">{clock(item.startTime)} {item.patientName}</li>)}
                    {rows.length === 0 && <li className="text-[11px] text-slate-400">Open</li>}
                  </ul>
                </button>
              );
            })}
          </div>
        )}
        {view === 'Month' && (
          <div className="grid flex-1 grid-cols-7 gap-1 overflow-auto p-3">
            {WEEKDAYS.map(day => <div key={day} className="text-center text-[11px] font-bold text-slate-500">{day}</div>)}
            {monthCells.map(cell => {
              const iso = toIso(cell);
              const count = appointments.filter(item => item.date === iso && item.status !== 'Cancelled').length;
              return (
                <button key={iso + cell.getMonth()} type="button" onClick={() => { setDate(iso); setView('Day'); }} className={`h-16 rounded border text-left text-xs ${cell.getMonth() === cursorMonth.getMonth() ? 'border-slate-200 bg-white' : 'border-transparent text-slate-300'} ${iso === date ? 'ring-2 ring-sky-500' : ''}`}>
                  <span className="block px-1 pt-1 font-bold">{cell.getDate()}</span>
                  {count > 0 && <span className="mx-1 mt-1 inline-block rounded bg-teal-200 px-1 font-semibold text-teal-950">{count}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <aside className="flex w-[312px] shrink-0 flex-col gap-2 overflow-hidden p-1 text-slate-800">
        <div className="rounded border border-white bg-white/95 px-2.5 py-2 shadow-sm">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { setDate(todayIso()); setView('Day'); }} className={`${raised} border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#05825D] to-[#03553c] px-2 py-1 text-[11px] font-bold text-white`}>Today</button>
            <div className="flex min-w-0 flex-1 overflow-hidden rounded-md border border-sky-200">
              <p className="truncate px-1.5 py-1 text-[11px] font-semibold">{dateLabel}</p>
              <p className="border-l border-sky-200 px-1.5 py-1 text-[11px] font-semibold">{dayLabel.slice(0, 3)}</p>
            </div>
            <button type="button" title="Menu" onClick={() => { setToolsOpen(open => !open); setColorsOpen(false); }} className={`${raised} grid h-[26px] w-[26px] place-items-center border border-[#036348] bg-gradient-to-b from-[#d9f6e8] via-[#49b583] to-[#047152] text-[#053824]`}><Menu className="relative h-4 w-4" /></button>
            <button type="button" title="Status colors" onClick={() => { setColorsOpen(open => !open); setToolsOpen(false); }} className={`${raised} border border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] p-1 text-white`}><Settings className="relative h-3.5 w-3.5" /></button>
            <button type="button" title="Clear selection" onClick={() => { setPickedPatient(null); setMenu(null); setPatientMode(false); }} className={`${raised} border border-rose-900 bg-gradient-to-b from-rose-300 via-rose-500 to-rose-700 p-1 text-white`}><X className="relative h-3.5 w-3.5" /></button>
          </div>
          <div className="mt-1 flex items-center gap-1 border-t border-slate-100 pt-1">
            <span className="text-[13px] font-semibold">Resource</span>
            <span className="ml-auto flex gap-1">
              {(['Day', 'Week', 'Month'] as const).map(item => (
                <button key={item} type="button" onClick={() => setView(item)} className={`${raised} h-6 w-6 border text-[11px] font-bold ${view === item ? 'border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] text-white' : 'border-[#036348] bg-gradient-to-b from-[#d9f6e8] via-[#8fd4ae] to-[#49b583] text-[#053824]'}`}>{item[0]}</button>
              ))}
              <button type="button" title="One resource" onClick={() => setResourceId(resourceId === 'all' ? (columns[0]?.id || 'all') : 'all')} className={`${raised} grid h-6 w-6 place-items-center border ${resourceId !== 'all' ? 'border-[#024832] bg-gradient-to-b from-[#3dae78] to-[#03553c] text-white' : 'border-[#036348] bg-gradient-to-b from-white to-[#d9f6e8] text-[#053824]'}`}><Eye className="relative h-3.5 w-3.5" /></button>
            </span>
          </div>
          <select value={resourceId} onChange={event => setResourceId(event.target.value)} className="mt-1 h-6 w-full rounded-md border border-sky-200 bg-white px-2 text-[11px] font-semibold">
            <option value="all">All</option>
            {allColumns.map(column => <option key={column.id} value={column.id}>{column.name}</option>)}
          </select>
        </div>

        <div className="rounded border border-white bg-white/95 px-2.5 py-1.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">Patient</span>
            <span className="flex gap-1">
              <button type="button" title="Print this patient's visits" onClick={() => window.print()} className={`${raised} grid h-6 w-6 place-items-center border border-[#036348] bg-gradient-to-b from-[#d9f6e8] via-[#8fd4ae] to-[#49b583] text-[#053824]`}><Printer className="relative h-3.5 w-3.5" /></button>
              <button type="button" title="Show only this patient" onClick={() => pickedPatient && setPatientMode(mode => !mode)} className={`${raised} grid h-6 w-6 place-items-center border ${patientMode ? 'border-[#024832] bg-gradient-to-b from-[#3dae78] to-[#03553c] text-white' : 'border-[#036348] bg-gradient-to-b from-white to-[#d9f6e8] text-[#053824]'}`}><Eye className="relative h-3.5 w-3.5" /></button>
            </span>
          </div>
          <div className="relative mt-1">
            <input value={pickedPatient ? `${pickedPatient.lastName}, ${pickedPatient.firstName}` : lookup} onChange={event => { setPickedPatient(null); setLookup(event.target.value); }} placeholder="Last name,First name or NIC or Acc or DOB" className="h-7 w-full rounded-md border border-sky-200 px-2 pr-7 text-[11px]" />
            <button type="button" className="absolute right-1 top-1 text-red-600" onClick={() => { setLookup(''); setPickedPatient(null); setPatientMode(false); }}><X className="h-4 w-4" /></button>
            {matches.length > 0 && !pickedPatient && (
              <div className="absolute z-30 mt-1 max-h-40 w-full overflow-auto rounded-md border border-sky-200 bg-white shadow">
                {matches.map(patient => (
                  <button key={patient.id} type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-sky-50" onClick={() => { setPickedPatient(patient); setLookup(''); }}>
                    {patient.lastName}, {patient.firstName} · {patient.patientNumber}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <label className="text-[11px] font-semibold">Next Appointment
              <input readOnly value={usDate(nextVisit?.date)} onClick={() => nextVisit && setDate(nextVisit.date)} className="mt-1 h-7 w-full cursor-pointer rounded-md border border-sky-200 px-2 text-[11px]" />
            </label>
            <label className="text-[11px] font-semibold">Last Visit
              <input readOnly value={usDate(lastVisit?.date)} onClick={() => lastVisit && setDate(lastVisit.date)} className="mt-1 h-7 w-full cursor-pointer rounded-md border border-sky-200 px-2 text-[11px]" />
            </label>
          </div>
        </div>

        <div className="rounded border border-white bg-white/95 px-2.5 py-1.5 shadow-sm">
          <div className="flex items-center gap-1">
            <span className="w-11 text-[11px] font-semibold">Week</span>
            {[1, 2, 3, 4, 5, 6].map(week => <button key={week} type="button" onClick={() => setDate(shiftDate(todayIso(), week * 7))} className={`${raised} h-6 w-6 border border-[#036348] bg-gradient-to-b from-[#d9f6e8] via-[#8fd4ae] to-[#49b583] text-[11px] font-bold text-[#053824]`}>{week}</button>)}
            <button type="button" onClick={() => setDate(addMonths(todayIso(), 12))} className={`${raised} ml-auto h-6 border border-orange-800 bg-gradient-to-b from-orange-200 via-orange-400 to-orange-600 px-1.5 text-[11px] font-bold text-white`}>Year</button>
          </div>
          <div className="mt-1 flex items-center gap-1">
            <span className="w-11 text-[11px] font-semibold">Month</span>
            {[1, 2, 3, 4, 5, 6].map(month => <button key={month} type="button" onClick={() => setDate(addMonths(todayIso(), month))} className={`${raised} h-6 w-6 border border-[#036348] bg-gradient-to-b from-[#d9f6e8] via-[#8fd4ae] to-[#49b583] text-[11px] font-bold text-[#053824]`}>{month}</button>)}
          </div>
          <div className="mt-2 flex items-center gap-1 border-t border-slate-200 pt-2">
            <button type="button" onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1))} className={`${raised} border border-[#036348] bg-gradient-to-b from-[#d9f6e8] to-[#49b583] px-1.5 py-1 text-[11px] font-bold text-[#053824]`}>‹</button>
            <select value={cursorMonth.getMonth()} onChange={event => setCursorMonth(new Date(cursorMonth.getFullYear(), Number(event.target.value), 1))} className="h-7 min-w-0 flex-1 rounded-md border border-sky-200 text-[11px] font-semibold">
              {MONTHS.map((month, index) => <option key={month} value={index}>{month}</option>)}
            </select>
            <select value={cursorMonth.getFullYear()} onChange={event => setCursorMonth(new Date(Number(event.target.value), cursorMonth.getMonth(), 1))} className="h-7 w-[72px] rounded-md border border-sky-200 text-[11px] font-semibold">
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            <button type="button" onClick={() => setCursorMonth(new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1))} className={`${raised} border border-[#036348] bg-gradient-to-b from-[#d9f6e8] to-[#49b583] px-1.5 py-1 text-[11px] font-bold text-[#053824]`}>›</button>
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {monthCells.map(cell => {
              const iso = toIso(cell);
              const selected = iso === date;
              return <button key={iso + cell.getMonth()} type="button" onClick={() => { setDate(iso); setView('Day'); }} className={`h-6 text-[12px] font-semibold ${selected ? `${raised} rounded-sm border border-[#024832] bg-gradient-to-b from-[#3dae78] to-[#03553c] text-white` : cell.getMonth() === cursorMonth.getMonth() ? 'text-slate-800' : 'text-slate-300'}`}>{cell.getDate()}</button>;
            })}
          </div>
        </div>
        <p className="px-1 text-[10px] text-slate-500">{branchName}</p>
      </aside>

      {colorsOpen && (
        <div className="absolute right-[324px] top-2 z-40 w-[300px] overflow-hidden rounded-xl border border-indigo-200 bg-white shadow-xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-700 to-sky-500 px-3 py-2 text-white">
            <p className="text-[12px] font-bold">Appointment Status - Cell Colors</p>
            <button type="button" onClick={() => setColorsOpen(false)}><X className="h-3.5 w-3.5" /></button>
          </div>
          <table className="w-full text-[11px]">
            <tbody>
              {LEGEND.map(([label, color]) => (
                <tr key={label}><td className="border px-2 py-1">{label}</td><td className="border px-2 py-1"><span className="inline-block h-4 w-7 border" style={{ background: color }} /></td><td className="border px-2 py-1 font-mono">{color}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toolsOpen && (
        <ToolsMenu
          onClose={() => setToolsOpen(false)}
          onBook={() => { setToolsOpen(false); setBook({ dentistId: columns[0]?.id || '', time: open }); }}
          onBlock={() => { setToolsOpen(false); setBlockForm({ dentistId: columns[0]?.id || '', time: open }); }}
          onMultiple={() => {
            setToolsOpen(false);
            const dentistId = columns[0]?.id || '';
            const chairId = board?.resources.find(resource => resource.dentistId === dentistId)?.chairId || chairs.find(item => item.branchId === activeBranchId)?.id || '';
            const visitType = board?.visitTypes[0]?.name || '';
            if (!pickedPatient || !chairId || !visitType) {
              setBook({ dentistId, time: open });
              setError('Choose the patient, then set Schedule Type to Multiple.');
              return;
            }
            openMultiple({ dentistId, patientId: pickedPatient.id, chairId, date, visitType, durationMinutes: step, status: 'Scheduled', priority: 'Routine', notes: '', remind: true });
          }}
          onWalkIn={() => { setToolsOpen(false); setWalkInOpen(true); }}
          onPick={openSheet}
        />
      )}
      {menu && (
        <SlotContextMenu x={menu.x} y={menu.y} entries={slotMenuEntries()} onClose={() => setMenu(null)} />
      )}
      {book && (
        <MakeAppointmentPanel
          date={date}
          time={book.time}
          dentistId={book.dentistId}
          dentistName={columns.find(column => column.id === book.dentistId)?.name || dentists.find(item => item.id === book.dentistId)?.name || ''}
          patients={patients}
          chairs={chairs.filter(item => item.branchId === activeBranchId)}
          visitTypes={(board?.visitTypes || []).filter(item => {
            const allowed = board?.resources.find(resource => resource.dentistId === book.dentistId)?.visitTypeIds || [];
            return allowed.length === 0 || allowed.includes(item.id);
          })}
          appointments={appointments}
          blocks={board?.blocks || []}
          shifts={(board?.shifts || []).filter(shift => shift.resourceId === board?.resources.find(resource => resource.dentistId === book.dentistId)?.id && shift.status !== 'Inactive')}
          workingDays={board?.workingDays || []}
          slotMinutes={step}
          patientsPerSlot={columns.find(column => column.id === book.dentistId)?.patientsPerSlot || board?.patientsPerSlot || 1}
          allowOverbooking={board?.allowOverbooking === true}
          onLeave={columns.find(column => column.id === book.dentistId)?.status === 'On Leave'}
          coveringName={(() => {
            const resource = board?.resources.find(item => item.dentistId === book.dentistId);
            const cover = board?.substitutions.find(item => item.resourceId === resource?.id && item.date === date && item.status !== 'Inactive');
            const coverDentist = board?.resources.find(item => item.id === cover?.substituteResourceId)?.dentistId;
            return coverDentist && coverDentist !== book.dentistId ? dentists.find(item => item.id === coverDentist)?.name : undefined;
          })()}
          initialChairId={book.visit?.chairId || board?.resources.find(resource => resource.dentistId === book.dentistId)?.chairId}
          initialPatientId={book.visit?.patientId || pickedPatient?.id}
          existing={book.visit}
          readOnly={book.purpose === 'view'}
          purpose={book.purpose}
          onClose={() => setBook(null)}
          onMultiple={draft => openMultiple({ ...draft, dentistId: book.dentistId })}
          onSave={async payload => {
            if (book.visit) {
              await api.rescheduleBoardAppointment(book.visit.id, { ...payload, dentistId: book.dentistId });
              if (payload.status !== book.visit.status) await api.setBoardAppointmentStatus(book.visit.id, payload.status);
            } else {
              const created = await api.bookBoardAppointment({ ...payload, branchId: activeBranchId, dentistId: book.dentistId });
              if (payload.status === 'Confirmed') await api.setBoardAppointmentStatus(created.id, 'Confirmed');
              if (payload.remind) await api.remindBoardAppointment(created.id);
            }
            await reload();
            setBook(null);
          }}
        />
      )}
      {board && sheet === 'setup' && <AppointmentSetupScreen board={board} branches={branches} onClose={() => setSheet(null)} onSaved={reload} />}
      {board && (sheet === 'reasons' || sheet === 'visit-types') && <CatalogSheet board={board} kind={sheet} onClose={() => setSheet(null)} onSaved={reload} />}
      {board && sheet === 'resources' && <AppointmentResourcesScreen board={board} appointments={appointments} dentists={dentists} chairs={chairs} branches={branches} date={date} onClose={() => setSheet(null)} onSaved={reload} />}
      {board && sheet === 'today' && <TodaySheet board={board} date={date} onClose={() => setSheet(null)} onSaved={reload} />}
      {board && sheet && !['setup', 'reasons', 'visit-types', 'resources', 'today'].includes(sheet) && (
        <ReportSheet kind={sheet} board={board} date={date} dentistId={resourceId} patientId={pickedPatient?.id} onClose={() => setSheet(null)} onOpenDate={next => { setDate(next); setView('Day'); setSheet(null); }} />
      )}
      {blockForm && (
        <BlockSchedulePanel
          date={date}
          time={blockForm.time}
          dentistName={allColumns.find(column => column.id === blockForm.dentistId)?.name || ''}
          slotMinutes={board?.resources.find(resource => resource.dentistId === blockForm.dentistId)?.slotMinutes || board?.slotMinutes || 15}
          closeTime={board?.workingDays.find(day => day.workingDay === parseIso(date).getDay())?.closeTime || board?.closeTime || '20:00'}
          reasons={board?.reasons || []}
          existing={blockForm.block}
          readOnly={blockForm.readOnly}
          onClose={() => setBlockForm(null)}
          onSave={async rows => {
            const chairId = blockForm.block?.chairId || board?.resources.find(resource => resource.dentistId === blockForm.dentistId)?.chairId || chairs.find(item => item.branchId === activeBranchId)?.id || '';
            if (blockForm.block) await api.updateBoardBlock(blockForm.block.id, { ...rows[0], branchId: activeBranchId, dentistId: blockForm.dentistId, chairId });
            else {
              for (const row of rows) await api.createBoardBlock({ ...row, branchId: activeBranchId, dentistId: blockForm.dentistId, chairId });
            }
            await reload();
            setBlockForm(null);
          }}
        />
      )}
      {checkInVisit && (
        <CheckInDrawer
          visit={checkInVisit}
          patient={patients.find(item => item.id === checkInVisit.patientId)}
          branchName={branches.find(item => item.id === activeBranchId)?.name || ''}
          chairName={chairs.find(item => item.id === checkInVisit.chairId)?.name || ''}
          onClose={() => setCheckInVisit(null)}
          onConfirm={async (chiefComplaint, notes) => {
            await api.setBoardAppointmentStatus(checkInVisit.id, 'Checked In', notes, { chiefComplaint });
            await reload();
            setCheckInVisit(null);
          }}
        />
      )}
      {prompt && (
        <StatusPrompt
          visit={prompt.visit}
          status={prompt.status}
          reasons={board?.reasons || []}
          classification={board?.visitTypes.find(item => item.name === prompt.visit.type || item.id === prompt.visit.type)?.classification}
          loadIncidents={patientId => api.getPatientIncidents(patientId)}
          onClose={() => setPrompt(null)}
          onSave={async (reason, incident) => {
            await api.setBoardAppointmentStatus(prompt.visit.id, prompt.status, reason, incident);
            await reload();
            setPrompt(null);
          }}
        />
      )}
      {visitsFor && patients.find(item => item.id === visitsFor.patientId) && (
        <VisitsSheet
          patient={patients.find(item => item.id === visitsFor.patientId)!}
          visits={appointments}
          kind={visitsFor.kind}
          date={date}
          onClose={() => setVisitsFor(null)}
          onOpen={visit => { setDate(visit.date); setView('Day'); setVisitsFor(null); }}
        />
      )}
      {casesPatientId && patients.find(item => item.id === casesPatientId) && (
        <CasesSheet patient={patients.find(item => item.id === casesPatientId)!} onClose={() => setCasesPatientId(null)} />
      )}
      {recordPatientId && (
        <PatientListView
          patients={patients}
          branches={branches}
          dentists={dentists}
          activeBranchId={activeBranchId}
          recordOnlyPatientId={recordPatientId}
          onRecordOnlyClose={() => setRecordPatientId(null)}
          onSelectPatient={() => undefined}
          onRegisterPatient={async () => undefined}
          onUpdatePatient={onUpdatePatient}
          onNavigateToChart={() => undefined}
          onNavigateToBooking={() => undefined}
        />
      )}
      {walkInOpen && (
        <WalkInSheet
          branchId={activeBranchId}
          patients={patients}
          dentists={allColumns.map(item => ({ id: item.id, name: item.name }))}
          chairs={chairs.filter(item => item.branchId === activeBranchId)}
          visitTypes={board?.visitTypes || []}
          onClose={() => setWalkInOpen(false)}
          onSaved={reload}
        />
      )}
      {multiple && (
        <MultipleAppointmentsBoard
          draft={multiple}
          dentistName={allColumns.find(column => column.id === multiple.dentistId)?.name || ''}
          patientName={(() => { const person = patients.find(item => item.id === multiple.patientId); return person ? `${person.lastName}, ${person.firstName}` : 'Patient'; })()}
          branchId={activeBranchId}
          appointments={appointments}
          workingDays={board?.workingDays || []}
          shifts={(board?.shifts || []).filter(shift => shift.resourceId === board?.resources.find(resource => resource.dentistId === multiple.dentistId)?.id)}
          slotMinutes={step}
          patientsPerSlot={allColumns.find(column => column.id === multiple.dentistId)?.patientsPerSlot || board?.patientsPerSlot || 1}
          onLeave={allColumns.find(column => column.id === multiple.dentistId)?.status === 'On Leave'}
          onClose={() => setMultiple(null)}
          onBooked={reload}
        />
      )}
      {history && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Appointment history</h2><button type="button" onClick={() => setHistory(null)}><X className="h-4 w-4" /></button></div>
            <ul className="mt-3 max-h-64 space-y-1 overflow-auto text-sm text-slate-600">
              {history.map((row, index) => <li key={index}>{row.at} · {row.kind} · {row.summary}</li>)}
              {history.length === 0 && <li>No history yet.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

const SlotMenuRow: React.FC<{
  entry: SlotMenuEntry;
  open: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onClose: () => void;
}> = ({ entry, open, onOpen, onToggle, onClose }) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [lift, setLift] = useState(false);
  useLayoutEffect(() => {
    if (!open || !entry.children?.length || !rowRef.current) return;
    const rect = rowRef.current.getBoundingClientRect();
    setLift(rect.top + 16 + entry.children.length * 32 > window.innerHeight - 8);
  }, [open, entry.children]);
  return (
    <div ref={rowRef} className="relative" onMouseEnter={onOpen}>
      <button
        type="button"
        onClick={() => {
          if (entry.children?.length) {
            onToggle();
            return;
          }
          entry.run?.();
          onClose();
        }}
        className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-1.5 text-left hover:bg-[#e6e8eb]"
      >
        <span>{entry.label}</span>
        {entry.children?.length ? <span className="text-[10px] text-slate-400">▶</span> : null}
      </button>
      {entry.children && open && (
        <div className={`absolute left-full z-50 ml-1 min-w-[210px] rounded-[10px] border border-[#d7dde3] bg-white p-1.5 shadow-[0_8px_22px_rgba(15,23,42,0.22)] ${lift ? 'bottom-0' : 'top-0'}`}>
          {entry.children.map(child => (
            <button key={child.key} type="button" onClick={() => { child.run?.(); onClose(); }} className="block w-full rounded-md px-3 py-1.5 text-left hover:bg-[#e6e8eb]">
              {child.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const SlotContextMenu: React.FC<{ x: number; y: number; entries: SlotMenuEntry[]; onClose: () => void }> = ({ x, y, entries, onClose }) => {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const node = menuRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const margin = 8;
    setBox({
      left: x + rect.width > window.innerWidth - margin ? Math.max(margin, window.innerWidth - rect.width - margin) : x,
      top: y + rect.height > window.innerHeight - margin ? Math.max(margin, y - rect.height) : y,
    });
  }, [x, y, entries]);
  return (
    <div
      ref={menuRef}
      className="fixed z-[80] w-[196px] rounded-[10px] border border-[#d7dde3] bg-white p-1.5 text-[13px] text-[#222] shadow-[0_8px_22px_rgba(15,23,42,0.22)]"
      style={{ left: box.left, top: box.top }}
      onMouseDown={event => event.stopPropagation()}
    >
      {entries.map(entry => (
        <SlotMenuRow key={entry.key} entry={entry} open={openKey === entry.key} onOpen={() => setOpenKey(entry.children?.length ? entry.key : null)} onClose={onClose} onToggle={() => setOpenKey(current => current === entry.key ? null : entry.key)} />
      ))}
    </div>
  );
};
