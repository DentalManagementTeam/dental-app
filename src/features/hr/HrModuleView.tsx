import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  Clock,
  FileWarning,
  Landmark,
  Edit3,
  Eye,
  Phone,
  Plus,
  Save,
  ShieldAlert,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { DepartmentCatalog } from './DepartmentCatalog';
import {
  Branch,
  DentistProfile,
  StaffAttendance,
  StaffDocument,
  StaffLeave,
  StaffPayroll,
  StaffProfile,
  StaffWorkSchedule,
  User,
} from '../../types/dental';
import { ApplyLeaveModal, ReviewLeaveModal } from '../staff/LeaveModals';
import { GeneratePayrollModal, PayslipModal } from '../staff/PayrollModals';
import { getErrorMessage } from '../../lib/errors';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DOC_TYPES = ['Employment Contract', 'Appointment Letter', 'NIC/Identification Document', 'Qualification Certificate', 'Professional License', 'Credential Certificate', 'Medical Fitness Document', 'Other HR Document'];

function plusDays(days: number) {
  const soon = new Date();
  soon.setDate(soon.getDate() + days);
  return `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`;
}

function clockMinutes(value?: string) {
  const match = (value || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatHours(hours: number) {
  const total = Math.round(Number(hours || 0) * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h && !m) return '0m';
  return h ? `${h}h ${m}m` : `${m}m`;
}

function recordKind(type: string): 'License' | 'Credential' | 'Document' {
  if (/licen/i.test(type)) return 'License';
  if (/credential|certificate|qualification/i.test(type)) return 'Credential';
  return 'Document';
}

function pill(status: string) {
  if (status === 'Present' || status === 'Active') return 'bg-[#edf7f2] text-[#053824]';
  if (status === 'Late' || status === 'Expiring Soon' || status === 'Pending Verification') return 'bg-amber-50 text-amber-800';
  if (status === 'Absent' || status === 'Expired') return 'bg-rose-50 text-rose-700';
  return 'bg-slate-100 text-slate-600';
}

const SECTIONS = [
  { id: 'dashboard', label: 'HR dashboard', icon: Briefcase },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'roster', label: 'Shifts & roster', icon: CalendarClock },
  { id: 'attendance', label: 'Attendance', icon: Clock },
  { id: 'leave', label: 'Leave', icon: CalendarClock },
  { id: 'expiry', label: 'Expiry & documents', icon: FileWarning },
  { id: 'payroll', label: 'Reports & payroll', icon: Wallet },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function money(value: number) {
  return `LKR ${Number(value || 0).toLocaleString()}`;
}

function maskAccount(value?: string) {
  if (!value) return '—';
  const tail = value.slice(-4);
  return `•••• ${tail}`;
}

const bar = 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_2px_0_#03553c]';
const actionBtn = 'flex h-10 w-full items-center justify-start gap-2 rounded-lg border border-white/70 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]';
const kpiCard = 'rounded-xl border border-[#d7efe4] bg-white p-3 text-left shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:border-[#8fd4ae]';
const idle = 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#8fd4ae] bg-white px-3 text-xs font-semibold text-[#053824]';
const hrTabOn = 'inline-flex h-9 items-center gap-2 rounded-lg border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-2.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_3px_0_#03553c]';
const hrTabOff = 'inline-flex h-9 items-center gap-2 rounded-lg border border-[#c7ead8] bg-white px-2.5 text-xs font-semibold text-[#053824] shadow-[0_2px_0_rgba(5,130,93,0.12)] transition hover:-translate-y-px hover:border-[#05825D] hover:bg-[#edf7f2]';
const hrChipOn = 'flex h-5 w-5 items-center justify-center rounded-md bg-white/25 text-white';
const hrChipOff = 'flex h-5 w-5 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D]';
const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input]:mt-0.5 [&_input]:h-8 [&_input]:w-full [&_input]:rounded-md [&_input]:border [&_input]:border-slate-300 [&_input]:bg-white [&_input]:px-2.5 [&_input]:text-xs [&_input]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2.5 [&_select]:text-xs [&_select]:font-normal [&_textarea]:mt-0.5 [&_textarea]:w-full [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:bg-white [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const tabOn = 'rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-2.5 py-1 text-[11px] font-semibold text-white';
const tabOff = 'rounded-md border border-transparent px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#edf7f2]';
const sectionClass = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const glassIcon = 'relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-md border border-white/80 bg-gradient-to-b from-white via-[#e7f8ef] to-[#8fd4ae] font-semibold text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(15,23,42,0.16)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/70 before:to-transparent hover:brightness-105';

type EmployeeTipKind = 'person' | 'contact' | 'job' | 'pay';
type EmployeeTip = { kind: EmployeeTipKind; top?: number; bottom?: number; left: number; person: StaffProfile };

function openEmployeeTip(cell: HTMLElement, kind: EmployeeTipKind, person: StaffProfile): EmployeeTip {
  const rect = cell.getBoundingClientRect();
  const width = 248;
  let left = rect.left;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  left = Math.max(8, left);
  const flip = rect.bottom + 8 > window.innerHeight - 190;
  return flip
    ? { kind, person, left, bottom: window.innerHeight - rect.top + 6 }
    : { kind, person, left, top: rect.bottom + 6 };
}

function TipFact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <p className={wide ? 'col-span-2' : ''}>
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{value || '—'}</span>
    </p>
  );
}

function EmployeeCellTip({ tip }: { tip: EmployeeTip }) {
  const person = tip.person;
  const titles: Record<EmployeeTipKind, string> = { person: 'Employee', contact: 'Contact', job: 'Employment', pay: 'Pay' };
  const bars: Record<EmployeeTipKind, string> = {
    person: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    contact: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    job: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    pay: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'contact' ? (
        <div className="space-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Phone" value={person.phone} wide />
          <TipFact label="Email" value={person.email} wide />
          <TipFact label="Address" value={person.address || '—'} wide />
          <div className="rounded-md border border-[#8fd4ae] bg-[#edf7f2] px-2 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#05825D]">Emergency</p>
            <p className="font-semibold text-slate-800">{person.emergencyContactName || '—'}</p>
            {person.emergencyContactName && <p className="text-[10px] text-slate-500">{person.emergencyContactRelation || 'Contact'}{person.emergencyContactPhone ? ` · ${person.emergencyContactPhone}` : ''}</p>}
          </div>
        </div>
      ) : tip.kind === 'pay' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Base salary" value={money(person.baseSalary)} />
          <TipFact label="Hourly rate" value={money(person.hourlyRate)} />
          <TipFact label="Bank" value={person.bankName || '—'} />
          <TipFact label="Account" value={maskAccount(person.bankAccountNumber)} />
        </div>
      ) : tip.kind === 'job' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Designation" value={person.designation || '—'} wide />
          <TipFact label="Role" value={person.role} />
          <TipFact label="Type" value={person.employmentType} />
          <TipFact label="Hired" value={person.hireDate || '—'} />
          <TipFact label="Branch" value={person.primaryBranchName || '—'} />
          {person.terminationDate && <TipFact label="Left" value={person.terminationDate} wide />}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Number" value={person.employeeNumber} />
          <TipFact label="Gender" value={person.gender} />
          <TipFact label="Date of birth" value={person.dateOfBirth || '—'} />
          <TipFact label="NIC" value={person.nationalId || '—'} />
          <TipFact label="Status" value={person.status} />
          <TipFact label="Account" value={person.accountAccessStatus} />
        </div>
      )}
    </div>
  );
}

type DentistTipKind = 'profile' | 'contact' | 'licence' | 'fees';
type DentistTip = { kind: DentistTipKind; top?: number; bottom?: number; left: number; person: DentistProfile };

function openDentistTip(cell: HTMLElement, kind: DentistTipKind, person: DentistProfile): DentistTip {
  const placed = openEmployeeTip(cell, 'person', {} as StaffProfile);
  return { kind, person, left: placed.left, top: placed.top, bottom: placed.bottom };
}

function dentistEmergency(raw?: string) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { name?: string; relationship?: string; relation?: string; phone?: string };
    if (!value?.name && !value?.phone) return null;
    return { name: value.name || '—', relation: value.relationship || value.relation || 'Contact', phone: value.phone || '' };
  } catch {
    return null;
  }
}

