import React, { useState } from 'react';
import { X, AlertOctagon, ShieldAlert, AlertTriangle, ArrowPathIcon } from 'lucide-react';
import { SterilizationCycle } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface FailCycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFail: (data: {
    cycleId: string;
    failureReason: string;
    correctiveActionNotes: string;
    recallProcessedSets: boolean;
  }) => Promise<void>;
  cycle: SterilizationCycle;
}

export const FailCycleModal: React.FC<FailCycleModalProps> = ({
  isOpen,
  onClose,
  onFail,
  cycle,
}) => {
  const [failureReason, setFailureReason] = useState(
    'Biological spore test (Geobacillus stearothermophilus) failed - growth/color change detected after incubation.'
  );
  const [correctiveActionNotes, setCorrectiveActionNotes] = useState(
    'All load cassettes immediately quarantined and marked Contaminated. Autoclave taken offline for maintenance and chamber gasket inspection.'
  );
  const [recallProcessedSets, setRecallProcessedSets] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!failureReason.trim()) {
      alert('Please specify the detailed failure reason.');
      return;
    }

    try {
      setSaving(true);
      await onFail({
        cycleId: cycle.id,
        failureReason,
        correctiveActionNotes,
        recallProcessedSets,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Error logging cycle failure: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const parsedSets = cycle.processedSetsJson
    ? JSON.parse(cycle.processedSetsJson)
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-rose-200">
        <div className="flex items-center justify-between pb-4 border-b border-rose-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">
              <AlertOctagon className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Quarantine & Fail Sterilization Cycle</h3>
              <p className="text-xs text-rose-600 font-medium">
                Cycle #{cycle.cycleNumber} &bull; {cycle.autoclaveId}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-800 space-y-1">
            <p className="font-bold">Infection Prevention Safety Protocol Triggered</p>
            <p>
              Marking this cycle as failed will flag it as <strong>Quarantined (Failed)</strong>. 
              The system strictly blocks any clinical usage of instrument sets from unverified or failed cycles.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primary Failure Reason *
            </label>
            <select
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 bg-white"
            >
              <option value="Biological spore test (Geobacillus stearothermophilus) failed - growth/color change detected after incubation.">
                Biological spore test (Geobacillus stearothermophilus) failed / positive
              </option>
              <option value="Chemical indicator (Class 5/6) failed to reach complete color endpoint.">
                Chemical indicator (Class 5/6) failed to reach endpoint
              </option>
              <option value="Physical parameters abort: Chamber temperature failed to maintain hold target.">
                Physical parameters abort: Temperature drop during hold phase
              </option>
              <option value="Physical parameters abort: Vacuum leak or insufficient pressure attained.">
                Physical parameters abort: Insufficient chamber pressure / vacuum leak
              </option>
              <option value="Bowie-Dick daily air removal test failed.">
                Bowie-Dick daily air removal test failed
              </option>
              <option value="Wet packs or torn pouch integrity observed upon cycle completion.">
                Wet packs or damaged pouch barrier observed
              </option>
              <option value="Custom failure reason">Other / Specific Cause</option>
            </select>
            {failureReason === 'Custom failure reason' && (
              <textarea
                placeholder="Describe failure reason..."
                onChange={(e) => setFailureReason(e.target.value)}
                rows={2}
                className="mt-2 w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Corrective Action & Root Cause Investigation
            </label>
            <textarea
              value={correctiveActionNotes}
              onChange={(e) => setCorrectiveActionNotes(e.target.value)}
              rows={3}
              placeholder="Detail corrective actions, maintenance calls, re-packaging protocols..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={recallProcessedSets}
                onChange={(e) => setRecallProcessedSets(e.target.checked)}
                className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-slate-300"
              />
              <span className="text-xs font-bold text-slate-800">
                Automatically Quarantine & Recall All Contained Sets ({parsedSets.length})
              </span>
            </label>
            <p className="text-[11px] text-slate-500 pl-6">
              Sets ({parsedSets.map((s: any) => s.SetCode || s.Name).join(', ') || 'No sets registered'}) will be reverted to <strong>Contaminated</strong> and blocked from being linked to patient encounters.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              {saving ? 'Processing Quarantine...' : 'Quarantine Cycle & Recall Sets'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
