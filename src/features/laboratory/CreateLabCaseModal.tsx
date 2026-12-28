import React, { useState } from 'react';
import { X, Save, FlaskConical, Calendar, DollarSign, Paperclip, Plus, Trash2 } from 'lucide-react';
import { DentalLabCase, LabProvider, Patient, User as Clinician, TreatmentPlan } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=checkbox])]:mt-0.5 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:bg-white [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_input:not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2.5 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const labCard = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const sectionBadge = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';

interface CreateLabCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (caseData: Partial<DentalLabCase>) => Promise<void>;
  providers: LabProvider[];
  patients: Patient[];
  dentists?: Clinician[];
  treatmentPlans?: TreatmentPlan[];
  caseToEdit?: DentalLabCase | null;
  activeBranchId?: string;
  defaultDentist?: string;
}

const APPLIANCE_TYPES = [
  'Zirconia Crown (Monolithic)',
  'Zirconia Crown (Layered Aesthetic)',
  'Lithium Disilicate (E-Max) Crown',
  'Lithium Disilicate (E-Max) Veneer',
  'PFM (Porcelain-Fused-to-Metal) Crown',
  'PFM Bridge (3-Unit or Multi-Unit)',
  'Zirconia Bridge (Multi-Unit)',
  'Complete Upper Denture',
  'Complete Lower Denture',
  'Complete Upper & Lower Dentures',
  'Cast Partial Denture (Cobalt-Chrome)',
  'Flexible Resin Partial Denture (Valplast)',
  'Acrylic Interim Partial (Flipper)',
  'Clear Aligner Set (Orthodontic)',
  'Orthodontic Hawley / Essix Retainer',
  'Implant Custom Titanium Abutment',
  'Implant Screw-Retained Crown',
  'Implant Surgical Guide (3D Printed)',
  'Michigan Hard Occlusal Splint / Nightguard',
  'Inlay / Onlay (E-Max CAD/CAM)',
];

const MATERIAL_OPTIONS = [
  'Monolithic Multilayered Zirconia (Katana / BruxZir)',
  'Lithium Disilicate Glass Ceramic (IPS e.max CAD)',
  'Feldspathic Layered Porcelain',
  'Porcelain-Fused-to-Co-Cr Alloy',
  'High Noble Yellow Gold Alloy',
  'Custom Milled Titanium Grade V',
  'High-Impact Lucitone 199 Acrylic',
  'BioFlex / Valplast Nylon Thermoplastic',
  '3D Printed Biocompatible Resin (NextDent)',
  'Hard Polyurethane Thermoformed (1.5mm - 2.0mm)',
  'PMMA Long-Term Provisional',
];

const SHADE_OPTIONS = [
  'A1', 'A2', 'A3', 'A3.5', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D2', 'D3', 'D4',
  'OM1 (Bleach Super Light)', 'OM2 (Bleach Light)', 'OM3 (Bleach Standard)',
  'Multi-Layer: Gingival A3 / Body A2 / Incisal Enamel Translucent',
  'Custom Stained / Characterized (Refer Photos)',
];

