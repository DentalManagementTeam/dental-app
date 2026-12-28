import React, { useState } from 'react';
import { Settings, Plus, Trash2, X, AlertCircle, CheckCircle2, Sparkles, Layers } from 'lucide-react';
import { ProcedureMaterialConfig, ProcedureMaterialItem, InventoryItem } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const COMMON_DENTAL_PROCEDURES = [
  { code: 'D0150', name: 'Comprehensive Oral Evaluation' },
  { code: 'D1110', name: 'Adult Prophylaxis / Ultrasonic Scaling' },
  { code: 'D1206', name: 'Topical Fluoride Varnish Application' },
  { code: 'D2391', name: 'Resin Composite — One Surface Posterior' },
  { code: 'D2392', name: 'Resin Composite — Two Surfaces Posterior' },
  { code: 'D3330', name: 'Molar Endodontic Therapy (Root Canal)' },
  { code: 'D2740', name: 'Crown — Porcelain / Ceramic (Zirconia)' },
  { code: 'D7140', name: 'Extraction — Erupted Tooth or Exposed Root' },
  { code: 'D7210', name: 'Surgical Removal of Impacted Tooth' },
  { code: 'D6010', name: 'Surgical Placement of Implant Body (Titanium)' },
];

interface ProcedureMaterialConfigModalProps {
  configs: ProcedureMaterialConfig[];
  inventory: InventoryItem[];
  onConfigSaved: () => void;
  onClose: () => void;
}

export const ProcedureMaterialConfigModal: React.FC<ProcedureMaterialConfigModalProps> = ({
  configs,
  inventory,
  onConfigSaved,
  onClose,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>(COMMON_DENTAL_PROCEDURES[0].code);

  // Find existing config or create blank
  const existingConfig = configs.find(c => c.procedureCode === selectedCode);
  const selectedProc = COMMON_DENTAL_PROCEDURES.find(p => p.code === selectedCode);

  const [materials, setMaterials] = useState<ProcedureMaterialItem[]>(
    existingConfig?.materials || [
      {
        inventoryItemId: inventory[0]?.id || '',
        itemName: inventory[0]?.name || 'Dental Supply',
        sku: inventory[0]?.sku || 'SKU',
        defaultQuantity: 1,
        unit: inventory[0]?.unit || 'units',
        isMandatory: true,
      },
    ]
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // When selected procedure code changes
  const handleSelectCode = (code: string) => {
    setSelectedCode(code);
    setError(null);
    setSuccess(null);
    const cfg = configs.find(c => c.procedureCode === code);
    if (cfg) {
      setMaterials(cfg.materials);
    } else {
      setMaterials([]);
    }
  };

  const handleAddMaterial = (invItem?: InventoryItem) => {
    const target = invItem || inventory[0];
    if (!target) return;

    setMaterials([
      ...materials,
      {
        inventoryItemId: target.id,
        itemName: target.name,
        sku: target.sku,
        defaultQuantity: 1,
        unit: target.unit,
        isMandatory: false,
      },
    ]);
  };

  const handleRemoveMaterial = (index: number) => {
    setMaterials(materials.filter((_, idx) => idx !== index));
  };

  const handleItemSelectChange = (index: number, itemId: string) => {
    const inv = inventory.find(i => i.id === itemId);
    if (!inv) return;
    const updated = [...materials];
    updated[index] = {
      ...updated[index],
      inventoryItemId: inv.id,
      itemName: inv.name,
      sku: inv.sku,
      unit: inv.unit,
    };
    setMaterials(updated);
  };

  const handleQuantityChange = (index: number, qty: number) => {
    const updated = [...materials];
    updated[index].defaultQuantity = Math.max(0.01, qty);
    setMaterials(updated);
  };

  const handleMandatoryToggle = (index: number) => {
    const updated = [...materials];
    updated[index].isMandatory = !updated[index].isMandatory;
    setMaterials(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      setLoading(true);
      const proc = COMMON_DENTAL_PROCEDURES.find(p => p.code === selectedCode);

      await api.saveProcedureMaterialConfig({
        id: existingConfig?.id || `cfg-${Date.now()}`,
        procedureCode: selectedCode,
        procedureName: proc?.name || selectedCode,
        materials,
        isActive: true,
      });

      setSuccess(`Material recipe for ${selectedCode} saved successfully!`);
      onConfigSaved();
    } catch (err: unknown) {
      console.error('Save recipe error:', err);
      setError(getErrorMessage(err) || 'Failed to save procedure-to-material configuration.');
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
              <Settings className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Procedure-to-Material Recipe Configurator</h3>
                <p className="text-xs text-emerald-100">
                  Associate required clinical consumables and instruments with specific dental procedures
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

            {success && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{success}</span>
              </div>
            )}

            {/* Procedure Picker */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Target Clinical Procedure *</label>
              <select
                value={selectedCode}
                onChange={e => handleSelectCode(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-900"
              >
                {COMMON_DENTAL_PROCEDURES.map(proc => (
                  <option key={proc.code} value={proc.code}>
                    {proc.code} — {proc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Materials Recipe Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Required Clinical Consumables ({materials.length}):
                </span>
                <button
                  type="button"
                  onClick={() => handleAddMaterial()}
                  className="px-3 py-1 bg-teal-800 hover:bg-teal-900 text-white rounded-lg font-semibold flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Material</span>
                </button>
              </div>

              {materials.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                  No materials linked to this procedure yet. Click &quot;Add Material&quot; to configure.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Inventory Material Item</th>
                        <th className="py-2.5 px-2 text-center w-24">Default Qty</th>
                        <th className="py-2.5 px-2 text-center w-20">Mandatory</th>
                        <th className="py-2.5 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {materials.map((mat, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2 px-3">
                            <select
                              value={mat.inventoryItemId}
                              onChange={e => handleItemSelectChange(idx, e.target.value)}
                              className="w-full p-1.5 border border-slate-300 rounded text-xs bg-white"
                            >
                              {inventory.map(item => (
                                <option key={item.id} value={item.id}>
                                  {item.name} ({item.sku}) [{item.unit}]
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <input
                                type="number"
                                step="any"
                                min={0.01}
                                value={mat.defaultQuantity}
                                onChange={e => handleQuantityChange(idx, Number(e.target.value))}
                                className="w-16 p-1 border border-slate-300 rounded font-mono text-center font-bold text-xs"
                              />
                              <span className="text-[10px] text-slate-400 font-mono">{mat.unit}</span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mat.isMandatory || false}
                              onChange={() => handleMandatoryToggle(idx)}
                              className="rounded text-teal-700"
                            />
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveMaterial(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Clinical Rule Notice */}
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-[11px] leading-relaxed">
              <strong>Clinical Stock Rule:</strong> Saving these associations configures the default recipe template. Quantities will <strong>never</strong> be automatically deducted when planning treatments. Stock deduction strictly occurs when actual procedure consumption is confirmed at encounter completion.
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Saving...' : 'Save Recipe Configuration'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