function DentistCellTip({ tip }: { tip: DentistTip }) {
  const person = tip.person;
  const titles: Record<DentistTipKind, string> = { profile: 'Dentist', contact: 'Contact', licence: 'Licence', fees: 'Fees' };
  const bars: Record<DentistTipKind, string> = {
    profile: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    contact: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    licence: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    fees: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  const kin = dentistEmergency(person.emergencyContactJson);
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'contact' ? (
        <div className="space-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Phone" value={person.phone || '—'} wide />
          <TipFact label="Email" value={person.email || '—'} wide />
          <TipFact label="Employee link" value={person.employeeId || 'Not linked'} wide />
          <div className="rounded-md border border-[#8fd4ae] bg-[#edf7f2] px-2 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#05825D]">Emergency</p>
            <p className="font-semibold text-slate-800">{kin?.name || '—'}</p>
            {kin && <p className="text-[10px] text-slate-500">{kin.relation}{kin.phone ? ` · ${kin.phone}` : ''}</p>}
          </div>
        </div>
      ) : tip.kind === 'licence' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Number" value={person.licenseNumber || '—'} wide />
          <TipFact label="Authority" value={person.licenseAuthority || '—'} wide />
          <TipFact label="Expires" value={person.licenseExpiryDate || '—'} />
          <TipFact label="Status" value={person.licenseStatus || '—'} />
        </div>
      ) : tip.kind === 'fees' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Commission" value={`${person.commissionType} ${person.commissionRate}%`} wide />
          <TipFact label="Consultation" value={money(person.consultationFee)} />
          <TipFact label="Follow-up" value={money(person.followUpFee)} />
          <TipFact label="Emergency" value={money(person.emergencyFee)} />
          <TipFact label="Slot length" value={`${person.defaultAppointmentDurationMinutes || 0} min`} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Title" value={person.title || '—'} />
          <TipFact label="Today" value={person.availabilityStatus || '—'} />
          <TipFact label="Speciality" value={person.specialization || '—'} wide />
          <TipFact label="Qualifications" value={person.qualifications || '—'} wide />
          <TipFact label="Branch" value={person.primaryBranchName || '—'} wide />
        </div>
      )}
    </div>
  );
}

type ShiftTipKind = 'person' | 'place' | 'day' | 'shift';
type ShiftTip = { kind: ShiftTipKind; top?: number; bottom?: number; left: number; row: StaffWorkSchedule; person?: StaffProfile; branchName: string };

function openShiftTip(cell: HTMLElement, kind: ShiftTipKind, row: StaffWorkSchedule, person: StaffProfile | undefined, branchName: string): ShiftTip {
  const placed = openEmployeeTip(cell, 'person', person || ({} as StaffProfile));
  return { kind, row, person, branchName, left: placed.left, top: placed.top, bottom: placed.bottom };
}

function ShiftCellTip({ tip }: { tip: ShiftTip }) {
  const row = tip.row;
  const person = tip.person;
  const titles: Record<ShiftTipKind, string> = { person: 'Employee', place: 'Workplace', day: 'Day', shift: 'Shift' };
  const bars: Record<ShiftTipKind, string> = {
    person: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    place: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    day: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    shift: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'place' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Department" value={row.department || '—'} wide />
          <TipFact label="Role" value={row.role || person?.role || '—'} />
          <TipFact label="Branch" value={tip.branchName} />
        </div>
      ) : tip.kind === 'day' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Day" value={row.dayOfWeek} />
          <TipFact label="Working day" value={row.isWorkingDay ? 'Yes' : 'No'} />
          <TipFact label="From" value={row.effectiveFrom || '—'} />
          <TipFact label="Until" value={row.effectiveTo || '—'} />
        </div>
      ) : tip.kind === 'shift' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Shift" value={row.shiftName || '—'} wide />
          <TipFact label="Start" value={row.startTime || '—'} />
          <TipFact label="End" value={row.endTime || '—'} />
          <TipFact label="Break" value={`${row.breakMinutes} min`} />
          <TipFact label="Notes" value={row.notes || '—'} wide />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Number" value={person?.employeeNumber || '—'} />
          <TipFact label="Role" value={row.role || person?.role || '—'} />
          <TipFact label="Phone" value={person?.phone || '—'} wide />
          <TipFact label="Email" value={person?.email || '—'} wide />
          <TipFact label="Status" value={person?.status || '—'} />
        </div>
      )}
    </div>
  );
}

type AttendanceTipKind = 'person' | 'shift' | 'times' | 'status';
type AttendanceTip = {
  kind: AttendanceTipKind;
  top?: number;
  bottom?: number;
  left: number;
  name: string;
  number: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  date: string;
  shiftName: string;
  start: string;
  end: string;
  plannedBreak: string;
  clockIn: string;
  clockOut: string;
  method: string;
  notes: string;
  late: string;
  worked: string;
  overtime: string;
  takenBreak: string;
  status: string;
};

function openAttendanceTip(cell: HTMLElement, kind: AttendanceTipKind, detail: Omit<AttendanceTip, 'kind' | 'top' | 'bottom' | 'left'>): AttendanceTip {
  const placed = openEmployeeTip(cell, 'person', {} as StaffProfile);
  return { kind, ...detail, left: placed.left, top: placed.top, bottom: placed.bottom };
}

function AttendanceCellTip({ tip }: { tip: AttendanceTip }) {
  const titles: Record<AttendanceTipKind, string> = { person: 'Employee', shift: 'Shift', times: 'In / Out', status: 'Attendance' };
  const bars: Record<AttendanceTipKind, string> = {
    person: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    shift: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    times: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    status: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'shift' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Shift" value={tip.shiftName} wide />
          <TipFact label="Start" value={tip.start} />
          <TipFact label="End" value={tip.end} />
          <TipFact label="Break" value={tip.plannedBreak} />
          <TipFact label="Department" value={tip.department} />
        </div>
      ) : tip.kind === 'times' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Date" value={tip.date} wide />
          <TipFact label="In" value={tip.clockIn} />
          <TipFact label="Out" value={tip.clockOut} />
          <TipFact label="Check" value={tip.method} wide />
          <TipFact label="Notes" value={tip.notes} wide />
        </div>
      ) : tip.kind === 'status' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Status" value={tip.status} />
          <TipFact label="Late" value={tip.late} />
          <TipFact label="Worked" value={tip.worked} />
          <TipFact label="Overtime" value={tip.overtime} />
          <TipFact label="Break taken" value={tip.takenBreak} wide />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Number" value={tip.number} />
          <TipFact label="Role" value={tip.role} />
          <TipFact label="Department" value={tip.department} wide />
          <TipFact label="Phone" value={tip.phone} wide />
          <TipFact label="Email" value={tip.email} wide />
        </div>
      )}
    </div>
  );
}

const PAY_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type LeaveTipKind = 'person' | 'type' | 'dates' | 'decision';
type LeaveTip = { kind: LeaveTipKind; top?: number; bottom?: number; left: number; row: StaffLeave; number: string; phone: string; email: string; branchName: string };

function openLeaveTip(cell: HTMLElement, kind: LeaveTipKind, row: StaffLeave, number: string, phone: string, email: string, branchName: string): LeaveTip {
  const placed = openEmployeeTip(cell, 'person', {} as StaffProfile);
  return { kind, row, number, phone, email, branchName, left: placed.left, top: placed.top, bottom: placed.bottom };
}

function LeaveCellTip({ tip }: { tip: LeaveTip }) {
  const row = tip.row;
  const titles: Record<LeaveTipKind, string> = { person: 'Employee', type: 'Leave', dates: 'Dates', decision: 'Decision' };
  const bars: Record<LeaveTipKind, string> = {
    person: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    type: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    dates: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    decision: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'type' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Type" value={row.leaveType} />
          <TipFact label="Days" value={String(row.totalDays)} />
          <TipFact label="Reason" value={row.reason || '—'} wide />
        </div>
      ) : tip.kind === 'dates' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="From" value={row.startDate} />
          <TipFact label="Until" value={row.endDate} />
          <TipFact label="Days" value={String(row.totalDays)} />
          <TipFact label="Applied" value={row.appliedDate || '—'} />
        </div>
      ) : tip.kind === 'decision' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Status" value={row.status} />
          <TipFact label="Decided" value={row.decisionDate || '—'} />
          <TipFact label="Covering" value={row.coveringStaffName || '—'} wide />
          <TipFact label="Approved by" value={row.approvedByName || '—'} wide />
          <TipFact label="Notes" value={row.decisionNotes || '—'} wide />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Number" value={tip.number} />
          <TipFact label="Role" value={row.role || '—'} />
          <TipFact label="Department" value={row.department || '—'} wide />
          <TipFact label="Phone" value={tip.phone} wide />
          <TipFact label="Email" value={tip.email} wide />
          <TipFact label="Branch" value={tip.branchName} wide />
        </div>
      )}
    </div>
  );
}

type PayrollTipKind = 'person' | 'pay' | 'deductions' | 'bank';
type PayrollTip = { kind: PayrollTipKind; top?: number; bottom?: number; left: number; row: StaffPayroll; number: string; phone: string; email: string; branchName: string };

function openPayrollTip(cell: HTMLElement, kind: PayrollTipKind, row: StaffPayroll, number: string, phone: string, email: string, branchName: string): PayrollTip {
  const placed = openEmployeeTip(cell, 'person', {} as StaffProfile);
  return { kind, row, number, phone, email, branchName, left: placed.left, top: placed.top, bottom: placed.bottom };
}

