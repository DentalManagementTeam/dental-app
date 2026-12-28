import React, { useState } from 'react';
import { X, Building2, ShieldCheck, Globe, Phone, Mail, MapPin, Terminal, AlertCircle } from 'lucide-react';
import { InsuranceProvider, InsuranceSubmissionMode } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreateProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (provider: Partial<InsuranceProvider>) => Promise<void>;
  providerToEdit?: InsuranceProvider | null;
}

export const CreateProviderModal: React.FC<CreateProviderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  providerToEdit,
}) => {
  const [name, setName] = useState(providerToEdit?.name || '');
  const [payerId, setPayerId] = useState(providerToEdit?.payerId || '');
  const [contactPhone, setContactPhone] = useState(providerToEdit?.contactPhone || '');
  const [contactEmail, setContactEmail] = useState(providerToEdit?.contactEmail || '');
  const [claimsMailingAddress, setClaimsMailingAddress] = useState(providerToEdit?.claimsMailingAddress || '');
  const [claimsPortalUrl, setClaimsPortalUrl] = useState(providerToEdit?.claimsPortalUrl || '');
  const [submissionMode, setSubmissionMode] = useState<InsuranceSubmissionMode>(providerToEdit?.submissionMode || 'EDI_837D');
  const [integrationConfigJson, setIntegrationConfigJson] = useState(providerToEdit?.integrationConfigJson || '{\n  "version": "005010X224A2",\n  "realtimeEligibility": true\n}');
  const [notes, setNotes] = useState(providerToEdit?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !payerId.trim()) {
      setError('Please provide both the Provider Name and Electronic Payer ID.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        name: name.trim(),
        payerId: payerId.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        claimsMailingAddress: claimsMailingAddress.trim(),
        claimsPortalUrl: claimsPortalUrl.trim(),
        submissionMode,
        integrationConfigJson,
        isActive: true,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save insurance provider.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {providerToEdit ? 'Edit Insurance Provider' : 'Configure Insurance Carrier / Payer'}
              </h2>
              <p className="text-xs text-indigo-200/80">
                Payer Electronic Data Interchange (EDI), clearinghouse endpoints & claim protocols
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Insurance Provider Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Delta Dental PPO, Cigna Dental"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Electronic Payer ID (EDI Code) *
              </label>
              <input
                type="text"
                required
                value={payerId}
                onChange={e => setPayerId(e.target.value.toUpperCase())}
                placeholder="e.g. DELTA-CA, CIGNA-837D, 00124"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Submission Mode / Adapter Standard *
              </label>
              <select
                value={submissionMode}
                onChange={e => setSubmissionMode(e.target.value as InsuranceSubmissionMode)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="EDI_837D">HIPAA ASC X12N 837D (Dental Electronic EDI)</option>
                <option value="DIRECT_API">Direct Server JSON REST API (FHIR / Direct)</option>
                <option value="CLEARINGHOUSE_PORTAL">Clearinghouse Portal (DentalXChange / Change HC)</option>
                <option value="PAPER_ADA">Paper ADA Claim Form (ADA 2024 J430D Standard)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Claims Portal URL / Endpoint
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={claimsPortalUrl}
                  onChange={e => setClaimsPortalUrl(e.target.value)}
                  placeholder="https://provider.dentalpayer.com/portal"
                  className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Provider Claims Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={contactPhone}
                  onChange={e => setContactPhone(e.target.value)}
                  placeholder="+1 (800) 555-0199"
                  className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Claims Support Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={contactEmail}
                  onChange={e => setContactEmail(e.target.value)}
                  placeholder="claims@payer.com"
                  className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Claims Mailing / Physical Address (Paper & Appeals)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={claimsMailingAddress}
                onChange={e => setClaimsMailingAddress(e.target.value)}
                placeholder="P.O. Box 99800, Claims Processing Center, Sacramento, CA 95899"
                className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-600" />
                <span>Integration & Clearinghouse Config (JSON)</span>
              </label>
              <span className="text-[10px] text-slate-400">Custom authentication & clearinghouse parameters</span>
            </div>
            <textarea
              rows={3}
              value={integrationConfigJson}
              onChange={e => setIntegrationConfigJson(e.target.value)}
              className="w-full text-xs p-3 font-mono bg-slate-900 text-emerald-400 border border-slate-800 rounded-xl focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Internal Clinical / Billing Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Major restorative requires pre-op PA x-ray with bone level indication"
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
              <span>{isSubmitting ? 'Saving...' : providerToEdit ? 'Save Changes' : 'Register Provider'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
