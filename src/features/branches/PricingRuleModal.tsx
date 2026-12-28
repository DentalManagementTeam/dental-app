import React, { useState } from 'react';
import { X, DollarSign, Check, AlertCircle, Percent, Calendar } from 'lucide-react';
import { Branch, BranchPricingRule } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface PricingRuleModalProps {
  rule?: BranchPricingRule | null;
  branches: Branch[];
  isOpen: boolean;
  onClose: () => void;
  onSaveRule: (data: Partial<BranchPricingRule>) => Promise<void>;
}

const COMMON_PROCEDURES = [
  { code: 'D0120', name: 'Periodic Oral Evaluation', category: 'Diagnostic', basePrice: 2500 },
  { code: 'D0150', name: 'Comprehensive Oral Evaluation', category: 'Diagnostic', basePrice: 3500 },
  { code: 'D0220', name: 'Intraoral Periapical X-Ray', category: 'Radiology', basePrice: 1500 },
  { code: 'D0330', name: 'Panoramic Dental Radiograph (OPG)', category: 'Radiology', basePrice: 4000 },
  { code: 'D1110', name: 'Dental Prophylaxis / Scaling & Polishing', category: 'Preventive', basePrice: 4500 },
  { code: 'D1206', name: 'Topical Fluoride Varnish Application', category: 'Preventive', basePrice: 2000 },
  { code: 'D2391', name: 'Resin Composite - 1 Surface, Posterior', category: 'Restorative', basePrice: 6000 },
  { code: 'D2392', name: 'Resin Composite - 2 Surfaces, Posterior', category: 'Restorative', basePrice: 8500 },
  { code: 'D2740', name: 'Crown - Porcelain / Ceramic Substrate', category: 'Prosthodontics', basePrice: 35000 },
  { code: 'D2750', name: 'Crown - Porcelain Fused to High Noble Metal', category: 'Prosthodontics', basePrice: 28000 },
  { code: 'D3310', name: 'Endodontic Therapy - Anterior Tooth', category: 'Endodontics', basePrice: 18000 },
  { code: 'D3330', name: 'Endodontic Therapy - Molar Tooth', category: 'Endodontics', basePrice: 28000 },
  { code: 'D7140', name: 'Extraction, Erupted Tooth or Exposed Root', category: 'Oral Surgery', basePrice: 5000 },
  { code: 'D7210', name: 'Surgical Extraction - Impacted Third Molar', category: 'Oral Surgery', basePrice: 18500 },
  { code: 'D6010', name: 'Surgical Placement of Implant Body: Endosteal', category: 'Implantology', basePrice: 95000 },
];

export const PricingRuleModal: React.FC<PricingRuleModalProps> = ({
  rule,
  branches,
  isOpen,
  onClose,
  onSaveRule,
}) => {
  if (!isOpen) return null;

  const [branchId, setBranchId] = useState(rule?.branchId || branches[0]?.id || 'b-westside');
  const [procedureCode, setProcedureCode] = useState(rule?.procedureCode || COMMON_PROCEDURES[0].code);
  const [procedureName, setProcedureName] = useState(rule?.procedureName || COMMON_PROCEDURES[0].name);
  const [category, setCategory] = useState(rule?.category || COMMON_PROCEDURES[0].category);
  const [basePrice, setBasePrice] = useState(rule?.basePrice || COMMON_PROCEDURES[0].basePrice);
  const [overridePrice, setOverridePrice] = useState(rule?.overridePrice || COMMON_PROCEDURES[0].basePrice * 0.9);
  const [effectiveFrom, setEffectiveFrom] = useState(rule?.effectiveFrom || new Date().toISOString().split('T')[0]);
  const [effectiveTo, setEffectiveTo] = useState(rule?.effectiveTo || '');
  const [isActive, setIsActive] = useState(rule ? rule.isActive : true);
  const [notes, setNotes] = useState(rule?.notes || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProcedureSelect = (code: string) => {
    const found = COMMON_PROCEDURES.find(p => p.code === code);
    if (found) {
      setProcedureCode(found.code);
      setProcedureName(found.name);
      setCategory(found.category);
      setBasePrice(found.basePrice);
      if (!rule) {
        setOverridePrice(found.basePrice);
      }
    }
  };

  const discountDiff = basePrice > 0 ? ((basePrice - overridePrice) / basePrice) * 100 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || !procedureCode || overridePrice <= 0) {
      setError('Please provide branch, procedure code, and valid override price.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onSaveRule({
        id: rule?.id,
        branchId,
        procedureCode,
        procedureName,
        category,
        basePrice: Number(basePrice),
        overridePrice: Number(overridePrice),
        effectiveFrom,
        effectiveTo: effectiveTo || undefined,
        isActive,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to save pricing rule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 to-teal-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <DollarSign className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {rule ? 'Edit Branch Pricing Override' : 'Configure Branch Pricing Rule'}
              </h3>
              <p className="text-xs text-emerald-100">
                Override procedural fees for satellite & regional practices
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Clinic Branch *</label>
            <select
              required
              value={branchId}
              onChange={e => setBranchId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
            >
              {branches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Procedure Catalog Item</label>
            <select
              value={procedureCode}
              onChange={e => handleProcedureSelect(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-mono focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
            >
              {COMMON_PROCEDURES.map(p => (
                <option key={p.code} value={p.code}>
                  [{p.code}] {p.name} - {p.category} (Standard: LKR {p.basePrice.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Procedure Code</label>
              <input
                type="text"
                required
                value={procedureCode}
                onChange={e => setProcedureCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono uppercase focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                required
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Procedure Name</label>
            <input
              type="text"
              required
              value={procedureName}
              onChange={e => setProcedureName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
            />
          </div>

          {/* Pricing Comparison Box */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-2 sm:grid-cols-3 gap-3 items-center">
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Base Price</span>
              <div className="flex items-center gap-1 mt-1">
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={basePrice}
                  onChange={e => setBasePrice(Number(e.target.value))}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-slate-700 font-bold font-mono"
                />
              </div>
              <span className="text-[10px] text-slate-400">Standard Flagship</span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider block">Branch Override</span>
              <div className="flex items-center gap-1 mt-1">
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={overridePrice}
                  onChange={e => setOverridePrice(Number(e.target.value))}
                  className="w-full px-2 py-1.5 border-2 border-teal-600 rounded-lg text-teal-900 font-extrabold font-mono bg-teal-50/50"
                />
              </div>
              <span className="text-[10px] text-teal-600 font-semibold">Active at this branch</span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-2 rounded-xl bg-white border border-slate-200 flex flex-col justify-center text-center">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Variance</span>
              <span className={`text-sm font-black ${discountDiff > 0 ? 'text-emerald-600' : discountDiff < 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                {discountDiff > 0 ? `-${discountDiff.toFixed(1)}%` : discountDiff < 0 ? `+${Math.abs(discountDiff).toFixed(1)}%` : '0%'}
              </span>
              <span className="text-[10px] text-slate-500">
                {discountDiff > 0 ? 'Discounted' : discountDiff < 0 ? 'Premium' : 'Standard'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Effective From
              </label>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={e => setEffectiveFrom(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Effective To (Optional)
              </label>
              <input
                type="date"
                value={effectiveTo}
                onChange={e => setEffectiveTo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Rule Justification / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Subsidized preventive rate for satellite community outreach."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={e => setIsActive(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
              />
              <span className="font-semibold text-slate-700">Rule is currently Active and enforced during billing</span>
            </label>
          </div>

          {/* Buttons */}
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
              className="px-5 py-2 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>Saving Rule...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Save Pricing Rule
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
