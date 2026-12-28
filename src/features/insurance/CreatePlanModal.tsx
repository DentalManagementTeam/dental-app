import React, { useState } from 'react';
import { X, ShieldAlert, Sparkles, AlertCircle, Percent, DollarSign, Calendar, Layers } from 'lucide-react';
import { InsurancePlan, InsuranceProvider, ProcedureCoverageRule } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreatePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (plan: Partial<InsurancePlan>) => Promise<void>;
  providers: InsuranceProvider[];
  planToEdit?: InsurancePlan | null;
}

export const CreatePlanModal: React.FC<CreatePlanModalProps> = ({
  isOpen,
  onClose,
  onSave,
  providers,
  planToEdit,
}) => {
  const [providerId, setProviderId] = useState(planToEdit?.insuranceProviderId || (providers[0]?.id || ''));
  const [planName, setPlanName] = useState(planToEdit?.planName || '');
  const [planType, setPlanType] = useState(planToEdit?.planType || 'PPO');
  const [groupNumber, setGroupNumber] = useState(planToEdit?.groupNumber || '');
  const [sponsorOrEmployer, setSponsorOrEmployer] = useState(planToEdit?.sponsorOrEmployer || '');
  const [effectiveStartDate, setEffectiveStartDate] = useState(planToEdit?.effectiveStartDate || '2026-01-01');
  const [effectiveEndDate, setEffectiveEndDate] = useState(planToEdit?.effectiveEndDate || '2026-12-31');
  const [annualMaximum, setAnnualMaximum] = useState<number>(planToEdit?.annualMaximum || 2500);
  const [lifetimeMaximum, setLifetimeMaximum] = useState<number>(planToEdit?.lifetimeMaximum || 1500);
  const [individualDeductible, setIndividualDeductible] = useState<number>(planToEdit?.individualDeductible || 50);
  const [familyDeductible, setFamilyDeductible] = useState<number>(planToEdit?.familyDeductible || 150);
  const [preventativeDeductibleWaived, setPreventativeDeductibleWaived] = useState<boolean>(
    planToEdit?.preventativeDeductibleWaived !== undefined ? planToEdit.preventativeDeductibleWaived : true
  );

  // Procedure Category Coverage Percentages
  const [coveragePct, setCoveragePct] = useState<Record<string, number>>(
    planToEdit?.coveragePercentages || {
      'Diagnostic': 100,
      'Preventative': 100,
      'Basic Restorative': 80,
      'Endodontics': 80,
      'Periodontics': 80,
      'Major / Prosthodontics': 50,
      'Oral Surgery': 80,
      'Orthodontics': 50,
    }
  );

  // Preauth toggles
  const [endoPreauth, setEndoPreauth] = useState(true);
  const [majorPreauth, setMajorPreauth] = useState(true);
  const [orthoPreauth, setOrthoPreauth] = useState(false);

  const [notes, setNotes] = useState(planToEdit?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePctChange = (cat: string, val: number) => {
    setCoveragePct(prev => ({ ...prev, [cat]: Math.min(100, Math.max(0, val)) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim() || !groupNumber.trim() || !providerId) {
      setError('Please provide Plan Name, Group Number, and select a Provider.');
      return;
    }

    const selectedProv = providers.find(p => p.id === providerId);

    const rules: ProcedureCoverageRule[] = [
      { category: 'Diagnostic', coveragePercent: coveragePct['Diagnostic'] ?? 100, deductibleApplies: false },
      { category: 'Preventative', coveragePercent: coveragePct['Preventative'] ?? 100, deductibleApplies: false },
      { category: 'Basic Restorative', coveragePercent: coveragePct['Basic Restorative'] ?? 80, deductibleApplies: true },
      { category: 'Endodontics', coveragePercent: coveragePct['Endodontics'] ?? 80, deductibleApplies: true, requiresPreauthorization: endoPreauth },
      { category: 'Periodontics', coveragePercent: coveragePct['Periodontics'] ?? 80, deductibleApplies: true },
      { category: 'Major / Prosthodontics', coveragePercent: coveragePct['Major / Prosthodontics'] ?? 50, deductibleApplies: true, requiresPreauthorization: majorPreauth },
      { category: 'Oral Surgery', coveragePercent: coveragePct['Oral Surgery'] ?? 80, deductibleApplies: true },
      { category: 'Orthodontics', coveragePercent: coveragePct['Orthodontics'] ?? 50, deductibleApplies: false, requiresPreauthorization: orthoPreauth },
    ];

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        insuranceProviderId: providerId,
        providerName: selectedProv?.name || 'Selected Provider',
        planName: planName.trim(),
        planType,
        groupNumber: groupNumber.trim(),
        sponsorOrEmployer: sponsorOrEmployer.trim() || 'General Policy Group',
        effectiveStartDate,
        effectiveEndDate,
        annualMaximum: Number(annualMaximum),
        lifetimeMaximum: Number(lifetimeMaximum),
        individualDeductible: Number(individualDeductible),
        familyDeductible: Number(familyDeductible),
        preventativeDeductibleWaived,
        coveragePercentages: coveragePct,
        procedureRules: rules,
        isActive: true,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save benefit plan.');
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
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {planToEdit ? 'Edit Dental Benefit Plan' : 'Create Dental Benefit Plan'}
              </h2>
              <p className="text-xs text-indigo-200/80">
                Configure procedure category coverage tables, deductibles, annual max & preauthorization rules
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
                Insurance Provider *
              </label>
              <select
                value={providerId}
                onChange={e => setProviderId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                {providers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.payerId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Benefit Plan Name *
              </label>
              <input
                type="text"
                required
                value={planName}
                onChange={e => setPlanName(e.target.value)}
                placeholder="e.g. Premier Comprehensive PPO 2500"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Plan Type *
              </label>
              <select
                value={planType}
                onChange={e => setPlanType(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="PPO">PPO (Preferred Provider Organization)</option>
                <option value="HMO">HMO / DHMO (Capitation)</option>
                <option value="EPO">EPO (Exclusive Provider)</option>
                <option value="Fee-For-Service">Fee-For-Service / Indemnity</option>
                <option value="Government">Government / Assistance Program</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Group Number *
              </label>
              <input
                type="text"
                required
                value={groupNumber}
                onChange={e => setGroupNumber(e.target.value)}
                placeholder="e.g. GRP-88029"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-indigo-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sponsor or Employer
              </label>
              <input
                type="text"
                value={sponsorOrEmployer}
                onChange={e => setSponsorOrEmployer(e.target.value)}
                placeholder="e.g. Acme Enterprise Corp"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Annual Maximum ($/LKR)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={annualMaximum}
                onChange={e => setAnnualMaximum(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Lifetime Maximum
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={lifetimeMaximum}
                onChange={e => setLifetimeMaximum(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Individual Deductible
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={individualDeductible}
                onChange={e => setIndividualDeductible(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Family Deductible
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={familyDeductible}
                onChange={e => setFamilyDeductible(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-indigo-200 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-4 flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="prevWaived"
                checked={preventativeDeductibleWaived}
                onChange={e => setPreventativeDeductibleWaived(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded-md border-slate-300 focus:ring-indigo-500"
              />
              <label htmlFor="prevWaived" className="text-xs font-bold text-indigo-950 cursor-pointer">
                Waive deductible for Preventative & Diagnostic procedures (Cleanings & Exams 100% covered from dollar 1)
              </label>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-indigo-600" />
              <span>Procedure Category Coverage Percentages (%)</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              {Object.entries(coveragePct).map(([cat, val]) => (
                <div key={cat} className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-700 truncate block" title={cat}>
                    {cat}
                  </span>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={val}
                      onChange={e => handlePctChange(cat, Number(e.target.value))}
                      className="w-full text-xs pr-7 p-2 bg-white border border-slate-300 rounded-lg font-bold text-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    />
                    <span className="absolute right-2 top-2 text-xs font-bold text-slate-400">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
            <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Preauthorization Requirement Rules</span>
            </h4>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-amber-900">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={endoPreauth}
                  onChange={e => setEndoPreauth(e.target.checked)}
                  className="rounded-md border-amber-300 text-amber-600"
                />
                <span>Require Preauthorization for Molar Endodontics (D3330)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={majorPreauth}
                  onChange={e => setMajorPreauth(e.target.checked)}
                  className="rounded-md border-amber-300 text-amber-600"
                />
                <span>Require Preauthorization for Crowns & Implants (D2740, D6010)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={orthoPreauth}
                  onChange={e => setOrthoPreauth(e.target.checked)}
                  className="rounded-md border-amber-300 text-amber-600"
                />
                <span>Require Preauthorization for Comprehensive Orthodontics</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Effective Start Date
              </label>
              <input
                type="date"
                value={effectiveStartDate}
                onChange={e => setEffectiveStartDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Effective End Date
              </label>
              <input
                type="date"
                value={effectiveEndDate}
                onChange={e => setEffectiveEndDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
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
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : planToEdit ? 'Save Changes' : 'Create Benefit Plan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
