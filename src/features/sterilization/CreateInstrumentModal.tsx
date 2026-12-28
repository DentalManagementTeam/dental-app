import React, { useState } from 'react';
import { X, Wrench, ShieldCheck, Tag, Hash, Building2 } from 'lucide-react';
import { InstrumentItem, InstrumentSet } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreateInstrumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<InstrumentItem>) => Promise<void>;
  availableSets: InstrumentSet[];
  editingInstrument?: InstrumentItem | null;
}

export const CreateInstrumentModal: React.FC<CreateInstrumentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  availableSets,
  editingInstrument,
}) => {
  const [instrumentCode, setInstrumentCode] = useState(editingInstrument?.instrumentCode || '');
  const [name, setName] = useState(editingInstrument?.name || '');
  const [category, setCategory] = useState(editingInstrument?.category || 'Diagnostic');
  const [manufacturer, setManufacturer] = useState(editingInstrument?.manufacturer || 'Hu-Friedy');
  const [modelOrPartNumber, setModelOrPartNumber] = useState(editingInstrument?.modelOrPartNumber || '');
  const [serialOrBatchNumber, setSerialOrBatchNumber] = useState(editingInstrument?.serialOrBatchNumber || '');
  const [condition, setCondition] = useState(editingInstrument?.condition || 'Good');
  const [totalSterilizationCycles, setTotalSterilizationCycles] = useState(editingInstrument?.totalSterilizationCycles ?? 0);
  const [maxLifespanCycles, setMaxLifespanCycles] = useState(editingInstrument?.maxLifespanCycles ?? 500);
  const [currentSetId, setCurrentSetId] = useState(editingInstrument?.currentSetId || '');
  const [notes, setNotes] = useState(editingInstrument?.notes || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter an instrument name.');
      return;
    }

    try {
      setSaving(true);
      await onSave({
        id: editingInstrument?.id,
        instrumentCode: instrumentCode.trim() || `INST-${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        category,
        manufacturer,
        modelOrPartNumber,
        serialOrBatchNumber,
        condition,
        totalSterilizationCycles: Number(totalSterilizationCycles),
        maxLifespanCycles: Number(maxLifespanCycles),
        currentSetId: currentSetId || undefined,
        currentSetCode: availableSets.find(s => s.id === currentSetId)?.setCode,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Failed to save instrument: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl border border-blue-200">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                {editingInstrument ? 'Edit Tracked Instrument' : 'Register New Instrument'}
              </h3>
              <p className="text-xs text-slate-500">Track individual cycle longevity, manufacturer, and tray placement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Instrument Code / Barcode
              </label>
              <input
                type="text"
                value={instrumentCode}
                onChange={(e) => setInstrumentCode(e.target.value)}
                placeholder="e.g. INST-MIR-01"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Diagnostic">Diagnostic</option>
                <option value="Restorative">Restorative</option>
                <option value="Surgical">Surgical</option>
                <option value="Endodontic">Endodontic</option>
                <option value="Periodontal">Periodontal</option>
                <option value="Hygiene / Prophylaxis">Hygiene / Prophylaxis</option>
                <option value="Orthodontic">Orthodontic</option>
                <option value="Prosthodontic">Prosthodontic</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instrument Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Front Surface Rhodium Mouth Mirror #5"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Manufacturer
              </label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="Hu-Friedy, LM-Dental, A. Titan"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Model / Part Number
              </label>
              <input
                type="text"
                value={modelOrPartNumber}
                onChange={(e) => setModelOrPartNumber(e.target.value)}
                placeholder="e.g. MIR5/4"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Service Needed">Service Needed</option>
                <option value="Retired">Retired</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cycles Run
              </label>
              <input
                type="number"
                value={totalSterilizationCycles}
                onChange={(e) => setTotalSterilizationCycles(Number(e.target.value))}
                min="0"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Max Lifespan
              </label>
              <input
                type="number"
                value={maxLifespanCycles}
                onChange={(e) => setMaxLifespanCycles(Number(e.target.value))}
                min="10"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Instrument Set / Cassette (Optional)
            </label>
            <select
              value={currentSetId}
              onChange={(e) => setCurrentSetId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">-- Unassigned (Loose / Reserve Stock) --</option>
              {availableSets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.setCode} - {s.name} ({s.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Maintenance / Sharpening Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Sharpened prior to assembly; micro-beveled working ends intact."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            />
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
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              {saving ? 'Saving...' : editingInstrument ? 'Update Instrument' : 'Save Instrument'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
