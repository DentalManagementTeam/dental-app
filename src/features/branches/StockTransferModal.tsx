import React, { useState } from 'react';
import { X, ArrowRightLeft, Plus, Trash2, Check, AlertCircle, Package } from 'lucide-react';
import { Branch, StockTransferItem } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface StockTransferModalProps {
  branches: Branch[];
  isOpen: boolean;
  onClose: () => void;
  onCreateTransfer: (data: {
    sourceBranchId: string;
    destinationBranchId: string;
    requestedBy: string;
    notes?: string;
    items: StockTransferItem[];
  }) => Promise<void>;
}

const COMMON_ITEMS: StockTransferItem[] = [
  { itemId: 'inv-1', itemName: 'Filtek Z350 XT Composite Syringe (A2)', sku: 'MAT-RES-001', batchNumber: 'LOT-2026-0881', expiryDate: '2027-08-31', quantity: 5, unit: 'Syringe', costPrice: 7800.0 },
  { itemId: 'inv-2', itemName: 'Septanest 1:100,000 Articaine Cartridges (Box 50)', sku: 'ANE-ART-002', batchNumber: 'LOT-2026-0312', expiryDate: '2028-02-28', quantity: 3, unit: 'Box', costPrice: 14500.0 },
  { itemId: 'inv-3', itemName: 'K-Flex Endodontic Hand Files #15-40 (Pack 6)', sku: 'END-FIL-003', batchNumber: 'LOT-2025-1102', expiryDate: '2029-05-31', quantity: 10, unit: 'Pack', costPrice: 3200.0 },
  { itemId: 'inv-4', itemName: 'Alginate Impression Powder (Fast Set, 453g)', sku: 'IMP-ALG-004', batchNumber: 'LOT-2026-0418', expiryDate: '2027-11-30', quantity: 4, unit: 'Can', costPrice: 4200.0 },
  { itemId: 'inv-5', itemName: 'Titanium Dental Implant Fixture (4.2 x 10mm)', sku: 'IMP-FIX-005', batchNumber: 'LOT-2026-0922', expiryDate: '2030-01-31', quantity: 2, unit: 'Piece', costPrice: 38000.0 },
];

export const StockTransferModal: React.FC<StockTransferModalProps> = ({
  branches,
  isOpen,
  onClose,
  onCreateTransfer,
}) => {
  if (!isOpen) return null;

  const [sourceBranchId, setSourceBranchId] = useState(branches[0]?.id || 'b-central');
  const [destinationBranchId, setDestinationBranchId] = useState(
    branches.find(b => b.id !== sourceBranchId)?.id || 'b-westside'
  );
  const [requestedBy, setRequestedBy] = useState('Dr. Rohan Wickramasinghe');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<StockTransferItem[]>([COMMON_ITEMS[0]]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItem = () => {
    setItems(prev => [
      ...prev,
      {
        itemId: `inv-custom-${Date.now()}`,
        itemName: '',
        sku: '',
        batchNumber: '',
        expiryDate: '',
        quantity: 1,
        unit: 'Piece',
        costPrice: 0,
      },
    ]);
  };

  const handlePresetSelect = (index: number, sku: string) => {
    const found = COMMON_ITEMS.find(i => i.sku === sku);
    if (found) {
      setItems(prev => {
        const copy = [...prev];
        copy[index] = { ...found, quantity: copy[index].quantity || 1 };
        return copy;
      });
    }
  };

  const updateItem = (index: number, field: keyof StockTransferItem, value: any) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const totalValue = items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sourceBranchId === destinationBranchId) {
      setError('Source and Destination branches must be different.');
      return;
    }
    if (items.length === 0) {
      setError('At least one item must be added to the transfer.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onCreateTransfer({
        sourceBranchId,
        destinationBranchId,
        requestedBy,
        notes,
        items,
      });
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to create stock transfer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 to-indigo-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <ArrowRightLeft className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-base font-bold">New Inter-Branch Stock Transfer</h3>
              <p className="text-xs text-blue-100">
                Requisition materials & pharmaceuticals across clinic branch inventory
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Branch Routing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Source Branch (Dispatching) *</label>
              <select
                required
                value={sourceBranchId}
                onChange={e => setSourceBranchId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Destination Branch (Receiving) *</label>
              <select
                required
                value={destinationBranchId}
                onChange={e => setDestinationBranchId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Requested By</label>
              <input
                type="text"
                required
                value={requestedBy}
                onChange={e => setRequestedBy(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Clinical Reason / Notes</label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="e.g. Urgent stock replenishment for surgical suite."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Transfer Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Package className="w-4 h-4 text-slate-500" />
                Materials & Inventory Requisition Items ({items.length})
              </h4>
              <button
                type="button"
                onClick={addItem}
                className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Item / Catalog Preset</th>
                    <th className="py-2 px-2">SKU</th>
                    <th className="py-2 px-2 w-20">Qty</th>
                    <th className="py-2 px-2 w-20">Unit</th>
                    <th className="py-2 px-2 w-28">Cost (LKR)</th>
                    <th className="py-2 px-2 w-28">Total (LKR)</th>
                    <th className="py-2 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, index) => (
                    <tr key={index} className="hover:bg-slate-50">
                      <td className="py-2 px-3">
                        <select
                          value={item.sku}
                          onChange={e => handlePresetSelect(index, e.target.value)}
                          className="w-full mb-1 p-1 border border-slate-200 rounded bg-white text-[11px]"
                        >
                          <option value="">-- Choose preset or type below --</option>
                          {COMMON_ITEMS.map(ci => (
                            <option key={ci.sku} value={ci.sku}>
                              {ci.itemName} ({ci.sku})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          value={item.itemName}
                          onChange={e => updateItem(index, 'itemName', e.target.value)}
                          placeholder="Item Description"
                          className="w-full p-1 border border-slate-300 rounded text-xs"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          required
                          value={item.sku}
                          onChange={e => updateItem(index, 'sku', e.target.value)}
                          placeholder="SKU"
                          className="w-full p-1 border border-slate-300 rounded font-mono text-[11px]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={e => updateItem(index, 'quantity', Number(e.target.value))}
                          className="w-full p-1 border border-slate-300 rounded font-mono text-center"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.unit}
                          onChange={e => updateItem(index, 'unit', e.target.value)}
                          placeholder="Box/Syringe"
                          className="w-full p-1 border border-slate-300 rounded text-[11px]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={item.costPrice}
                          onChange={e => updateItem(index, 'costPrice', Number(e.target.value))}
                          className="w-full p-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                      <td className="py-2 px-2 font-mono font-bold text-right text-slate-800">
                        {(item.quantity * item.costPrice).toLocaleString()}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-right">
                <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider block">Total Transfer Value:</span>
                <span className="text-base font-black text-blue-900 font-mono">
                  LKR {totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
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
              className="px-5 py-2 bg-blue-800 hover:bg-blue-900 text-white font-bold rounded-xl flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>Creating Requisition...</>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Submit Transfer Requisition
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
