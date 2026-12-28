import React from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CalendarClock,
  Clock,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Microscope,
  Phone,
  Pill,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { Appointment, ClinicalEncounter, DentalLabCase, Invoice, Patient, Prescription } from '../../types/dental';

type SummaryTab = 'medical-history' | 'appointments' | 'lab-orders' | 'prescriptions' | 'billing' | 'insurance' | 'chart';

export function PatientSummaryOverview({
  patient,
  dentistName,
  appointments,
  encounters,
  prescriptions,
  invoices,
  labCases,
  onOpenTab,
}: {
  patient: Patient;
  dentistName: string;
  appointments: Appointment[];
  encounters: ClinicalEncounter[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  labCases: DentalLabCase[];
  onOpenTab: (tab: SummaryTab) => void;
}) {
  const diagnoses = [...new Set([
    ...(patient.chronicConditions || []),
    ...encounters.flatMap(item => item.diagnoses || []),
  ].filter(Boolean))];
  const medications = patient.medications || [];
  const allergies = patient.allergies || [];
  const latestVisit = [...appointments].sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`))[0];
  const latestPrescription = prescriptions[0];
  const address = [patient.city, patient.district, patient.addressCountry].filter(Boolean).join(', ') || patient.address || '—';
  const balance = patient.balanceDue || 0;

  const tiles: {
    label: string;
    value: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
    tab: SummaryTab;
    tone: 'plain' | 'rose' | 'amber';
  }[] = [
    { label: 'Diagnoses', value: String(diagnoses.length), detail: diagnoses.slice(0, 2).join(', ') || 'None listed.', icon: Activity, tab: 'medical-history', tone: 'plain' },
    { label: 'Active meds', value: String(medications.length), detail: medications.slice(0, 2).join(', ') || 'No active medications.', icon: Pill, tab: 'medical-history', tone: 'plain' },
    { label: 'Allergies', value: String(allergies.length), detail: allergies.slice(0, 2).join(', ') || 'No known allergies (NKDA).', icon: AlertTriangle, tab: 'medical-history', tone: allergies.length ? 'rose' : 'plain' },
    { label: 'Visits', value: String(appointments.length), detail: latestVisit ? `${latestVisit.dentistName} · ${latestVisit.date}` : 'No visits recorded.', icon: CalendarClock, tab: 'appointments', tone: 'plain' },
    { label: 'Labs', value: String(labCases.length), detail: labCases[0] ? `${labCases[0].applianceType} · ${labCases[0].caseNumber}` : 'Lab and imaging results.', icon: Microscope, tab: 'lab-orders', tone: 'plain' },
    { label: 'Prescriptions', value: String(prescriptions.length), detail: latestPrescription?.items?.[0]?.medicationName || latestPrescription?.prescriptionNumber || 'No prescriptions on file.', icon: FileText, tab: 'prescriptions', tone: 'plain' },
    { label: 'Billing', value: `LKR ${balance.toLocaleString()}`, detail: balance > 0 ? 'Balance due.' : 'Zero balance.', icon: CreditCard, tab: 'billing', tone: balance > 0 ? 'amber' : 'plain' },
    { label: 'Insurance', value: patient.insuranceProvider || 'Self-pay', detail: patient.insurancePolicyNumber ? `Policy ${patient.insurancePolicyNumber}` : 'No policy on file.', icon: ShieldCheck, tab: 'insurance', tone: 'plain' },
  ];

  const activity = [
    ...appointments.map(item => ({
      id: `apt-${item.id}`,
      title: item.type || 'Dental visit',
      detail: `${item.dentistName}${item.startTime ? ` · ${item.startTime}` : ''}`,
      when: `${item.date} ${item.startTime || ''}`,
      status: item.status,
      kind: 'visit' as const,
    })),
    ...encounters.map(item => ({
      id: `enc-${item.id}`,
      title: item.chiefComplaint || item.visitType || 'Clinical note',
      detail: item.dentistName,
      when: `${item.date} ${item.startTime || ''}`,
      status: item.status,
      kind: 'note' as const,
    })),
    ...prescriptions.map(item => ({
      id: `rx-${item.id}`,
      title: `Prescription ${item.prescriptionNumber}`,
      detail: item.items?.[0]?.medicationName || item.dentistName,
      when: item.date,
      status: item.status || item.dispensedStatus,
      kind: 'rx' as const,
    })),
    ...invoices.map(item => ({
      id: `inv-${item.id}`,
      title: `Invoice ${item.invoiceNumber}`,
      detail: `LKR ${item.total.toLocaleString()}`,
      when: item.date,
      status: item.status,
      kind: 'bill' as const,
    })),
    ...labCases.map(item => ({
      id: `lab-${item.id}`,
      title: `Lab case ${item.caseNumber}`,
      detail: `${item.applianceType} · ${item.laboratoryName}`,
      when: item.sentDate,
      status: undefined,
      kind: 'lab' as const,
    })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 8);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-sm border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08),0_8px_18px_rgba(15,23,42,0.14)]">
        <div className="relative flex flex-col justify-between gap-4 overflow-hidden bg-gradient-to-r from-[#d4f5e4] via-[#e7f8ef] to-[#b7ebcf] px-5 py-4 text-[#053824] lg:flex-row lg:items-center">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-white/25 to-transparent" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#3dae78]/70 bg-[#05825D] text-2xl font-black text-white shadow-md sm:h-28 sm:w-28">
                {patient.photoUrl ? (
                  <img src={patient.photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span>{patient.firstName?.[0]}{patient.lastName?.[0]}</span>
                )}
              </div>
              <span className="absolute -bottom-2 right-2 rounded-md border border-[#8fd4ae] bg-[#05825D] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                {patient.status}
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-black tracking-tight text-[#053824] sm:text-3xl">{patient.firstName} {patient.lastName}</h2>
                <span className="rounded-lg border border-white/80 bg-white/70 px-2.5 py-1 font-mono text-xs font-bold">{patient.patientNumber}</span>
                <span className="rounded-md border border-white/70 bg-white/50 px-2 py-0.5 text-xs font-bold">Blood Group: {patient.bloodGroup || '—'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#03553c]">
                <span>DOB: <strong>{patient.dateOfBirth || '—'}</strong> (Age {patient.age}y)</span>
                <span>•</span>
                <span>Gender: <strong>{patient.gender}</strong></span>
                <span>•</span>
                <span>NIC / Passport: <strong className="font-mono">{patient.nationalId || '—'}</strong></span>
                <span>•</span>
                <span>Status: <strong>{patient.maritalStatus || '—'}</strong></span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{patient.phone || '—'}</span>
                <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{patient.email || '—'}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{address}</span>
              </div>
            </div>
          </div>
          <div className="relative flex min-w-[240px] flex-col gap-2.5 rounded-xl border border-white/80 bg-white/70 p-3.5 text-xs">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 shrink-0" />
              <div>
                <span className="block text-[10px] font-bold uppercase">Attending dentist</span>
                <span className="font-semibold">{dentistName}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 shrink-0" />
              <div>
                <span className="block text-[10px] font-bold uppercase">Primary insurance</span>
                <span className="font-semibold">{patient.insuranceProvider || 'Self-Pay / Private'}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-400">Occupation</span>
            <span className="font-semibold text-slate-800">{patient.occupation || 'Not specified'}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-400">Preferred language</span>
            <span className="font-semibold text-slate-800">{patient.preferredLanguage || '—'}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-400">Emergency contact</span>
            <span className="font-semibold text-slate-800">{patient.emergencyContact?.name || '—'}{patient.emergencyContact?.relationship ? ` (${patient.emergencyContact.relationship})` : ''}</span>
            <span className="block font-mono text-[11px] text-slate-500">{patient.emergencyContact?.phone || ''}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-slate-400">Registration date</span>
            <span className="font-semibold text-slate-800">{patient.registrationDate || '—'}</span>
          </div>
        </div>
      </div>

      <section className="rounded-sm border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_8px_18px_rgba(15,23,42,0.14)]">
        <h3 className="mb-2 px-1 text-[12px] font-semibold text-slate-800">Clinical snapshot</h3>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          {tiles.map(tile => {
            const Icon = tile.icon;
            const iconTone = tile.tone === 'rose' ? 'text-rose-600' : tile.tone === 'amber' ? 'text-amber-600' : 'text-[#05825D]';
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => onOpenTab(tile.tab)}
                className="flex min-h-[52px] cursor-pointer flex-col justify-center gap-0.5 rounded-sm border border-slate-200 bg-white px-2.5 py-1.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition hover:-translate-y-px hover:border-[#8fd4ae]"
              >
                <span className="flex items-center gap-1.5">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${iconTone}`} />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-600">{tile.label}</span>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-slate-900">{tile.value}</span>
                </span>
                <span className="truncate pl-5 text-[11px] text-slate-500">{tile.detail}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="rounded-sm border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.08)]">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#edf7f2] text-[#05825D]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Comprehensive patient activity log & timeline</h4>
              <p className="text-[11px] text-slate-500">Visits, clinical notes, prescriptions, laboratory cases, and billing</p>
            </div>
          </div>
          <button type="button" onClick={() => onOpenTab('chart')} className="text-[11px] font-semibold text-[#05825D]">Open dental chart</button>
        </div>
        {activity.length === 0 ? (
          <p className="py-6 text-center text-xs italic text-slate-400">No recent clinical activity logged for this patient.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activity.map(item => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-3 text-xs first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#edf7f2] text-[#05825D]">
                    {item.kind === 'visit' && <Calendar className="h-3.5 w-3.5" />}
                    {item.kind === 'note' && <FileText className="h-3.5 w-3.5" />}
                    {item.kind === 'rx' && <Pill className="h-3.5 w-3.5" />}
                    {item.kind === 'bill' && <CreditCard className="h-3.5 w-3.5" />}
                    {item.kind === 'lab' && <Microscope className="h-3.5 w-3.5" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-600">{item.detail}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                      <UserCheck className="h-3 w-3" />
                      Dental record
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block font-mono text-[10px] text-slate-400">{item.when}</span>
                  {item.status && <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">{item.status}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
