import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  Trash2,
  DollarSign,
  Receipt,
  X,
  AlertCircle,
  CheckCircle2,
  Lock,
  Tag,
  Percent,
  Sparkles,
} from 'lucide-react';
import { Invoice, InvoiceItem, Patient, Branch, ClinicalEncounter } from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const CLINICAL_PROCEDURE_PRESETS = [
  { code: 'D0150', name: 'Comprehensive Oral Evaluation', unitPrice: 5500, category: 'Diagnostic' },
  { code: 'D0220', name: 'Intraoral Periapical Radiograph (Single Film)', unitPrice: 1800, category: 'Diagnostic' },
  { code: 'D0330', name: 'Panoramic Dental Radiograph (OPG)', unitPrice: 6500, category: 'Diagnostic' },
  { code: 'D1110', name: 'Adult Prophylaxis / Ultrasonic Scaling', unitPrice: 8500, category: 'Preventive' },
  { code: 'D1206', name: 'Topical Fluoride Varnish Application', unitPrice: 3200, category: 'Preventive' },
  { code: 'D2391', name: 'Resin Composite — One Surface Posterior', unitPrice: 9500, category: 'Restorative' },
  { code: 'D2392', name: 'Resin Composite — Two Surfaces Posterior', unitPrice: 12500, category: 'Restorative' },
  { code: 'D3330', name: 'Molar Endodontic Therapy (Root Canal)', unitPrice: 32000, category: 'Endodontics' },
  { code: 'D2740', name: 'Crown — Porcelain / Ceramic (Zirconia)', unitPrice: 42000, category: 'Prosthodontics' },
  { code: 'D7140', name: 'Extraction — Erupted Tooth or Exposed Root', unitPrice: 7500, category: 'Oral Surgery' },
  { code: 'D6010', name: 'Surgical Placement of Implant Body (Titanium)', unitPrice: 145000, category: 'Implantology' },
];

const TAX_RULES = [
  { name: 'Exempt - Medical & Dental Care Services', rate: 0 },
  { name: 'Standard Value Added Tax (VAT)', rate: 8 },
  { name: 'Cosmetic Dentistry & Aesthetic Tax', rate: 15 },
];

