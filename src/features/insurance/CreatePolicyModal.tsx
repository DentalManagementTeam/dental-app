import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, UserCheck, AlertCircle, CreditCard, Calendar, Users, Camera } from 'lucide-react';
import { Patient, InsuranceProvider, InsurancePlan, PatientInsurancePolicy } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreatePolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (policy: Partial<PatientInsurancePolicy>) => Promise<void>;
  patients: Patient[];
  providers: InsuranceProvider[];
  plans: InsurancePlan[];
  policyToEdit?: PatientInsurancePolicy | null;
  selectedPatientId?: string | null;
}

export const CreatePolicyModal: React.FC<CreatePolicyModalProps> = ({
  isOpen,
  onClose,
  onSave,
  patients,
  providers,
  plans,
  policyToEdit,
  selectedPatientId,
}) => {
  const [patientId, setPatientId] = useState(
    policyToEdit?.patientId || selectedPatientId || (patients[0]?.id || '')
  );
  const [providerId, setProviderId] = useState(
    policyToEdit?.insuranceProviderId || (providers[0]?.id || '')
  );
  const [planId, setPlanId] = useState(
    policyToEdit?.insurancePlanId || (plans[0]?.id || '')
  );

  const [policyNumber, setPolicyNumber] = useState(policyToEdit?.policyNumber || '');
  const [memberId, setMemberId] = useState(policyToEdit?.memberId || '');
  const [groupNumber, setGroupNumber] = useState(policyToEdit?.groupNumber || '');
  const [relationshipToSubscriber, setRelationshipToSubscriber] = useState(
    policyToEdit?.relationshipToSubscriber || 'Self'
  );
  const [subscriberName, setSubscriberName] = useState(policyToEdit?.subscriberName || '');
  const [subscriberDob, setSubscriberDob] = useState(policyToEdit?.subscriberDob || '');
  const [subscriberNationalId, setSubscriberNationalId] = useState(policyToEdit?.subscriberNationalId || '');
  const [policyStartDate, setPolicyStartDate] = useState(policyToEdit?.policyStartDate || '2026-01-01');
  const [policyEndDate, setPolicyEndDate] = useState(policyToEdit?.policyEndDate || '2026-12-31');
  const [coveragePriority, setCoveragePriority] = useState<'Primary' | 'Secondary' | 'Tertiary'>(
    policyToEdit?.coveragePriority || 'Primary'
  );
  const [individualDeductible, setIndividualDeductible] = useState<number>(policyToEdit?.individualDeductible || 50);
  const [deductibleMet, setDeductibleMet] = useState<number>(policyToEdit?.deductibleMet || 0);
  const [annualMaximum, setAnnualMaximum] = useState<number>(policyToEdit?.annualMaximum || 2500);
  const [annualBenefitUsed, setAnnualBenefitUsed] = useState<number>(policyToEdit?.annualBenefitUsed || 0);
  const [verificationStatus, setVerificationStatus] = useState(policyToEdit?.verificationStatus || 'Verified');
  const [verificationNotes, setVerificationNotes] = useState(policyToEdit?.verificationNotes || '');
  const [cardFrontPhotoUrl, setCardFrontPhotoUrl] = useState(policyToEdit?.cardFrontPhotoUrl || '');
  const [cardBackPhotoUrl, setCardBackPhotoUrl] = useState(policyToEdit?.cardBackPhotoUrl || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync subscriber name if self
  useEffect(() => {
    if (relationshipToSubscriber === 'Self') {
      const p = patients.find(pat => pat.id === patientId);
      if (p) {
        setSubscriberName(`${p.firstName} ${p.lastName}`);
        setSubscriberDob(p.dateOfBirth || '');
        setSubscriberNationalId(p.nationalId || '');
      }
    }
  }, [patientId, relationshipToSubscriber, patients]);

  // Sync deductible and max when plan changes
  useEffect(() => {
    const pl = plans.find(p => p.id === planId);
    if (pl && !policyToEdit) {
      setIndividualDeductible(pl.individualDeductible);
      setAnnualMaximum(pl.annualMaximum);
      setGroupNumber(pl.groupNumber);
    }
  }, [planId, plans, policyToEdit]);

  if (!isOpen) return null;

  const filteredPlans = plans.filter(pl => !providerId || pl.insuranceProviderId === providerId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !providerId || !planId || !policyNumber.trim() || !memberId.trim()) {
      setError('Please provide all required fields including Policy Number and Member ID.');
      return;
    }

    const patient = patients.find(p => p.id === patientId);
    const provider = providers.find(p => p.id === providerId);
    const plan = plans.find(p => p.id === planId);

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        patientId,
        patientName: patient ? `${patient.firstName} ${patient.lastName}` : 'Patient',
        patientNumber: patient?.patientNumber,
        insuranceProviderId: providerId,
        providerName: provider?.name || 'Provider',
        insurancePlanId: planId,
        planName: plan?.planName || 'Plan',
        policyNumber: policyNumber.trim(),
        memberId: memberId.trim(),
        groupNumber: groupNumber.trim() || plan?.groupNumber,
        relationshipToSubscriber,
        subscriberName: subscriberName.trim() || (patient ? `${patient.firstName} ${patient.lastName}` : ''),
        subscriberDob: subscriberDob || undefined,
        subscriberNationalId: subscriberNationalId || undefined,
        policyStartDate,
        policyEndDate,
        coveragePriority,
        individualDeductible: Number(individualDeductible),
        deductibleMet: Number(deductibleMet),
        annualMaximum: Number(annualMaximum),
        annualBenefitUsed: Number(annualBenefitUsed),
        verificationStatus,
        verificationNotes: verificationNotes.trim() || undefined,
        cardFrontPhotoUrl: cardFrontPhotoUrl || undefined,
        cardBackPhotoUrl: cardBackPhotoUrl || undefined,
        isActive: true,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save patient policy.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {policyToEdit ? 'Edit Patient Dental Policy' : 'Enroll Patient in Dental Insurance'}
              </h2>
              <p className="text-xs text-indigo-200/80">
                Link member policy ID, deductibles, annual benefit cap & subscriber details
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Patient *
              </label>
              <select
                value={patientId}
                onChange={e => setPatientId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.patientNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Insurance Provider *
              </label>
              <select
                value={providerId}
                onChange={e => {
                  setProviderId(e.target.value);
                  const firstMatching = plans.find(pl => pl.insuranceProviderId === e.target.value);
                  if (firstMatching) setPlanId(firstMatching.id);
                }}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {providers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Benefit Plan *
              </label>
              <select
                value={planId}
                onChange={e => setPlanId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {filteredPlans.map(pl => (
                  <option key={pl.id} value={pl.id}>
                    {pl.planName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Policy / Certificate Number *
              </label>
              <input
                type="text"
                required
                value={policyNumber}
                onChange={e => setPolicyNumber(e.target.value.toUpperCase())}
                placeholder="e.g. POL-DELTA-984421"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Member ID *
              </label>
              <input
                type="text"
                required
                value={memberId}
                onChange={e => setMemberId(e.target.value.toUpperCase())}
                placeholder="e.g. MBR-5489102"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Group Number
              </label>
              <input
                type="text"
                value={groupNumber}
                onChange={e => setGroupNumber(e.target.value.toUpperCase())}
                placeholder="e.g. GRP-88029"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-semibold focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Subscriber & Relationship Details</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Relationship to Subscriber
                </label>
                <select
                  value={relationshipToSubscriber}
                  onChange={e => setRelationshipToSubscriber(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Self">Self (Patient is Subscriber)</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Child">Child / Dependent</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Subscriber Name
                </label>
                <input
                  type="text"
                  value={subscriberName}
                  onChange={e => setSubscriberName(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Subscriber DOB
                </label>
                <input
                  type="date"
                  value={subscriberDob}
                  onChange={e => setSubscriberDob(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Coverage Priority
                </label>
                <select
                  value={coveragePriority}
                  onChange={e => setCoveragePriority(e.target.value as any)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Primary">Primary Coverage</option>
                  <option value="Secondary">Secondary Coverage</option>
                  <option value="Tertiary">Tertiary Coverage</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Individual Deductible
              </label>
              <input
                type="number"
                min="0"
                value={individualDeductible}
                onChange={e => setIndividualDeductible(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Deductible Met To-Date
              </label>
              <input
                type="number"
                min="0"
                value={deductibleMet}
                onChange={e => setDeductibleMet(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Annual Benefit Maximum
              </label>
              <input
                type="number"
                min="0"
                value={annualMaximum}
                onChange={e => setAnnualMaximum(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Benefit Used To-Date
              </label>
              <input
                type="number"
                min="0"
                value={annualBenefitUsed}
                onChange={e => setAnnualBenefitUsed(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Policy Effective Start
              </label>
              <input
                type="date"
                value={policyStartDate}
                onChange={e => setPolicyStartDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Policy Expiration Date
              </label>
              <input
                type="date"
                value={policyEndDate}
                onChange={e => setPolicyEndDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Verification Status
              </label>
              <select
                value={verificationStatus}
                onChange={e => setVerificationStatus(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-emerald-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="Verified">Verified (Active Coverage)</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Requires Re-verification">Requires Re-verification</option>
                <option value="Expired">Expired</option>
                <option value="Terminated">Terminated</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Insurance Card Images / Reference Links
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cardFrontPhotoUrl}
                onChange={e => setCardFrontPhotoUrl(e.target.value)}
                placeholder="Front Card Image URL / Doc Ref"
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium"
              />
              <input
                type="text"
                value={cardBackPhotoUrl}
                onChange={e => setCardBackPhotoUrl(e.target.value)}
                placeholder="Back Card Image URL / Doc Ref"
                className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Verification Notes / Coordination of Benefits (COB)
            </label>
            <input
              type="text"
              value={verificationNotes}
              onChange={e => setVerificationNotes(e.target.value)}
              placeholder="e.g. Real-time EDI 270/271 confirmed. Birthday rule applies for dependent child."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : policyToEdit ? 'Save Policy Changes' : 'Enroll Policy'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
