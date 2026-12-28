import React, { useState } from 'react';
import { AlertCircle, Phone, X } from 'lucide-react';
import { Patient } from '../../types/dental';

function ageLabel(dob: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return '';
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

export function PatientBriefPopup({ patient, onClose, onOpenRecord }: {
  patient: Patient;
  onClose: () => void;
  onOpenRecord: () => void;
}) {
  const age = ageLabel(patient.dateOfBirth);
  const allergies = patient.allergies || [];
  const address = [patient.address, patient.city, patient.district, patient.addressCountry, patient.postalCode].filter(Boolean).join(', ');
  const kin = patient.emergencyContact;
  const [photoPreview, setPhotoPreview] = useState<{ top: number; left: number } | null>(null);
  const initials = `${patient.firstName?.[0] || ''}${patient.lastName?.[0] || ''}`;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-slate-900/20 md:left-16 md:top-12" onClick={onClose}>
      <div
        className="animate-slide-in-right flex h-full min-h-0 w-[560px] max-w-full shrink-0 flex-col bg-white text-slate-800 shadow-[0_10px_28px_rgba(15,23,42,0.16)]"
        onClick={event => event.stopPropagation()}
      >
        <div className="relative flex h-10 shrink-0 items-center overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent">
          <h3 className="relative text-[15px] font-bold text-white">Patient profile</h3>
          <button type="button" title="Close" onClick={onClose} className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="bg-gradient-to-r from-[#03553c] to-[#05825D] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              {patient.photoUrl ? (
                <img
                  src={patient.photoUrl}
                  alt=""
                  className="h-14 w-14 rounded-full border-2 border-white/70 object-cover"
                  onMouseEnter={event => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    const size = 180;
                    let left = rect.left - size - 10;
                    let top = rect.top + rect.height / 2 - size / 2;
                    if (left < 8) left = rect.right + 10;
                    top = Math.max(8, Math.min(top, window.innerHeight - size - 8));
                    setPhotoPreview({ top, left });
                  }}
                  onMouseLeave={() => setPhotoPreview(null)}
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/70 bg-white/20 text-lg font-bold">{initials}</div>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{patient.firstName} {patient.lastName}</p>
                <p className="text-xs text-[#d4f5e4]">{patient.patientNumber} · {patient.gender}{age ? ` · ${age}` : ''}</p>
                <span className="mt-1 inline-flex rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase">{patient.status}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-xs">
            <Fact label="Date of birth" value={`${patient.dateOfBirth || '—'}${age ? ` (${age})` : ''}`} />
            <Fact label="Blood group" value={patient.bloodGroup || '—'} />
            <Fact label="NIC / Passport" value={patient.nationalId || '—'} />
            <Fact label="Marital status" value={patient.maritalStatus || '—'} />
            <Fact label="Phone" value={patient.phone || '—'} />
            <Fact label="Email" value={patient.email || '—'} />
            <Fact label="Occupation" value={patient.occupation || '—'} />
            <Fact label="Language" value={patient.preferredLanguage || '—'} />
          </div>
          <div className={`mx-4 flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${allergies.length ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-[#8fd4ae] bg-[#edf7f2] text-[#053824]'}`}>
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>{allergies.length ? allergies.join(', ') : 'No known drug allergies'}</p>
          </div>
          <div className="mx-4 mt-2 mb-3 grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 sm:grid-cols-2">
            <p><span className="font-semibold text-slate-500">Address</span><br />{address || '—'}</p>
            <p className="flex gap-1.5">
              <Phone className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
              <span>
                <span className="font-semibold text-slate-500">Emergency</span><br />
                {kin?.name ? `${kin.name} (${kin.relationship || 'contact'}) ${kin.phone || ''}` : '—'}
              </span>
            </p>
          </div>
        </div>
        <div className="flex h-12 shrink-0 items-center justify-end border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] px-4">
          <button type="button" onClick={onOpenRecord} className="rounded-md bg-[#05825D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#03553c]">
            Open patient summary
          </button>
        </div>
      </div>
      {photoPreview && patient.photoUrl && (
        <div
          className="pointer-events-none fixed z-[110] overflow-hidden rounded-lg border-2 border-white bg-white shadow-[0_14px_32px_rgba(15,23,42,0.28)]"
          style={{ top: photoPreview.top, left: photoPreview.left, width: 180, height: 180 }}
        >
          <img src={patient.photoUrl} alt={`${patient.firstName} ${patient.lastName}`} className="h-full w-full object-cover" />
        </div>
      )}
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
