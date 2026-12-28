import React, { useState } from 'react';
import { AlertCircle, Building2, Camera, MapPin, Phone, Pill, Siren, Stethoscope, Upload, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Branch, Patient, User } from '../../types/dental';

export const ALLERGY_CATALOG = [
  'Penicillin',
  'Sulfa drugs',
  'NSAIDs / ibuprofen',
  'Lidocaine / local anaesthetic',
  'Iodinated contrast',
  'Latex',
  'Peanuts',
  'Shellfish',
  'Aspirin',
  'No known drug allergies (NKDA)',
];

export const DIAGNOSIS_CATALOG = [
  'Essential (primary) hypertension',
  'Type 2 diabetes mellitus without complications',
  'Unspecified asthma, uncomplicated',
  'Angina pectoris, unspecified',
  'Gastro-esophageal reflux disease without esophagitis',
  'Low back pain',
  'Headache / migraine, unspecified',
  'Acute upper respiratory infection, unspecified',
  'Dental caries, unspecified',
  'Chronic gingivitis',
  'Urinary tract infection, site not specified',
  'Impacted tooth',
];

export const MEDICATION_CATALOG = [
  'Amlodipine',
  'Metformin',
  'Atorvastatin',
  'Levothyroxine',
  'Aspirin',
  'Losartan',
  'Pantoprazole',
  'Salbutamol inhaler',
  'Insulin glargine',
  'Paracetamol',
];

export type CatalogKind = 'allergy' | 'diagnosis' | 'medication';

export const CATALOGS: Record<CatalogKind, { title: string; placeholder: string; options: string[] }> = {
  allergy: { title: 'Allergy', placeholder: 'Add from practice allergy catalog', options: ALLERGY_CATALOG },
  diagnosis: { title: 'Diagnosis', placeholder: 'Add from practice catalog', options: DIAGNOSIS_CATALOG },
  medication: { title: 'Medication', placeholder: 'Add from practice medication catalog', options: MEDICATION_CATALOG },
};

export function rememberItem(list: string[], label: string) {
  const next = label.trim();
  if (!next || /nkda|no known/i.test(next)) return list;
  if (list.some(item => item.toLowerCase() === next.toLowerCase())) return list;
  return [...list, next];
}

export function applyCatalog(list: string[], catalog: string[], picked: string[]) {
  const pickedSet = new Set(picked.map(item => item.toLowerCase()));
  const kept = list.filter(item => {
    const fromCatalog = catalog.some(row => row.toLowerCase() === item.toLowerCase());
    return !fromCatalog || pickedSet.has(item.toLowerCase());
  });
  const extras = picked.filter(item => !/nkda|no known/i.test(item) && !kept.some(row => row.toLowerCase() === item.toLowerCase()));
  return [...kept, ...extras];
}

const sectionClass = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';