interface CreateInvoiceModalProps {
  patients: Patient[];
  branches: Branch[];
  activeBranchId: string;
  initialPatientId?: string;
  encounters?: ClinicalEncounter[];
  onInvoiceCreated: (invoice: Invoice) => void;
  onClose: () => void;
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  patients,
  branches,
  activeBranchId,
  initialPatientId,
  encounters = [],
  onInvoiceCreated,
  onClose,
}) => {
  const [patientId, setPatientId] = useState<string>(initialPatientId || patients[0]?.id || '');
  const [branchId, setBranchId] = useState<string>(activeBranchId || branches[0]?.id || '');
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [relatedEncounterId, setRelatedEncounterId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Procedure line items
  const [items, setItems] = useState<Array<Omit<InvoiceItem, 'id'> & { id?: string }>>([
    {
      procedureCode: 'D0150',
      description: 'Comprehensive Oral Evaluation',
      toothNumber: undefined,
      surfaces: undefined,
      quantity: 1,
      unitPrice: 5500,
      discount: 0,
      totalPrice: 5500,
    },
  ]);

  // Discount settings
  const [discountType, setDiscountType] = useState<'None' | 'Percentage' | 'FixedAmount'>('None');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState<string>('Senior Citizen Privileged Courtesy');
  const [discountAuthorizedBy, setDiscountAuthorizedBy] = useState<string>('Dr. Jane Doe (Practice Principal)');

  // Tax rule
  const [selectedTaxRule, setSelectedTaxRule] = useState(TAX_RULES[0]);

  // Lock & Finalize toggle
  const [finalizeNow, setFinalizeNow] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filter encounters for this patient
  const patientEncounters = encounters.filter(e => e.patientId === patientId);

  // Calculate Subtotal
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  }, [items]);

  // Calculate Discount
  const totalDiscount = useMemo(() => {
    if (discountType === 'Percentage') {
      return (subtotal * discountValue) / 100;
    } else if (discountType === 'FixedAmount') {
      return Math.min(subtotal, discountValue);
    }
    return 0;
  }, [subtotal, discountType, discountValue]);

  // Calculate Tax
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  const taxAmount = (taxableAmount * selectedTaxRule.rate) / 100;

  // Grand Total
  const grandTotal = taxableAmount + taxAmount;

  const handleAddItem = (preset?: typeof CLINICAL_PROCEDURE_PRESETS[0]) => {
    if (preset) {
      setItems([
        ...items,
        {
          procedureCode: preset.code,
          description: preset.name,
          quantity: 1,
          unitPrice: preset.unitPrice,
          discount: 0,
          totalPrice: preset.unitPrice,
        },
      ]);
    } else {
      setItems([
        ...items,
        {
          procedureCode: 'D9999',
          description: 'Dental Clinical Procedure',
          quantity: 1,
          unitPrice: 5000,
          discount: 0,
          totalPrice: 5000,
        },
      ]);
    }
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const updated = [...items];
    const item = { ...updated[index], [field]: val };

    const qty = Number(item.quantity) || 1;
    const price = Number(item.unitPrice) || 0;
    const disc = Number(item.discount) || 0;
    item.totalPrice = Math.max(0, (qty * price) - disc);

    updated[index] = item;
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const patient = patients.find(p => p.id === patientId);
    if (!patient) {
      setError('Please select a valid patient.');
      return;
    }

    if (items.length === 0) {
      setError('An invoice must contain at least one billable procedure line item.');
      return;
    }

    try {
      setLoading(true);
      const branch = branches.find(b => b.id === branchId);

      const payload: Partial<Invoice> = {
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        patientNumber: patient.patientNumber,
        branchId,
        branchName: branch?.name || 'Main Dental Clinic',
        date: new Date().toISOString().split('T')[0],
        dueDate,
        relatedEncounterId: relatedEncounterId || undefined,
        status: finalizeNow ? 'Finalized' : 'Draft',
        isLocked: finalizeNow,
        items: items.map((it, idx) => ({
          id: `item-${Date.now()}-${idx}`,
          procedureCode: it.procedureCode,
          description: it.description,
          toothNumber: it.toothNumber,
          surfaces: it.surfaces,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount,
          totalPrice: it.totalPrice,
        })),
        subtotal,
        discount: totalDiscount,
        discountType: discountType !== 'None' ? discountType : undefined,
        discountReason: discountType !== 'None' ? discountReason : undefined,
        discountAuthorizedBy: discountType !== 'None' ? discountAuthorizedBy : undefined,
        tax: taxAmount,
        taxRatePercent: selectedTaxRule.rate,
        taxRuleName: selectedTaxRule.name,
        total: grandTotal,
        amountPaid: 0,
        balanceDue: grandTotal,
        notes,
      };

      const created = await api.createInvoice(payload);
      onInvoiceCreated(created);
      onClose();
    } catch (err: unknown) {
      console.error('Invoice creation error:', err);
      setError(getErrorMessage(err) || 'Failed to create dental invoice.');
    } finally {
      setLoading(false);
    }
  };

  const selectedPatient = patients.find(p => p.id === patientId);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
        <div className="w-screen max-w-4xl bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
          {/* Header */}
          <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm text-white">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-200" />
              <div>
                <h2 className="text-base font-bold">Generate Treatment Invoice</h2>
                <p className="text-xs text-emerald-100">
                  Itemize dental procedures, configure taxes & apply authorized discounts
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

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Patient & Branch Metadata Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Patient *</label>
                <select
                  value={patientId}
                  onChange={e => setPatientId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-medium"
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.patientNumber})
                    </option>
                  ))}
                </select>
                {selectedPatient && (
                  <div className="mt-1 text-[11px] text-slate-500">
                    Current balance due: <strong className="text-rose-600">LKR {selectedPatient.balanceDue?.toLocaleString() || 0}</strong>
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Branch Facility *</label>
                <select
                  value={branchId}
                  onChange={e => setBranchId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Due Date *</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              {patientEncounters.length > 0 && (
                <div className="md:col-span-3 pt-2 border-t border-slate-200">
                  <label className="font-semibold text-slate-700 block mb-1">Link Clinical Encounter</label>
                  <select
                    value={relatedEncounterId}
                    onChange={e => setRelatedEncounterId(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">None (Standalone Billable Service)</option>
                    {patientEncounters.map(enc => (
                      <option key={enc.id} value={enc.id}>
                        {enc.encounterNumber} — {enc.visitType} on {enc.visitDate?.split('T')[0]} ({enc.dentistName})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Procedure Presets Quick Picker */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>Quick-Add Common Dental Procedures:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CLINICAL_PROCEDURE_PRESETS.map((proc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAddItem(proc)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-800 hover:border-teal-300 border border-slate-200 rounded-md text-[11px] font-medium transition-colors"
                  >
                    + {proc.code} {proc.name.split('—')[0].trim()} (LKR {proc.unitPrice.toLocaleString()})
                  </button>
                ))}
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-sm">Billable Items ({items.length})</span>
                <button
                  type="button"
                  onClick={() => handleAddItem()}
                  className="px-3 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-semibold flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Item</span>
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Tooth / Surfaces</th>
                      <th className="py-2.5 px-3">Code & Description</th>
                      <th className="py-2.5 px-2 text-center w-16">Qty</th>
                      <th className="py-2.5 px-2 text-right w-24">Unit Price</th>
                      <th className="py-2.5 px-2 text-right w-20">Line Disc</th>
                      <th className="py-2.5 px-3 text-right w-28">Total (LKR)</th>
                      <th className="py-2.5 px-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        {/* Tooth & Surfaces */}
                        <td className="py-2 px-3 align-top">
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              placeholder="Tooth #"
                              min={11}
                              max={85}
                              value={item.toothNumber || ''}
                              onChange={e => handleItemChange(idx, 'toothNumber', e.target.value ? Number(e.target.value) : undefined)}
                              className="w-16 p-1.5 border border-slate-300 rounded font-mono text-center text-xs"
                            />
                            <input
                              type="text"
                              placeholder="MODBL"
                              value={item.surfaces || ''}
                              onChange={e => handleItemChange(idx, 'surfaces', e.target.value.toUpperCase())}
                              className="w-16 p-1.5 border border-slate-300 rounded font-mono uppercase text-center text-xs"
                            />
                          </div>
                        </td>

                        {/* Code & Description */}
                        <td className="py-2 px-3 align-top">
                          <div className="space-y-1">
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                placeholder="Code (e.g. D0150)"
                                value={item.procedureCode || ''}
                                onChange={e => handleItemChange(idx, 'procedureCode', e.target.value)}
                                className="w-24 p-1.5 border border-slate-300 rounded font-mono text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Procedure Description *"
                                required
                                value={item.description}
                                onChange={e => handleItemChange(idx, 'description', e.target.value)}
                                className="flex-1 p-1.5 border border-slate-300 rounded text-xs"
                              />
                            </div>
                          </div>
                        </td>

                        {/* Qty */}
                        <td className="py-2 px-2 align-top text-center">
                          <input
                            type="number"
                            min={1}
                            required
                            value={item.quantity}
                            onChange={e => handleItemChange(idx, 'quantity', Number(e.target.value))}
                            className="w-14 p-1.5 border border-slate-300 rounded text-center font-mono font-bold text-xs"
                          />
                        </td>

                        {/* Unit Price */}
                        <td className="py-2 px-2 align-top text-right">
                          <input
                            type="number"
                            min={0}
                            required
                            value={item.unitPrice}
                            onChange={e => handleItemChange(idx, 'unitPrice', Number(e.target.value))}
                            className="w-24 p-1.5 border border-slate-300 rounded text-right font-mono font-bold text-xs"
                          />
                        </td>

                        {/* Line Disc */}
                        <td className="py-2 px-2 align-top text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.discount || 0}
                            onChange={e => handleItemChange(idx, 'discount', Number(e.target.value))}
                            className="w-20 p-1.5 border border-slate-300 rounded text-right font-mono text-rose-600 text-xs"
                          />
                        </td>

                        {/* Total */}
                        <td className="py-2 px-3 align-top text-right font-mono font-bold text-slate-900 pt-3">
                          {(item.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>

                        {/* Remove */}
                        <td className="py-2 px-2 align-top text-center pt-2.5">
                          {items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Adjustments Grid: Discounts & Tax Rules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Authorized Discounts */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-teal-600" />
                    <span>Authorized Discount Rule</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Requires Clinician Approval</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Type</label>
                    <select
                      value={discountType}
                      onChange={e => setDiscountType(e.target.value as any)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="None">No Discount (0)</option>
                      <option value="Percentage">Percentage (%)</option>
                      <option value="FixedAmount">Fixed Amount (LKR)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                      {discountType === 'Percentage' ? 'Rate (%)' : 'Amount (LKR)'}
                    </label>
                    <input
                      type="number"
                      disabled={discountType === 'None'}
                      min={0}
                      max={discountType === 'Percentage' ? 100 : subtotal}
                      value={discountValue}
                      onChange={e => setDiscountValue(Number(e.target.value))}
                      className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold"
                    />
                  </div>
                </div>

                {discountType !== 'None' && (
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <div>
                      <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Discount Reason *</label>
                      <select
                        value={discountReason}
                        onChange={e => setDiscountReason(e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded bg-white text-xs"
                      >
                        <option value="Senior Citizen Privileged Courtesy">Senior Citizen Privileged Courtesy (10%)</option>
                        <option value="Staff & Dependent Courtesy Benefit">Staff & Dependent Courtesy Benefit (20%)</option>
                        <option value="Dental Health Month Promotional Campaign">Dental Health Month Promotional Campaign</option>
                        <option value="Financial Hardship / Compassionate Allowance">Financial Hardship / Compassionate Allowance</option>
                        <option value="Practice Principal Discretionary Waiver">Practice Principal Discretionary Waiver</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Authorized By *</label>
                      <input
                        type="text"
                        required
                        value={discountAuthorizedBy}
                        onChange={e => setDiscountAuthorizedBy(e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Tax Configuration */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-teal-600" />
                  <span>Configurable Tax Assessment</span>
                </span>

                <div className="space-y-2">
                  {TAX_RULES.map((rule, idx) => (
                    <label
                      key={idx}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        selectedTaxRule.name === rule.name
                          ? 'bg-teal-50/70 border-teal-500 text-teal-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="taxRule"
                          checked={selectedTaxRule.name === rule.name}
                          onChange={() => setSelectedTaxRule(rule)}
                          className="text-teal-700"
                        />
                        <span>{rule.name}</span>
                      </div>
                      <span className="font-mono font-bold">{rule.rate}%</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Clinical / Billing Remarks</label>
              <textarea
                rows={2}
                placeholder="Payment terms, insurance co-pay instructions, warranty details..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            {/* Summary Strip */}
            <div className="p-4 bg-teal-900 text-white rounded-xl flex flex-wrap items-center justify-between gap-4 font-mono">
              <div className="flex gap-6 text-xs">
                <div>
                  <span className="text-teal-300 block text-[10px] uppercase">Gross Subtotal</span>
                  <span className="font-bold">LKR {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                {totalDiscount > 0 && (
                  <div>
                    <span className="text-amber-300 block text-[10px] uppercase">Discount Applied</span>
                    <span className="font-bold text-amber-200">-LKR {totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div>
                    <span className="text-teal-300 block text-[10px] uppercase">Tax ({selectedTaxRule.rate}%)</span>
                    <span className="font-bold">+LKR {taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
              </div>

              <div className="text-right">
                <span className="text-emerald-300 block text-[10px] uppercase font-bold">Total Billable Amount</span>
                <span className="text-2xl font-black text-white">
                  LKR {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Finalize & Lock Checkbox */}
            <div className="p-3 bg-slate-100 rounded-lg flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={finalizeNow}
                  onChange={e => setFinalizeNow(e.target.checked)}
                  className="rounded text-teal-700"
                />
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Finalize & Lock Invoice Immediately (Prevents direct tampering)</span>
                </span>
              </label>
              <span className="text-[10px] text-slate-500">
                {finalizeNow ? 'Status: Finalized' : 'Status: Draft'}
              </span>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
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
                className="px-6 py-2 drawer-btn-gradient text-white font-semibold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {loading ? 'Generating...' : finalizeNow ? 'Issue & Finalize Invoice' : 'Save as Draft Invoice'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
