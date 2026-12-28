import React, { useState, useEffect } from 'react';
import {
  X,
  Save,
  Stethoscope,
  Award,
  Clock,
  ShieldCheck,
  DollarSign,
  Percent,
} from 'lucide-react';
import { DentistProfile, Branch } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface DentistProfileModalProps {
  dentist?: DentistProfile | null;
  branches: Branch[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<DentistProfile>) => Promise<void>;
}

const SPECIALIZATIONS = [
  'General Dentistry',
  'Oral & Maxillofacial Surgery',
  'Orthodontics',
  'Endodontics',
  'Periodontics',
  'Prosthodontics',
  'Pediatric Dentistry',
  'Implantology',
  'Cosmetic & Aesthetic Dentistry',
];

const CLINICAL_PROCEDURES = [
  'Consultation',
  'Scaling & Polishing',
  'Composite Restorations',
  'Root Canal Treatment',
  'Root Canal Retreatment',
  'Apicoectomy',
  'Simple Tooth Extraction',
  'Surgical Extraction',
  'Impacted Third Molar Surgery',
  'Dental Implants',
  'Bone Grafting',
  'Sinus Lift',
  'Crowns and Bridges',
  'Complete Dentures',
  'Orthodontic Assessment',
  'Fixed Bracket Bonding',
  'Archwire Activation',
  'Clear Aligner Staging',
  'Teeth Whitening',
  'IV Sedation',
  'Biopsy',
];

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=checkbox])]:mt-0.5 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:bg-white [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_input:not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2.5 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const tabOn = 'shrink-0 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] px-2.5 py-1 text-[11px] font-semibold text-[#053824]';
const tabOff = 'shrink-0 rounded-md border border-transparent px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#edf7f2]';
const practitionerCard = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const sectionBadge = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';

export const DentistProfileModal: React.FC<DentistProfileModalProps> = ({
  dentist,
  branches,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<Partial<DentistProfile>>({
    title: 'Dr.',
    fullName: '',
    email: '',
    phone: '',
    qualifications: '',
    licenseNumber: '',
    licenseAuthority: 'Sri Lanka Medical Council',
    licenseExpiryDate: '2027-12-31',
    licenseStatus: 'Active',
    specialization: 'General Dentistry',
    bio: '',
    avatarUrl: '',
    primaryBranchId: branches[0]?.id || 'b-central',
    breakStartTime: '13:00',
    breakEndTime: '14:00',
    defaultAppointmentDurationMinutes: 30,
    consultationFee: 3500,
    followUpFee: 2000,
    emergencyFee: 5000,
    commissionType: 'Percentage',
    commissionRate: 35,
    availabilityStatus: 'Available',
    isActive: true,
  });

  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['Consultation', 'Composite Restorations', 'Scaling & Polishing']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'credentials' | 'schedule' | 'permissions' | 'financial'>('profile');

  useEffect(() => {
    if (dentist) {
      setFormData({
        ...dentist,
      });

      try {
        if (dentist.workingDaysJson) {
          setSelectedDays(JSON.parse(dentist.workingDaysJson));
        }
      } catch {
        setSelectedDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
      }

      try {
        if (dentist.treatmentPermissionsJson) {
          setSelectedPermissions(JSON.parse(dentist.treatmentPermissionsJson));
        }
      } catch {
        setSelectedPermissions(['Consultation']);
      }
    } else {
      setFormData({
        title: 'Dr.',
        fullName: '',
        email: '',
        phone: '',
        qualifications: '',
        licenseNumber: '',
        licenseAuthority: 'Sri Lanka Medical Council',
        licenseExpiryDate: '2027-12-31',
        licenseStatus: 'Active',
        specialization: 'General Dentistry',
        bio: '',
        avatarUrl: '',
        primaryBranchId: branches[0]?.id || 'b-central',
        breakStartTime: '13:00',
        breakEndTime: '14:00',
        defaultAppointmentDurationMinutes: 30,
        consultationFee: 3500,
        followUpFee: 2000,
        emergencyFee: 5000,
        commissionType: 'Percentage',
        commissionRate: 35,
        availabilityStatus: 'Available',
        isActive: true,
      });
      setSelectedDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
      setSelectedPermissions(['Consultation', 'Composite Restorations', 'Scaling & Polishing']);
    }
  }, [dentist, branches, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (day: string) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const togglePermission = (proc: string) => {
    setSelectedPermissions(prev =>
      prev.includes(proc) ? prev.filter(p => p !== proc) : [...prev, proc]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.licenseNumber) {
      alert('Please fill in required fields: Full Name, Email, and License Number.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        ...formData,
        workingDaysJson: JSON.stringify(selectedDays),
        treatmentPermissionsJson: JSON.stringify(selectedPermissions),
      });
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to save dentist profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
        <div className={sheetTitle}>
          <h3 className="relative truncate text-[15px] font-bold text-white">
            {dentist ? dentist.fullName : 'Register Practitioner'}
          </h3>
          <button type="submit" form="dentist-profile-form" disabled={isSubmitting} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
            <Save className="h-4 w-4" />{isSubmitting ? 'Saving' : 'Save'}
          </button>
          <button type="button" onClick={onClose} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-1">
          {[
            { id: 'profile', label: 'Dentist Profile' },
            { id: 'credentials', label: 'Qualifications' },
            { id: 'schedule', label: 'Working Days' },
            { id: 'permissions', label: 'Permissions' },
            { id: 'financial', label: 'Fees' },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={activeTab === t.id ? tabOn : tabOff}
            >
              {t.label}
            </button>
          ))}
        </div>
        <form id="dentist-profile-form" onSubmit={handleSubmit} className={`min-h-0 flex-1 overflow-y-auto p-3 ${sheetFields}`}>
          {/* TAB 1: Profile */}
          {activeTab === 'profile' && (
            <div className={`${practitionerCard} space-y-3`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-1"><span className={sectionBadge}><Stethoscope className="h-3.5 w-3.5" /></span><h4 className="text-[13px] font-semibold text-slate-800">Dentist Profile</h4></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                  <select
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="Dr.">Dr.</option>
                    <option value="Prof.">Prof.</option>
                    <option value="Assoc. Prof.">Assoc. Prof.</option>
                    <option value="Consultant">Consultant</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName || ''}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Dr. Ananya Sharma"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email || ''}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="doctor@dentflow.clinic"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone || ''}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+94 77 123 4567"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Specialization *</label>
                  <select
                    value={formData.specialization}
                    onChange={e => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    {SPECIALIZATIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Branch Allocation *</label>
                  <select
                    value={formData.primaryBranchId}
                    onChange={e => setFormData({ ...formData, primaryBranchId: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Photo URL</label>
                <input
                  type="url"
                  value={formData.avatarUrl || ''}
                  onChange={e => setFormData({ ...formData, avatarUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Professional Bio & Clinical Focus</label>
                <textarea
                  rows={3}
                  value={formData.bio || ''}
                  onChange={e => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Summarize dentist clinical expertise, background, and special surgical interests..."
                  className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status</label>
                  <select
                    value={formData.availabilityStatus}
                    onChange={e => setFormData({ ...formData, availabilityStatus: e.target.value as any })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-medium"
                  >
                    <option value="Available">Available (Accepting Appointments)</option>
                    <option value="In Surgery">In Surgery</option>
                    <option value="In Consultation">In Consultation</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Off-Duty">Off-Duty</option>
                    <option value="Inactive">Inactive / Suspended</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive !== false}
                    onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-teal-600 rounded-sm"
                  />
                  <label htmlFor="isActive" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Active Clinical Practitioner in Clinic Directory
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Credentials & License */}
          {activeTab === 'credentials' && (
            <div className={`${practitionerCard} space-y-3`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-1"><span className={sectionBadge}><Award className="h-3.5 w-3.5" /></span><h4 className="text-[13px] font-semibold text-slate-800">Qualifications & License</h4></div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Degrees & Professional Qualifications *
                </label>
                <input
                  type="text"
                  required
                  value={formData.qualifications || ''}
                  onChange={e => setFormData({ ...formData, qualifications: e.target.value })}
                  placeholder="e.g. BDS (Peradeniya), MS Oral Surgery (Colombo), FDSRCS (Eng)"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Primary and postgraduate dental degrees displayed on prescriptions, receipts, and invoices.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medical/Dental Council License Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.licenseNumber || ''}
                    onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })}
                    placeholder="e.g. SLMC-DEN-4821 or GDC-109283"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Issuing Licensing Authority</label>
                  <input
                    type="text"
                    value={formData.licenseAuthority || ''}
                    onChange={e => setFormData({ ...formData, licenseAuthority: e.target.value })}
                    placeholder="e.g. Sri Lanka Medical Council (SLMC)"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Practicing License Expiry Date</label>
                  <input
                    type="date"
                    value={formData.licenseExpiryDate || ''}
                    onChange={e => setFormData({ ...formData, licenseExpiryDate: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Verification Status</label>
                  <select
                    value={formData.licenseStatus || 'Active'}
                    onChange={e => setFormData({ ...formData, licenseStatus: e.target.value as any })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="Active">Active & Verified</option>
                    <option value="PendingVerification">Pending Regulatory Verification</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Regulatory Compliance Notice:</strong> Valid licensing and practicing credentials are required for prescription e-signatures, clinical insurance preauthorizations, and dental referral letters.
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Schedule & Hours */}
          {activeTab === 'schedule' && (
            <div className={`${practitionerCard} space-y-3`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-1"><span className={sectionBadge}><Clock className="h-3.5 w-3.5" /></span><h4 className="text-[13px] font-semibold text-slate-800">Working Days & Hours</h4></div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Weekly Working Days</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {DAYS_OF_WEEK.map(day => {
                    const selected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                          selected
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Break Start Time</label>
                  <input
                    type="time"
                    value={formData.breakStartTime || '13:00'}
                    onChange={e => setFormData({ ...formData, breakStartTime: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Break End Time</label>
                  <input
                    type="time"
                    value={formData.breakEndTime || '14:00'}
                    onChange={e => setFormData({ ...formData, breakEndTime: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Default Appointment Duration</label>
                  <select
                    value={formData.defaultAppointmentDurationMinutes || 30}
                    onChange={e => setFormData({ ...formData, defaultAppointmentDurationMinutes: parseInt(e.target.value, 10) })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={20}>20 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes</option>
                    <option value={90}>90 Minutes</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Treatment Permissions */}
          {activeTab === 'permissions' && (
            <div className={`${practitionerCard} space-y-3`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-1"><span className={sectionBadge}><ShieldCheck className="h-3.5 w-3.5" /></span><h4 className="text-[13px] font-semibold text-slate-800">Clinical Permissions</h4></div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-1">Authorized Clinical Privileges</h4>
                <p className="text-xs text-slate-500 mb-3">
                  Select clinical procedures and specialty treatments this practitioner is certified and privileged to perform in the clinic.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-72 overflow-y-auto p-1">
                  {CLINICAL_PROCEDURES.map(proc => {
                    const checked = selectedPermissions.includes(proc);
                    return (
                      <label
                        key={proc}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-teal-50/70 border-teal-300 text-teal-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(proc)}
                          className="w-4 h-4 text-teal-600 rounded-sm"
                        />
                        <span>{proc}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Financial Fees & Commissions */}
          {activeTab === 'financial' && (
            <div className={`${practitionerCard} space-y-3`}>
              <div className="flex items-center gap-2 border-b border-slate-100 pb-1"><span className={sectionBadge}><DollarSign className="h-3.5 w-3.5" /></span><h4 className="text-[13px] font-semibold text-slate-800">Fees & Commissions</h4></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Consultation Fee (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formData.consultationFee || 0}
                    onChange={e => setFormData({ ...formData, consultationFee: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-Up Consultation Fee (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formData.followUpFee || 0}
                    onChange={e => setFormData({ ...formData, followUpFee: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Consultation Fee (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formData.emergencyFee || 0}
                    onChange={e => setFormData({ ...formData, emergencyFee: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Commission Model</label>
                  <select
                    value={formData.commissionType || 'Percentage'}
                    onChange={e => setFormData({ ...formData, commissionType: e.target.value as any })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  >
                    <option value="Percentage">Percentage of Treatment Fee Revenue</option>
                    <option value="Tiered">Tiered Revenue Commission</option>
                    <option value="Fixed">Fixed Monthly Retainer Only</option>
                    <option value="None">None (Salaried)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Commission Rate (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={formData.commissionRate || 0}
                      onChange={e => setFormData({ ...formData, commissionRate: parseFloat(e.target.value) || 0 })}
                      className="w-full text-xs rounded-xl border border-slate-200 pl-3 pr-8 py-2 focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold text-slate-900"
                    />
                    <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                  </div>
                </div>
              </div>
            </div>
          )}

        </form>
        <div className={sheetFooter} />
      </div>
    </div>
  );
};
