import React, { useState, useEffect } from 'react';
import { Stethoscope, Plus, Trash2, X, AlertCircle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import {
  InventoryItem,
  ProcedureMaterialConfig,
  ClinicalEncounter,
  Patient,
  RecordClinicalMaterialUsagePayload,
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface RecordClinicalUsageModalProps {
  inventory: InventoryItem[];
  configs: ProcedureMaterialConfig[];
  encounters: ClinicalEncounter[];
  patients: Patient[];
  initialEncounter?: ClinicalEncounter | null;
  onUsageRecorded: () => void;
  onClose: () => void;
}

export const RecordClinicalUsageModal: React.FC<RecordClinicalUsageModalProps> = ({
  inventory,
  configs,
  encounters,
  patients,
  initialEncounter,
  onUsageRecorded,
  onClose,
}) => {
  const [selectedEncounterId, setSelectedEncounterId] = useState<string>(
    initialEncounter?.id || encounters[0]?.id || ''
  );

  const selectedEncounter = encounters.find(e => e.id === selectedEncounterId);
  const selectedPatient = patients.find(p => p.id === selectedEncounter?.patientId);

  // Procedure Selection
  const [selectedProcedureCode, setSelectedProcedureCode] = useState<string>('D2391');

  // Materials usage list: { inventoryItemId, quantityUsed, batchNumber, notes }
  const [materialsUsed, setMaterialsUsed] = useState<Array<{
    inventoryItemId: string;
    quantityUsed: number;
    batchNumber: string;
    notes: string;
  }>>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // When procedure changes, auto-populate from recipe
  useEffect(() => {
    const config = configs.find(c => c.procedureCode === selectedProcedureCode);
    if (config && config.materials.length > 0) {
      const prep = config.materials.map(m => {
        const invItem = inventory.find(i => i.id === m.inventoryItemId);
        return {
          inventoryItemId: m.inventoryItemId,
          quantityUsed: m.defaultQuantity,
          batchNumber: invItem?.batchNumber || 'LOT-2026',
          notes: '',
        };
      });
      setMaterialsUsed(prep);
    } else {
      // Default single line if no recipe
      if (inventory.length > 0) {
        setMaterialsUsed([
          {
            inventoryItemId: inventory[0].id,
            quantityUsed: 1,
            batchNumber: inventory[0].batchNumber || 'LOT-2026',
            notes: '',
          },
        ]);
      }
    }
  }, [selectedProcedureCode, configs]);

  const handleAddMaterial = (invItem?: InventoryItem) => {
    const item = invItem || inventory[0];
    if (!item) return;

    setMaterialsUsed([
      ...materialsUsed,
      {
        inventoryItemId: item.id,
        quantityUsed: 1,
        batchNumber: item.batchNumber || 'LOT-2026',
        notes: '',
      },
    ]);
  };

  const handleRemoveMaterial = (index: number) => {
    setMaterialsUsed(materialsUsed.filter((_, idx) => idx !== index));
  };

  const handleItemSelectChange = (index: number, itemId: string) => {
    const inv = inventory.find(i => i.id === itemId);
    const updated = [...materialsUsed];
    updated[index].inventoryItemId = itemId;
    if (inv) updated[index].batchNumber = inv.batchNumber || '';
    setMaterialsUsed(updated);
  };

  const handleQtyChange = (index: number, qty: number) => {
    const updated = [...materialsUsed];
    updated[index].quantityUsed = Math.max(0.01, qty);
    setMaterialsUsed(updated);
  };

  const handleBatchChange = (index: number, batch: string) => {
    const updated = [...materialsUsed];
    updated[index].batchNumber = batch;
    setMaterialsUsed(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (materialsUsed.length === 0) {
      setError('Please add at least one material to record consumption.');
      return;
    }

    try {
      setLoading(true);

      const payload: RecordClinicalMaterialUsagePayload = {
        encounterId: selectedEncounterId || `enc-direct-${Date.now()}`,
        encounterNumber: selectedEncounter?.encounterNumber || 'ENC-MANUAL',
        patientId: selectedPatient?.id || selectedEncounter?.patientId,
        patientName: selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : (selectedEncounter?.patientName || 'Clinical Patient'),
        procedureCode: selectedProcedureCode,
        procedureName: configs.find(c => c.procedureCode === selectedProcedureCode)?.procedureName || 'Dental Procedure',
        branchId: selectedEncounter?.branchId,
        materialsUsed,
      };

      await api.recordClinicalMaterialUsage(payload);
      onUsageRecorded();
      onClose();
    } catch (err: unknown) {
      console.error('Record material usage error:', err);
      setError(getErrorMessage(err) || 'Failed to record actual clinical material usage.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-2xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full text-xs">
          {/* Header */}
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Record Actual Clinical Stock Usage</h3>
                <p className="text-xs text-emerald-100">
                  Deduct materials consumed chairside upon procedure completion
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
            >
              ✕ Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Encounter / Patient Selection */}
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Clinical Encounter *</label>
                <select
                  value={selectedEncounterId}
                  onChange={e => setSelectedEncounterId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {encounters.map(enc => (
                    <option key={enc.id} value={enc.id}>
                      {enc.encounterNumber} — {enc.patientName} ({enc.visitType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Procedure Performed *</label>
                <select
                  value={selectedProcedureCode}
                  onChange={e => setSelectedProcedureCode(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium"
                >
                  <option value="D0150">D0150 — Comprehensive Oral Evaluation</option>
                  <option value="D1110">D1110 — Adult Prophylaxis / Scaling</option>
                  <option value="D2391">D2391 — Resin Composite 1 Surface Posterior</option>
                  <option value="D2392">D2392 — Resin Composite 2 Surfaces Posterior</option>
                  <option value="D3330">D3330 — Molar Endodontic Therapy (RCT)</option>
                  <option value="D6010">D6010 — Surgical Implant Placement (Titanium)</option>
                  <option value="D7140">D7140 — Surgical Extraction</option>
                  <option value="D2740">D2740 — Zirconia / Ceramic Crown Preparation</option>
                </select>
              </div>
            </div>

            {/* Consumables List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Materials Consumed During Treatment ({materialsUsed.length}):
                </span>
                <button
                  type="button"
                  onClick={() => handleAddMaterial()}
                  className="text-teal-800 hover:underline font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Extra Material</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {materialsUsed.map((mat, idx) => {
                  const invItem = inventory.find(i => i.id === mat.inventoryItemId);
                  const isExpired = invItem?.expiryStatus === 'Expired';
                  const isExpiringSoon = invItem?.expiryStatus === 'Expiring Soon';

                  return (
                    <div
                      key={idx}
                      className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                            Inventory Item
                          </label>
                          <select
                            value={mat.inventoryItemId}
                            onChange={e => handleItemSelectChange(idx, e.target.value)}
                            className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white font-medium"
                          >
                            {inventory.map(item => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.sku}) [Stock: {item.currentStock} {item.unit}]
                              </option>
                            ))}
                          </select>
                        </div>

                        {materialsUsed.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMaterial(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 mt-4"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                            Quantity Used
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              min={0.01}
                              value={mat.quantityUsed}
                              onChange={e => handleQtyChange(idx, Number(e.target.value))}
                              className="w-full p-1 border border-slate-300 rounded font-mono font-bold text-center"
                            />
                            <span className="text-[10px] text-slate-400 font-mono">
                              {invItem?.unit || 'units'}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                            Batch / Lot #
                          </label>
                          <input
                            type="text"
                            value={mat.batchNumber}
                            onChange={e => handleBatchChange(idx, e.target.value)}
                            className="w-full p-1 border border-slate-300 rounded font-mono text-xs"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                            Batch Expiry Status
                          </label>
                          <div className="pt-1">
                            {isExpired ? (
                              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px] flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3 text-rose-600" />
                                <span>Expired Lot ({invItem?.expiryDate})</span>
                              </span>
                            ) : isExpiringSoon ? (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                                Expiring Soon ({invItem?.expiryDate})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                Valid ({invItem?.expiryDate})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Traceable Rule Disclaimer */}
            <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 rounded-xl text-[11px] leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-700 mt-0.5" />
              <div>
                Submitting this form immediately reduces available inventory by the confirmed quantities and enters a <strong>ProcedureConsumption</strong> entry into the clinic&apos;s stock movement ledger.
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Processing...' : 'Confirm & Deduct Actual Stock'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