function PayrollCellTip({ tip }: { tip: PayrollTip }) {
  const row = tip.row;
  const period = `${PAY_MONTHS[(row.payPeriodMonth || 1) - 1] || row.payPeriodMonth} ${row.payPeriodYear}`;
  const titles: Record<PayrollTipKind, string> = { person: 'Employee', pay: 'Pay', deductions: 'Deductions', bank: 'Payment' };
  const bars: Record<PayrollTipKind, string> = {
    person: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    pay: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    deductions: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    bank: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.kind]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{titles[tip.kind]}</span>
      </div>
      {tip.kind === 'pay' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Period" value={period} wide />
          <TipFact label="Base" value={money(row.baseSalary)} />
          <TipFact label="Allowances" value={money(row.allowances)} />
          <TipFact label="Commission" value={money(row.commissionAmount)} />
          <TipFact label="Overtime" value={money(row.overtimePay)} />
          <TipFact label="Gross" value={money(row.grossSalary)} wide />
        </div>
      ) : tip.kind === 'deductions' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Tax" value={money(row.taxDeductions)} />
          <TipFact label="Other" value={money(row.otherDeductions)} />
          <TipFact label="Net" value={money(row.netSalary)} wide />
          <TipFact label="Method" value={row.paymentMethod || '—'} wide />
        </div>
      ) : tip.kind === 'bank' ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Status" value={row.paymentStatus} />
          <TipFact label="Paid" value={row.paymentDate || '—'} />
          <TipFact label="Bank" value={row.bankName || '—'} wide />
          <TipFact label="Account" value={maskAccount(row.bankAccountNumber)} wide />
          <TipFact label="Approved by" value={row.approvedBy || '—'} wide />
          <TipFact label="Notes" value={row.payslipNotes || '—'} wide />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
          <TipFact label="Payslip" value={row.payrollNumber} />
          <TipFact label="Number" value={tip.number} />
          <TipFact label="Role" value={row.role || '—'} />
          <TipFact label="Department" value={row.department || '—'} />
          <TipFact label="Phone" value={tip.phone} wide />
          <TipFact label="Email" value={tip.email} wide />
          <TipFact label="Branch" value={tip.branchName} wide />
          <TipFact label="Period" value={`${row.startDate || '—'} to ${row.endDate || '—'}`} wide />
        </div>
      )}
    </div>
  );
}

type EmployeeDraft = {
  userId: string;
  employeeNumber: string;
  fullName: string;
  gender: StaffProfile['gender'];
  dateOfBirth: string;
  nationalId: string;
  email: string;
  phone: string;
  address: string;
  department: string;
  designation: string;
  role: StaffProfile['role'];
  employmentType: StaffProfile['employmentType'];
  status: StaffProfile['status'];
  hireDate: string;
  primaryBranchId: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  baseSalary: string;
  hourlyRate: string;
  bankName: string;
  bankAccountNumber: string;
  accountAccessStatus: StaffProfile['accountAccessStatus'];
};

function blankEmployee(branchId: string): EmployeeDraft {
  return {
    userId: '',
    employeeNumber: '',
    fullName: '',
    gender: 'Unspecified',
    dateOfBirth: '',
    nationalId: '',
    email: '',
    phone: '',
    address: '',
    department: 'Clinical Support',
    designation: '',
    role: 'Dental Nurse',
    employmentType: 'Full-Time',
    status: 'Active',
    hireDate: todayKey(),
    primaryBranchId: branchId,
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    baseSalary: '',
    hourlyRate: '',
    bankName: '',
    bankAccountNumber: '',
    accountAccessStatus: 'Active',
  };
}

function draftFromStaff(person: StaffProfile): EmployeeDraft {
  return {
    userId: person.userId,
    employeeNumber: person.employeeNumber,
    fullName: person.fullName,
    gender: person.gender || 'Unspecified',
    dateOfBirth: person.dateOfBirth || '',
    nationalId: person.nationalId || '',
    email: person.email,
    phone: person.phone,
    address: person.address || '',
    department: person.department || 'Clinical Support',
    designation: person.designation || '',
    role: person.role,
    employmentType: person.employmentType,
    status: person.status,
    hireDate: person.hireDate || todayKey(),
    primaryBranchId: person.primaryBranchId,
    emergencyContactName: person.emergencyContactName || '',
    emergencyContactPhone: person.emergencyContactPhone || '',
    emergencyContactRelation: person.emergencyContactRelation || '',
    baseSalary: person.baseSalary ? String(person.baseSalary) : '',
    hourlyRate: person.hourlyRate ? String(person.hourlyRate) : '',
    bankName: person.bankName || '',
    bankAccountNumber: person.bankAccountNumber || '',
    accountAccessStatus: person.accountAccessStatus || 'Active',
  };
}

