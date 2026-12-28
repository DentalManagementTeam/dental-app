import React, { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, AlertTriangle, UserCheck } from 'lucide-react';
import { SterilizationCycle } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ReleaseCycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRelease: (data: { cycleId: string; releasedBy: string; notes?: string }) => Promise<void>;
  cycle: SterilizationCycle;
  defaultOperator?: string;
}

export const ReleaseCycleModal: React.FC<ReleaseCycleModalProps> = ({
  isOpen,
  onClose,
  onRelease,
  cycle,
  defaultOperator = 'Kasun Silva (Dental Nurse)',
}) => {
  const [releasedBy, setReleasedBy] = useState(defaultOperator);
  const [notes, setNotes] = useState('All biological and chemical indicators verified compliant with ISO 17665 standards.');
  const [checkPhysical, setCheckPhysical] = useState(true);
  const [checkChemical, setCheckChemical] = useState(true);
  const [checkBiological, setCheckBiological] = useState(true);
  const [checkPackaging, setCheckPackaging] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const allChecked = checkPhysical && checkChemical && checkBiological && checkPackaging;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allChecked) {
      alert('Infection Prevention Rule: All verification checks must be completed before releasing load.');
      return;
    }
    try {
      setSaving(true);
      await onRelease({
        cycleId: cycle.id,
        releasedBy,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Release Failed: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Authorize Load Release (Passed)</h2>
              <p className="text-xs text-slate-500">Cycle #{cycle.cycleNumber} • {cycle.autoclaveId}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
            <span className="font-bold text-slate-800 uppercase tracking-wide text-[10px] block">
              Mandatory Release Verification Checklist
            </span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkPhysical}
                onChange={e => setCheckPhysical(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <span>Physical cycle printout/log verified ({cycle.temperatureCelsius}°C, {cycle.holdTimeMinutes}m hold)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkChemical}
                onChange={e => setCheckChemical(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <span>Class 5/6 internal chemical indicator strip passed (Color transition OK)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkBiological}
                onChange={e => setCheckBiological(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <span>Biological spore monitoring test result negative (No bacterial growth)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkPackaging}
                onChange={e => setCheckPackaging(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <span>Cassette packaging seals intact, dry & undamaged</span>
            </label>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Releasing Clinician / Nurse Signature</label>
            <input
              type="text"
              value={releasedBy}
              onChange={e => setReleasedBy(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Release Sign-Off Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !allChecked}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
            >
              {saving ? 'Authorizing...' : 'Authorize Clinical Release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
