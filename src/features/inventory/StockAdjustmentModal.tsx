import React, { useState } from 'react';
import { Sliders, X, AlertCircle, ArrowUpRight, ArrowDownRight, CheckCircle2 } from 'lucide-react';
import { InventoryItem } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface StockAdjustmentModalProps {
  item: InventoryItem;
  onAdjusted: (updatedItem: InventoryItem) => void;
  onClose: () => void;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  item,
  onAdjusted,
  onClose,
}) => {
  const [deltaQuantity, setDeltaQuantity] = useState<number>(0);
  const [reason, setReason] = useState<string>('Physical inventory audit reconciliation');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const resultingStock = Math.max(0, item.currentStock + deltaQuantity);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (deltaQuantity === 0) {
      setError('Please specify a positive or negative adjustment delta.');
      return;
    }

    try {
      setLoading(true);
      const fullReason = customNotes ? `${reason}: ${customNotes}` : reason;
      const updated = await api.adjustStock(item.id, deltaQuantity, fullReason);
      onAdjusted(updated);
      onClose();
    } catch (err: unknown) {
      console.error('Adjust stock error:', err);
      setError(getErrorMessage(err) || 'Failed to adjust stock level.');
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
        <div className="w-screen max-w-md bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full text-xs">
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Adjust Material Stock</h3>
                <p className="text-xs text-emerald-100">Traceable ledger stock reconciliation</p>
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

            {/* Product Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <div className="font-bold text-sm text-slate-900">{item.name}</div>
              <div className="flex justify-between text-slate-600 text-[11px]">
                <span>SKU: <strong className="font-mono">{item.sku}</strong></span>
                <span>Batch: <strong className="font-mono">{item.batchNumber}</strong></span>
              </div>
              <div className="flex justify-between text-slate-600 text-[11px]">
                <span>Category: {item.category}</span>
                <span>Location: {item.storageLocation || 'Central Shelf'}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-700">Current On-Hand Stock:</span>
                <span className="font-mono font-bold text-slate-900 text-base">
                  {item.currentStock} {item.unit}
                </span>
              </div>
            </div>

            {/* Adjustment Delta Input */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Stock Delta Quantity (+ intake / - deduction) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. +10 or -5"
                  value={deltaQuantity || ''}
                  onChange={e => setDeltaQuantity(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-300 rounded-lg font-mono font-bold text-base"
                />
                <span className="absolute right-3 top-3 text-slate-400 font-bold uppercase text-[10px]">
                  {item.unit}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Positive number adds stock; negative number records consumption or write-off.
              </span>
            </div>

            {/* Live Calculation Strip */}
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-between text-teal-900 font-mono">
              <div className="flex items-center gap-1.5">
                {deltaQuantity >= 0 ? (
                  <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-rose-600" />
                )}
                <span className="font-sans font-semibold text-xs">Resulting Stock:</span>
              </div>
              <div className="text-base font-black">
                {resultingStock} {item.unit}
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Audit Adjustment Reason *</label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white mb-2"
              >
                <option value="Physical inventory audit reconciliation">Physical inventory audit reconciliation</option>
                <option value="Stock intake from supplier (un-PO receipt)">Stock intake from supplier (un-PO receipt)</option>
                <option value="Operatory chairside clinical procedure consumption">Operatory chairside clinical procedure consumption</option>
                <option value="Damaged / compromised sterile barrier package">Damaged / compromised sterile barrier package</option>
                <option value="Expired lot disposal & clinical discard">Expired lot disposal & clinical discard</option>
                <option value="Manufacturer recall / supplier return">Manufacturer recall / supplier return</option>
                <option value="Internal clinic demo / training usage">Internal clinic demo / training usage</option>
              </select>
            </div>

            {/* Custom Notes */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Additional Remarks</label>
              <input
                type="text"
                placeholder="Disposal container ID, audit log notes..."
                value={customNotes}
                onChange={e => setCustomNotes(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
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
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm disabled:opacity-50"
              >
                {loading ? 'Recording...' : 'Record Stock Adjustment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
