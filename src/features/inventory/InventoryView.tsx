import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  AlertTriangle,
  Search,
  Filter,
  TrendingDown,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Barcode,
  Layers,
  ArrowLeftRight,
  Stethoscope,
  ShoppingCart,
  History,
  Settings,
  ShieldAlert,
  Building2,
  DollarSign,
  PieChart,
  Tag,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  InventoryItem,
  InventoryCategory,
  StockMovement,
  ProcedureMaterialConfig,
  PurchaseOrder,
  InventoryValuationSummary,
  Branch,
  ClinicalEncounter,
  Patient,
} from '../../types/dental';
import { api } from '../../services/api';
import { CreateProductModal, DENTAL_INVENTORY_CATEGORIES } from './CreateProductModal';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { StockTransferModal } from './StockTransferModal';
import { StockMovementsLedgerModal } from './StockMovementsLedgerModal';
import { ProcedureMaterialConfigModal } from './ProcedureMaterialConfigModal';
import { RecordClinicalUsageModal } from './RecordClinicalUsageModal';
import { PurchaseOrdersViewModal } from './PurchaseOrdersViewModal';

const bar = 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_2px_0_#03553c]';
const idle = 'inline-flex h-8 items-center gap-1.5 rounded-md border border-[#c7ead8] bg-white px-3 text-xs font-semibold text-[#053824] shadow-[0_2px_0_rgba(5,130,93,0.12)] hover:border-[#05825D] hover:bg-[#edf7f2]';
const card = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const tabOn = 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] px-2.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_3px_0_#03553c]';
const tabOff = 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#c7ead8] bg-white px-2.5 text-xs font-semibold text-[#053824] shadow-[0_2px_0_rgba(5,130,93,0.12)] hover:border-[#05825D] hover:bg-[#edf7f2]';
const chip = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';
const field = 'h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700';
const sheet = 'overflow-auto rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';

type StockFact = { label: string; value: string; wide?: boolean };
type StockTip = { title: string; tone: 'a' | 'b' | 'c' | 'd'; facts: StockFact[]; top?: number; bottom?: number; left: number };

function placeTip(cell: HTMLElement, title: string, tone: StockTip['tone'], facts: StockFact[]): StockTip {
  const rect = cell.getBoundingClientRect();
  const width = 248;
  let left = rect.left;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  left = Math.max(8, left);
  const flip = rect.bottom + 8 > window.innerHeight - 190;
  return flip
    ? { title, tone, facts, left, bottom: window.innerHeight - rect.top + 6 }
    : { title, tone, facts, left, top: rect.bottom + 6 };
}

