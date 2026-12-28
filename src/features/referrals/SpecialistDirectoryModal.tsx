import React, { useState, useEffect } from 'react';
import {
  X,
  Building,
  Plus,
  Stethoscope,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Share2,
} from 'lucide-react';
import { SpecialistDirectoryEntry, ReferralType } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface SpecialistDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDirectoryUpdated?: () => void;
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

export const SpecialistDirectoryModal: React.FC<SpecialistDirectoryModalProps> = ({
  isOpen,
  onClose,
  onDirectoryUpdated,
}) => {
  const [specialists, setSpecialists] = useState<SpecialistDirectoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form mode
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form inputs
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('Oral & Maxillofacial Surgery');
  const [type, setType] = useState<ReferralType>('External');
  const [facilityName, setFacilityName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [preferredReferralMethod, setPreferredReferralMethod] = useState('Secure Portal / Email');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadSpecialists();
    }
  }, [isOpen]);

  const loadSpecialists = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const list = await api.getSpecialistDirectory();
      setSpecialists(list || []);
    } catch (err: unknown) {
      console.error('Failed to load specialists directory:', err);
      setError('Failed to fetch specialist directory.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setName('');
    setSpecialty('Oral & Maxillofacial Surgery');
    setType('External');
    setFacilityName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setPreferredReferralMethod('Secure Portal / Email');
    setIsActive(true);
  };

  const handleStartEdit = (spec: SpecialistDirectoryEntry) => {
    setIsAdding(false);
    setEditingId(spec.id);
    setName(spec.name);
    setSpecialty(spec.specialty);
    setType(spec.type);
    setFacilityName(spec.facilityName || '');
    setPhone(spec.phone || '');
    setEmail(spec.email || '');
    setAddress(spec.address || '');
    setPreferredReferralMethod(spec.preferredReferralMethod || 'Secure Portal / Email');
    setIsActive(spec.isActive);
  };

  const handleCancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSaveSpecialist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      setError(null);

      const payload: Partial<SpecialistDirectoryEntry> = {
        id: editingId || undefined,
        name: name.trim(),
        specialty: specialty.trim(),
        type,
        facilityName: facilityName.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        preferredReferralMethod: preferredReferralMethod.trim(),
        isActive,
      };

      await api.saveSpecialistDirectoryEntry(payload);
      await loadSpecialists();
      setIsAdding(false);
      setEditingId(null);
      if (onDirectoryUpdated) {
        onDirectoryUpdated();
      }
    } catch (err: unknown) {
      console.error('Failed to save specialist entry:', err);
      setError(getErrorMessage(err) || 'Failed to save specialist entry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Specialist & Consultant Directory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage internal specialists and external hospital / referral partners
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isAdding && !editingId && (
              <button
                onClick={handleStartAdd}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Specialist
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form Mode (Add or Edit) */}
          {(isAdding || editingId) ? (
            <form onSubmit={handleSaveSpecialist} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {isAdding ? 'Register New Specialist' : 'Edit Specialist Profile'}
                </h3>
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Specialist Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Priyantha Senanayake, FRCS"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Specialty <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  >
                    {COMMON_SPECIALTIES.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Channel Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ReferralType)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  >
                    <option value="Internal">Internal (In-house specialist)</option>
                    <option value="External">External (Hospital / Practice)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Hospital / Facility Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. National Dental Hospital Colombo"
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Preferred Referral Method
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Secure Portal, Email, Direct Courier"
                    value={preferredReferralMethod}
                    onChange={(e) => setPreferredReferralMethod(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+94 11 269 1111"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="omfs.referrals@hospital.lk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Facility Address
                </label>
                <input
                  type="text"
                  placeholder="Ward Place, Colombo 07"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Active in clinic directory</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelForm}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                  >
                    {isSubmitting ? (
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Save Specialist
                  </button>
                </div>
              </div>
            </form>
          ) : null}

          {/* Directory Table / Cards */}
          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading specialist directory...
            </div>
          ) : specialists.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-400">
              <Stethoscope className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              No specialists registered yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {specialists.map((spec) => (
                <div
                  key={spec.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {spec.name}
                        </h4>
                        <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                          {spec.specialty}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            spec.type === 'Internal'
                              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                              : 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                          }`}
                        >
                          {spec.type}
                        </span>
                        {!spec.isActive && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 mb-3">
                      {spec.facilityName && (
                        <div className="flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          <span>{spec.facilityName}</span>
                        </div>
                      )}
                      {spec.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{spec.phone}</span>
                        </div>
                      )}
                      {spec.email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>{spec.email}</span>
                        </div>
                      )}
                      {spec.address && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{spec.address}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">
                      Method: <span className="text-slate-700 dark:text-slate-300 font-medium">{spec.preferredReferralMethod}</span>
                    </span>

                    <button
                      onClick={() => handleStartEdit(spec)}
                      className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
};