export const HrModuleView: React.FC<{
  branches: Branch[];
  activeBranchId: string;
  currentUser: User;
}> = ({ branches, activeBranchId, currentUser }) => {
  const { section } = useParams();
  const navigate = useNavigate();
  const tab: SectionId = SECTIONS.some(item => item.id === section) ? (section as SectionId) : 'dashboard';
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [dentists, setDentists] = useState<DentistProfile[]>([]);
  const [schedules, setSchedules] = useState<StaffWorkSchedule[]>([]);
  const [attendance, setAttendance] = useState<StaffAttendance[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<StaffAttendance[]>([]);
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [payrolls, setPayrolls] = useState<StaffPayroll[]>([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [cellTip, setCellTip] = useState<EmployeeTip | null>(null);
  const [dentistTip, setDentistTip] = useState<DentistTip | null>(null);
  const [shiftTip, setShiftTip] = useState<ShiftTip | null>(null);
  const [attendanceTip, setAttendanceTip] = useState<AttendanceTip | null>(null);
  const [leaveTip, setLeaveTip] = useState<LeaveTip | null>(null);
  const [payrollTip, setPayrollTip] = useState<PayrollTip | null>(null);
  const [departmentNames, setDepartmentNames] = useState<string[]>([]);
  const [attendanceDate, setAttendanceDate] = useState(todayKey());
  const [expiryView, setExpiryView] = useState<'board' | 'records' | 'documents'>('board');
  const [expiryKind, setExpiryKind] = useState('all');
  const [docPerson, setDocPerson] = useState('');
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [docTitle, setDocTitle] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docFile, setDocFile] = useState<{ name: string; url: string; size: string } | null>(null);
  const [showShift, setShowShift] = useState(false);
  const [shiftForm, setShiftForm] = useState({ staffId: '', dayOfWeek: 'Monday', shiftName: 'General Day Shift', startTime: '08:30', endTime: '17:00', breakMinutes: '60' });
  const [punching, setPunching] = useState('');
  const [payMonth, setPayMonth] = useState(new Date().getMonth() + 1);
  const [payYear, setPayYear] = useState(new Date().getFullYear());
  const [showLeave, setShowLeave] = useState(false);
  const [reviewLeave, setReviewLeave] = useState<StaffLeave | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [payslip, setPayslip] = useState<StaffPayroll | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [viewEmployee, setViewEmployee] = useState<StaffProfile | null>(null);
  const [employeeTab, setEmployeeTab] = useState<'details' | 'pay'>('details');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EmployeeDraft>(() => blankEmployee(activeBranchId));

  const load = async () => {
    setError('');
    const today = todayKey();
    const [staffRows, dentistRows, scheduleRows, attendanceRows, todayRows, leaveRows, documentRows, payrollRows] = await Promise.all([
      api.getStaff(activeBranchId),
      api.getDentists(activeBranchId, undefined, false),
      api.getStaffSchedules(undefined, activeBranchId),
      api.getStaffAttendance(attendanceDate, undefined, activeBranchId),
      attendanceDate === today ? Promise.resolve(null) : api.getStaffAttendance(today, undefined, activeBranchId),
      api.getStaffLeaves(undefined, activeBranchId),
      api.getStaffDocuments(),
      api.getStaffPayrolls(payMonth, payYear, undefined, activeBranchId),
    ]);
    setStaff(staffRows);
    setDentists(dentistRows);
    setSchedules(scheduleRows);
    setAttendance(attendanceRows);
    setTodayAttendance(todayRows || attendanceRows);
    setLeaves(leaveRows);
    setDocuments(documentRows);
    setPayrolls(payrollRows);
  };

  useEffect(() => {
    load().catch(err => setError(getErrorMessage(err) || 'Human resources data could not be loaded.'));
  }, [activeBranchId, attendanceDate, payMonth, payYear]);

  useEffect(() => {
    api.lookupDepartments().then(rows => setDepartmentNames(rows.map(row => row.name))).catch(() => undefined);
  }, [tab]);

  const filteredStaff = staff.filter(person => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${person.fullName} ${person.employeeNumber} ${person.department} ${person.designation} ${person.role}`.toLowerCase().includes(q);
  });

  const departments = useMemo(() => {
    const map = new Map<string, StaffProfile[]>();
    staff.forEach(person => {
      const name = person.department || 'Unassigned';
      map.set(name, [...(map.get(name) || []), person]);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [staff]);

  const workforce = useMemo(() => {
    const rows: { id: string; name: string; role: string; department: string }[] = [];
    const seen = new Set<string>();
    staff.forEach(person => {
      if (!person.userId || seen.has(person.userId) || person.status === 'Resigned' || person.status === 'Terminated') return;
      seen.add(person.userId);
      rows.push({ id: person.userId, name: person.fullName, role: person.role, department: person.department || 'Unassigned' });
    });
    dentists.forEach(person => {
      if (!person.userId || seen.has(person.userId) || !person.isActive) return;
      seen.add(person.userId);
      rows.push({ id: person.userId, name: person.fullName, role: 'Dentist', department: 'Clinical' });
    });
    return rows.sort((a, b) => a.name.localeCompare(b.name));
  }, [staff, dentists]);

  const expiryRows = useMemo(() => {
    const today = todayKey();
    const soonKey = plusDays(30);
    const docs = documents.filter(item => item.expiryDate).map(item => ({
      id: item.id,
      who: item.staffName,
      kind: recordKind(item.documentType),
      title: item.title || item.documentType,
      expiry: item.expiryDate || '',
      state: '',
    }));
    const licenses = dentists.filter(item => item.licenseExpiryDate || item.licenseStatus === 'PendingVerification').map(item => ({
      id: item.id,
      who: item.fullName,
      kind: 'License' as const,
      title: item.licenseNumber || 'Professional licence',
      expiry: item.licenseExpiryDate || '',
      state: item.licenseStatus === 'PendingVerification' ? 'Pending Verification' : '',
    }));
    return [...docs, ...licenses]
      .map(item => ({
        ...item,
        state: item.state || (item.expiry && item.expiry < today ? 'Expired' : item.expiry && item.expiry <= soonKey ? 'Expiring Soon' : 'Active'),
      }))
      .sort((a, b) => (a.expiry || '9999').localeCompare(b.expiry || '9999'));
  }, [documents, dentists]);

  const saveEmployee = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim() || !form.designation.trim() || !form.hireDate) {
      setEmployeeTab('details');
      setError('Name, email, mobile, designation, and hire date are required.');
      return;
    }
    setSaving(true);
    try {
      await api.saveStaff({
        userId: form.userId || undefined,
        employeeNumber: form.employeeNumber || undefined,
        fullName: form.fullName,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth || undefined,
        nationalId: form.nationalId || undefined,
        email: form.email,
        phone: form.phone,
        address: form.address || undefined,
        department: form.department,
        designation: form.designation,
        role: form.role,
        employmentType: form.employmentType,
        hireDate: form.hireDate,
        primaryBranchId: form.primaryBranchId || activeBranchId,
        emergencyContactName: form.emergencyContactName || undefined,
        emergencyContactPhone: form.emergencyContactPhone || undefined,
        emergencyContactRelation: form.emergencyContactRelation || undefined,
        baseSalary: Number(form.baseSalary || 0),
        hourlyRate: Number(form.hourlyRate || 0),
        bankName: form.bankName || undefined,
        bankAccountNumber: form.bankAccountNumber || undefined,
        status: form.status,
        accountAccessStatus: form.accountAccessStatus,
      });
      setShowAdd(false);
      setForm(blankEmployee(activeBranchId));
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Employee could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const punchPerson = async (staffId: string, action: 'ClockIn' | 'ClockOut') => {
    setPunching(`${staffId}-${action}`);
    setError('');
    try {
      await api.punchAttendance(staffId, action, activeBranchId);
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Attendance could not be saved.');
    } finally {
      setPunching('');
    }
  };

  const saveShift = async (event: React.FormEvent) => {
    event.preventDefault();
    const person = workforce.find(item => item.id === shiftForm.staffId);
    if (!person) {
      setError('Choose an employee for this shift.');
      return;
    }
    setSaving(true);
    try {
      await api.saveStaffSchedule({
        staffId: person.id,
        staffName: person.name,
        role: person.role,
        department: person.department,
        branchId: activeBranchId,
        dayOfWeek: shiftForm.dayOfWeek,
        shiftName: shiftForm.shiftName,
        startTime: shiftForm.startTime,
        endTime: shiftForm.endTime,
        breakMinutes: Number(shiftForm.breakMinutes || 0),
        isWorkingDay: true,
      });
      setShowShift(false);
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Shift could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const saveDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    const person = workforce.find(item => item.id === docPerson);
    if (!person || !docTitle.trim()) {
      setError('Choose an employee and enter a title.');
      return;
    }
    setSaving(true);
    try {
      await api.uploadStaffDocument({
        staffId: person.id,
        staffName: person.name,
        documentType: docType,
        title: docTitle.trim(),
        fileName: docFile?.name || docTitle.trim(),
        fileUrl: docFile?.url || '',
        fileSize: docFile?.size || '0 KB',
        uploadedBy: currentUser.name,
        expiryDate: docExpiry || undefined,
        isConfidential: /nic|identification|medical/i.test(docType),
      });
      setDocTitle('');
      setDocExpiry('');
      setDocFile(null);
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Document could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const today = todayKey();
  const staffIds = new Set(staff.map(person => person.userId));
  const totalEmployees = staff.length + dentists.filter(person => person.userId && !staffIds.has(person.userId)).length;
  const activeCount = staff.filter(person => person.status === 'Active').length + dentists.filter(person => person.isActive && !staff.some(row => row.userId === person.userId && row.status === 'Active')).length;
  const onLeaveIds = new Set<string>();
  staff.filter(person => person.status === 'On Leave').forEach(person => onLeaveIds.add(person.userId));
  leaves.filter(item => item.status === 'Approved' && item.startDate <= today && item.endDate >= today).forEach(item => onLeaveIds.add(item.staffId));
  todayAttendance.filter(item => item.status === 'On Leave').forEach(item => onLeaveIds.add(item.staffId));
  const absentToday = todayAttendance.filter(item => item.status === 'Absent');
  const lateToday = todayAttendance.filter(item => {
    if (item.status === 'Late') return true;
    const day = WEEKDAYS[new Date(`${today}T12:00:00`).getDay()];
    const shift = schedules.find(row => row.dayOfWeek === day && (row.staffId === item.staffId || row.staffName === item.staffName));
    const start = clockMinutes(shift?.startTime);
    const arrived = clockMinutes(item.clockInTime);
    return start != null && arrived != null && arrived > start;
  });
  const expiredLicenses = expiryRows.filter(item => item.kind === 'License' && item.state === 'Expired');
  const expiringLicenses = expiryRows.filter(item => item.kind === 'License' && item.state === 'Expiring Soon');
  const expiringCredentials = expiryRows.filter(item => item.kind === 'Credential' && item.state !== 'Active' && item.state !== 'Pending Verification');
  const pendingVerification = expiryRows.filter(item => item.state === 'Pending Verification').length;
  const missingDocs = workforce.filter(person => !documents.some(doc => doc.staffId === person.id)).length;
  const deptBars = departments.map(([name, people]) => ({ name, n: people.filter(person => person.status === 'Active').length }));
  const clinicalDentists = dentists.filter(person => person.isActive && !staff.some(row => row.userId === person.userId)).length;
  if (clinicalDentists) {
    const clinical = deptBars.find(item => item.name === 'Clinical');
    if (clinical) clinical.n += clinicalDentists;
    else deptBars.push({ name: 'Clinical', n: clinicalDentists });
  }
  const maxDept = Math.max(1, ...deptBars.map(item => item.n));
  const shortDepartments = deptBars.filter(item => item.n > 0 && item.n <= 1);
  const attendanceDay = WEEKDAYS[new Date(`${attendanceDate}T12:00:00`).getDay()] || 'Monday';
  const visibleExpiry = expiryRows.filter(item => expiryKind === 'all' || item.kind === expiryKind);
  const warningCount = visibleExpiry.filter(item => item.state === 'Expiring Soon').length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-bold text-slate-900">Human resources</h1>
        <span className="rounded-md bg-[#edf7f2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#05825D]">Separate payroll module</span>
      </div>
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#c7ead8] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] p-1.5 shadow-[inset_0_1px_0_#fff,0_6px_14px_rgba(5,40,28,0.08)]">
        {SECTIONS.map(item => {
          const Icon = item.icon;
          const on = tab === item.id;
          return (
            <button key={item.id} type="button" onClick={() => navigate(`/hr/${item.id}`)} className={on ? hrTabOn : hrTabOff}>
              <span className={on ? hrChipOn : hrChipOff}><Icon className="h-3.5 w-3.5" /></span>
              {item.label}
            </button>
          );
        })}
      </div>
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}

      {tab === 'dashboard' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              ['Total employees', totalEmployees, 'employees'],
              ['Active', activeCount, 'employees'],
              ['New this year', staff.filter(person => (person.hireDate || '').startsWith(today.slice(0, 4))).length, 'employees'],
              ['On leave today', onLeaveIds.size, 'leave'],
              ['Absent today', absentToday.length, 'attendance'],
              ['Late today', lateToday.length, 'attendance'],
              ['Expiring licenses', expiringLicenses.length, 'expiry'],
              ['Expired licenses', expiredLicenses.length, 'expiry'],
              ['Expiring credentials', expiringCredentials.length, 'expiry'],
              ['Pending leave', leaves.filter(item => item.status === 'Pending').length, 'leave'],
            ].map(([label, value, next]) => (
              <button key={String(label)} type="button" onClick={() => navigate(`/hr/${next}`)} className={kpiCard}>
                <div className="text-[11px] font-semibold text-slate-500">{label}</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
              </button>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            <div className="rounded-xl border border-[#d7efe4] bg-white p-4 lg:col-span-2">
              <p className="mb-3 text-sm font-bold text-slate-900">Employees by department</p>
              <div className="space-y-2">
                {deptBars.length === 0 && <p className="text-xs text-slate-500">No departments yet.</p>}
                {deptBars.map(item => (
                  <div key={item.name}>
                    <div className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600"><span>{item.name}</span><span>{item.n}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-gradient-to-r from-[#3dae78] to-[#05825D]" style={{ width: `${(item.n / maxDept) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-[#d7efe4] bg-white p-4">
              <p className="text-sm font-bold text-slate-900">HR alert center</p>
              <button type="button" onClick={() => { setExpiryView('board'); setExpiryKind('License'); navigate('/hr/expiry'); }} className="w-full rounded-lg border border-rose-100 bg-rose-50 p-2.5 text-left text-xs font-semibold text-rose-800"><ShieldAlert className="mr-1 inline h-3.5 w-3.5" />{expiredLicenses.length} expired professional licenses</button>
              <button type="button" onClick={() => { setExpiryView('board'); setExpiryKind('Credential'); navigate('/hr/expiry'); }} className="w-full rounded-lg border border-amber-100 bg-amber-50 p-2.5 text-left text-xs font-semibold text-amber-800"><AlertTriangle className="mr-1 inline h-3.5 w-3.5" />{expiringCredentials.length} credentials expire within 30 days</button>
              <button type="button" onClick={() => { setExpiryView('documents'); navigate('/hr/expiry'); }} className="w-full rounded-lg border border-orange-100 bg-orange-50 p-2.5 text-left text-xs font-semibold text-orange-800"><FileWarning className="mr-1 inline h-3.5 w-3.5" />{missingDocs} employees have missing documents</button>
              <button type="button" onClick={() => navigate('/hr/leave')} className="w-full rounded-lg border border-[#8fd4ae] bg-[#edf7f2] p-2.5 text-left text-xs font-semibold text-[#053824]"><CalendarDays className="mr-1 inline h-3.5 w-3.5" />{leaves.filter(item => item.status === 'Pending').length} leave requests awaiting approval</button>
              <button type="button" onClick={() => navigate('/hr/roster')} className="w-full rounded-lg border border-rose-100 bg-rose-50 p-2.5 text-left text-xs font-semibold text-rose-800"><Users className="mr-1 inline h-3.5 w-3.5" />{shortDepartments.length} departments have critical staffing</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <button type="button" className={actionBtn} onClick={() => { setForm(blankEmployee(activeBranchId)); setEmployeeTab('details'); setShowAdd(true); }}><UserPlus className="h-3.5 w-3.5" />Add employee</button>
            <button type="button" className={actionBtn} onClick={() => { setShowShift(true); navigate('/hr/roster'); }}><Clock className="h-3.5 w-3.5" />Assign shift</button>
            <button type="button" className={actionBtn} onClick={() => { setShowLeave(true); navigate('/hr/leave'); }}><CalendarDays className="h-3.5 w-3.5" />Create leave request</button>
            <button type="button" className={actionBtn} onClick={() => { setExpiryView('records'); navigate('/hr/expiry'); }}><Plus className="h-3.5 w-3.5" />Add credential</button>
            <button type="button" className={actionBtn} onClick={() => navigate('/hr/attendance')}><Clock className="h-3.5 w-3.5" />View attendance</button>
            <button type="button" className={actionBtn} onClick={() => { setExpiryView('board'); setExpiryKind('Credential'); navigate('/hr/expiry'); }}><ShieldAlert className="h-3.5 w-3.5" />View expiring credentials</button>
          </div>
        </div>
      )}

      {tab === 'employees' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, number, department, role" className="h-8 min-w-[240px] flex-1 rounded-lg border border-slate-200 px-3 text-xs" />
            <button type="button" onClick={() => { setForm(blankEmployee(activeBranchId)); setEmployeeTab('details'); setShowAdd(true); }} className={bar}>Add employee</button>
          </div>
          <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]" onScroll={() => setCellTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>{['Number', 'Employee', 'Department', 'Role', 'Type', 'Status', 'Base salary', 'Actions'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
              </thead>
              <tbody>
                {filteredStaff.length === 0 ? (
                  <tr><td colSpan={8} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
                ) : filteredStaff.map(person => (
                  <tr key={person.id || person.userId} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                    <td className="px-3 py-2 text-[13px] text-slate-700">{person.employeeNumber}</td>
                    <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => setCellTip(openEmployeeTip(event.currentTarget, 'person', person))} onMouseLeave={() => setCellTip(null)}>
                      <p className="w-fit cursor-default">{person.fullName}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setCellTip(openEmployeeTip(event.currentTarget, 'contact', person))} onMouseLeave={() => setCellTip(null)}>
                      <p className="w-fit cursor-default">{person.department}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setCellTip(openEmployeeTip(event.currentTarget, 'job', person))} onMouseLeave={() => setCellTip(null)}>
                      <p className="w-fit cursor-default">{person.designation || person.role}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700">{person.employmentType}</td>
                    <td className="px-3 py-2 text-[13px] text-slate-700">{person.status}</td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setCellTip(openEmployeeTip(event.currentTarget, 'pay', person))} onMouseLeave={() => setCellTip(null)}>
                      <p className="w-fit cursor-default">{money(person.baseSalary)}</p>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <button type="button" title="View profile" onClick={() => setViewEmployee(person)} className={glassIcon}><Eye className="h-4 w-4" /></button>
                        <button type="button" title="Edit employee" onClick={() => { setForm(draftFromStaff(person)); setEmployeeTab('details'); setViewEmployee(null); setShowAdd(true); }} className={glassIcon}><Edit3 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {cellTip && <EmployeeCellTip tip={cellTip} />}
          <h2 className="pt-2 text-sm font-bold text-slate-800">Clinical dentists linked to this branch</h2>
          <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]" onScroll={() => setDentistTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>{['Name', 'Employee link', 'Licence', 'Commission', 'Status'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
              </thead>
              <tbody>
                {dentists.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
                ) : dentists.map(person => (
                  <tr key={person.id || person.userId} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                    <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => setDentistTip(openDentistTip(event.currentTarget, 'profile', person))} onMouseLeave={() => setDentistTip(null)}>
                      <p className="w-fit cursor-default">{person.fullName}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setDentistTip(openDentistTip(event.currentTarget, 'contact', person))} onMouseLeave={() => setDentistTip(null)}>
                      <p className="w-fit cursor-default">{person.employeeId || 'Not linked'}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setDentistTip(openDentistTip(event.currentTarget, 'licence', person))} onMouseLeave={() => setDentistTip(null)}>
                      <p className="w-fit cursor-default">{person.licenseNumber || '—'}</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setDentistTip(openDentistTip(event.currentTarget, 'fees', person))} onMouseLeave={() => setDentistTip(null)}>
                      <p className="w-fit cursor-default">{person.commissionType} {person.commissionRate}%</p>
                    </td>
                    <td className="px-3 py-2 text-[13px] text-slate-700">{person.isActive ? 'Active' : 'Inactive'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {dentistTip && <DentistCellTip tip={dentistTip} />}
        </div>
      )}

      {tab === 'departments' && <DepartmentCatalog />}

      {tab === 'roster' && (
        <div className="space-y-2">
          <button type="button" onClick={() => setShowShift(value => !value)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_2px_0_#03553c]">Assign shift</button>
          {showShift && (
            <form onSubmit={saveShift} className="grid gap-2 rounded-xl border border-[#d7efe4] bg-white p-3 sm:grid-cols-3">
              <label className="block text-[11px] font-medium text-slate-600">Employee
                <select value={shiftForm.staffId} onChange={event => setShiftForm({ ...shiftForm, staffId: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs">
                  <option value="">Choose employee</option>
                  {workforce.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
              </label>
              <label className="block text-[11px] font-medium text-slate-600">Day
                <select value={shiftForm.dayOfWeek} onChange={event => setShiftForm({ ...shiftForm, dayOfWeek: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs">
                  {WEEKDAYS.map(day => <option key={day}>{day}</option>)}
                </select>
              </label>
              <label className="block text-[11px] font-medium text-slate-600">Shift
                <input value={shiftForm.shiftName} onChange={event => setShiftForm({ ...shiftForm, shiftName: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
              </label>
              <label className="block text-[11px] font-medium text-slate-600">Start
                <input type="time" value={shiftForm.startTime} onChange={event => setShiftForm({ ...shiftForm, startTime: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
              </label>
              <label className="block text-[11px] font-medium text-slate-600">End
                <input type="time" value={shiftForm.endTime} onChange={event => setShiftForm({ ...shiftForm, endTime: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
              </label>
              <label className="block text-[11px] font-medium text-slate-600">Break minutes
                <input type="number" min="0" value={shiftForm.breakMinutes} onChange={event => setShiftForm({ ...shiftForm, breakMinutes: event.target.value })} className="mt-0.5 h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
              </label>
              <button type="submit" disabled={saving} className={bar}>{saving ? 'Saving' : 'Save shift'}</button>
            </form>
          )}
          <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]" onScroll={() => setShiftTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>{['Employee', 'Department', 'Day', 'Shift', 'Start', 'End', 'Break'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
              </thead>
              <tbody>
                {schedules.length === 0 ? (
                  <tr><td colSpan={7} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
                ) : schedules.map(item => {
                  const person = staff.find(row => row.id === item.staffId || row.userId === item.staffId || row.fullName === item.staffName);
                  const branchName = branches.find(branch => branch.id === item.branchId)?.name || item.branchId || '—';
                  return (
                    <tr key={item.id} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                      <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => setShiftTip(openShiftTip(event.currentTarget, 'person', item, person, branchName))} onMouseLeave={() => setShiftTip(null)}>
                        <p className="w-fit cursor-default">{item.staffName}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setShiftTip(openShiftTip(event.currentTarget, 'place', item, person, branchName))} onMouseLeave={() => setShiftTip(null)}>
                        <p className="w-fit cursor-default">{item.department}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setShiftTip(openShiftTip(event.currentTarget, 'day', item, person, branchName))} onMouseLeave={() => setShiftTip(null)}>
                        <p className="w-fit cursor-default">{item.dayOfWeek}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setShiftTip(openShiftTip(event.currentTarget, 'shift', item, person, branchName))} onMouseLeave={() => setShiftTip(null)}>
                        <p className="w-fit cursor-default">{item.shiftName}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{item.startTime}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{item.endTime}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{item.breakMinutes} min</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {shiftTip && <ShiftCellTip tip={shiftTip} />}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={attendanceDate} onChange={event => setAttendanceDate(event.target.value)} className="h-8 rounded-md border border-slate-300 px-2 text-xs" />
            <p className="text-xs text-slate-500">{attendanceDate === today ? 'Check-in and check-out record today.' : 'Past dates are shown for review. Check-in is available on today only.'}</p>
          </div>
          <div className="overflow-auto rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]" onScroll={() => setAttendanceTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>
                  {['Employee', 'Shift', 'In / Out', 'Late', 'Worked', 'OT', 'Status', 'Actions'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}
                </tr>
              </thead>
              <tbody>
                {workforce.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-xs text-slate-500">No employees for this branch.</td></tr>}
                {workforce.map(person => {
                  const rec = attendance.find(item => item.staffId === person.id || item.staffName === person.name);
                  const shift = schedules.find(item => item.dayOfWeek === attendanceDay && (item.staffId === person.id || item.staffName === person.name));
                  const profile = staff.find(row => row.userId === person.id || row.id === person.id || row.fullName === person.name);
                  const dentist = dentists.find(row => row.userId === person.id || row.fullName === person.name);
                  const start = clockMinutes(shift?.startTime);
                  const arrived = clockMinutes(rec?.clockInTime);
                  const late = start != null && arrived != null ? Math.max(0, arrived - start) : 0;
                  const status = rec?.status === 'Absent' || rec?.status === 'On Leave' ? rec.status : late > 0 ? 'Late' : rec?.status || '—';
                  const detail = {
                    name: person.name,
                    number: profile?.employeeNumber || dentist?.employeeId || '—',
                    role: profile?.role || person.role,
                    department: profile?.department || person.department,
                    phone: profile?.phone || dentist?.phone || '—',
                    email: profile?.email || dentist?.email || '—',
                    date: attendanceDate,
                    shiftName: shift?.shiftName || '—',
                    start: shift?.startTime || '—',
                    end: shift?.endTime || '—',
                    plannedBreak: shift ? `${shift.breakMinutes} min` : '—',
                    clockIn: rec?.clockInTime || '—',
                    clockOut: rec?.clockOutTime || '—',
                    method: rec?.verificationMethod || '—',
                    notes: rec?.notes || '—',
                    late: `${late}m`,
                    worked: formatHours(rec?.totalHoursWorked || 0),
                    overtime: formatHours(rec?.overtimeHours || 0),
                    takenBreak: rec ? `${rec.breakMinutes} min` : '—',
                    status,
                  };
                  return (
                    <tr key={person.id} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                      <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => setAttendanceTip(openAttendanceTip(event.currentTarget, 'person', detail))} onMouseLeave={() => setAttendanceTip(null)}>
                        <p className="w-fit cursor-default">{person.name}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setAttendanceTip(openAttendanceTip(event.currentTarget, 'shift', detail))} onMouseLeave={() => setAttendanceTip(null)}>
                        <p className="w-fit cursor-default">{shift ? shift.shiftName : '—'}</p>
                      </td>
                      <td className="px-3 py-2 font-mono text-[13px] text-slate-700" onMouseEnter={event => setAttendanceTip(openAttendanceTip(event.currentTarget, 'times', detail))} onMouseLeave={() => setAttendanceTip(null)}>
                        <p className="w-fit cursor-default">{rec?.clockInTime || '—'} / {rec?.clockOutTime || '—'}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{late}m</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{formatHours(rec?.totalHoursWorked || 0)}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{formatHours(rec?.overtimeHours || 0)}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => setAttendanceTip(openAttendanceTip(event.currentTarget, 'status', detail))} onMouseLeave={() => setAttendanceTip(null)}>
                        <p className="w-fit cursor-default">{status === '—' ? '—' : <span className={`rounded-none px-2 py-0.5 text-[10px] font-bold ${pill(status)}`}>{status}</span>}</p>
                      </td>
                      <td className="px-3 py-2 text-right text-[13px]">
                        <button type="button" disabled={attendanceDate !== today || punching === `${person.id}-ClockIn`} onClick={() => punchPerson(person.id, 'ClockIn')} className="mr-2 font-semibold text-[#05825D] disabled:text-slate-300">In</button>
                        <button type="button" disabled={attendanceDate !== today || punching === `${person.id}-ClockOut`} onClick={() => punchPerson(person.id, 'ClockOut')} className="font-semibold text-[#05825D] disabled:text-slate-300">Out</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {attendanceTip && <AttendanceCellTip tip={attendanceTip} />}
        </div>
      )}

      {tab === 'leave' && (
        <div className="space-y-2">
          <button type="button" onClick={() => setShowLeave(true)} className={bar}>Leave request</button>
          <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]" onScroll={() => setLeaveTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>{['Number', 'Employee', 'Type', 'Dates', 'Days', 'Status', ''].map(header => <th key={header || 'action'} className="px-3 py-2">{header}</th>)}</tr>
              </thead>
              <tbody>
                {leaves.length === 0 ? (
                  <tr><td colSpan={7} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
                ) : leaves.map(item => {
                  const profile = staff.find(row => row.id === item.staffId || row.userId === item.staffId || row.fullName === item.staffName);
                  const dentist = dentists.find(row => row.userId === item.staffId || row.employeeId === item.staffId || row.fullName === item.staffName);
                  const branchName = branches.find(branch => branch.id === item.branchId)?.name || item.branchId || '—';
                  const open = (cell: HTMLElement, kind: LeaveTipKind) => setLeaveTip(openLeaveTip(cell, kind, item, profile?.employeeNumber || dentist?.employeeId || item.leaveNumber, profile?.phone || dentist?.phone || '—', profile?.email || dentist?.email || '—', branchName));
                  return (
                    <tr key={item.id} className={`border-t border-slate-100 hover:bg-[#edf7f2] ${item.status === 'Pending' ? 'cursor-pointer' : ''}`} onClick={() => { if (item.status === 'Pending') setReviewLeave(item); }}>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'person')} onMouseLeave={() => setLeaveTip(null)}>{item.leaveNumber}</td>
                      <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => open(event.currentTarget, 'person')} onMouseLeave={() => setLeaveTip(null)}>
                        <p className="w-fit">{item.staffName}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'type')} onMouseLeave={() => setLeaveTip(null)}>
                        <p className="w-fit">{item.leaveType}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'dates')} onMouseLeave={() => setLeaveTip(null)}>
                        <p className="w-fit">{item.startDate} to {item.endDate}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{item.totalDays}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'decision')} onMouseLeave={() => setLeaveTip(null)}>
                        <p className="w-fit">{item.status}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] font-semibold text-[#05825D]">{item.status === 'Pending' ? 'Review' : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {leaveTip && <LeaveCellTip tip={leaveTip} />}
        </div>
      )}

      {tab === 'expiry' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#c7ead8] bg-white p-1 shadow-[inset_0_1px_0_#fff]">
            {([
              ['board', 'Expiry dashboard'],
              ['records', 'Licenses & credentials'],
              ['documents', 'Documents'],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setExpiryView(id)} className={expiryView === id ? hrTabOn : hrTabOff}>{label}</button>
            ))}
          </div>
          {expiryView === 'board' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  ['Monitored items', visibleExpiry.length],
                  ['In warning window', warningCount],
                  ['Expired', visibleExpiry.filter(item => item.state === 'Expired').length],
                  ['Pending verification', pendingVerification],
                ].map(([label, value]) => (
                  <div key={String(label)} className={kpiCard}>
                    <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
              <select value={expiryKind} onChange={event => setExpiryKind(event.target.value)} className="h-8 w-48 rounded-md border border-slate-300 bg-white px-2 text-xs">
                <option value="all">All types</option>
                <option value="License">Licenses</option>
                <option value="Credential">Credentials</option>
                <option value="Document">Documents</option>
              </select>
              <div className="space-y-2">
                {visibleExpiry.length === 0 && <p className="text-xs text-slate-500">Nothing matches.</p>}
                {visibleExpiry.map(item => (
                  <div key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#d7efe4] bg-white p-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.who} · {item.title}</p>
                      <p className="text-[11px] text-slate-500">{item.kind}{item.expiry ? ` · expires ${item.expiry}` : ''}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pill(item.state)}`}>{item.state}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {expiryView === 'records' && (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-xl border border-[#d7efe4] bg-white p-4">
                <p className="mb-2 text-sm font-bold text-slate-900">Professional licenses</p>
                {expiryRows.filter(item => item.kind === 'License').map(item => (
                  <p key={item.id} className="border-b border-slate-100 py-1.5 text-xs">{item.who} · {item.title} · {item.expiry || 'No expiry'} · {item.state}</p>
                ))}
                {expiryRows.every(item => item.kind !== 'License') && <p className="text-xs text-slate-500">No licences yet. Dentist licences already stored on the dentist record appear here.</p>}
              </div>
              <form onSubmit={saveDocument} className="space-y-2 rounded-xl border border-[#d7efe4] bg-white p-4">
                <p className="text-sm font-bold text-slate-900">Add credential or document</p>
                <select value={docPerson} onChange={event => setDocPerson(event.target.value)} className="h-8 w-full rounded-md border border-slate-300 px-2 text-xs">
                  <option value="">Employee…</option>
                  {workforce.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
                <select value={docType} onChange={event => setDocType(event.target.value)} className="h-8 w-full rounded-md border border-slate-300 px-2 text-xs">
                  {DOC_TYPES.map(item => <option key={item}>{item}</option>)}
                </select>
                <input value={docTitle} onChange={event => setDocTitle(event.target.value)} placeholder="Title or reference number" className="h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
                <input type="date" value={docExpiry} onChange={event => setDocExpiry(event.target.value)} className="h-8 w-full rounded-md border border-slate-300 px-2 text-xs" />
                <input type="file" accept=".pdf,image/jpeg,image/png" onChange={event => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (file.size > 1_200_000) {
                    setError('Choose a file under 1.2 MB.');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => setDocFile({ name: file.name, url: String(reader.result || ''), size: `${Math.max(1, Math.round(file.size / 1024))} KB` });
                  reader.readAsDataURL(file);
                }} className="text-xs" />
                <button type="submit" disabled={saving} className={bar}>{saving ? 'Saving' : 'Save record'}</button>
              </form>
            </div>
          )}
          {expiryView === 'documents' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <select value={docPerson} onChange={event => setDocPerson(event.target.value)} className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs">
                  <option value="">All employees</option>
                  {workforce.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
              </div>
              <Directory
                headers={['Employee', 'Type', 'Title', 'File', 'Expiry']}
                rows={documents.filter(item => !docPerson || item.staffId === docPerson).map(item => [item.staffName, item.documentType, item.title, item.fileName || 'No file', item.expiryDate || '—'])}
              />
              <p className="text-[11px] text-slate-500">{missingDocs} employees have no document on file. Add one from Licenses & credentials.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'payroll' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input type="number" min={1} max={12} value={payMonth} onChange={event => setPayMonth(Number(event.target.value))} className="h-8 w-20 rounded-md border border-slate-300 px-2 text-xs" aria-label="Month" />
            <input type="number" min={2020} value={payYear} onChange={event => setPayYear(Number(event.target.value))} className="h-8 w-24 rounded-md border border-slate-300 px-2 text-xs" aria-label="Year" />
            <button type="button" onClick={() => setShowGenerate(true)} className={bar}><Landmark className="h-3.5 w-3.5" />Run payroll</button>
          </div>
          <p className="text-[11px] text-slate-500">This run uses the clinic payroll calculation already stored on the server. EPF, ETF, and APIT rule versions are not certified in this screen.</p>
          <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]" onScroll={() => setPayrollTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>{['Payslip', 'Employee', 'Gross', 'Commission', 'Deductions', 'Net', 'Bank', 'Status'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
              </thead>
              <tbody>
                {payrolls.length === 0 ? (
                  <tr><td colSpan={8} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
                ) : payrolls.map(item => {
                  const profile = staff.find(row => row.id === item.staffId || row.userId === item.staffId || row.fullName === item.staffName);
                  const dentist = dentists.find(row => row.userId === item.staffId || row.employeeId === item.staffId || row.fullName === item.staffName);
                  const branchName = branches.find(branch => branch.id === item.branchId)?.name || item.branchId || '—';
                  const open = (cell: HTMLElement, kind: PayrollTipKind) => setPayrollTip(openPayrollTip(cell, kind, item, profile?.employeeNumber || dentist?.employeeId || '—', profile?.phone || dentist?.phone || '—', profile?.email || dentist?.email || '—', branchName));
                  return (
                    <tr key={item.id} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]" onClick={() => setPayslip(item)}>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'person')} onMouseLeave={() => setPayrollTip(null)}>{item.payrollNumber}</td>
                      <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => open(event.currentTarget, 'person')} onMouseLeave={() => setPayrollTip(null)}>
                        <p className="w-fit">{item.staffName}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'pay')} onMouseLeave={() => setPayrollTip(null)}>
                        <p className="w-fit">{money(item.grossSalary)}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{money(item.commissionAmount)}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'deductions')} onMouseLeave={() => setPayrollTip(null)}>
                        <p className="w-fit">{money(item.taxDeductions + item.otherDeductions)}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700">{money(item.netSalary)}</td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'bank')} onMouseLeave={() => setPayrollTip(null)}>
                        <p className="w-fit">{maskAccount(item.bankAccountNumber)}</p>
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => open(event.currentTarget, 'bank')} onMouseLeave={() => setPayrollTip(null)}>
                        <p className="w-fit">{item.paymentStatus}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {payrollTip && <PayrollCellTip tip={payrollTip} />}
        </div>
      )}

      <ApplyLeaveModal
        staffList={staff}
        dentists={dentists}
        currentUserId={currentUser.id}
        isOpen={showLeave}
        onClose={() => setShowLeave(false)}
        onSubmit={async data => {
          await api.applyStaffLeave({ ...data, branchId: activeBranchId });
          await load();
        }}
      />
      <ReviewLeaveModal
        leave={reviewLeave}
        isOpen={Boolean(reviewLeave)}
        onClose={() => setReviewLeave(null)}
        onReview={async (id, decision, notes) => {
          await api.reviewStaffLeave(id, decision, notes, currentUser.name);
          setReviewLeave(null);
          await load();
        }}
      />
      <GeneratePayrollModal
        isOpen={showGenerate}
        onClose={() => setShowGenerate(false)}
        onGenerate={async (month, year) => {
          setPayMonth(month);
          setPayYear(year);
          await api.generatePayroll(month, year, activeBranchId);
          await load();
        }}
      />
      <PayslipModal
        payroll={payslip}
        isOpen={Boolean(payslip)}
        onClose={() => setPayslip(null)}
        canApprove
        onUpdateStatus={async (id, status) => {
          const updated = await api.updatePayrollStatus(id, status, 'Bank Transfer', todayKey());
          setPayslip(updated);
          await load();
        }}
      />
      {viewEmployee && (
        <EmployeeProfilePopup
          person={viewEmployee}
          branchName={branches.find(branch => branch.id === viewEmployee.primaryBranchId)?.name || viewEmployee.primaryBranchName || viewEmployee.primaryBranchId}
          onClose={() => setViewEmployee(null)}
          onEdit={() => { setForm(draftFromStaff(viewEmployee)); setEmployeeTab('details'); setViewEmployee(null); setShowAdd(true); }}
        />
      )}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={() => setShowAdd(false)}>
          <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
            <div className={sheetTitle}>
              <h3 className="relative truncate text-[15px] font-bold text-white">{form.userId ? `Employee ${form.employeeNumber}` : 'Add Employee'}</h3>
              <button type="submit" form="add-employee-form" disabled={saving} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50"><Save className="h-4 w-4" />Save</button>
              <button type="button" onClick={() => setShowAdd(false)} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
            </div>
            <form id="add-employee-form" className="flex min-h-0 flex-1 flex-col" onSubmit={saveEmployee}>
              <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-2 py-1">
                <button type="button" onClick={() => setEmployeeTab('details')} className={employeeTab === 'details' ? tabOn : tabOff}>Employee details</button>
                <button type="button" onClick={() => setEmployeeTab('pay')} className={employeeTab === 'pay' ? tabOn : tabOff}>Pay & bank</button>
              </div>
              <div className={`min-h-0 flex-1 overflow-auto p-3 ${sheetFields}`}>
                {error && <div className="mb-2 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-800">{error}</div>}
                {employeeTab === 'details' ? (
                  <div className="space-y-3">
                    <FormSection title="Personal" icon={UserRound}>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Full name *
                          <input value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} />
                        </label>
                        <label className="block">Gender
                          <select value={form.gender} onChange={event => setForm({ ...form, gender: event.target.value as StaffProfile['gender'] })}>
                            {['Unspecified', 'Male', 'Female', 'Other'].map(item => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Date of birth
                          <input type="date" value={form.dateOfBirth} onChange={event => setForm({ ...form, dateOfBirth: event.target.value })} />
                        </label>
                        <label className="block">NIC / passport
                          <input value={form.nationalId} onChange={event => setForm({ ...form, nationalId: event.target.value })} />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Email *
                          <input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} />
                        </label>
                        <label className="block">Mobile *
                          <input value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} />
                        </label>
                      </div>
                      <label className="block">Address
                        <input value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} />
                      </label>
                    </FormSection>
                    <FormSection title="Employment" icon={Briefcase}>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Department
                          <select value={form.department} onChange={event => setForm({ ...form, department: event.target.value })}>
                            {[...new Set([form.department, ...(departmentNames.length ? departmentNames : ['Clinical Support', 'Front Desk & Patient Relations', 'Billing & Finance', 'Inventory & Sterilization', 'Clinic Administration & HR', 'Dental Laboratory'])].filter(Boolean))].map(item => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                        <label className="block">Designation *
                          <input value={form.designation} onChange={event => setForm({ ...form, designation: event.target.value })} />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Role
                          <select value={form.role} onChange={event => setForm({ ...form, role: event.target.value as StaffProfile['role'] })}>
                            {['Dental Nurse', 'Dental Assistant', 'Dental Hygienist', 'Receptionist', 'Cashier', 'Pharmacist', 'Laboratory Technician', 'HR Manager', 'Accountant'].map(item => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                        <label className="block">Employment type
                          <select value={form.employmentType} onChange={event => setForm({ ...form, employmentType: event.target.value as StaffProfile['employmentType'] })}>
                            {['Full-Time', 'Part-Time', 'Locum', 'Contract', 'Intern'].map(item => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Hire date *
                          <input type="date" value={form.hireDate} onChange={event => setForm({ ...form, hireDate: event.target.value })} />
                        </label>
                        <label className="block">Branch
                          <select value={form.primaryBranchId} onChange={event => setForm({ ...form, primaryBranchId: event.target.value })}>
                            {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                          </select>
                        </label>
                        <label className="block">Status
                          <select value={form.status} onChange={event => setForm({ ...form, status: event.target.value as StaffProfile['status'] })}>
                            {['Active', 'On Leave', 'Suspended', 'Resigned', 'Terminated'].map(item => <option key={item}>{item}</option>)}
                          </select>
                        </label>
                      </div>
                    </FormSection>
                    <FormSection title="Emergency contact" icon={Phone}>
                      <div className="grid grid-cols-3 gap-x-3">
                        <label className="block">Name
                          <input value={form.emergencyContactName} onChange={event => setForm({ ...form, emergencyContactName: event.target.value })} />
                        </label>
                        <label className="block">Phone
                          <input value={form.emergencyContactPhone} onChange={event => setForm({ ...form, emergencyContactPhone: event.target.value })} />
                        </label>
                        <label className="block">Relationship
                          <input value={form.emergencyContactRelation} onChange={event => setForm({ ...form, emergencyContactRelation: event.target.value })} />
                        </label>
                      </div>
                    </FormSection>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <FormSection title="Pay" icon={Wallet}>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Base salary (LKR)
                          <input type="number" min="0" value={form.baseSalary} onChange={event => setForm({ ...form, baseSalary: event.target.value })} />
                        </label>
                        <label className="block">Hourly rate (LKR)
                          <input type="number" min="0" value={form.hourlyRate} onChange={event => setForm({ ...form, hourlyRate: event.target.value })} />
                        </label>
                      </div>
                    </FormSection>
                    <FormSection title="Bank" icon={Landmark}>
                      <div className="grid grid-cols-2 gap-x-3">
                        <label className="block">Bank name
                          <input value={form.bankName} onChange={event => setForm({ ...form, bankName: event.target.value })} />
                        </label>
                        <label className="block">Account number
                          <input value={form.bankAccountNumber} onChange={event => setForm({ ...form, bankAccountNumber: event.target.value })} />
                        </label>
                      </div>
                    </FormSection>
                  </div>
                )}
              </div>
              <div className={sheetFooter} />
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

function FormSection({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; children: React.ReactNode }) {
  return (
    <section className={sectionClass}>
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-1">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]">
          <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
        <h4 className="truncate text-[13px] font-semibold text-slate-800">{title}</h4>
      </div>
      <div className="space-y-1.5 px-3 pb-2 pt-1.5">{children}</div>
    </section>
  );
}

function Directory({ headers, rows, onRow }: { headers: string[]; rows: string[][]; onRow?: (index: number) => void }) {
  return (
    <div className="overflow-auto rounded-md border border-slate-300 bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
      <table className="w-full text-left">
        <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <tr>{headers.map(header => <th key={header || 'action'} className="px-3 py-2">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={headers.length} className="px-3 py-6 text-center text-xs text-slate-500">No records for this section.</td></tr>
          ) : rows.map((row, index) => (
            <tr key={index} className={`border-t border-slate-100 ${onRow ? 'cursor-pointer hover:bg-[#edf7f2]' : ''}`} onClick={() => onRow?.(index)}>
              {row.map((cell, cellIndex) => <td key={cellIndex} className="px-3 py-2 text-[13px] text-slate-700">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function employeeAge(dob?: string) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return '';
  const [by, bm, bd] = dob.split('-').map(Number);
  const today = new Date();
  let years = today.getFullYear() - by;
  let months = today.getMonth() + 1 - bm;
  let days = today.getDate() - bd;
  if (days < 0) {
    months -= 1;
    days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  return `${years}y ${months}m ${days}d`;
}

function EmployeeProfilePopup({ person, branchName, onClose, onEdit }: {
  person: StaffProfile;
  branchName: string;
  onClose: () => void;
  onEdit: () => void;
}) {
  const age = employeeAge(person.dateOfBirth);
  const initials = person.fullName.split(' ').map(part => part[0]).slice(0, 2).join('');
  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-slate-900/20 md:left-16 md:top-12" onClick={onClose}>
      <div className="flex h-full min-h-0 w-[560px] max-w-full shrink-0 flex-col bg-white text-slate-800 shadow-[0_10px_28px_rgba(15,23,42,0.16)]" onClick={event => event.stopPropagation()}>
        <div className="relative flex h-10 shrink-0 items-center overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
          <h3 className="relative text-[15px] font-bold text-white">Employee profile</h3>
          <button type="button" title="Close" onClick={onClose} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="bg-gradient-to-r from-[#03553c] to-[#05825D] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/70 bg-white/20 text-lg font-bold">{initials}</div>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{person.fullName}</p>
                <p className="text-xs text-[#d4f5e4]">{person.employeeNumber} · {person.gender}{age ? ` · ${age}` : ''}</p>
                <span className="mt-1 inline-flex rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase">{person.status}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-xs">
            <Fact label="Date of birth" value={`${person.dateOfBirth || '—'}${age ? ` (${age})` : ''}`} />
            <Fact label="NIC / Passport" value={person.nationalId || '—'} />
            <Fact label="Phone" value={person.phone || '—'} />
            <Fact label="Email" value={person.email || '—'} />
            <Fact label="Department" value={person.department || '—'} />
            <Fact label="Designation" value={person.designation || '—'} />
            <Fact label="Role" value={person.role || '—'} />
            <Fact label="Employment" value={person.employmentType || '—'} />
            <Fact label="Hire date" value={person.hireDate || '—'} />
            <Fact label="Branch" value={branchName || '—'} />
            <Fact label="Base salary" value={money(person.baseSalary)} />
            <Fact label="Bank" value={person.bankName ? `${person.bankName} ${maskAccount(person.bankAccountNumber)}` : '—'} />
          </div>
          <div className="mx-4 mb-3 grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 sm:grid-cols-2">
            <p><span className="font-semibold text-slate-500">Address</span><br />{person.address || '—'}</p>
            <p className="flex gap-1.5">
              <Phone className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
              <span>
                <span className="font-semibold text-slate-500">Emergency</span><br />
                {person.emergencyContactName ? `${person.emergencyContactName} (${person.emergencyContactRelation || 'contact'}) ${person.emergencyContactPhone || ''}` : '—'}
              </span>
            </p>
          </div>
        </div>
        <div className="flex h-12 shrink-0 items-center justify-end border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] px-4">
          <button type="button" onClick={onEdit} className="rounded-md bg-[#05825D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#03553c]">Edit employee</button>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </p>
  );
}
