import React, { useState } from 'react';
import { ShoppingCart, Plus, CheckCircle2, Save, X, AlertCircle, PackageCheck } from 'lucide-react';
import { PurchaseOrder, PurchaseOrderItem, InventoryItem, Branch, ReceiveGoodsRequest } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=checkbox])]:mt-0.5 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:bg-white [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_input:not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const poCard = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const sectionBadge = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';
const tabOn = 'shrink-0 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] px-2.5 py-1 text-[11px] font-semibold text-[#053824]';
const tabOff = 'shrink-0 rounded-md border border-transparent px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#edf7f2]';

interface PurchaseOrdersViewModalProps {
  purchaseOrders: PurchaseOrder[];
  inventory: InventoryItem[];
  branches: Branch[];
  activeBranchId: string;
  onRefreshOrders: () => void;
  onClose: () => void;
}

export const PurchaseOrdersViewModal: React.FC<PurchaseOrdersViewModalProps> = ({
  purchaseOrders,
  inventory,
  branches,
  activeBranchId,
  onRefreshOrders,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'receive'>('list');
  const [selectedPoForGrn, setSelectedPoForGrn] = useState<PurchaseOrder | null>(null);

  // Create PO Form State
  const [supplierName, setSupplierName] = useState<string>('Premier Dental Importers & Logistics');
  const [supplierContact, setSupplierContact] = useState<string>('+94 11 289 1234 · orders@premierdental.lk');
  const [branchId, setBranchId] = useState<string>(activeBranchId || branches[0]?.id || '');
  const [expectedDate, setExpectedDate] = useState<string>(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [poItems, setPoItems] = useState<Array<Omit<PurchaseOrderItem, 'quantityReceived' | 'totalCost'> & { quantityReceived?: number; totalCost?: number }>>([
    {
      inventoryItemId: inventory[0]?.id || '',
      itemName: inventory[0]?.name || 'Dental Material',
      sku: inventory[0]?.sku || 'SKU',
      quantityOrdered: 20,
      unitCost: inventory[0]?.costPrice || 2500,
    },
  ]);
  const [poNotes, setPoNotes] = useState<string>('Urgent clinic stock replenishment order');

  // Receive Goods (GRN) Form State
  const [grnNumber, setGrnNumber] = useState<string>(`GRN-2026-${Math.floor(1000 + Math.random() * 9000)}`);
  const [grnItems, setGrnItems] = useState<Array<{
    inventoryItemId: string;
    itemName: string;
    quantityOrdered: number;
    quantityReceived: number;
    batchNumber: string;
    expiryDate: string;
    unitCost?: number;
  }>>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Initialize GRN intake when selecting a PO
  const handleOpenReceiveModal = (po: PurchaseOrder) => {
    setSelectedPoForGrn(po);
    setGrnNumber(`GRN-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    const defaultExpiry = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
    const items = po.items.map(it => {
      const remaining = Math.max(0, it.quantityOrdered - (it.quantityReceived || 0));
      return {
        inventoryItemId: it.inventoryItemId,
        itemName: it.itemName,
        quantityOrdered: it.quantityOrdered,
        quantityReceived: remaining,
        batchNumber: it.batchNumber || `LOT-RCV-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}`,
        expiryDate: it.expiryDate || defaultExpiry,
        unitCost: it.unitCost,
      };
    });
    setGrnItems(items);
    setActiveTab('receive');
  };

  const handleAddPoLine = () => {
    if (inventory.length === 0) return;
    const first = inventory[0];
    setPoItems([
      ...poItems,
      {
        inventoryItemId: first.id,
        itemName: first.name,
        sku: first.sku,
        quantityOrdered: 10,
        unitCost: first.costPrice || 1000,
      },
    ]);
  };

  const handleRemovePoLine = (index: number) => {
    setPoItems(poItems.filter((_, idx) => idx !== index));
  };

  const handleItemSelect = (index: number, itemId: string) => {
    const inv = inventory.find(i => i.id === itemId);
    if (!inv) return;
    const updated = [...poItems];
    updated[index] = {
      ...updated[index],
      inventoryItemId: inv.id,
      itemName: inv.name,
      sku: inv.sku,
      unitCost: inv.costPrice,
    };
    setPoItems(updated);
  };

  // Submit New PO
  const handleCreatePoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (poItems.length === 0) {
      setError('Please add at least one line item to the purchase order.');
      return;
    }

    try {
      setLoading(true);
      const itemsPayload: PurchaseOrderItem[] = poItems.map(it => ({
        inventoryItemId: it.inventoryItemId,
        itemName: it.itemName,
        sku: it.sku,
        quantityOrdered: it.quantityOrdered,
        quantityReceived: 0,
        unitCost: it.unitCost,
        totalCost: it.quantityOrdered * it.unitCost,
      }));

      await api.createPurchaseOrder({
        supplierName: supplierName.trim(),
        supplierContact: supplierContact.trim(),
        branchId,
        orderDate: new Date().toISOString().split('T')[0],
        expectedDate,
        status: 'Submitted',
        items: itemsPayload,
        notes: poNotes,
      });

      setSuccess('Purchase order created and submitted successfully!');
      onRefreshOrders();
      setActiveTab('list');
    } catch (err: unknown) {
      console.error('Create PO error:', err);
      setError(getErrorMessage(err) || 'Failed to create purchase order.');
    } finally {
      setLoading(false);
    }
  };

  // Submit Goods Received Note (GRN)
  const handleReceiveGoodsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedPoForGrn) return;

    try {
      setLoading(true);
      const req: ReceiveGoodsRequest = {
        purchaseOrderId: selectedPoForGrn.id,
        grnNumber,
        itemsReceived: grnItems.map(it => ({
          inventoryItemId: it.inventoryItemId,
          quantityReceived: it.quantityReceived,
          batchNumber: it.batchNumber,
          expiryDate: it.expiryDate,
          unitCost: it.unitCost,
        })),
        notes: `Physical intake against PO #${selectedPoForGrn.poNumber} verified at goods delivery bay.`,
      };

      await api.receiveGoods(req);
      setSuccess(`Goods Received Note #${grnNumber} confirmed! Inventory stock levels updated.`);
      onRefreshOrders();
      setActiveTab('list');
    } catch (err: unknown) {
      console.error('Receive goods error:', err);
      setError(getErrorMessage(err) || 'Failed to process goods intake.');
    } finally {
      setLoading(false);
    }
  };

  const poTotalSum = poItems.reduce((s, it) => s + (it.quantityOrdered * it.unitCost), 0);
  const canSave = activeTab === 'receive' && !!selectedPoForGrn;
  const statusClass = (status: string) =>
    status === 'Received' ? 'bg-[#edf7f2] text-[#053824]' :
    status === 'PartiallyReceived' ? 'bg-amber-100 text-amber-800' :
    status === 'Cancelled' ? 'bg-slate-200 text-slate-600 line-through' :
    'bg-white text-[#05825D] ring-1 ring-[#8fd4ae]';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-[-8px_0_0_rgba(5,40,28,0.18)]" onClick={event => event.stopPropagation()}>
        <div className={sheetTitle}>
          <h3 className="relative truncate text-[15px] font-bold text-white">Purchase Orders</h3>
          {canSave && (
            <button
              type="submit"
              form={activeTab === 'create' ? 'purchase-order-form' : 'goods-receipt-form'}
              disabled={loading}
              className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />{loading ? 'Saving' : 'Save'}
            </button>
          )}
          <button type="button" onClick={onClose} title="Close" className={`relative flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white ${canSave ? 'ml-1' : 'ml-auto'}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-1">
          <button type="button" onClick={() => setActiveTab('list')} className={activeTab === 'list' ? tabOn : tabOff}>
            All Orders ({purchaseOrders.length})
          </button>
          <button type="button" onClick={() => setActiveTab('create')} className={`flex items-center gap-1 ${activeTab === 'create' ? tabOn : tabOff}`}>
            <Plus className="h-3 w-3" />
            Generate New PO
          </button>
          {selectedPoForGrn && (
            <button type="button" onClick={() => setActiveTab('receive')} className={`flex items-center gap-1 ${activeTab === 'receive' ? tabOn : tabOff}`}>
              <PackageCheck className="h-3 w-3" />
              Receive {selectedPoForGrn.poNumber}
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
          {error && (
            <div className="flex items-center gap-2 border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 border border-[#8fd4ae] bg-[#edf7f2] px-2.5 py-2 text-xs font-medium text-[#053824]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#05825D]" />
              <span>{success}</span>
            </div>
          )}

          {activeTab === 'list' && (
            purchaseOrders.length === 0 ? (
              <div className={`${poCard} py-16 text-center text-slate-500`}>
                No purchase orders yet. Open Generate New PO to order supplies.
              </div>
            ) : (
              <div className="space-y-3">
                {purchaseOrders.map(po => (
                  <div key={po.id} className={`${poCard} space-y-3`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">{po.poNumber}</span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold ${statusClass(po.status)}`}>{po.status}</span>
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-700">Supplier: {po.supplierName}</div>
                        <div className="text-[11px] text-slate-500">Ordered: {po.orderDate} · Expected: {po.expectedDate || 'ASAP'}</div>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-slate-400">Total Value</span>
                        <span className="font-mono text-sm font-bold text-slate-900">LKR {po.totalCost?.toLocaleString() || 0}</span>
                      </div>
                    </div>
                    <div className="space-y-1 border border-slate-300 bg-[#f7fff9] p-2 text-[11px]">
                      {po.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between gap-2 font-mono text-slate-600">
                          <span className="font-sans font-medium text-slate-800">{it.itemName} ({it.sku})</span>
                          <span className="shrink-0">{it.quantityReceived || 0} / {it.quantityOrdered} rcvd @ LKR {it.unitCost}</span>
                        </div>
                      ))}
                    </div>
                    {po.status !== 'Received' && po.status !== 'Cancelled' && (
                      <div className="flex justify-end border-t border-slate-100 pt-2">
                        <button
                          type="button"
                          onClick={() => handleOpenReceiveModal(po)}
                          className="flex items-center gap-1 bg-[#05825D] px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <PackageCheck className="h-3.5 w-3.5" />
                          Receive Goods
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'create' && (
            <form id="purchase-order-form" onSubmit={handleCreatePoSubmit} className={`space-y-3 ${sheetFields}`}>
              <div className={`${poCard} space-y-3`}>
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
                  <span className={sectionBadge}><ShoppingCart className="h-3.5 w-3.5" /></span>
                  <h4 className="text-[13px] font-semibold text-slate-800">Supplier</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block">Supplier / Vendor Name *</label>
                    <input type="text" required value={supplierName} onChange={e => setSupplierName(e.target.value)} className="w-full" />
                  </div>
                  <div>
                    <label className="mb-1 block">Supplier Contact / Email</label>
                    <input type="text" value={supplierContact} onChange={e => setSupplierContact(e.target.value)} className="w-full" />
                  </div>
                  <div>
                    <label className="mb-1 block">Destination Branch *</label>
                    <select value={branchId} onChange={e => setBranchId(e.target.value)} className="w-full">
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block">Expected Delivery Date *</label>
                    <input type="date" required value={expectedDate} onChange={e => setExpectedDate(e.target.value)} className="w-full" />
                  </div>
                </div>
              </div>

              <div className={`${poCard} space-y-3`}>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
                  <div className="flex items-center gap-2">
                    <span className={sectionBadge}><Plus className="h-3.5 w-3.5" /></span>
                    <h4 className="text-[13px] font-semibold text-slate-800">Order lines ({poItems.length})</h4>
                  </div>
                  <button type="button" onClick={handleAddPoLine} className="text-[11px] font-bold text-[#05825D]">
                    Add line
                  </button>
                </div>
                <div className="overflow-x-auto border border-slate-300">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-300 bg-[#f7fff9] text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="px-2 py-2">Product</th>
                        <th className="w-20 px-2 py-2 text-center">Qty</th>
                        <th className="w-24 px-2 py-2 text-right">Unit Cost</th>
                        <th className="w-24 px-2 py-2 text-right">Total</th>
                        <th className="w-8 px-1 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {poItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="px-2 py-1.5">
                            <select value={it.inventoryItemId} onChange={e => handleItemSelect(idx, e.target.value)} className="w-full">
                              {inventory.map(item => (
                                <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            <input
                              type="number"
                              min={1}
                              required
                              value={it.quantityOrdered}
                              onChange={e => {
                                const updated = [...poItems];
                                updated[idx].quantityOrdered = Number(e.target.value);
                                setPoItems(updated);
                              }}
                              className="w-16 text-center font-mono"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              value={it.unitCost}
                              onChange={e => {
                                const updated = [...poItems];
                                updated[idx].unitCost = Number(e.target.value);
                                setPoItems(updated);
                              }}
                              className="w-20 text-right font-mono"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono font-bold text-slate-900">
                            {(it.quantityOrdered * it.unitCost).toLocaleString()}
                          </td>
                          <td className="px-1 py-1.5 text-center">
                            {poItems.length > 1 && (
                              <button type="button" onClick={() => handleRemovePoLine(idx)} className="text-rose-500">
                                <X className="mx-auto h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border border-[#8fd4ae] bg-[#edf7f2] px-3 py-2 text-[#053824]">
                  <span className="text-xs font-semibold">Order total</span>
                  <span className="font-mono text-sm font-bold">LKR {poTotalSum.toLocaleString()}</span>
                </div>
                <div>
                  <label className="mb-1 block">Purchase Order Instructions</label>
                  <input type="text" value={poNotes} onChange={e => setPoNotes(e.target.value)} className="w-full" />
                </div>
              </div>
            </form>
          )}

          {activeTab === 'receive' && selectedPoForGrn && (
            <form id="goods-receipt-form" onSubmit={handleReceiveGoodsSubmit} className={`space-y-3 ${sheetFields}`}>
              <div className={`${poCard} space-y-3`}>
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1">
                  <div className="flex items-center gap-2">
                    <span className={sectionBadge}><PackageCheck className="h-3.5 w-3.5" /></span>
                    <div>
                      <h4 className="text-[13px] font-semibold text-slate-800">Goods receipt</h4>
                      <p className="text-[11px] text-slate-500">{selectedPoForGrn.poNumber} · {selectedPoForGrn.supplierName}</p>
                    </div>
                  </div>
                  <div className="w-40">
                    <label className="mb-1 block">GRN number *</label>
                    <input type="text" required value={grnNumber} onChange={e => setGrnNumber(e.target.value)} className="w-full font-mono" />
                  </div>
                </div>
                <div className="overflow-x-auto border border-slate-300">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-300 bg-[#f7fff9] text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="px-2 py-2">Product</th>
                        <th className="w-24 px-2 py-2 text-center">Qty received</th>
                        <th className="w-32 px-2 py-2">Batch</th>
                        <th className="w-36 px-2 py-2">Expiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {grnItems.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-2 py-1.5 font-semibold text-slate-800">{item.itemName}</td>
                          <td className="px-2 py-1.5 text-center">
                            <input
                              type="number"
                              min={0}
                              value={item.quantityReceived}
                              onChange={e => {
                                const updated = [...grnItems];
                                updated[idx].quantityReceived = Number(e.target.value);
                                setGrnItems(updated);
                              }}
                              className="w-16 text-center font-mono"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={item.batchNumber}
                              onChange={e => {
                                const updated = [...grnItems];
                                updated[idx].batchNumber = e.target.value;
                                setGrnItems(updated);
                              }}
                              className="w-full font-mono"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="date"
                              value={item.expiryDate}
                              onChange={e => {
                                const updated = [...grnItems];
                                updated[idx].expiryDate = e.target.value;
                                setGrnItems(updated);
                              }}
                              className="w-full font-mono"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          )}
        </div>
        <div className={`${sheetFooter} flex items-center justify-end px-3 ${activeTab === 'create' ? 'h-12' : 'h-8'}`}>
          {activeTab === 'create' && (
            <button
              type="submit"
              form="purchase-order-form"
              disabled={loading}
              className="h-8 bg-[#05825D] px-3 text-xs font-semibold text-white disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit Purchase Order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
