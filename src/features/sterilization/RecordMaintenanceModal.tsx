import React, { useState } from 'react';
import { X, Wrench, ShieldCheck, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { SterilizationEquipment, EquipmentMaintenanceRecord } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface RecordMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (recordData: Partial<EquipmentMaintenanceRecord>) => Promise<void>;
  equipment: SterilizationEquipment[];
  defaultEquipmentKey?: string;
}

export const RecordMaintenanceModal: React.FC<RecordMaintenanceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  equipment,
  defaultEquipmentKey,
}) => {
  const selectedEquip = equipment.find(e => e.id === defaultEquipmentKey) || equipment[0];

  const [equipmentKey, setEquipmentKey] = useState(selectedEquip?.id || '');
  const [equipmentName, setEquipmentName] = useState(selectedEquip?.name || '');
  const [maintenanceType, setMaintenanceType] = useState('Calibration');
  const [performedBy, setPerformedBy] = useState('MedEquip Calibration Services');
  const [performedDate, setPerformedDate] = useState(new Date().toISOString().split('T')[0]);
  const [nextDueDate, setNextDueDate] = useState(new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]);
  const [status, setStatus] = useState<EquipmentMaintenanceRecord['status']>('Passed');
  const [calibrationTemperatureOffset, setCalibrationTemperatureOffset] = useState<number>(0.05);
  const [calibrationPressureOffset, setCalibrationPressureOffset] = useState<number>(-0.01);
  const [certificateNumber, setCertificateNumber] = useState(`CAL-2026-${Date.now().toString().slice(-4)}`);
  const [findings, setFindings] = useState('Chamber temperature and pressure sensors verified within EN 13060 / ISO 17665 tolerance.');
  const [actionsTaken, setActionsTaken] = useState('Calibrated temperature PT100 sensors and pressure transducer. Replaced chamber filter.');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleEquipmentChange = (key: string) => {
    setEquipmentKey(key);
    const equip = equipment.find(e => e.id === key);
    if (equip) {
      setEquipmentName(equip.name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        equipmentKey,
        equipmentName,
        maintenanceType,
        performedBy,
        performedDate,
        nextDueDate,
        status,
        calibrationTemperatureOffset: maintenanceType === 'Calibration' ? calibrationTemperatureOffset : undefined,
        calibrationPressureOffset: maintenanceType === 'Calibration' ? calibrationPressureOffset : undefined,
        certificateNumber: certificateNumber || undefined,
        findings,
        actionsTaken,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Failed to record maintenance: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl border border-amber-200">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Record Equipment Maintenance / Calibration</h2>
              <p className="text-xs text-slate-500">Log preventive maintenance, Bowie-Dick tests, sensor calibration & certificate #</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Equipment</label>
              <select
                value={equipmentKey}
                onChange={e => handleEquipmentChange(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                required
              >
                {equipment.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.equipmentCode} - {e.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Maintenance / Service Type</label>
              <select
                value={maintenanceType}
                onChange={e => {
                  const val = e.target.value;
                  setMaintenanceType(val);
                  if (val.includes('Bowie-Dick')) {
                    setNextDueDate(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
                  } else if (val.includes('Calibration')) {
                    setNextDueDate(new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]);
                  } else {
                    setNextDueDate(new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]);
                  }
                }}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white font-medium text-slate-900"
              >
                <option value="Calibration">Annual Calibration (Temperature & Pressure Transducer)</option>
                <option value="Vacuum Leak Test">Vacuum Leak Test (Chamber Air Removal Rate)</option>
                <option value="Bowie-Dick Test">Bowie-Dick Steam Penetration Test</option>
                <option value="Routine Preventive Maintenance">Routine Preventive Maintenance & Cleaning</option>
                <option value="Door Gasket Replacement">Door Gasket & Safety Valve Replacement</option>
                <option value="Major Overhaul">Major Overhaul / Vacuum Pump Repair</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Performed By</label>
              <input
                type="text"
                placeholder="Technician / Service Bureau"
                value={performedBy}
                onChange={e => setPerformedBy(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Service Date</label>
              <input
                type="date"
                value={performedDate}
                onChange={e => setDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Next Service Due</label>
              <input
                type="date"
                value={nextDueDate}
                onChange={e => setNextDueDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                required
              />
            </div>
          </div>

          {/* Calibration specifics */}
          {maintenanceType === 'Calibration' && (
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wide block">
                Calibration Certificate & Calibration Offsets
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Certificate #</label>
                  <input
                    type="text"
                    value={certificateNumber}
                    onChange={e => setCertificateNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Temp Offset (°C)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={calibrationTemperatureOffset}
                    onChange={e => setCalibrationTemperatureOffset(parseFloat(e.target.value) || 0)}
                    className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Pressure Offset (Bar)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={calibrationPressureOffset}
                    onChange={e => setCalibrationPressureOffset(parseFloat(e.target.value) || 0)}
                    className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Status / Result</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value as any)}
              className="w-full border border-slate-300 rounded-lg p-2 bg-white font-semibold"
            >
              <option value="Passed">Passed (Equipment Certified Operational)</option>
              <option value="Action Required">Action Required (Minor Deviation)</option>
              <option value="Failed">Failed (Unit Locked from Service)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Technical Findings</label>
            <textarea
              rows={2}
              value={findings}
              onChange={e => setFindings(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Actions Taken</label>
            <textarea
              rows={2}
              value={actionsTaken}
              onChange={e => setActionsTaken(e.target.value)}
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
              className="px-5 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-xl shadow-xs transition-colors"
            >
              {saving ? 'Logging...' : 'Save Maintenance Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
