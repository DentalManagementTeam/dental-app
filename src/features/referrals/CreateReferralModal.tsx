import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  AlertCircle,
  Building,
  User,
  Stethoscope,
  Calendar,
  FileText,
  Paperclip,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  DentalReferral,
  ReferralPriority,
  ReferralType,
  SpecialistDirectoryEntry,
  Patient,
  User as Clinician,
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface CreateReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReferralCreated: (referral: DentalReferral) => void;
  patients?: Patient[];
  dentists?: Clinician[];
  currentUser?: Clinician;
  activeBranchId?: string;
  preselectedPatientId?: string;
}

const COMMON_SPECIALTIES = [
  'Oral & Maxillofacial Surgery',
  'Endodontics',
  'Periodontics',
  'Orthodontics',
  'Pediatric Dentistry',
  'Prosthodontics',
  'Oral Pathology & Medicine',
  'Dental Radiology / Maxillofacial Imaging',
  'Special Care Dentistry',
  'General Dental Consultant',
];

export const CreateReferralModal: React.FC<CreateReferralModalProps> = ({
  isOpen,
  onClose,
  onReferralCreated,
  patients = [],
  dentists = [],
  currentUser,
  activeBranchId,
  preselectedPatientId,
}) => {
  const [specialists, setSpecialists] = useState<SpecialistDirectoryEntry[]>([]);
  const [isLoadingSpecialists, setIsLoadingSpecialists] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [referralType, setReferralType] = useState<ReferralType>('External');
  const [priority, setPriority] = useState<ReferralPriority>('Routine');
  const [referralDate, setReferralDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  // Patient
  const [patientId, setPatientId] = useState<string>(preselectedPatientId || '');
  const [patientSearch, setPatientSearch] = useState<string>('');
  
  // Referring clinician
  const [referringDentistName, setReferringDentistName] = useState<string>(
    currentUser?.name || 'Dr. Rohan Wickramasinghe'
  );

  // Receiving specialist
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string>('');
  const [receivingSpecialistName, setReceivingSpecialistName] = useState<string>('');
  const [receivingSpecialistSpecialty, setReceivingSpecialistSpecialty] = useState<string>('Oral & Maxillofacial Surgery');
  const [receivingProviderFacility, setReceivingProviderFacility] = useState<string>('');
  const [receivingProviderPhone, setReceivingProviderPhone] = useState<string>('');
  const [receivingProviderEmail, setReceivingProviderEmail] = useState<string>('');
  const [receivingProviderAddress, setReceivingProviderAddress] = useState<string>('');

  // Clinical Details
  const [reasonForReferral, setReasonForReferral] = useState<string>('');
  const [relevantDiagnosis, setRelevantDiagnosis] = useState<string>('');
  const [toothDetails, setToothDetails] = useState<string>('');
  const [toothInput, setToothInput] = useState<string>('');
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
  const [requestedService, setRequestedService] = useState<string>('');
  
  // Supporting documents
  const [docInput, setDocInput] = useState<string>('');
  const [supportingDocs, setSupportingDocs] = useState<string[]>([]);

  // Load specialists on open
  useEffect(() => {
    if (isOpen) {
      loadSpecialists();
      if (preselectedPatientId) {
        setPatientId(preselectedPatientId);
      }
    }
  }, [isOpen, preselectedPatientId]);

  const loadSpecialists = async () => {
    try {
      setIsLoadingSpecialists(true);
      const list = await api.getSpecialistDirectory();
      setSpecialists(list || []);
    } catch (err: unknown) {
      console.error('Failed to load specialists directory:', err);
    } finally {
      setIsLoadingSpecialists(false);
    }
  };

  const handleSpecialistSelect = (specId: string) => {
    setSelectedSpecialistId(specId);
    if (!specId) return;
    const spec = specialists.find((s) => s.id === specId);
    if (spec) {
      setReceivingSpecialistName(spec.name);
      setReceivingSpecialistSpecialty(spec.specialty);
      setReferralType(spec.type);
      setReceivingProviderFacility(spec.facilityName || '');
      setReceivingProviderPhone(spec.phone || '');
      setReceivingProviderEmail(spec.email || '');
      setReceivingProviderAddress(spec.address || '');
    }
  };

  const handleAddTooth = () => {
    const num = parseInt(toothInput.trim(), 10);
    if (!isNaN(num) && num >= 1 && num <= 48 && !selectedTeeth.includes(num)) {
      setSelectedTeeth([...selectedTeeth, num].sort((a, b) => a - b));
      setToothInput('');
    }
  };

  const handleRemoveTooth = (tooth: number) => {
    setSelectedTeeth(selectedTeeth.filter((t) => t !== tooth));
  };

  const handleAddDocument = () => {
    if (docInput.trim() && !supportingDocs.includes(docInput.trim())) {
      setSupportingDocs([...supportingDocs, docInput.trim()]);
      setDocInput('');
    }
  };

  const handleRemoveDocument = (doc: string) => {
    setSupportingDocs(supportingDocs.filter((d) => d !== doc));
  };

  const selectedPatient = patients.find((p) => p.id === patientId);

  const filteredPatients = patients.filter((p) => {
    if (!patientSearch.trim()) return true;
    const q = patientSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!patientId && !selectedPatient) {
      setError('Please select a valid patient.');
      return;
    }
    if (!receivingSpecialistName.trim()) {
      setError('Receiving specialist name is required.');
      return;
    }
    if (!reasonForReferral.trim()) {
      setError('Please provide a reason for referral.');
      return;
    }
    if (!relevantDiagnosis.trim()) {
      setError('Please provide a relevant clinical diagnosis.');
      return;
    }
    if (!requestedService.trim()) {
      setError('Please provide the requested service or consultation details.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: Partial<DentalReferral> = {
        referralType,
        patientId: patientId || selectedPatient?.id || '',
        patientName: selectedPatient?.name || 'Selected Patient',
        patientPhone: selectedPatient?.phone || '',
        patientEmail: selectedPatient?.email || '',
        referringDentistName: referringDentistName.trim(),
        receivingSpecialistName: receivingSpecialistName.trim(),
        receivingSpecialistSpecialty: receivingSpecialistSpecialty.trim(),
        receivingProviderFacility: receivingProviderFacility.trim() || undefined,
        receivingProviderPhone: receivingProviderPhone.trim() || undefined,
        receivingProviderEmail: receivingProviderEmail.trim() || undefined,
        receivingProviderAddress: receivingProviderAddress.trim() || undefined,
        reasonForReferral: reasonForReferral.trim(),
        relevantDiagnosis: relevantDiagnosis.trim(),
        toothDetails: toothDetails.trim() || undefined,
        toothNumbers: selectedTeeth,
        priority,
        referralDate: referralDate ? new Date(referralDate).toISOString() : new Date().toISOString(),
        requestedService: requestedService.trim(),
        supportingDocuments: supportingDocs,
        branchId: activeBranchId || undefined,
      };

      const created = await api.saveReferral(payload);
      onReferralCreated(created);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to create referral:', err);
      setError(getErrorMessage(err) || 'Failed to submit referral. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-50 to-indigo-50/40 dark:from-slate-800/80 dark:to-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Create Dental Referral
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate official internal specialist referral or external consultant dispatch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-700 dark:text-red-300 font-medium">{error}</div>
            </div>
          )}

          {/* Type & Priority Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Referral Channel <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReferralType('Internal')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    referralType === 'Internal'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  Internal
                </button>
                <button
                  type="button"
                  onClick={() => setReferralType('External')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    referralType === 'External'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  External
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Priority Urgency <span className="text-red-500">*</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ReferralPriority)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold border transition focus:outline-none focus:ring-2 ${
                  priority === 'Emergency'
                    ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-300 dark:border-red-800 focus:ring-red-500'
                    : priority === 'Two-Week Wait'
                    ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-800 focus:ring-purple-500'
                    : priority === 'Urgent'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800 focus:ring-amber-500'
                    : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-600 focus:ring-blue-500'
                }`}
              >
                <option value="Routine">Routine (Standard referral workflow)</option>
                <option value="Urgent">Urgent (Within 48-72 hours)</option>
                <option value="Two-Week Wait">Two-Week Wait (Suspected malignancy / fast-track)</option>
                <option value="Emergency">Emergency (Immediate / Same-Day hospital OMFS)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Referral Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={referralDate}
                  onChange={(e) => setReferralDate(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Patient & Referring Dentist Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Patient Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                <span>Patient Selection <span className="text-red-500">*</span></span>
                {selectedPatient && (
                  <span className="text-xs font-normal text-blue-600 dark:text-blue-400">
                    ID: {selectedPatient.id.slice(0, 8)}...
                  </span>
                )}
              </label>
              {patients.length > 5 ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Search patient by name or phone..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">-- Choose Patient --</option>
                    {filteredPatients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.phone || p.email || 'No contact'})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone || 'No phone'})
                    </option>
                  ))}
                </select>
              )}
              {selectedPatient && (
                <div className="mt-2 p-2 bg-blue-50/60 dark:bg-blue-950/30 rounded-lg border border-blue-100 dark:border-blue-900/40 text-xs text-slate-600 dark:text-slate-400">
                  <div className="font-semibold text-blue-900 dark:text-blue-300">{selectedPatient.name}</div>
                  <div className="flex gap-4 mt-0.5">
                    <span>Phone: {selectedPatient.phone || 'N/A'}</span>
                    <span>Email: {selectedPatient.email || 'N/A'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Referring Clinician */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Referring Dentist / Provider <span className="text-red-500">*</span>
              </label>
              {dentists && dentists.length > 0 ? (
                <select
                  value={referringDentistName}
                  onChange={(e) => setReferringDentistName(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {dentists.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.role || 'Dentist'})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={referringDentistName}
                  onChange={(e) => setReferringDentistName(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Clinical signatory who originated the referral.
              </p>
            </div>
          </div>

          {/* Receiving Specialist & Provider Details */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 text-blue-600" />
                Receiving Specialist & Destination Facility
              </h3>
              {specialists.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Quick-Pick Specialist:</span>
                  <select
                    value={selectedSpecialistId}
                    onChange={(e) => handleSpecialistSelect(e.target.value)}
                    className="py-1 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400"
                  >
                    <option value="">-- Select from Directory --</option>
                    {specialists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} - {s.specialty} ({s.type})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Specialist / Consultant Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Priyantha Senanayake, FRCS"
                  value={receivingSpecialistName}
                  onChange={(e) => setReceivingSpecialistName(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Specialty Field <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={receivingSpecialistSpecialty}
                    onChange={(e) => setReceivingSpecialistSpecialty(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {COMMON_SPECIALTIES.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Hospital / Dental Practice / Facility
                </label>
                <input
                  type="text"
                  placeholder="e.g. National Dental Hospital Colombo / Apex Specialist Centre"
                  value={receivingProviderFacility}
                  onChange={(e) => setReceivingProviderFacility(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Specialist Phone & Email
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Phone number"
                    value={receivingProviderPhone}
                    onChange={(e) => setReceivingProviderPhone(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="email"
                    placeholder="specialist@clinic.com"
                    value={receivingProviderEmail}
                    onChange={(e) => setReceivingProviderEmail(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Facility Physical Address
              </label>
              <input
                type="text"
                placeholder="Department of Oral & Maxillofacial Surgery, Ward 12..."
                value={receivingProviderAddress}
                onChange={(e) => setReceivingProviderAddress(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Reason, Diagnosis & Requested Service */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Reason for Referral <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Assessment and surgical removal of deeply impacted lower left third molar abutting the inferior alveolar nerve."
                value={reasonForReferral}
                onChange={(e) => setReasonForReferral(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Relevant Diagnosis & Clinical History <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Recurrent pericoronitis tooth 38 with associated trismus. Medical history: Hypertensive, managed on Amlodipine 5mg OD."
                value={relevantDiagnosis}
                onChange={(e) => setRelevantDiagnosis(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Tooth details & ISO numbers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Affected Teeth (ISO FDI Notation)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="number"
                    placeholder="e.g. 38, 48"
                    value={toothInput}
                    onChange={(e) => setToothInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTooth();
                      }
                    }}
                    className="w-28 py-1.5 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                    min={11}
                    max={48}
                  />
                  <button
                    type="button"
                    onClick={handleAddTooth}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Tooth
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 min-h-[32px] items-center">
                  {selectedTeeth.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">No specific teeth selected (e.g. generalized or soft tissue).</span>
                  ) : (
                    selectedTeeth.map((tooth) => (
                      <span
                        key={tooth}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 rounded-md text-xs font-bold"
                      >
                        #{tooth}
                        <button
                          type="button"
                          onClick={() => handleRemoveTooth(tooth)}
                          className="hover:text-red-500 ml-0.5"
                        >
                          &times;
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tooth / Anatomical Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lower left third molar, mesioangular impaction"
                  value={toothDetails}
                  onChange={(e) => setToothDetails(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Requested Service / Procedure Details <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Specialist consultation, CBCT evaluation of proximity to mandibular canal, and coronectomy or surgical extraction under local anesthesia / sedation."
                value={requestedService}
                onChange={(e) => setRequestedService(e.target.value)}
                className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Supporting Documents */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Supporting Documents & Radiographs Attached
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. OPG Radiograph dated 2026-10-20, CBCT Scan Vol 3"
                  value={docInput}
                  onChange={(e) => setDocInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDocument();
                    }
                  }}
                  className="flex-1 py-1.5 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddDocument}
                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-medium flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Attach Item
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {supportingDocs.map((doc, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md text-xs border border-slate-200 dark:border-slate-700"
                  >
                    <Paperclip className="w-3 h-3 text-slate-400" />
                    {doc}
                    <button
                      type="button"
                      onClick={() => handleRemoveDocument(doc)}
                      className="hover:text-red-500 ml-1 text-slate-400"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating Letter & Dispatching...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Create Referral & Generate Letter
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
