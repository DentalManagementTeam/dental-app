import React, { useState } from 'react';
import { X, Layers, Plus, Trash2, Calendar, ShieldCheck, MapPin } from 'lucide-react';
import { InstrumentSet } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreateInstrumentSetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (setData: Partial<InstrumentSet>) => Promise<void>;
  setToEdit?: InstrumentSet | null;
  activeBranchId: string;
}

export const CreateInstrumentSetModal: React.FC<CreateInstrumentSetModalProps> = ({
  isOpen,
  onClose,
  onSave,
  setToEdit,
  activeBranchId,
}) => {
  const [setCode, setSetCode] = useState(setToEdit?.setCode || '');
  const [name, setName] = useState(setToEdit?.name || '');
  const [category, setCategory] = useState(setToEdit?.category || 'Diagnostic');
  const [packagingType, setPackagingType] = useState(setToEdit?.packagingType || 'Rigid Cassette (Filter)');
  const [shelfLifeDays, setShelfLifeDays] = useState<number>(setToEdit?.shelfLifeDays || 30);
  const [storageLocation, setStorageLocation] = useState(setToEdit?.storageLocation || 'Sterile Storage Cabinet A');
  const [status, setStatus] = useState<InstrumentSet['status']>(setToEdit?.status || 'Sterilized (Ready)');
  const [newInstrumentInput, setNewInstrumentInput] = useState('');
  const [containedInstruments, setContainedInstruments] = useState<string[]>(
    setToEdit?.containedInstruments || [
      'Dental Mouth Mirror #4',
      'Explorer #23 Probe',
      'College Cotton Pliers',
    ]
  );
  const [notes, setNotes] = useState(setToEdit?.notes || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleAddInstrument = () => {
    if (!newInstrumentInput.trim()) return;
    setContainedInstruments([...containedInstruments, newInstrumentInput.trim()]);
    setNewInstrumentInput('');
  };

  const handleRemoveInstrument = (index: number) => {
    setContainedInstruments(containedInstruments.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        id: setToEdit?.id,
        setCode,
        name,
        category,
        packagingType,
        shelfLifeDays,
        storageLocation,
        status,
        branchId: activeBranchId,
        containedInstruments,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Failed to save instrument set: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {setToEdit ? 'Edit Instrument Set / Cassette' : 'Register New Instrument Set / Cassette'}
              </h2>
              <p className="text-xs text-slate-500">Sterilization packaging, expiry shelf-life & contained instrument audit</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Set Barcode / Identifier Code</label>
              <input
                type="text"
                placeholder="e.g. SET-EXAM-003"
                value={setCode}
                onChange={e => setSetCode(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono font-semibold"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Set Name</label>
              <input
                type="text"
                placeholder="e.g. Surgical Extraction Cassette #2"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Clinical Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              >
                <option value="Diagnostic">Diagnostic</option>
                <option value="Restorative">Restorative</option>
                <option value="Oral Surgery">Oral Surgery</option>
                <option value="Endodontics">Endodontics</option>
                <option value="Periodontics">Periodontics</option>
                <option value="Implantology">Implantology</option>
                <option value="Prosthodontics">Prosthodontics</option>
                <option value="Orthodontics">Orthodontics</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Packaging Protocol</label>
              <select
                value={packagingType}
                onChange={e => setPackagingType(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              >
                <option value="Rigid Cassette (Filter)">Rigid Cassette (Filter)</option>
                <option value="Wrapped Cassette">Wrapped Cassette (CSR Wrap)</option>
                <option value="Sterilization Pouch">Self-Seal Sterilization Pouch</option>
                <option value="Tray with Filter">Perforated Tray with Filter</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Shelf Life (Days)</label>
              <input
                type="number"
                value={shelfLifeDays}
                onChange={e => setShelfLifeDays(parseInt(e.target.value) || 30)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Storage Location</label>
              <input
                type="text"
                placeholder="e.g. Sterile Storage Cabinet A - Shelf 2"
                value={storageLocation}
                onChange={e => setStorageLocation(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              >
                <option value="Sterilized (Ready)">Sterilized (Ready)</option>
                <option value="In Use">In Use</option>
                <option value="Contaminated (Pending Cleaning)">Contaminated (Pending Cleaning)</option>
                <option value="In Sterilization">In Sterilization</option>
                <option value="Quarantined">Quarantined</option>
              </select>
            </div>
          </div>

          {/* Contained Instruments list */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
            <label className="block font-semibold text-slate-700">Contained Instruments in this Set / Cassette</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Cryer Elevator #30 Left"
                value={newInstrumentInput}
                onChange={e => setNewInstrumentInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInstrument();
                  }
                }}
                className="flex-1 border border-slate-300 rounded-lg p-1.5 bg-white text-xs"
              />
              <button
                type="button"
                onClick={handleAddInstrument}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs"
              >
                Add Item
              </button>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
              {containedInstruments.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-1.5 bg-white rounded border border-slate-200 text-slate-700 text-xs"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveInstrument(idx)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {containedInstruments.length === 0 && (
                <div className="text-center text-slate-400 py-3 text-xs italic">
                  No instruments added to this set yet.
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes & Handling Instructions</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Titanium coated plastic instruments - do not sharpen with stone."
              className="w-full border border-slate-300 rounded-lg p-2"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
            >
              {saving ? 'Saving Set...' : 'Save Instrument Set'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