function StockCellTip({ tip }: { tip: StockTip }) {
  const bars = {
    a: 'bg-gradient-to-r from-[#b7ebcf] via-[#5fbf8c] to-[#05825D]',
    b: 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#49b583]',
    c: 'bg-gradient-to-r from-[#e7f8ef] via-[#8fd4ae] to-[#3dae78]',
    d: 'bg-gradient-to-r from-[#d4f5e4] via-[#5fbf8c] to-[#05825D]',
  };
  return (
    <div className="pointer-events-none fixed z-[70] w-[248px] overflow-hidden rounded-md border border-white/70 bg-white/95 text-slate-800 shadow-[0_14px_32px_rgba(15,23,42,0.22)] backdrop-blur-md" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
      <div className={`relative flex h-[26px] items-center overflow-hidden px-3 text-[12px] font-semibold text-[#053824] ${bars[tip.tone]}`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-white/10 to-transparent" />
        <span className="relative">{tip.title}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 text-[11px]">
        {tip.facts.map(fact => (
          <p key={fact.label} className={fact.wide ? 'col-span-2' : ''}>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{fact.label}</span>
            <span className="font-medium text-slate-800">{fact.value || '—'}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

interface InventoryViewProps {
  inventory: InventoryItem[];
  branches?: Branch[];
  activeBranchId?: string;
  encounters?: ClinicalEncounter[];
  patients?: Patient[];
  onAdjustStock: (itemId: string, delta: number, reason: string) => Promise<void>;
  onRefreshData?: () => Promise<void>;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory: initialInventory,
  branches = [],
  activeBranchId = 'b-central',
  encounters = [],
  patients = [],
  onAdjustStock,
  onRefreshData,
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'catalog' | 'ledger' | 'recipes' | 'orders' | 'valuation'>('catalog');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');

  // Local state for full inventory
  const [items, setItems] = useState<InventoryItem[]>(initialInventory);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [configs, setConfigs] = useState<ProcedureMaterialConfig[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [valuationSummary, setValuationSummary] = useState<InventoryValuationSummary | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [transferInitialItem, setTransferInitialItem] = useState<InventoryItem | null>(null);
  const [showLedgerModal, setShowLedgerModal] = useState<boolean>(false);
  const [showRecipesModal, setShowRecipesModal] = useState<boolean>(false);
  const [showUsageModal, setShowUsageModal] = useState<boolean>(false);
  const [showOrdersModal, setShowOrdersModal] = useState<boolean>(false);
  const [cellTip, setCellTip] = useState<StockTip | null>(null);
  const showTip = (cell: HTMLElement, title: string, tone: StockTip['tone'], facts: StockFact[]) => setCellTip(placeTip(cell, title, tone, facts));

  // Keep items synced with parent props
  useEffect(() => {
    setItems(initialInventory);
  }, [initialInventory]);

  // Load auxiliary data
  const loadAuxiliaryData = async () => {
    try {
      const [movList, cfgList, poList, valSummary] = await Promise.all([
        api.getStockMovements(),
        api.getProcedureMaterialConfigs(),
        api.getPurchaseOrders(),
        api.getInventoryValuationSummary(branchFilter !== 'all' ? branchFilter : undefined),
      ]);
      setMovements(movList);
      setConfigs(cfgList);
      setPurchaseOrders(poList);
      setValuationSummary(valSummary);
    } catch (err) {
      console.error('Failed to load auxiliary inventory data:', err);
    }
  };

  useEffect(() => {
    loadAuxiliaryData();
  }, [branchFilter]);

  const handleRefreshAll = async () => {
    if (onRefreshData) await onRefreshData();
    await loadAuxiliaryData();
  };

  // KPI Calculations
  const kpis = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const soonLimit = new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0];

    const totalCost = items.reduce((s, i) => s + (i.currentStock * i.costPrice), 0);
    const totalRetail = items.reduce((s, i) => s + (i.currentStock * (i.sellingPrice || i.costPrice)), 0);

    const lowCount = items.filter(i => i.currentStock <= i.reorderLevel && i.currentStock > i.minStockLevel).length;
    const criticalCount = items.filter(i => i.currentStock <= i.minStockLevel).length;

    let expiredCount = 0;
    let expiringSoonCount = 0;

    items.forEach(it => {
      if (it.expiryDate) {
        if (it.expiryDate < today) expiredCount++;
        else if (it.expiryDate <= soonLimit) expiringSoonCount++;
      }
    });

    return {
      totalItems: items.length,
      totalCost,
      totalRetail,
      lowCount,
      criticalCount,
      expiredCount,
      expiringSoonCount,
    };
  }, [items]);

  // Filtered Products
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesBranch = branchFilter === 'all' || item.branchId === branchFilter || !item.branchId;

      const q = searchTerm.toLowerCase();
      const matchesSearch =
        q === '' ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.barcode && item.barcode.toLowerCase().includes(q)) ||
        (item.manufacturer && item.manufacturer.toLowerCase().includes(q)) ||
        item.batchNumber.toLowerCase().includes(q) ||
        item.supplierName.toLowerCase().includes(q);

      let matchesHealth = true;
      if (healthFilter === 'critical') matchesHealth = item.currentStock <= item.minStockLevel;
      else if (healthFilter === 'low') matchesHealth = item.currentStock <= item.reorderLevel;
      else if (healthFilter === 'expired') matchesHealth = item.expiryStatus === 'Expired';
      else if (healthFilter === 'expiringSoon') matchesHealth = item.expiryStatus === 'Expiring Soon';

      return matchesCat && matchesBranch && matchesSearch && matchesHealth;
    });
  }, [items, categoryFilter, branchFilter, searchTerm, healthFilter]);

  return (
    <div className="space-y-3">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2">
          <span className={chip}><Package className="h-3.5 w-3.5" /></span>
          <div>
            <h1 className="text-sm font-bold text-slate-900">Dental Inventory, Supplies & Batch Lot Management</h1>
            <p className="text-[11px] text-slate-500">Batch and lot traceability, expiry, clinical use, and purchasing.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowUsageModal(true)} className={bar}><Stethoscope className="h-3.5 w-3.5" />Record Clinical Usage</button>
          <button type="button" onClick={() => { setTransferInitialItem(null); setShowTransferModal(true); }} className={idle}><ArrowLeftRight className="h-3.5 w-3.5" />Transfer Stock</button>
          <button type="button" onClick={() => setShowOrdersModal(true)} className={idle}><ShoppingCart className="h-3.5 w-3.5" />Purchase Orders</button>
          <button type="button" onClick={() => { setEditingItem(null); setShowCreateModal(true); }} className={bar}><Plus className="h-3.5 w-3.5" />Add Product</button>
        </div>
      </div>

      {/* 2. Top KPI Cards & Alerts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Valuation */}
        <div className="rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Stock Valuation</span>
            <span className="p-1.5 rounded-lg bg-teal-50 text-teal-700">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-slate-900 mt-2">
            LKR {kpis.totalCost.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">
            Retail value: LKR {kpis.totalRetail.toLocaleString()}
          </div>
        </div>

        {/* Product Catalog Size */}
        <div className="rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Active Products</span>
            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-slate-900 mt-2">
            {kpis.totalItems}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">
            Across 13 clinical categories
          </div>
        </div>

        {/* Reorder Alerts */}
        <div className="rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Reorder Alerts</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-amber-700 mt-2">
            {kpis.lowCount}
          </div>
          <div className="text-[10px] text-amber-600 mt-1 font-medium">
            Below reorder threshold
          </div>
        </div>

        {/* Critical Low */}
        <div className="rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Critical Low</span>
            <span className="p-1.5 rounded-lg bg-rose-50 text-rose-700">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono text-rose-700 mt-2">
            {kpis.criticalCount}
          </div>
          <div className="text-[10px] text-rose-600 mt-1 font-medium">
            Immediate PO replenishment required
          </div>
        </div>

        {/* Expiry Alerts */}
        <div className="rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Expiry Status</span>
            <span className="p-1.5 rounded-lg bg-rose-50 text-rose-700">
              <ShieldAlert className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black font-mono mt-2">
            {kpis.expiredCount > 0 ? (
              <span className="text-rose-700">{kpis.expiredCount} Expired</span>
            ) : (
              <span className="text-emerald-700">0 Expired</span>
            )}
          </div>
          <div className="text-[10px] text-amber-600 mt-1 font-medium">
            {kpis.expiringSoonCount} expiring within 60 days
          </div>
        </div>
      </div>

      {/* 3. Main Workspace Navigation Tabs */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#c7ead8] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] p-1.5 shadow-[inset_0_1px_0_#fff,0_6px_14px_rgba(5,40,28,0.08)]">
            <button
              onClick={() => setActiveTab('catalog')}
              className={activeTab === 'catalog' ? tabOn : tabOff}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Product Catalog ({items.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('ledger')}
              className={activeTab === 'ledger' ? tabOn : tabOff}
            >
              <History className="w-3.5 h-3.5" />
              <span>Traceable Stock Ledger ({movements.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('recipes')}
              className={activeTab === 'recipes' ? tabOn : tabOff}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Procedure Recipes ({configs.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={activeTab === 'orders' ? tabOn : tabOff}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Purchase Orders & GRN ({purchaseOrders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('valuation')}
              className={activeTab === 'valuation' ? tabOn : tabOff}
            >
              <PieChart className="w-3.5 h-3.5" />
              <span>Valuation & Category Reports</span>
            </button>
          </div>

          {/* Quick Filters for Catalog */}
          {activeTab === 'catalog' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[240px] flex-1">
                <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search item, SKU, lot, barcode..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className={`${field} w-full pl-8`}
                />
              </div>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className={`${field} max-w-[180px]`}
              >
                <option value="all">All 13 Categories</option>
                {DENTAL_INVENTORY_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {/* Stock Health Filter */}
              <select
                value={healthFilter}
                onChange={e => setHealthFilter(e.target.value)}
                className={field}
              >
                <option value="all">All Stock Health</option>
                <option value="low">Low Stock (Reorder)</option>
                <option value="critical">Critical Low (&lt;Min)</option>
                <option value="expired">Expired Lots</option>
                <option value="expiringSoon">Expiring Soon (&lt;60d)</option>
              </select>

              {/* Branch Filter */}
              {branches.length > 0 && (
                <select
                  value={branchFilter}
                  onChange={e => setBranchFilter(e.target.value)}
                  className={field}
                >
                  <option value="all">All Branches</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

        {activeTab === 'catalog' && (
          <div className={sheet} onScroll={() => setCellTip(null)}>
            <table className="w-full text-left">
              <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>
                  {['Product', 'SKU / Barcode', 'Batch / Lot', 'Expiry', 'Stock', 'Health', 'Cost (LKR)', 'Retail (LKR)', 'Location', 'Actions'].map(header => (
                    <th key={header} className="px-3 py-2">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-16 text-slate-400">
                      No matching dental inventory products found.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => {
                    const isCritical = item.currentStock <= item.minStockLevel;
                    const isLow = item.currentStock <= item.reorderLevel;

                    const money = (value?: number) => `LKR ${Number(value || 0).toLocaleString()}`;
                    return (
                      <tr key={item.id} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                        <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Product', 'a', [
                          { label: 'Category', value: item.category, wide: true },
                          { label: 'Manufacturer', value: item.manufacturer || '—', wide: true },
                          { label: 'Supplier', value: item.supplierName || '—', wide: true },
                          { label: 'Active', value: item.isActive === false ? 'No' : 'Yes' },
                          { label: 'Notes', value: item.notes || '—', wide: true },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit text-[13px] font-semibold text-slate-800">{item.name}</p>
                          <p className="text-[11px] text-[#05825D]">{item.category}</p>
                        </td>
                        <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Codes', 'b', [
                          { label: 'SKU', value: item.sku, wide: true },
                          { label: 'Barcode', value: item.barcode || '—', wide: true },
                          { label: 'Batch', value: item.batchNumber || '—', wide: true },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit font-mono text-[13px] font-semibold text-slate-800">{item.sku}</p>
                          {item.barcode && <p className="flex items-center gap-1 text-[11px] text-slate-400"><Barcode className="h-3 w-3" />{item.barcode}</p>}
                        </td>
                        <td className="px-3 py-2 font-mono text-[13px] text-slate-700" onMouseEnter={event => showTip(event.currentTarget, 'Lot', 'c', [
                          { label: 'Batch', value: item.batchNumber || '—', wide: true },
                          { label: 'Expiry', value: item.expiryDate || '—' },
                          { label: 'Status', value: item.expiryStatus || '—' },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit">{item.batchNumber}</p>
                        </td>
                        <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Expiry', 'c', [
                          { label: 'Expiry', value: item.expiryDate || '—', wide: true },
                          { label: 'Status', value: item.expiryStatus || '—' },
                          { label: 'Batch', value: item.batchNumber || '—' },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className={`flex w-fit items-center gap-1 font-mono text-[13px] ${item.expiryStatus === 'Expired' ? 'font-bold text-rose-600' : item.expiryStatus === 'Expiring Soon' ? 'font-bold text-amber-600' : 'text-slate-700'}`}>
                            <Calendar className="h-3 w-3 text-slate-400" />{item.expiryDate}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => showTip(event.currentTarget, 'Stock', 'd', [
                          { label: 'On hand', value: `${item.currentStock} ${item.unit}` },
                          { label: 'Status', value: item.stockStatus || (isCritical ? 'Critical Low' : isLow ? 'Low Stock' : 'In Stock') },
                          { label: 'Minimum', value: String(item.minStockLevel) },
                          { label: 'Reorder', value: String(item.reorderLevel) },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit">{item.currentStock} {item.unit}</p>
                        </td>
                        <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Health', 'd', [
                          { label: 'On hand', value: String(item.currentStock) },
                          { label: 'Minimum', value: String(item.minStockLevel) },
                          { label: 'Reorder', value: String(item.reorderLevel) },
                          { label: 'Expiry', value: item.expiryStatus || '—' },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          {isCritical ? (
                            <span className="rounded-none bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">Critical (≤{item.minStockLevel})</span>
                          ) : isLow ? (
                            <span className="rounded-none bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Reorder (≤{item.reorderLevel})</span>
                          ) : (
                            <span className="rounded-none bg-[#edf7f2] px-2 py-0.5 text-[10px] font-bold text-[#053824]">Adequate</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => showTip(event.currentTarget, 'Value', 'b', [
                          { label: 'Unit cost', value: money(item.costPrice) },
                          { label: 'Retail', value: item.sellingPrice > 0 ? money(item.sellingPrice) : '—' },
                          { label: 'Stock cost', value: money(item.currentStock * item.costPrice) },
                          { label: 'Stock retail', value: money(item.currentStock * (item.sellingPrice || 0)) },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit">{item.costPrice?.toLocaleString() || 0}</p>
                        </td>
                        <td className="px-3 py-2 text-[13px] font-medium text-[#05825D]" onMouseEnter={event => showTip(event.currentTarget, 'Retail', 'b', [
                          { label: 'Retail', value: item.sellingPrice > 0 ? money(item.sellingPrice) : '—' },
                          { label: 'Cost', value: money(item.costPrice) },
                          { label: 'Margin', value: item.sellingPrice > 0 ? money(item.sellingPrice - item.costPrice) : '—' },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit">{item.sellingPrice > 0 ? item.sellingPrice.toLocaleString() : '—'}</p>
                        </td>
                        <td className="px-3 py-2 text-[13px] text-slate-700" onMouseEnter={event => showTip(event.currentTarget, 'Place', 'a', [
                          { label: 'Storage', value: item.storageLocation || '—', wide: true },
                          { label: 'Warehouse', value: item.warehouseLocation || '—', wide: true },
                          { label: 'Branch', value: item.branchName || '—', wide: true },
                        ])} onMouseLeave={() => setCellTip(null)}>
                          <p className="w-fit">{item.storageLocation || '—'}</p>
                          <p className="text-[11px] text-slate-400">{item.branchName || '—'}</p>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => setAdjustItem(item)} className={idle}>Adjust</button>
                            <button type="button" onClick={() => { setTransferInitialItem(item); setShowTransferModal(true); }} className={idle}>Transfer</button>
                            <button type="button" onClick={() => { setEditingItem(item); setShowCreateModal(true); }} className={bar}>Edit</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: TRACEABLE STOCK LEDGER */}
        {activeTab === 'ledger' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Material ledger ({movements.length})</span>
              <button type="button" onClick={() => setShowLedgerModal(true)} className={bar}>Open full ledger</button>
            </div>
            <div className={sheet} onScroll={() => setCellTip(null)}>
              <table className="w-full text-left">
                <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  <tr>{['Date', 'Product', 'Movement', 'Batch', 'Delta', 'Balance', 'Reference', 'Operator'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
                </thead>
                <tbody>
                  {movements.slice(0, 50).map(m => (
                    <tr key={m.id} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                      <td className="px-3 py-2 font-mono text-[13px] text-slate-700" onMouseEnter={event => showTip(event.currentTarget, 'Movement', 'a', [
                        { label: 'Date', value: m.date },
                        { label: 'Type', value: m.movementType },
                        { label: 'Reason', value: m.reason || '—', wide: true },
                        { label: 'Operator', value: m.operatorName || 'Staff' },
                      ])} onMouseLeave={() => setCellTip(null)}><p className="w-fit">{m.date}</p></td>
                      <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Product', 'b', [
                        { label: 'Name', value: m.itemName, wide: true },
                        { label: 'SKU', value: m.sku, wide: true },
                        { label: 'Batch', value: m.batchNumber || '—' },
                      ])} onMouseLeave={() => setCellTip(null)}>
                        <p className="w-fit text-[13px] font-semibold text-slate-800">{m.itemName}</p>
                        <p className="font-mono text-[11px] text-slate-400">{m.sku}</p>
                      </td>
                      <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Type', 'c', [
                        { label: 'Type', value: m.movementType, wide: true },
                        { label: 'Delta', value: String(m.quantityDelta) },
                        { label: 'Balance', value: String(m.balanceAfter) },
                        { label: 'Reason', value: m.reason || '—', wide: true },
                      ])} onMouseLeave={() => setCellTip(null)}>
                        <span className="rounded-none bg-[#edf7f2] px-2 py-0.5 text-[10px] font-bold text-[#053824]">{m.movementType}</span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[13px] text-slate-600">{m.batchNumber || '—'}</td>
                      <td className={`px-3 py-2 text-[13px] font-bold ${m.quantityDelta > 0 ? 'text-[#05825D]' : 'text-rose-600'}`}>{m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}</td>
                      <td className="px-3 py-2 text-[13px] font-bold text-slate-900">{m.balanceAfter}</td>
                      <td className="px-3 py-2" onMouseEnter={event => showTip(event.currentTarget, 'Reference', 'd', [
                        { label: 'Reference', value: m.referenceNumber || '—', wide: true },
                        { label: 'Patient', value: m.patientName || '—', wide: true },
                        { label: 'Visit', value: m.relatedEncounterId || '—' },
                      ])} onMouseLeave={() => setCellTip(null)}>
                        <p className="w-fit font-mono text-[13px] text-slate-800">{m.referenceNumber || '—'}</p>
                        {m.patientName && <p className="text-[11px] font-semibold text-[#05825D]">{m.patientName}</p>}
                      </td>
                      <td className="px-3 py-2 text-[13px] text-slate-500">{m.operatorName || 'Staff'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PROCEDURE RECIPES */}
        {activeTab === 'recipes' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Procedure material recipes</h3>
                <p className="text-[11px] text-slate-500">Materials loaded when a clinical procedure is recorded.</p>
              </div>
              <button type="button" onClick={() => setShowRecipesModal(true)} className={bar}><Settings className="h-3.5 w-3.5" />Configure recipes</button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {configs.map(cfg => (
                <div key={cfg.id} className={`${card} space-y-2`} onMouseEnter={event => showTip(event.currentTarget, 'Recipe', 'a', [
                  { label: 'Code', value: cfg.procedureCode },
                  { label: 'Active', value: cfg.isActive ? 'Yes' : 'No' },
                  { label: 'Procedure', value: cfg.procedureName, wide: true },
                  { label: 'Materials', value: String(cfg.materials.length) },
                ])} onMouseLeave={() => setCellTip(null)}>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#053824]">{cfg.procedureCode}</span>
                      <h4 className="text-xs font-bold text-slate-900">{cfg.procedureName}</h4>
                    </div>
                    <span className="rounded-none bg-[#edf7f2] px-2 py-0.5 text-[10px] font-bold text-[#053824]">{cfg.materials.length} materials</span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {cfg.materials.map((mat, idx) => (
                      <div key={idx} className="flex justify-between items-center text-slate-700">
                        <span>{mat.itemName}</span>
                        <span className="font-mono font-semibold">
                          {mat.defaultQuantity} {mat.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PURCHASE ORDERS & GRN */}
        {activeTab === 'orders' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Purchase orders and goods received</h3>
                <p className="text-[11px] text-slate-500">Supplier orders and the stock received against them.</p>
              </div>
              <button type="button" onClick={() => setShowOrdersModal(true)} className={bar}><Plus className="h-3.5 w-3.5" />Manage purchase orders</button>
            </div>
            <div className={sheet} onScroll={() => setCellTip(null)}>
              <table className="w-full text-left">
                <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  <tr>{['PO number', 'Supplier', 'Order date', 'Expected', 'Total cost', 'Status', 'Actions'].map(header => <th key={header} className="px-3 py-2">{header}</th>)}</tr>
                </thead>
                <tbody>
                  {purchaseOrders.length === 0 ? (
                    <tr><td colSpan={7} className="px-3 py-6 text-center text-xs text-slate-500">No purchase orders recorded yet.</td></tr>
                  ) : purchaseOrders.map(po => (
                    <tr key={po.id} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                      <td className="px-3 py-2 font-mono text-[13px] font-bold text-slate-900" onMouseEnter={event => showTip(event.currentTarget, 'Order', 'a', [
                        { label: 'Number', value: po.poNumber },
                        { label: 'Lines', value: String(po.items?.length || 0) },
                        { label: 'Notes', value: po.notes || '—', wide: true },
                      ])} onMouseLeave={() => setCellTip(null)}><p className="w-fit">{po.poNumber}</p></td>
                      <td className="px-3 py-2 text-[13px] font-semibold text-slate-800" onMouseEnter={event => showTip(event.currentTarget, 'Supplier', 'b', [
                        { label: 'Name', value: po.supplierName, wide: true },
                        { label: 'Contact', value: po.supplierContact || '—', wide: true },
                        { label: 'Branch', value: po.branchId || '—' },
                      ])} onMouseLeave={() => setCellTip(null)}><p className="w-fit">{po.supplierName}</p></td>
                      <td className="px-3 py-2 font-mono text-[13px] text-slate-600">{po.orderDate}</td>
                      <td className="px-3 py-2 font-mono text-[13px] text-slate-600" onMouseEnter={event => showTip(event.currentTarget, 'Dates', 'c', [
                        { label: 'Ordered', value: po.orderDate },
                        { label: 'Expected', value: po.expectedDate || 'ASAP' },
                      ])} onMouseLeave={() => setCellTip(null)}><p className="w-fit">{po.expectedDate || 'ASAP'}</p></td>
                      <td className="px-3 py-2 text-[13px] font-bold text-slate-900" onMouseEnter={event => showTip(event.currentTarget, 'Cost', 'd', [
                        { label: 'Total', value: `LKR ${Number(po.totalCost || 0).toLocaleString()}`, wide: true },
                        { label: 'Lines', value: String(po.items?.length || 0) },
                        { label: 'Received lines', value: String(po.items?.filter(line => line.quantityReceived > 0).length || 0) },
                      ])} onMouseLeave={() => setCellTip(null)}><p className="w-fit">LKR {po.totalCost?.toLocaleString() || 0}</p></td>
                      <td className="px-3 py-2">
                        <span className={`rounded-none px-2 py-0.5 text-[10px] font-bold ${po.status === 'Received' ? 'bg-[#edf7f2] text-[#053824]' : po.status === 'PartiallyReceived' ? 'bg-amber-100 text-amber-800' : 'bg-white text-[#05825D] ring-1 ring-[#8fd4ae]'}`}>{po.status}</span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button type="button" onClick={() => setShowOrdersModal(true)} className={bar}>View & intake</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: VALUATION & CATEGORY REPORTS */}
        {activeTab === 'valuation' && valuationSummary && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className={card}>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Inventory Assets</span>
                <div className="text-2xl font-black font-mono text-slate-900 mt-1">
                  LKR {valuationSummary.totalValuationCost.toLocaleString()}
                </div>
                <span className="text-[11px] text-slate-500">Based on FIFO purchase cost</span>
              </div>

              <div className={card}>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Retail Value</span>
                <div className="text-2xl font-black font-mono text-emerald-700 mt-1">
                  LKR {valuationSummary.totalRetailValue.toLocaleString()}
                </div>
                <span className="text-[11px] text-emerald-600">Patient retail sales potential</span>
              </div>

              <div className={card}>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Stock Health Index</span>
                <div className="text-2xl font-black font-mono text-teal-800 mt-1">
                  {items.length - (valuationSummary.lowStockCount + valuationSummary.criticalStockCount)} / {items.length}
                </div>
                <span className="text-[11px] text-slate-500">Products with optimal safety levels</span>
              </div>
            </div>

            {/* Category Breakdown Table */}
            <div>
              <h3 className="font-bold text-sm text-slate-900 mb-3">Valuation Breakdown by Dental Category</h3>
              <div className={sheet}>
                <table className="w-full text-left text-xs">
                  <thead className="bg-white text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4">Inventory Category</th>
                      <th className="py-2.5 px-4 text-center">Product Lines</th>
                      <th className="py-2.5 px-4 text-center">Total Quantity Units</th>
                      <th className="py-2.5 px-4 text-right">Total Valuation (LKR)</th>
                      <th className="py-2.5 px-4 text-right">% of Inventory Capital</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {valuationSummary.categoryValuations.map((cat, idx) => {
                      const pct = valuationSummary.totalValuationCost > 0
                        ? ((cat.ValuationCost || cat.valuationCost) / valuationSummary.totalValuationCost) * 100
                        : 0;

                      return (
                        <tr key={idx} className="border-t border-slate-100 hover:bg-[#edf7f2]">
                          <td className="py-3 px-4 font-bold text-slate-900">{cat.Category || cat.category}</td>
                          <td className="py-3 px-4 text-center font-mono">{cat.ItemsCount || cat.itemsCount}</td>
                          <td className="py-3 px-4 text-center font-mono">{cat.TotalUnits || cat.totalUnits}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {(cat.ValuationCost || cat.valuationCost || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-teal-800">
                            {pct.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {cellTip && <StockCellTip tip={cellTip} />}

      {/* MODAL 1: Create / Edit Product */}
      {showCreateModal && (
        <CreateProductModal
          initialItem={editingItem}
          branches={branches}
          activeBranchId={activeBranchId}
          onSaved={handleRefreshAll}
          onClose={() => {
            setShowCreateModal(false);
            setEditingItem(null);
          }}
        />
      )}

      {/* MODAL 2: Stock Adjustment */}
      {adjustItem && (
        <StockAdjustmentModal
          item={adjustItem}
          onAdjusted={handleRefreshAll}
          onClose={() => setAdjustItem(null)}
        />
      )}

      {/* MODAL 3: Inter-Branch Stock Transfer */}
      {showTransferModal && (
        <StockTransferModal
          inventory={items}
          branches={branches}
          activeBranchId={activeBranchId}
          initialItem={transferInitialItem}
          onTransferCompleted={handleRefreshAll}
          onClose={() => {
            setShowTransferModal(false);
            setTransferInitialItem(null);
          }}
        />
      )}

      {/* MODAL 4: Traceable Stock Movements Ledger */}
      {showLedgerModal && (
        <StockMovementsLedgerModal
          movements={movements}
          onClose={() => setShowLedgerModal(false)}
        />
      )}

      {/* MODAL 5: Procedure Material Recipes */}
      {showRecipesModal && (
        <ProcedureMaterialConfigModal
          configs={configs}
          inventory={items}
          onConfigSaved={handleRefreshAll}
          onClose={() => setShowRecipesModal(false)}
        />
      )}

      {/* MODAL 6: Record Actual Clinical Usage */}
      {showUsageModal && (
        <RecordClinicalUsageModal
          inventory={items}
          configs={configs}
          encounters={encounters}
          patients={patients}
          onUsageRecorded={handleRefreshAll}
          onClose={() => setShowUsageModal(false)}
        />
      )}

      {/* MODAL 7: Purchase Orders & GRN */}
      {showOrdersModal && (
        <PurchaseOrdersViewModal
          purchaseOrders={purchaseOrders}
          inventory={items}
          branches={branches}
          activeBranchId={activeBranchId}
          onRefreshOrders={handleRefreshAll}
          onClose={() => setShowOrdersModal(false)}
        />
      )}
    </div>
  );
};
