import React, { useState } from 'react';
import { ArrowLeftRight, X, AlertCircle, Building2, CheckCircle2 } from 'lucide-react';
import { InventoryItem, Branch, StockTransferRequest } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface StockTransferModalProps {
  inventory: InventoryItem[];
  branches: Branch[];
  activeBranchId: string;
  initialItem?: InventoryItem | null;
  onTransferCompleted: () => void;
  onClose: () => void;
}

export const StockTransferModal: React.FC<StockTransferModalProps> = ({
  inventory,
  branches,
  activeBranchId,
  initialItem,
  onTransferCompleted,
  onClose,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string>(
    initialItem?.id || inventory[0]?.id || ''
  );
  const [sourceBranchId, setSourceBranchId] = useState<string>(
    initialItem?.branchId || activeBranchId || branches[0]?.id || ''
  );
  const [destinationBranchId, setDestinationBranchId] = useState<string>(
    branches.find(b => b.id !== sourceBranchId)?.id || branches[1]?.id || ''
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<string>('Routine inter-branch supply rebalancing');
  const [notes, setNotes] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const selectedItem = inventory.find(i => i.id === selectedItemId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedItem) {
      setError('Please select an inventory product.');
      return;
    }

    if (sourceBranchId === destinationBranchId) {
      setError('Destination branch must be different from source branch.');
      return;
    }

    if (quantity <= 0 || quantity > selectedItem.currentStock) {
      setError(`Transfer quantity must be between 1 and available stock (${selectedItem.currentStock} ${selectedItem.unit}).`);
      return;
    }

    try {
      setLoading(true);
      await api.transferStock({
        inventoryItemId: selectedItem.id,
        sourceBranchId,
        destinationBranchId,
        quantity,
        batchNumber: selectedItem.batchNumber,
        reason: notes ? `${reason} — ${notes}` : reason,
      });

      onTransferCompleted();
      onClose();
    } catch (err: unknown) {
      console.error('Stock transfer error:', err);
      setError(getErrorMessage(err) || 'Failed to complete stock transfer.');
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
        <div className="w-screen max-w-lg bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full text-xs">
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Inter-Branch Stock Transfer</h3>
                <p className="text-xs text-emerald-100">Transfer dental supplies between clinic facilities</p>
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

            {/* Product Picker */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Inventory Product *</label>
              <select
                value={selectedItemId}
                onChange={e => setSelectedItemId(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-900"
              >
                {inventory.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.sku}) — Available: {item.currentStock} {item.unit}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Product Card */}
            {selectedItem && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-slate-600 text-[11px]">
                <div className="flex justify-between">
                  <span>Batch / Lot:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedItem.batchNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Expiry Date:</span>
                  <span className="font-mono">{selectedItem.expiryDate}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="font-semibold text-slate-800">Current Stock On Hand:</span>
                  <span className="font-mono font-bold text-teal-800">
                    {selectedItem.currentStock} {selectedItem.unit}
                  </span>
                </div>
              </div>
            )}

            {/* Source & Destination Branches */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Source Facility *</label>
                <select
                  value={sourceBranchId}
                  onChange={e => setSourceBranchId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Destination Facility *</label>
                <select
                  value={destinationBranchId}
                  onChange={e => setDestinationBranchId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Transfer Quantity *</label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={selectedItem?.currentStock || 9999}
                  required
                  value={quantity}
                  onChange={e => setQuantity(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-300 rounded-lg font-mono font-bold text-base"
                />
                <span className="absolute right-3 top-3 text-slate-400 font-bold uppercase text-[10px]">
                  {selectedItem?.unit || 'units'}
                </span>
              </div>
            </div>

            {/* Transfer Reason */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Transfer Purpose *</label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white mb-2"
              >
                <option value="Routine inter-branch supply rebalancing">Routine inter-branch supply rebalancing</option>
                <option value="Urgent surgery emergency material requirement">Urgent surgery emergency material requirement</option>
                <option value="Temporary branch replenishment">Temporary branch replenishment</option>
                <option value="Specialist visiting consultant tray preparation">Specialist visiting consultant tray preparation</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Dispatch / Driver Notes</label>
              <input
                type="text"
                placeholder="Courier slip #, internal courier van ID, dispatched by..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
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
                className="px-5 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Transferring...' : 'Dispatch & Record Transfer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