export const CreateLabCaseModal: React.FC<CreateLabCaseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  providers,
  patients,
  dentists = [],
  treatmentPlans = [],
  caseToEdit,
  activeBranchId,
  defaultDentist = 'Dr. Kasun Rajapaksha',
}) => {
  const [caseNumber, setCaseNumber] = useState(
    caseToEdit?.caseNumber || `LAB-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [patientId, setPatientId] = useState(caseToEdit?.patientId || patients[0]?.id || '');
  const [patientName, setPatientName] = useState(caseToEdit?.patientName || patients[0]?.name || '');
  const [dentistName, setDentistName] = useState(caseToEdit?.dentistName || defaultDentist);
  const [treatmentPlanId, setTreatmentPlanId] = useState(caseToEdit?.treatmentPlanId || '');
  const [treatmentPlanTitle, setTreatmentPlanTitle] = useState(caseToEdit?.treatmentPlanTitle || '');
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>(caseToEdit?.toothNumbers || [16]);
  const [applianceType, setApplianceType] = useState(caseToEdit?.applianceType || APPLIANCE_TYPES[0]);
  const [material, setMaterial] = useState(caseToEdit?.material || MATERIAL_OPTIONS[0]);
  const [shade, setShade] = useState(caseToEdit?.shade || SHADE_OPTIONS[1]);
  const [impressionOrScanDate, setImpressionOrScanDate] = useState(
    caseToEdit?.impressionOrScanDate || new Date().toISOString().split('T')[0]
  );
  const [laboratoryProviderId, setLaboratoryProviderId] = useState(
    caseToEdit?.laboratoryProviderId || providers[0]?.id || ''
  );
  const [dispatchDate, setDispatchDate] = useState(
    caseToEdit?.dispatchDate || new Date().toISOString().split('T')[0]
  );
  const [expectedCompletionDate, setExpectedCompletionDate] = useState(
    caseToEdit?.expectedCompletionDate ||
      new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
  );
  const [cost, setCost] = useState<number>(caseToEdit?.cost || 12500);
  const [patientCharge, setPatientCharge] = useState<number>(caseToEdit?.patientCharge || 25000);
  const [labPaymentStatus, setLabPaymentStatus] = useState<DentalLabCase['labPaymentStatus']>(
    caseToEdit?.labPaymentStatus || 'Pending'
  );
  const [status, setStatus] = useState<DentalLabCase['status']>(caseToEdit?.status || 'Case created');
  const [notes, setNotes] = useState(
    caseToEdit?.notes || 'Finish line chamfer clearly demarcated in digital scan. Check interocclusal clearance.'
  );
  const [attachments, setAttachments] = useState<string[]>(
    caseToEdit?.attachments || ['jaw_upper_scan.stl', 'prep_margin_photo.jpg']
  );
  const [newAttachment, setNewAttachment] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handlePatientChange = (id: string) => {
    setPatientId(id);
    const pat = patients.find(p => p.id === id);
    if (pat) {
      setPatientName(pat.name);
    }
  };

  const handleProviderChange = (provId: string) => {
    setLaboratoryProviderId(provId);
    const prov = providers.find(p => p.id === provId);
    if (prov && prov.averageTurnaroundDays) {
      const targetDate = new Date(Date.now() + prov.averageTurnaroundDays * 86400000)
        .toISOString()
        .split('T')[0];
      setExpectedCompletionDate(targetDate);
    }
  };

  const toggleTooth = (tooth: number) => {
    if (selectedTeeth.includes(tooth)) {
      setSelectedTeeth(selectedTeeth.filter(t => t !== tooth));
    } else {
      setSelectedTeeth([...selectedTeeth, tooth].sort((a, b) => a - b));
    }
  };

  const handleAddAttachment = () => {
    if (newAttachment.trim()) {
      setAttachments([...attachments, newAttachment.trim()]);
      setNewAttachment('');
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments(attachments.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !patientName) {
      alert('Please select a patient.');
      return;
    }
    if (!applianceType) {
      alert('Please select an appliance/restoration type.');
      return;
    }

    try {
      setSaving(true);
      const selectedProv = providers.find(p => p.id === laboratoryProviderId);

      await onSave({
        id: caseToEdit?.id,
        caseNumber,
        patientId,
        patientName,
        dentistName,
        treatmentPlanId: treatmentPlanId || undefined,
        treatmentPlanTitle: treatmentPlanTitle || undefined,
        laboratoryProviderId,
        laboratoryName: selectedProv?.name || 'Central Dental Laboratory',
        applianceType,
        material,
        toothNumbers: selectedTeeth,
        shade,
        impressionOrScanDate,
        dispatchDate,
        sentDate: dispatchDate,
        expectedDate: expectedCompletionDate,
        expectedCompletionDate,
        cost: Number(cost),
        patientCharge: Number(patientCharge),
        labPaymentStatus,
        status,
        notes,
        attachments,
        branchId: activeBranchId,
      });

      onClose();
    } catch (err: unknown) {
      alert(`Failed to save lab case: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const toothButton = (tooth: number) => (
    <button
      key={tooth}
      type="button"
      onClick={() => toggleTooth(tooth)}
      className={`h-7 w-7 border text-[11px] font-bold ${
        selectedTeeth.includes(tooth)
          ? 'border-[#03553c] bg-[#05825D] text-white'
          : 'border-slate-300 bg-white text-slate-700 hover:bg-[#edf7f2]'
      }`}
    >
      {tooth}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[760px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
        <div className={sheetTitle}>
          <h3 className="relative truncate text-[15px] font-bold text-white">
            {caseToEdit ? `Edit Lab Case ${caseToEdit.caseNumber}` : 'Create Lab Case'}
          </h3>
          <button type="submit" form="lab-case-form" disabled={saving} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
            <Save className="h-4 w-4" />{saving ? 'Saving' : 'Save'}
          </button>
          <button type="button" onClick={onClose} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form id="lab-case-form" onSubmit={handleSubmit} className={`min-h-0 flex-1 space-y-3 overflow-y-auto p-3 ${sheetFields}`}>
          <div className={`${labCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><FlaskConical className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Laboratory case</h4>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1">Laboratory Case Number *</label>
                <input type="text" value={caseNumber} onChange={(e) => setCaseNumber(e.target.value)} className="w-full font-mono" required />
              </div>
              <div>
                <label className="block mb-1">Initial Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as DentalLabCase['status'])} className="w-full">
                  <option value="Case created">Case created</option>
                  <option value="Design or specification confirmed">Design or specification confirmed</option>
                  <option value="Sent to laboratory">Sent to laboratory</option>
                  <option value="Received by laboratory">Received by laboratory</option>
                  <option value="In production">In production</option>
                  <option value="Quality review">Quality review</option>
                  <option value="Ready for delivery">Ready for delivery</option>
                  <option value="Received at clinic">Received at clinic</option>
                  <option value="Fitted or delivered to patient">Fitted or delivered to patient</option>
                  <option value="Remake or adjustment requested">Remake or adjustment requested</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="block mb-1">Patient *</label>
                <select value={patientId} onChange={(e) => handlePatientChange(e.target.value)} className="w-full" required>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.patientId || p.id.slice(0, 6)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Prescribing Dentist *</label>
                <input type="text" value={dentistName} onChange={(e) => setDentistName(e.target.value)} className="w-full" required />
              </div>
            </div>
            {treatmentPlans.length > 0 && (
              <div>
                <label className="block mb-1">Related Treatment Plan (Optional)</label>
                <select
                  value={treatmentPlanId}
                  onChange={(e) => {
                    setTreatmentPlanId(e.target.value);
                    const tp = treatmentPlans.find(t => t.id === e.target.value);
                    if (tp) setTreatmentPlanTitle(tp.title);
                  }}
                  className="w-full"
                >
                  <option value="">-- None / Standalone Order --</option>
                  {treatmentPlans.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.title} (Status: {tp.status})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className={`${labCard} space-y-3`}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
              <div className="flex items-center gap-2">
                <span className={sectionBadge}><FlaskConical className="h-3.5 w-3.5" /></span>
                <h4 className="text-[13px] font-semibold text-slate-800">
                  Restoration ({selectedTeeth.length > 0 ? selectedTeeth.join(', ') : 'Arch-wide'})
                </h4>
              </div>
              <span className="text-[10px] text-slate-500">Click a tooth to toggle</span>
            </div>
            <div className="border border-slate-300 bg-[#f7fff9] p-2">
              <div className="mb-1 text-center text-[10px] font-semibold text-slate-500">Maxillary (Upper) 18 - 28</div>
              <div className="mb-2 flex flex-wrap justify-center gap-1">
                {[18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28].map(toothButton)}
              </div>
              <div className="mb-1 text-center text-[10px] font-semibold text-slate-500">Mandibular (Lower) 48 - 38</div>
              <div className="flex flex-wrap justify-center gap-1">
                {[48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38].map(toothButton)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1">Appliance or Restoration Type *</label>
                <select value={applianceType} onChange={(e) => setApplianceType(e.target.value)} className="w-full" required>
                  {APPLIANCE_TYPES.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Restoration Material *</label>
                <select value={material} onChange={(e) => setMaterial(e.target.value)} className="w-full" required>
                  {MATERIAL_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Tooth Shade *</label>
                <select value={shade} onChange={(e) => setShade(e.target.value)} className="w-full" required>
                  {SHADE_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Dental Laboratory Provider *</label>
                <select value={laboratoryProviderId} onChange={(e) => handleProviderChange(e.target.value)} className="w-full" required>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.averageTurnaroundDays}d avg turnaround)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className={`${labCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Calendar className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Dates and charges</h4>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block mb-1">Impression / Scan Date</label>
                <input type="date" value={impressionOrScanDate} onChange={(e) => setImpressionOrScanDate(e.target.value)} className="w-full" />
              </div>
              <div>
                <label className="block mb-1">Dispatch to Lab Date</label>
                <input type="date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} className="w-full" />
              </div>
              <div>
                <label className="block mb-1">Expected Completion Date *</label>
                <input type="date" value={expectedCompletionDate} onChange={(e) => setExpectedCompletionDate(e.target.value)} className="w-full font-semibold text-[#053824]" required />
              </div>
              <div>
                <label className="block mb-1">Lab Cost (Rs) *</label>
                <input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} min="0" step="50" className="w-full font-mono" required />
              </div>
              <div>
                <label className="block mb-1">Clinic Patient Charge (Rs)</label>
                <input type="number" value={patientCharge} onChange={(e) => setPatientCharge(Number(e.target.value))} min="0" step="100" className="w-full font-mono" />
              </div>
              <div>
                <label className="block mb-1">Lab Payment Status</label>
                <select value={labPaymentStatus} onChange={(e) => setLabPaymentStatus(e.target.value as DentalLabCase['labPaymentStatus'])} className="w-full">
                  <option value="Pending">Pending (Unbilled)</option>
                  <option value="Invoiced">Invoiced by Lab</option>
                  <option value="Paid">Paid to Lab</option>
                </select>
              </div>
            </div>
          </div>

          <div className={`${labCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><DollarSign className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Instructions and scans</h4>
            </div>
            <div>
              <label className="block mb-1">Clinical Instructions & Occlusal Specifications</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Occlusal clearance, contact tightness, pontic design, margin placement..."
                className="w-full font-mono"
              />
            </div>
            <div>
              <label className="block mb-1">Digital Attachments & STL Scans</label>
              <div className="mb-2 flex gap-2">
                <input
                  type="text"
                  placeholder="File name or URL (e.g. scan_upper_jaw.stl)"
                  value={newAttachment}
                  onChange={(e) => setNewAttachment(e.target.value)}
                  className="min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddAttachment}
                  className="flex h-8 items-center gap-1 bg-[#05825D] px-2.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              {attachments.length > 0 && (
                <div className="space-y-1">
                  {attachments.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between border border-slate-300 bg-[#f7fff9] px-2 py-1.5 text-[11px]">
                      <span className="flex items-center gap-1.5 font-mono text-slate-700">
                        <Paperclip className="h-3.5 w-3.5 text-[#05825D]" />
                        {file}
                      </span>
                      <button type="button" onClick={() => handleRemoveAttachment(idx)} className="text-rose-500 hover:text-rose-700">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </form>
        <div className={sheetFooter} />
      </div>
    </div>
  );
};
