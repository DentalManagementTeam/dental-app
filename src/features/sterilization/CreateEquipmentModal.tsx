import React, { useState } from 'react';
import { X, Building2, ShieldCheck, Wrench } from 'lucide-react';
import { SterilizationEquipment } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreateEquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (equipData: Partial<SterilizationEquipment>) => Promise<void>;
  equipmentToEdit?: SterilizationEquipment | null;
  activeBranchId: string;
}

export const CreateEquipmentModal: React.FC<CreateEquipmentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  equipmentToEdit,
  activeBranchId,
}) => {
  const [equipmentCode, setEquipmentCode] = useState(equipmentToEdit?.equipmentCode || '');
  const [name, setName] = useState(equipmentToEdit?.name || '');
  const [equipmentType, setEquipmentType] = useState(equipmentToEdit?.equipmentType || 'Autoclave (Class B)');
  const [manufacturer, setManufacturer] = useState(equipmentToEdit?.manufacturer || '');
  const [modelNumber, setModelNumber] = useState(equipmentToEdit?.modelNumber || '');
  const [serialNumber, setSerialNumber] = useState(equipmentToEdit?.serialNumber || '');
  const [location, setLocation] = useState(equipmentToEdit?.location || 'Central Sterilization Department (CSSD)');
  const [chamberCapacityLiters, setChamberCapacityLiters] = useState<number>(equipmentToEdit?.chamberCapacityLiters || 24);
  const [status, setStatus] = useState<SterilizationEquipment['status']>(equipmentToEdit?.status || 'Active (Operational)');
  const [installationDate, setInstallationDate] = useState(equipmentToEdit?.installationDate || new Date().toISOString().split('T')[0]);
  const [nextMaintenanceDueDate, setNextMaintenanceDueDate] = useState(
    equipmentToEdit?.nextMaintenanceDueDate || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]
  );
  const [nextCalibrationDueDate, setNextCalibrationDueDate] = useState(
    equipmentToEdit?.nextCalibrationDueDate || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState(equipmentToEdit?.notes || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        id: equipmentToEdit?.id,
        equipmentCode,
        name,
        equipmentType,
        manufacturer,
        modelNumber,
        serialNumber,
        branchId: activeBranchId,
        location,
        chamberCapacityLiters,
        status,
        installationDate,
        nextMaintenanceDueDate,
        nextCalibrationDueDate,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Failed to save equipment: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {equipmentToEdit ? 'Edit Sterilization Equipment' : 'Register Sterilization Equipment'}
              </h2>
              <p className="text-xs text-slate-500">Autoclaves, thermal washer-disinfectors, incubators & sealers</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Equipment Code</label>
              <input
                type="text"
                placeholder="e.g. EQ-AUTO-03"
                value={equipmentCode}
                onChange={e => setEquipmentCode(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono font-semibold"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Equipment Name / Model</label>
              <input
                type="text"
                placeholder="e.g. Tuttnauer Elara 11 Class-B"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Equipment Type</label>
              <select
                value={equipmentType}
                onChange={e => setEquipmentType(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              >
                <option value="Autoclave (Class B)">Autoclave (Class B Pre-Vacuum)</option>
                <option value="Autoclave (Class S)">Autoclave (Class S)</option>
                <option value="Thermal Disinfector">Thermal Washer-Disinfector</option>
                <option value="Ultrasonic Cleaner">Ultrasonic Cleaning Bath</option>
                <option value="Spore Incubator">Biological Spore Incubator</option>
                <option value="Heat Sealer">Rotary Heat Sealer</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Manufacturer</label>
              <input
                type="text"
                placeholder="e.g. Tuttnauer"
                value={manufacturer}
                onChange={e => setManufacturer(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chamber Capacity (L)</label>
              <input
                type="number"
                step="0.5"
                value={chamberCapacityLiters}
                onChange={e => setChamberCapacityLiters(parseFloat(e.target.value) || 0)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Model Number</label>
              <input
                type="text"
                placeholder="e.g. Elara 11"
                value={modelNumber}
                onChange={e => setModelNumber(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Serial Number</label>
              <input
                type="text"
                placeholder="e.g. SN-8841-B"
                value={serialNumber}
                onChange={e => setSerialNumber(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Physical Location</label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Operational Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              >
                <option value="Active (Operational)">Active (Operational)</option>
                <option value="Maintenance Due">Maintenance Due</option>
                <option value="Calibration Expired">Calibration Expired</option>
                <option value="Out of Service">Out of Service</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Next Maintenance Due</label>
              <input
                type="date"
                value={nextMaintenanceDueDate}
                onChange={e => setNextMaintenanceDueDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Next Calibration Due</label>
              <input
                type="date"
                value={nextCalibrationDueDate}
                onChange={e => setNextCalibrationDueDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes</label>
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
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs transition-colors"
            >
              {saving ? 'Saving...' : 'Save Equipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
