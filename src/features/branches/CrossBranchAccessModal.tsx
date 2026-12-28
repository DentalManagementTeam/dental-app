import React, { useState } from 'react';
import { X, ShieldAlert, Check, AlertCircle, Eye, User, Building2 } from 'lucide-react';
import { Branch, Patient } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CrossBranchAccessModalProps {
  branches: Branch[];
  patients: Patient[];
  isOpen: boolean;
  onClose: () => void;
  onLogAccess: (payload: {
    patientId: string;
    accessingBranchId: string;
    accessReason: string;
    clinicalModulesViewed: string;
  }) => Promise<void>;
}

const REASON_PRESETS = [
  'Emergency walk-in visit while traveling outside home branch area',
  'Specialist surgical or endodontic consultation referral',
  'Follow-up / post-operative suture removal at nearest satellite branch',
  'Second opinion requested by patient for complex restorative plan',
  'Laboratory prosthetic adjustment and try-in encounter',
  'Administrative / billing audit verification requested by insurance',
];

const AVAILABLE_MODULES = [
  { id: 'Odontogram', label: 'Dental Chart & Odontogram' },
  { id: 'MedicalAlerts', label: 'Medical History, Allergies & Alerts' },
  { id: 'Encounters', label: 'Clinical Visit Records & Progress Notes' },
  { id: 'Prescriptions', label: 'Prescriptions & e-Rx Medication History' },
  { id: 'ImagingPACS', label: 'Digital Imaging, OPG & Intraoral X-Rays' },
  { id: 'LabCases', label: 'Dental Lab Prosthetic Cases' },
  { id: 'Billing', label: 'Invoices, Ledger & Insurance Claims' },
];

export const CrossBranchAccessModal: React.FC<CrossBranchAccessModalProps> = ({
  branches,
  patients,
  isOpen,
  onClose,
  onLogAccess,
}) => {
  if (!isOpen) return null;

  const [patientId, setPatientId] = useState(patients[0]?.id || 'p-1');
  const [accessingBranchId, setAccessingBranchId] = useState(branches[1]?.id || 'b-westside');
  const [accessReason, setAccessReason] = useState(REASON_PRESETS[0]);
  const [selectedModules, setSelectedModules] = useState<string[]>([
    'Odontogram',
    'MedicalAlerts',
    'Encounters',
    'Prescriptions',
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPatient = patients.find(p => p.id === patientId);
  const homeBranch = branches.find(b => b.id === (selectedPatient?.preferredBranchId || 'b-central'));
  const accessingBranch = branches.find(b => b.id === accessingBranchId);

  const toggleModule = (id: string) => {
    setSelectedModules(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !accessingBranchId || !accessReason.trim()) {
      setError('Please select a patient, accessing branch, and provide a clinical justification.');
      return;
    }
    if (selectedModules.length === 0) {
      setError('Please select at least one clinical module to access.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onLogAccess({
        patientId,
        accessingBranchId,
        accessReason,
        clinicalModulesViewed: selectedModules.join(','),
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to record cross-branch access');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-700 to-amber-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <ShieldAlert className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="text-base font-bold">Authorized Cross-Branch Patient Access</h3>
              <p className="text-xs text-amber-100">
                Grant & audit access to patient records originating from another clinic branch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Patient Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              Select Patient Record *
            </label>
            <select
              required
              value={patientId}
              onChange={e => setPatientId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            >
              {patients.map(p => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} ({p.patientNumber}) — Home: {p.preferredBranchId}
                </option>
              ))}
            </select>
          </div>

          {/* Home vs Accessing Branch Info Box */}
          <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">Home Branch</span>
              <span className="font-bold text-slate-900 text-xs">
                {homeBranch?.name || selectedPatient?.preferredBranchId || 'Central Flagship'}
              </span>
            </div>
            <div className="text-amber-500 font-bold text-sm">➔</div>
            <div className="text-right">
              <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">Accessing Branch</span>
              <select
                value={accessingBranchId}
                onChange={e => setAccessingBranchId(e.target.value)}
                className="mt-0.5 px-2 py-1 border border-amber-300 rounded-lg bg-white text-xs font-bold text-amber-900"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reason preset or custom */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Clinical Justification / Access Reason *
            </label>
            <select
              value={accessReason}
              onChange={e => setAccessReason(e.target.value)}
              className="w-full mb-2 px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-700 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            >
              {REASON_PRESETS.map(r => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={accessReason}
              onChange={e => setAccessReason(e.target.value)}
              placeholder="Or enter custom reason for audit logging..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          {/* Modules to View */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              Clinical Modules Authorized for Viewing:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              {AVAILABLE_MODULES.map(m => {
                const checked = selectedModules.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition-colors ${
                      checked ? 'bg-amber-100/60 text-amber-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModule(m.id)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-[11px]">{m.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Compliance Audit notice */}
          <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-[11px] text-slate-600">
            <span className="font-bold text-slate-800">Compliance & Privacy Notice:</span> By logging this authorization, your user identity, timestamp, and accessed modules will be permanently recorded in the DentFlow regulatory audit log. Tenant and branch isolation boundaries will treat this session as an authorized cross-branch EHR lookup.
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-xl flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>Recording Authorization...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Grant & Audit Access
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