function FormSection({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }) {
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

function EntryList({
  title,
  icon,
  kind,
  fieldLabel,
  typePlaceholder,
  items,
  chipClass,
  onChange,
  onOpenCatalog,
}: {
  title: string;
  icon: LucideIcon;
  kind: CatalogKind;
  fieldLabel: string;
  typePlaceholder: string;
  items: string[];
  chipClass: string;
  onChange: (next: string[]) => void;
  onOpenCatalog: (kind: CatalogKind) => void;
}) {
  const [draft, setDraft] = useState('');
  const catalog = CATALOGS[kind];
  const selected = items.filter(item => catalog.options.some(row => row.toLowerCase() === item.toLowerCase()));
  return (
    <FormSection title={title} icon={icon}>
      <label className="block">Catalog
        <input
          readOnly
          value={selected.join(', ')}
          placeholder={catalog.placeholder}
          onClick={() => onOpenCatalog(kind)}
          className="cursor-pointer"
        />
      </label>
      <label className="block">{fieldLabel}
        <span className="mt-0.5 flex gap-2">
          <input value={draft} onChange={event => setDraft(event.target.value)} placeholder={typePlaceholder} className="min-w-0 flex-1" />
          <button
            type="button"
            onClick={() => { onChange(rememberItem(items, draft)); setDraft(''); }}
            className="h-8 shrink-0 rounded-lg bg-[#05825D] px-3 text-xs font-semibold text-white hover:bg-[#03553c]"
          >
            Add
          </button>
        </span>
      </label>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map(item => (
            <span key={item} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${chipClass}`}>
              {item}
              <button type="button" onClick={() => onChange(items.filter(row => row !== item))} className="font-bold">✕</button>
            </span>
          ))}
        </div>
      )}
    </FormSection>
  );
}

export function CatalogPanel({
  kind,
  values,
  onChange,
  onClose,
  embedded = false,
}: {
  kind: CatalogKind;
  values: string[];
  onChange: (picked: string[]) => void;
  onClose: () => void;
  embedded?: boolean;
}) {
  const catalog = CATALOGS[kind];
  const [query, setQuery] = useState('');
  const selected = catalog.options.filter(item => values.some(row => row.toLowerCase() === item.toLowerCase()));
  const shown = catalog.options.filter(item => item.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = (item: string) => {
    const on = selected.some(row => row.toLowerCase() === item.toLowerCase());
    onChange(on ? selected.filter(row => row.toLowerCase() !== item.toLowerCase()) : [...selected, item]);
  };
  return (
    <aside className={embedded ? 'flex h-full w-[380px] max-w-[calc(100vw-760px)] shrink-0 flex-col border-l border-slate-200 bg-white' : 'fixed inset-y-0 left-[760px] z-[95] flex w-[380px] max-w-[calc(100vw-760px)] flex-col border-l border-[#024832] bg-white shadow-[8px_0_32px_rgba(5,40,28,0.18)]'}>
      {!embedded && (
      <div className="relative flex h-10 shrink-0 items-center justify-between overflow-hidden bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[13px] font-semibold text-white">
        <span>{catalog.title}</span>
        <button type="button" onClick={onClose} className="rounded-sm px-1.5 text-[11px] font-bold text-white hover:bg-white/20">Done</button>
      </div>
      )}
      <div className="flex shrink-0 gap-2 border-b border-[#8fd4ae] bg-[#f7fff9] px-2 py-2">
        <button type="button" onClick={() => onChange(catalog.options)} className="h-8 flex-1 rounded-md border border-white/80 bg-gradient-to-b from-[#8fd4ae] via-[#3dae78] to-[#05825D] text-xs font-semibold text-white">Select all</button>
        <button type="button" onClick={() => onChange([])} className="h-8 flex-1 rounded-md border border-white/80 bg-gradient-to-b from-[#8fd4ae] via-[#3dae78] to-[#05825D] text-xs font-semibold text-white">Remove all</button>
      </div>
      <div className="shrink-0 border-b border-slate-200 p-2">
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" className="h-7 w-full rounded-md border border-slate-300 px-2 text-xs" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1">
        <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Description</p>
        {shown.map(item => {
          const on = selected.some(row => row.toLowerCase() === item.toLowerCase());
          return (
            <button key={item} type="button" onClick={() => toggle(item)} className={`flex w-full items-center gap-2 rounded-sm px-3 py-1.5 text-left text-xs ${on ? 'bg-[#d4f5e4]' : 'hover:bg-[#edf7f2]'}`}>
              <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${on ? 'border-[#05825D] bg-[#05825D] text-white' : 'border-slate-400 bg-white'}`}>{on ? '✓' : ''}</span>
              {item}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export type PatientListKey =
  | 'gender'
  | 'maritalStatus'
  | 'bloodGroup'
  | 'emergencyRelationship'
  | 'branchId'
  | 'dentistId'
  | 'category'
  | 'referralSource'
  | 'status';

const listTitles: Record<PatientListKey, string> = {
  gender: 'Gender',
  maritalStatus: 'Marital Status',
  bloodGroup: 'Blood Group',
  emergencyRelationship: 'Relationship',
  branchId: 'Location',
  dentistId: 'Dentist',
  category: 'Category',
  referralSource: 'Referral',
  status: 'Status',
};

function namedOptions(current: string, options: string[]) {
  const rows = current && !options.includes(current) ? [current, ...options] : options;
  return rows.map(item => ({ value: item, label: item }));
}

export function patientListOptions(key: PatientListKey, values: PatientEntryValues, branches: Branch[], dentists: User[]) {
  if (key === 'gender') return namedOptions(values.gender, ['Male', 'Female', 'Other', 'Non-Binary', 'Prefer not to say']);
  if (key === 'maritalStatus') return namedOptions(values.maritalStatus, ['Single', 'Married', 'Divorced', 'Widowed']);
  if (key === 'bloodGroup') return namedOptions(values.bloodGroup, ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']);
  if (key === 'emergencyRelationship') return namedOptions(values.emergencyRelationship, ['Spouse', 'Parent', 'Child', 'Sibling', 'Guardian', 'Friend', 'Other']);
  if (key === 'branchId') return branches.map(item => ({ value: item.id, label: item.name }));
  if (key === 'dentistId') return dentists.map(item => ({ value: item.id, label: item.name }));
  if (key === 'category') return namedOptions(values.category, ['Regular', 'VIP', 'Pediatric', 'Geriatric', 'Corporate', 'Dental Student / Staff']);
  if (key === 'referralSource') return namedOptions(values.referralSource, ['Walk-in', 'Doctor Referral', 'Google / Website', 'Social Media', 'Family / Friend', 'Insurance Partner', 'Corporate', 'Other']);
  return namedOptions(values.status, ['Active', 'Inactive', 'Archived']);
}

export function patientListNext(key: PatientListKey, showReferral?: boolean, showStatus?: boolean) {
  if (key === 'gender') return 'patient-marital';
  if (key === 'maritalStatus') return 'patient-blood';
  if (key === 'bloodGroup') return 'patient-occupation';
  if (key === 'emergencyRelationship') return 'patient-emergency-phone';
  if (key === 'branchId') return 'patient-dentist';
  if (key === 'dentistId') return 'patient-category';
  if (key === 'category') return showReferral ? 'patient-referral' : showStatus ? 'patient-status' : 'patient-insurance';
  if (key === 'referralSource' || key === 'status') return 'patient-insurance';
  return 'patient-insurance';
}

export function PatientListPanel({
  listKey,
  values,
  branches,
  dentists,
  onChoose,
}: {
  listKey: PatientListKey;
  values: PatientEntryValues;
  branches: Branch[];
  dentists: User[];
  onChoose: (value: string) => void;
}) {
  const options = patientListOptions(listKey, values, branches, dentists);
  const selected = String(values[listKey] ?? '');
  return (
    <div className="flex w-[260px] shrink-0 flex-col self-start border-l border-slate-200 bg-white pt-1" onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}>
      <div className="flex h-10 shrink-0 items-center bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">{listTitles[listKey]}</div>
      <div className="max-h-[70vh] overflow-y-auto bg-white py-0.5">
        {options.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div> : options.map((option, index) => (
          <button key={option.value} type="button" onClick={() => onChoose(option.value)} className={`mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824] ${option.value === selected ? 'bg-[#d4f5e4] font-semibold shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 === 1 ? 'bg-[#edf7f2] hover:bg-[#d4f5e4]' : 'bg-[#f7fff9] hover:bg-[#d4f5e4]'}`}>{option.label}</button>
        ))}
      </div>
    </div>
  );
}

function LookupField({ id, label, value, onOpen, onClose }: { id: string; label: React.ReactNode; value: string; onOpen: () => void; onClose: () => void }) {
  return (
    <label className="block">{label}
      <input id={id} value={value} onChange={() => undefined} onFocus={onOpen} onBlur={onClose} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
    </label>
  );
}

export type PatientEntryValues = {
  photoUrl: string;
  photoName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  preferredName: string;
  dob: string;
  gender: Patient['gender'];
  nationalId: string;
  maritalStatus: string;
  bloodGroup: string;
  occupation: string;
  phone: string;
  secondaryPhone: string;
  email: string;
  address: string;
  city: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  branchId: string;
  dentistId: string;
  category: NonNullable<Patient['patientCategory']>;
  referralSource: NonNullable<Patient['referralSource']>;
  insuranceProvider: string;
  insurancePolicyNumber: string;
  status: Patient['status'];
  allergies: string[];
  diagnoses: string[];
  medications: string[];
};

export function ageParts(dob?: string) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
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
  return years < 0 ? null : { years, months, days };
}

const tabOn = 'rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] px-2.5 py-1 text-[13px] font-semibold text-[#053824]';
const tabOff = 'rounded-md border border-transparent px-2.5 py-1 text-[13px] font-semibold text-slate-600 hover:bg-[#edf7f2]';

export function PatientFormTabs({
  tab,
  onChange,
}: {
  tab: 'details' | 'clinical';
  onChange: (tab: 'details' | 'clinical') => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-2 py-1">
      {([
        ['details', 'Patient details'],
        ['clinical', 'Allergies & Diagnoses'],
      ] as const).map(([id, label]) => (
        <button key={id} type="button" onClick={() => onChange(id)} className={tab === id ? tabOn : tabOff}>{label}</button>
      ))}
    </div>
  );
}

export function PatientRecordForm({
  tab,
  values,
  onChange,
  onPhoto,
  branches,
  dentists,
  showStatus,
  showReferral,
  onOpenCatalog,
  listKey,
  onList,
}: {
  tab: 'details' | 'clinical';
  values: PatientEntryValues;
  onChange: (patch: Partial<PatientEntryValues>) => void;
  onPhoto: (file: File) => void;
  branches: Branch[];
  dentists: User[];
  showStatus?: boolean;
  showReferral?: boolean;
  onOpenCatalog: (kind: CatalogKind) => void;
  listKey: PatientListKey | null;
  onList: (key: PatientListKey | null) => void;
}) {
  const age = ageParts(values.dob);
  const branchLabel = branches.find(item => item.id === values.branchId)?.name || '';
  const dentistLabel = dentists.find(item => item.id === values.dentistId)?.name || '';
  const lookup = (key: PatientListKey) => ({ onOpen: () => onList(key), onClose: () => onList(listKey === key ? null : listKey) });
  const set = <K extends keyof PatientEntryValues>(key: K) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    onChange({ [key]: event.target.value } as Partial<PatientEntryValues>);
  };
  return (
    <div className="space-y-1.5">
      {tab === 'details' && (
        <>
          <FormSection title="Personal" icon={UserRound}>
            <div className="grid grid-cols-2 gap-x-3">
              <label className="block">First Name <span className="text-[15px] font-bold text-rose-600">*</span>
                <input value={values.firstName} onChange={set('firstName')} placeholder="First name" />
              </label>
              <label className="block">Last Name <span className="text-[15px] font-bold text-rose-600">*</span>
                <input value={values.lastName} onChange={set('lastName')} placeholder="Last name" />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-x-3">
              <label className="block">Date of Birth <span className="text-[15px] font-bold text-rose-600">*</span>
                <input type="date" value={values.dob} onChange={set('dob')} />
              </label>
              <label className="block">Age
                <span className="mt-0.5 flex gap-1">
                  {([['Years', age?.years], ['Months', age?.months], ['Days', age?.days]] as const).map(([label, value]) => (
                    <span key={label} className="min-w-0 flex-1">
                      <input readOnly value={value ?? ''} className="bg-slate-50 text-center" />
                      <span className="mt-0.5 block text-center text-[9px] text-slate-500">{label}</span>
                    </span>
                  ))}
                </span>
              </label>
              <LookupField id="patient-gender" label="Gender" value={values.gender} {...lookup('gender')} />
            </div>
            <div className="grid grid-cols-3 gap-x-3">
              <LookupField id="patient-marital" label="Marital Status" value={values.maritalStatus} {...lookup('maritalStatus')} />
              <LookupField id="patient-blood" label="Blood Group" value={values.bloodGroup} {...lookup('bloodGroup')} />
              <label className="block">Occupation
                <input id="patient-occupation" value={values.occupation} onChange={set('occupation')} placeholder="Occupation" />
              </label>
            </div>
            <label className="block">NIC / Passport
              <input value={values.nationalId} onChange={set('nationalId')} placeholder="National ID or passport" />
            </label>
            <div className="grid grid-cols-2 gap-x-3">
              <label className="block">Middle name
                <input value={values.middleName} onChange={set('middleName')} />
              </label>
              <label className="block">Preferred name
                <input value={values.preferredName} onChange={set('preferredName')} />
              </label>
            </div>
          </FormSection>
          <FormSection title="Photo" icon={Camera}>
            <div>
              <span className="text-[11px] font-medium text-slate-600">Patient photo</span>
              <span className="mt-0.5 flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                  {values.photoUrl ? <img src={values.photoUrl} alt="" className="h-full w-full object-cover" /> : <Camera className="h-3.5 w-3.5 text-slate-400" />}
                </span>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700">
                  <Upload className="h-3.5 w-3.5" /> Browse
                  <input type="file" accept="image/*" className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) onPhoto(file); }} />
                </label>
                {values.photoUrl && (
                  <button type="button" onClick={() => onChange({ photoUrl: '', photoName: '' })} className="text-xs font-semibold text-rose-600">Remove</button>
                )}
                <span className="min-w-0 truncate text-[11px] text-slate-500">{values.photoName || 'No file selected'}</span>
              </span>
            </div>
          </FormSection>
          <FormSection title="Contact" icon={Phone}>
            <div className="grid grid-cols-2 gap-x-3">
              <label className="block">Mobile Phone <span className="text-[15px] font-bold text-rose-600">*</span>
                <input value={values.phone} onChange={set('phone')} placeholder="+94 77 000 0000" />
              </label>
              <label className="block">Email
                <input type="email" value={values.email} onChange={set('email')} placeholder="patient@example.com" />
              </label>
              <label className="block">Alternative phone
                <input value={values.secondaryPhone} onChange={set('secondaryPhone')} />
              </label>
            </div>
          </FormSection>
          <FormSection title="Address" icon={MapPin}>
            <label className="block">Street
              <input value={values.address} onChange={set('address')} placeholder="Street address" />
            </label>
            <label className="block max-w-[50%]">City
              <input value={values.city} onChange={set('city')} placeholder="City" />
            </label>
          </FormSection>
          <FormSection title="Emergency contact" icon={Siren}>
            <div className="grid grid-cols-3 gap-x-3">
              <label className="block">Name
                <input value={values.emergencyName} onChange={set('emergencyName')} placeholder="Contact name" />
              </label>
              <LookupField id="patient-relationship" label="Relationship" value={values.emergencyRelationship} {...lookup('emergencyRelationship')} />
              <label className="block">Phone
                <input id="patient-emergency-phone" value={values.emergencyPhone} onChange={set('emergencyPhone')} placeholder="Emergency phone" />
              </label>
            </div>
          </FormSection>
          <FormSection title="Clinic" icon={Building2}>
            <div className="grid grid-cols-2 gap-x-3">
              <LookupField id="patient-location" label="Location" value={branchLabel} {...lookup('branchId')} />
              <LookupField id="patient-dentist" label="Dentist" value={dentistLabel} {...lookup('dentistId')} />
              <LookupField id="patient-category" label="Category" value={values.category} {...lookup('category')} />
              {showReferral && <LookupField id="patient-referral" label="Referral" value={values.referralSource} {...lookup('referralSource')} />}
              {showStatus && <LookupField id="patient-status" label="Status" value={values.status} {...lookup('status')} />}
              <label className="block">Insurance
                <input id="patient-insurance" value={values.insuranceProvider} onChange={set('insuranceProvider')} />
              </label>
              <label className="block">Policy number
                <input value={values.insurancePolicyNumber} onChange={set('insurancePolicyNumber')} />
              </label>
            </div>
          </FormSection>
        </>
      )}
      {tab === 'clinical' && (
        <>
          <EntryList title="Allergies" icon={AlertCircle} kind="allergy" fieldLabel="Allergen" typePlaceholder="Or type an allergen" items={values.allergies} chipClass="border-rose-200 bg-rose-50 text-rose-700" onChange={next => onChange({ allergies: next })} onOpenCatalog={onOpenCatalog} />
          <EntryList title="Diagnoses" icon={Stethoscope} kind="diagnosis" fieldLabel="Diagnosis" typePlaceholder="Or type a diagnosis" items={values.diagnoses} chipClass="border-[#8fd4ae] bg-[#edf7f2] text-[#03553c]" onChange={next => onChange({ diagnoses: next })} onOpenCatalog={onOpenCatalog} />
          <EntryList title="Current medications" icon={Pill} kind="medication" fieldLabel="Medication" typePlaceholder="Or type a medication" items={values.medications} chipClass="border-emerald-200 bg-emerald-50 text-emerald-800" onChange={next => onChange({ medications: next })} onOpenCatalog={onOpenCatalog} />
        </>
      )}
    </div>
  );
}

export function readPhoto(file: File, onReady: (url: string, name: string) => void) {
  const reader = new FileReader();
  reader.onloadend = () => onReady(String(reader.result || ''), file.name);
  reader.readAsDataURL(file);
}
