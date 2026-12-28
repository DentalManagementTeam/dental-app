import React, { useState } from 'react';
import { History, X, Search, Filter, ArrowUpRight, ArrowDownRight, Layers } from 'lucide-react';
import { StockMovement } from '../../types/dental';

interface StockMovementsLedgerModalProps {
  movements: StockMovement[];
  onClose: () => void;
}

export const StockMovementsLedgerModal: React.FC<StockMovementsLedgerModalProps> = ({
  movements,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const filtered = movements.filter(m => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      q === '' ||
      m.itemName.toLowerCase().includes(q) ||
      m.sku.toLowerCase().includes(q) ||
      (m.batchNumber && m.batchNumber.toLowerCase().includes(q)) ||
      (m.referenceNumber && m.referenceNumber.toLowerCase().includes(q)) ||
      (m.patientName && m.patientName.toLowerCase().includes(q));

    const matchType = typeFilter === 'all' || m.movementType === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-4xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full text-xs">
          {/* Header */}
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-200" />
              <div>
                <h3 className="text-base font-bold">Traceable Dental Stock Movement Ledger</h3>
                <p className="text-xs text-emerald-100">
                  Comprehensive audit trail of purchase intake, chairside consumption, adjustments, and transfers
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

          {/* Search & Filters */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search item, SKU, lot, encounter #..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg bg-white text-xs font-medium"
              >
                <option value="all">All Movement Types</option>
                <option value="PurchaseReceived">Purchase Received (GRN)</option>
                <option value="ProcedureConsumption">Procedure Consumption</option>
                <option value="Adjustment">Adjustment (Audit)</option>
                <option value="TransferOut">Transfer Out</option>
                <option value="TransferIn">Transfer In</option>
                <option value="WasteDisposal">Waste / Expired Disposal</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                No stock movement events match your filters.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Product Name & SKU</th>
                      <th className="py-2.5 px-3">Movement Type</th>
                      <th className="py-2.5 px-3 font-mono">Batch / Lot</th>
                      <th className="py-2.5 px-3 text-right">Delta</th>
                      <th className="py-2.5 px-3 text-right">Balance</th>
                      <th className="py-2.5 px-3">Reference / Patient</th>
                      <th className="py-2.5 px-3">Operator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(m => {
                      const isPositive = m.quantityDelta > 0;
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50">
                          <td className="py-2 px-3 text-slate-500 font-mono">{m.date}</td>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-slate-800">{m.itemName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{m.sku}</div>
                          </td>
                          <td className="py-2 px-3">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              m.movementType === 'PurchaseReceived' ? 'bg-emerald-100 text-emerald-800' :
                              m.movementType === 'ProcedureConsumption' ? 'bg-blue-100 text-blue-800' :
                              m.movementType === 'TransferOut' ? 'bg-amber-100 text-amber-800' :
                              m.movementType === 'TransferIn' ? 'bg-teal-100 text-teal-800' :
                              m.movementType === 'WasteDisposal' ? 'bg-rose-100 text-rose-800' :
                              'bg-slate-100 text-slate-800'
                            }`}>
                              {m.movementType}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600">{m.batchNumber || '—'}</td>
                          <td className={`py-2 px-3 text-right font-mono font-bold ${
                            isPositive ? 'text-emerald-700' : 'text-rose-600'
                          }`}>
                            {isPositive ? `+${m.quantityDelta}` : m.quantityDelta}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                            {m.balanceAfter}
                          </td>
                          <td className="py-2 px-3">
                            <div className="font-mono text-slate-800 font-medium">
                              {m.referenceNumber || '—'}
                            </div>
                            {m.patientName && (
                              <div className="text-[10px] text-teal-800 font-semibold">
                                Patient: {m.patientName}
                              </div>
                            )}
                            {m.reason && (
                              <div className="text-[10px] text-slate-400 truncate max-w-xs" title={m.reason}>
                                {m.reason}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-500 text-[11px]">{m.operatorName || 'System'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
