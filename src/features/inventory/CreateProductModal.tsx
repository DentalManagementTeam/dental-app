import React, { useState } from 'react';
import { Package, X, Save, AlertCircle, Barcode, Building2, Calendar } from 'lucide-react';
import { InventoryItem, InventoryCategory, Branch } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=checkbox])]:mt-0.5 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:bg-white [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_input:not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2.5 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const productCard = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const sectionBadge = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';

export const DENTAL_INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Dental instruments',
  'Composite and restorative materials',
  'Local anesthetics',
  'Needles and syringes',
  'Gloves and masks',
  'Sterilization supplies',
  'Endodontic materials',
  'Implant components',
  'Orthodontic materials',
  'Crowns and prosthetic supplies',
  'Impression materials',
  'Cleaning and disinfecting products',
  'General clinic supplies',
];

interface CreateProductModalProps {
  initialItem?: InventoryItem | null;
  branches: Branch[];
  activeBranchId: string;
  onSaved: (item: InventoryItem) => void;
  onClose: () => void;
}

export const CreateProductModal: React.FC<CreateProductModalProps> = ({
  initialItem,
  branches,
  activeBranchId,
  onSaved,
  onClose,
}) => {
  const isEditing = !!initialItem;

  const [name, setName] = useState<string>(initialItem?.name || '');
  const [category, setCategory] = useState<string>(initialItem?.category || DENTAL_INVENTORY_CATEGORIES[0]);
  const [sku, setSku] = useState<string>(initialItem?.sku || `SKU-${Date.now().toString().slice(-6)}`);
  const [barcode, setBarcode] = useState<string>(initialItem?.barcode || '');
  const [manufacturer, setManufacturer] = useState<string>(initialItem?.manufacturer || '');
  const [currentStock, setCurrentStock] = useState<number>(initialItem?.currentStock || 0);
  const [unit, setUnit] = useState<string>(initialItem?.unit || 'units');
  const [minStockLevel, setMinStockLevel] = useState<number>(initialItem?.minStockLevel || 5);
  const [reorderLevel, setReorderLevel] = useState<number>(initialItem?.reorderLevel || 15);
  const [costPrice, setCostPrice] = useState<number>(initialItem?.costPrice || 0);
  const [sellingPrice, setSellingPrice] = useState<number>(initialItem?.sellingPrice || 0);
  const [batchNumber, setBatchNumber] = useState<string>(initialItem?.batchNumber || `LOT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [expiryDate, setExpiryDate] = useState<string>(
    initialItem?.expiryDate || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]
  );
  const [supplierName, setSupplierName] = useState<string>(initialItem?.supplierName || '');
  const [storageLocation, setStorageLocation] = useState<string>(initialItem?.storageLocation || 'Cabinet A, Shelf 1');
  const [branchId, setBranchId] = useState<string>(initialItem?.branchId || activeBranchId || branches[0]?.id || '');
  const [warehouseLocation, setWarehouseLocation] = useState<string>(initialItem?.warehouseLocation || 'Main Central Storage');
  const [notes, setNotes] = useState<string>(initialItem?.notes || '');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const generateBarcode = () => {
    const randomEan = '890' + Math.floor(1000000000 + Math.random() * 9000000000).toString();
    setBarcode(randomEan);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }

    try {
      setLoading(true);
      const branch = branches.find(b => b.id === branchId);

      const payload: Partial<InventoryItem> = {
        name: name.trim(),
        category,
        sku: sku.trim(),
        barcode: barcode.trim() || undefined,
        manufacturer: manufacturer.trim() || undefined,
        currentStock,
        unit: unit.trim(),
        minStockLevel,
        reorderLevel,
        costPrice,
        sellingPrice,
        batchNumber: batchNumber.trim(),
        expiryDate,
        supplierName: supplierName.trim() || 'Premier Dental Supplies Ltd',
        storageLocation: storageLocation.trim(),
        branchId,
        branchName: branch?.name || 'Main Dental Specialist Hospital',
        warehouseLocation: warehouseLocation.trim(),
        notes: notes.trim(),
        isActive: true,
      };

      let result: InventoryItem;
      if (isEditing && initialItem) {
        result = await api.updateInventoryItem(initialItem.id, payload);
      } else {
        result = await api.createInventoryItem(payload);
      }

      onSaved(result);
      onClose();
    } catch (err: unknown) {
      console.error('Save product error:', err);
      setError(getErrorMessage(err) || 'Failed to save inventory product.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
        <div className={sheetTitle}>
          <h3 className="relative truncate text-[15px] font-bold text-white">
            {isEditing ? 'Edit Product' : 'Add Supply Product'}
          </h3>
          <button type="submit" form="supply-product-form" disabled={loading} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
            <Save className="h-4 w-4" />{loading ? 'Saving' : 'Save'}
          </button>
          <button type="button" onClick={onClose} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form id="supply-product-form" onSubmit={handleSubmit} className={`min-h-0 flex-1 space-y-3 overflow-y-auto p-3 ${sheetFields}`}>
          {error && (
            <div className="flex items-center gap-2 border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className={`${productCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Package className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Product</h4>
            </div>
            <div>
              <label className="mb-1 block">Product Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. 3M Filtek Universal Restorative Composite (A2)"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block">Inventory Category *</label>
                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full">
                  {DENTAL_INVENTORY_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block">Manufacturer / Brand</label>
                <input
                  type="text"
                  placeholder="e.g. 3M ESPE, Dentsply Sirona, Septodont"
                  value={manufacturer}
                  onChange={e => setManufacturer(e.target.value)}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 block">SKU / Item Code *</label>
                <input type="text" required value={sku} onChange={e => setSku(e.target.value)} className="w-full font-mono" />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label>Barcode / EAN-13</label>
                  <button type="button" onClick={generateBarcode} className="text-[10px] font-bold text-[#05825D]">
                    Generate
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Scan or enter barcode"
                  value={barcode}
                  onChange={e => setBarcode(e.target.value)}
                  className="w-full font-mono"
                />
              </div>
            </div>
          </div>

          <div className={`${productCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Barcode className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Stock and price</h4>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block">{isEditing ? 'Current Stock' : 'Initial Stock Quantity'} *</label>
                <input
                  type="number"
                  min={0}
                  required
                  disabled={isEditing}
                  value={currentStock}
                  onChange={e => setCurrentStock(Number(e.target.value))}
                  className="w-full font-mono disabled:bg-slate-100"
                />
                {isEditing && <span className="text-[10px] text-slate-500">Use Stock Adjustment to update</span>}
              </div>
              <div>
                <label className="mb-1 block">Unit of Measure *</label>
                <select value={unit} onChange={e => setUnit(e.target.value)} className="w-full">
                  <option value="units">units (each)</option>
                  <option value="boxes">boxes</option>
                  <option value="cartridges">cartridges (carpules)</option>
                  <option value="tubes">tubes</option>
                  <option value="syringes">syringes</option>
                  <option value="pairs">pairs</option>
                  <option value="packs">packs</option>
                  <option value="bottles">bottles / ml</option>
                  <option value="rolls">rolls</option>
                  <option value="strips">strips</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block">Reorder Level *</label>
                <input type="number" min={1} required value={reorderLevel} onChange={e => setReorderLevel(Number(e.target.value))} className="w-full font-mono text-amber-700" />
                <span className="text-[10px] text-slate-500">Alert threshold</span>
              </div>
              <div>
                <label className="mb-1 block">Cost Price (LKR) *</label>
                <input type="number" min={0} required value={costPrice} onChange={e => setCostPrice(Number(e.target.value))} className="w-full font-mono" />
              </div>
              <div>
                <label className="mb-1 block">Selling / Retail Price (LKR)</label>
                <input type="number" min={0} value={sellingPrice} onChange={e => setSellingPrice(Number(e.target.value))} className="w-full font-mono text-[#05825D]" />
                <span className="text-[10px] text-slate-500">For retail supplies</span>
              </div>
              <div>
                <label className="mb-1 block">Min Safety Level</label>
                <input type="number" min={0} value={minStockLevel} onChange={e => setMinStockLevel(Number(e.target.value))} className="w-full font-mono text-rose-700" />
                <span className="text-[10px] text-slate-500">Critical warning</span>
              </div>
            </div>
          </div>

          <div className={`${productCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Calendar className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Batch and storage</h4>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block">Batch / Lot Number *</label>
                <input type="text" required value={batchNumber} onChange={e => setBatchNumber(e.target.value)} className="w-full font-mono" />
              </div>
              <div>
                <label className="mb-1 block">Expiration Date *</label>
                <input type="date" required value={expiryDate} onChange={e => setExpiryDate(e.target.value)} className="w-full font-mono" />
              </div>
              <div>
                <label className="mb-1 block">Supplier Name</label>
                <input type="text" placeholder="e.g. Meditechnics Dental Importers" value={supplierName} onChange={e => setSupplierName(e.target.value)} className="w-full" />
              </div>
              <div>
                <label className="mb-1 block">Storage Location (Shelf / Bin)</label>
                <input type="text" placeholder="e.g. Cabinet A, Shelf 1" value={storageLocation} onChange={e => setStorageLocation(e.target.value)} className="w-full" />
              </div>
              <div>
                <label className="mb-1 block">Branch Facility *</label>
                <select value={branchId} onChange={e => setBranchId(e.target.value)} className="w-full">
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block">Warehouse / Operatory Location</label>
                <input type="text" placeholder="e.g. Main Central Storage" value={warehouseLocation} onChange={e => setWarehouseLocation(e.target.value)} className="w-full" />
              </div>
            </div>
          </div>

          <div className={`${productCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Building2 className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Notes</h4>
            </div>
            <div>
              <label className="mb-1 block">Clinical Remarks / Storage Notes</label>
              <textarea
                rows={2}
                placeholder="Light-sensitive resin, store away from heat, single-use sterile medical device..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full"
              />
            </div>
          </div>
        </form>
        <div className={sheetFooter} />
      </div>
    </div>
  );
};
