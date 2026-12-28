import React, { useMemo, useState } from 'react';
import { Eye, FileText, Pill, Printer, Search } from 'lucide-react';
import { StatusBadge, type StatusTone } from '../../../components/ui';
import type { Patient, Prescription } from '../../../types/dental';
import { escapeHtml, printSlip } from './printSlip';
import { SummaryDialog } from './SummaryDialog';

interface PrescriptionsPanelProps {
  patient: Patient;
  prescriptions: Prescription[];
}

type RxStatus = NonNullable<Prescription['status']>;

const STATUS_OPTIONS: RxStatus[] = ['Draft', 'Active', 'Partially Dispensed', 'Dispensed', 'Amended', 'Cancelled'];

const statusTone: Record<RxStatus, StatusTone> = {
  Draft: 'neutral',
  Active: 'info',
  'Partially Dispensed': 'warning',
  Dispensed: 'success',
  Amended: 'warning',
  Cancelled: 'danger',
};

const statusOf = (rx: Prescription): RxStatus => {
  if (rx.status && rx.status !== 'Active') return rx.status;
  if (rx.dispensedStatus === 'Dispensed') return 'Dispensed';
  if (rx.dispensedStatus === 'Partially Dispensed') return 'Partially Dispensed';
  return rx.status ?? 'Active';
};

const formatDate = (date: string) => {
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const doseOf = (item: Prescription['items'][number]) =>
  [item.dose || item.dosage, item.strength].filter(Boolean).join(' · ') || '—';

export const PrescriptionsPanel: React.FC<PrescriptionsPanelProps> = ({ patient, prescriptions }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RxStatus>('All');
  const [viewing, setViewing] = useState<Prescription | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return [...prescriptions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter(rx => statusFilter === 'All' || statusOf(rx) === statusFilter)
      .filter(rx => !term
        || rx.prescriptionNumber.toLowerCase().includes(term)
        || rx.items.some(item => item.medicationName?.toLowerCase().includes(term) || item.genericName?.toLowerCase().includes(term)));
  }, [prescriptions, search, statusFilter]);

  const printPrescription = (rx: Prescription) => {
    const rows = rx.items.map(item => `
      <tr>
        <td><strong>${escapeHtml(item.medicationName)}</strong><br/><span>${escapeHtml(item.genericName)}</span></td>
        <td>${escapeHtml(doseOf(item))}${item.route ? `<br/>${escapeHtml(item.route)}` : ''}</td>
        <td>${escapeHtml(item.frequency)}</td>
        <td>${escapeHtml(item.duration)}</td>
        <td>${escapeHtml(item.quantity)}</td>
        <td>${escapeHtml(item.instructions)}</td>
      </tr>`).join('');
    printSlip(
      `Prescription ${rx.prescriptionNumber}`,
      `<div class="head"><div><h1>Prescription</h1><div class="sub">${escapeHtml(rx.prescriptionNumber)}</div></div><div class="sub">Issued ${escapeHtml(formatDate(rx.date))}</div></div>
       <div class="grid">
         <div><div class="label">Patient</div><div class="value">${escapeHtml(`${patient.firstName} ${patient.lastName}`)}</div></div>
         <div><div class="label">Patient No.</div><div class="value">${escapeHtml(patient.patientNumber)}</div></div>
         <div><div class="label">Allergies</div><div class="value">${escapeHtml(patient.allergies.length ? patient.allergies.join(', ') : 'NKDA')}</div></div>
         <div><div class="label">Prescriber</div><div class="value">${escapeHtml(rx.dentistName)}${rx.licenseNumber ? ` (${escapeHtml(rx.licenseNumber)})` : ''}</div></div>
       </div>
       <table><thead><tr><th>Medication</th><th>Dose & Route</th><th>Frequency</th><th>Duration</th><th>Qty</th><th>Instructions</th></tr></thead><tbody>${rows}</tbody></table>
       ${rx.specialAdvice ? `<div class="note"><div class="label">Special instructions</div>${escapeHtml(rx.specialAdvice)}</div>` : ''}
       <div class="sign"><div>${escapeHtml(rx.dentistName)}<br/>Signature</div></div>`
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 rounded-sm border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.06)] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[13px] font-semibold text-slate-900">Patient Prescription History & Pharmacy Orders</div>
          <div className="text-[11px] text-slate-500">Medication orders, dosage instructions, dispensing state, and printed prescriptions</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Rx # or drug..."
              className="h-8 w-52 rounded-sm border border-slate-300 pl-7 pr-2 text-[11px] outline-none focus:border-[#05825D]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'All' | RxStatus)}
            className="h-8 rounded-sm border border-slate-300 px-2 text-[11px] outline-none focus:border-[#05825D]"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center">
          <FileText className="h-6 w-6 text-slate-300" />
          <div className="text-[12px] font-semibold text-slate-600">No prescription orders found</div>
          <div className="text-[11px] text-slate-400">Prescriptions written during a clinical encounter appear here.</div>
        </div>
      ) : (
        filtered.map(rx => {
          const status = statusOf(rx);
          return (
            <section key={rx.id} className="rounded-sm border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#f6fbf8] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-sm border border-[#8fd4ae] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#053824]">{rx.prescriptionNumber}</span>
                  <span className="text-slate-500">Issued: <strong className="text-slate-800">{formatDate(rx.date)}</strong></span>
                  <span className="text-slate-500">Prescriber: <strong className="text-slate-800">{rx.dentistName}</strong></span>
                  {rx.encounterNumber && <span className="font-mono text-[10px] text-slate-500">Enc {rx.encounterNumber}</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge label={status} tone={statusTone[status]} />
                  <button type="button" title="View" onClick={() => setViewing(rx)} className="grid h-6 w-6 place-items-center rounded-sm border border-slate-200 text-slate-600 hover:bg-[#edf7f2] hover:text-[#05825D]">
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => printPrescription(rx)} className="flex h-6 items-center gap-1 rounded-sm border border-slate-200 px-2 text-[10px] font-semibold text-slate-700 hover:bg-[#edf7f2] hover:text-[#05825D]">
                    <Printer className="h-3 w-3" />
                    Print Slip
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto p-3">
                <table className="w-full min-w-[720px] text-left text-[11px]">
                  <thead className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-2 py-1.5">Medication</th>
                      <th className="px-2 py-1.5">Dosage & Route</th>
                      <th className="px-2 py-1.5">Frequency</th>
                      <th className="px-2 py-1.5">Duration</th>
                      <th className="px-2 py-1.5">Quantity</th>
                      <th className="px-2 py-1.5">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rx.items.map((item, index) => (
                      <tr key={`${rx.id}-${index}`}>
                        <td className="px-2 py-1.5">
                          <div className="flex items-start gap-1.5">
                            <Pill className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#05825D]" />
                            <div>
                              <div className="font-semibold text-slate-900">{item.medicationName}</div>
                              {item.genericName && <div className="text-[10px] italic text-slate-500">{item.genericName}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-1.5 text-slate-700">{doseOf(item)}{item.route && <div className="text-[10px] text-slate-500">{item.route}</div>}</td>
                        <td className="px-2 py-1.5 text-slate-700">{item.frequency}</td>
                        <td className="px-2 py-1.5 text-slate-700">{item.duration}</td>
                        <td className="px-2 py-1.5 font-mono font-semibold text-slate-800">{item.quantity}</td>
                        <td className="max-w-[220px] px-2 py-1.5 text-slate-600">{item.instructions || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rx.specialAdvice && (
                  <div className="mt-2 rounded-sm border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900">
                    <strong>Special Instructions:</strong> {rx.specialAdvice}
                  </div>
                )}
                {rx.cancellationReason && (
                  <div className="mt-2 rounded-sm border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] text-rose-800">
                    <strong>Cancelled:</strong> {rx.cancellationReason}
                  </div>
                )}
              </div>
            </section>
          );
        })
      )}

      {viewing && (
        <SummaryDialog
          title={`Prescription · ${viewing.prescriptionNumber}`}
          icon={<FileText className="h-4 w-4" />}
          onClose={() => setViewing(null)}
          onSave={() => printPrescription(viewing)}
          saveLabel="Print Official Slip"
          saveIcon={<Printer className="h-3.5 w-3.5" />}
          width="max-w-2xl"
          footer={viewing.pharmacyDetails ? `${viewing.pharmacyDetails.dispenseMethod} · ${viewing.pharmacyDetails.name}` : 'Dispensing is recorded by the pharmacy.'}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Issued', formatDate(viewing.date)],
              ['Prescriber', viewing.dentistName],
              ['Licence', viewing.licenseNumber || '—'],
              ['Dispensing', viewing.dispensedStatus],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-[10px] font-bold uppercase text-slate-500">{label}</div>
                <div className="font-semibold text-slate-900">{value}</div>
              </div>
            ))}
          </div>
          <div className="mt-2"><StatusBadge label={statusOf(viewing)} tone={statusTone[statusOf(viewing)]} /></div>
          <div className="mt-3 space-y-2">
            {viewing.items.map((item, index) => (
              <div key={index} className="rounded-sm border border-slate-200 p-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900"><Pill className="h-3.5 w-3.5 text-[#05825D]" />{item.medicationName}</div>
                  <span className="font-mono text-[11px] text-slate-600">Qty {item.quantity}</span>
                </div>
                <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-600 sm:grid-cols-4">
                  <span>Dose: <strong className="text-slate-800">{doseOf(item)}</strong></span>
                  <span>Route: <strong className="text-slate-800">{item.route || '—'}</strong></span>
                  <span>Frequency: <strong className="text-slate-800">{item.frequency}</strong></span>
                  <span>Duration: <strong className="text-slate-800">{item.duration}</strong></span>
                </div>
                {item.instructions && <div className="mt-1 text-[11px] italic text-slate-500">{item.instructions}</div>}
                {(item.refillsAllowed ?? 0) > 0 && <div className="mt-1 text-[10px] text-slate-500">Refills allowed: {item.refillsAllowed}</div>}
              </div>
            ))}
          </div>
          {viewing.specialAdvice && (
            <div className="mt-3 rounded-sm border border-amber-200 bg-amber-50 p-2 text-amber-900"><strong>Special instructions:</strong> {viewing.specialAdvice}</div>
          )}
          {viewing.amendments && viewing.amendments.length > 0 && (
            <div className="mt-3 space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-500">Amendments</div>
              {viewing.amendments.map(am => (
                <div key={am.id} className="rounded-sm border border-slate-200 bg-slate-50 p-2 text-[11px]">
                  <strong>{am.amendedAt}</strong> · {am.amendedBy}: {am.reason}
                </div>
              ))}
            </div>
          )}
        </SummaryDialog>
      )}
    </div>
  );
};
