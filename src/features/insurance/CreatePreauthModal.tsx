import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Plus, Trash2, Send, Paperclip, AlertCircle, FileText } from 'lucide-react';
import { Patient, PatientInsurancePolicy, PreauthorizationRequest, PreauthorizationItem, ClaimAttachment } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreatePreauthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (preauth: Partial<PreauthorizationRequest>, autoSubmit: boolean) => Promise<void>;
  patients: Patient[];
  policies: PatientInsurancePolicy[];
  initialPatientId?: string | null;
}

export const CreatePreauthModal: React.FC<CreatePreauthModalProps> = ({
  isOpen,
  onClose,
  onSave,
  patients,
  policies,
  initialPatientId,
}) => {
  const [patientId, setPatientId] = useState(initialPatientId || patients[0]?.id || '');
  const [policyId, setPolicyId] = useState('');
  const [dentistName, setDentistName] = useState('Dr. Rohan Wickramasinghe');
  const [clinicalNarrative, setClinicalNarrative] = useState('');
  const [medicalNecessityNotes, setMedicalNecessityNotes] = useState('');

  const [proposedItems, setProposedItems] = useState<PreauthorizationItem[]>([
    {
      lineId: 'line-1',
      procedureCode: 'D3330',
      procedureName: 'Molar Endodontic Therapy (Root Canal)',
      toothNumber: 16,
      billedFee: 48000,
      estimatedCoveragePercent: 80,
      estimatedInsuranceAmount: 38400,
      estimatedPatientPortion: 9600,
      status: 'Pending',
    },
  ]);

  const [attachments, setAttachments] = useState<ClaimAttachment[]>([]);
  const [newAttTitle, setNewAttTitle] = useState('');
  const [newAttType, setNewAttType] = useState('Periapical X-Ray');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patientPolicies = policies.filter(p => p.patientId === patientId && p.isActive);

  useEffect(() => {
    if (patientPolicies.length > 0 && (!policyId || !patientPolicies.some(p => p.id === policyId))) {
      setPolicyId(patientPolicies[0].id);
    }
  }, [patientId, patientPolicies, policyId]);

  if (!isOpen) return null;

  const totalFee = proposedItems.reduce((s, i) => s + (Number(i.billedFee) || 0), 0);
  const totalEstimated = proposedItems.reduce((s, i) => s + (Number(i.estimatedInsuranceAmount) || 0), 0);
  const totalPatientPortion = totalFee - totalEstimated;

  const handleAddItem = () => {
    setProposedItems(prev => [
      ...prev,
      {
        lineId: `line-${Date.now()}`,
        procedureCode: 'D2740',
        procedureName: 'Crown - Porcelain/Ceramic Substrate',
        toothNumber: 16,
        billedFee: 65000,
        estimatedCoveragePercent: 50,
        estimatedInsuranceAmount: 32500,
        estimatedPatientPortion: 32500,
        status: 'Pending',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (proposedItems.length === 1) return;
    setProposedItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof PreauthorizationItem, val: any) => {
    setProposedItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      if (field === 'billedFee' || field === 'estimatedCoveragePercent') {
        const fee = field === 'billedFee' ? Number(val) : copy[index].billedFee;
        const pct = field === 'estimatedCoveragePercent' ? Number(val) : copy[index].estimatedCoveragePercent;
        const ins = fee * (pct / 100);
        copy[index].estimatedInsuranceAmount = ins;
        copy[index].estimatedPatientPortion = fee - ins;
      }
      return copy;
    });
  };

  const handleAddAttachment = () => {
    if (!newAttTitle.trim()) return;
    setAttachments(prev => [
      ...prev,
      {
        fileId: `att-pre-${Date.now()}`,
        title: newAttTitle.trim(),
        imageType: newAttType,
        url: `/storage/imaging/${Date.now()}.png`,
        captureDate: new Date().toISOString().split('T')[0],
      },
    ]);
    setNewAttTitle('');
  };

  const handleSubmit = async (autoSubmit: boolean) => {
    const selectedPolicy = policies.find(p => p.id === policyId);
    if (!patientId || !selectedPolicy) {
      setError('A valid patient and policy must be selected.');
      return;
    }
    if (!clinicalNarrative.trim()) {
      setError('Please provide a clinical narrative justifying the proposed procedures.');
      return;
    }

    const patient = patients.find(p => p.id === patientId);

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave(
        {
          patientId,
          patientName: patient ? `${patient.firstName} ${patient.lastName}` : 'Patient',
          dentistId: 'u-dentist-1',
          dentistName,
          patientPolicyId: selectedPolicy.id,
          insuranceProviderId: selectedPolicy.insuranceProviderId,
          providerName: selectedPolicy.providerName,
          planName: selectedPolicy.planName,
          submissionMode: 'EDI_837D',
          clinicalNarrative: clinicalNarrative.trim(),
          medicalNecessityNotes: medicalNecessityNotes.trim() || undefined,
          proposedItems,
          totalProposedFee: totalFee,
          totalEstimatedInsurance: totalEstimated,
          totalApprovedAmount: 0,
          totalPatientResponsibility: totalPatientPortion,
          status: 'Draft',
          attachments,
        },
        autoSubmit
      );
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to create preauthorization.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create Preauthorization (Pre-Determination)</h2>
              <p className="text-xs text-indigo-200/80">
                Submit clinical justification & radiographs to insurer prior to performing major dental procedures
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Patient *
              </label>
              <select
                value={patientId}
                onChange={e => setPatientId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.patientNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Insurance Policy *
              </label>
              {patientPolicies.length > 0 ? (
                <select
                  value={policyId}
                  onChange={e => setPolicyId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-indigo-700"
                >
                  {patientPolicies.map(pol => (
                    <option key={pol.id} value={pol.id}>
                      {pol.providerName} - {pol.planName} (Pol #{pol.policyNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                  No active policy on record.
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Treating Clinician
              </label>
              <input
                type="text"
                value={dentistName}
                onChange={e => setDentistName(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Clinical Narrative & Diagnostic Justification *
            </label>
            <textarea
              rows={3}
              required
              value={clinicalNarrative}
              onChange={e => setClinicalNarrative(e.target.value)}
              placeholder="e.g. Tooth #16 displays extensive occlusal decay with symptomatic irreversible pulpitis and periapical lesion. Molar endodontic therapy required followed by porcelain-fused crown restoration to ensure structural longevity."
              className="w-full text-xs p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          {/* Proposed Items Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>Proposed Procedures</span>
              </h3>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Procedure</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="py-2.5 px-3">CDT Code</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-2 w-20">Tooth #</th>
                    <th className="py-2.5 px-3 w-28 text-right">Fee</th>
                    <th className="py-2.5 px-2 w-20 text-center">Cov %</th>
                    <th className="py-2.5 px-3 w-28 text-right">Est. Ins.</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposedItems.map((item, idx) => (
                    <tr key={item.lineId} className="hover:bg-slate-50/50">
                      <td className="p-2">
                        <input
                          type="text"
                          value={item.procedureCode}
                          onChange={e => handleItemChange(idx, 'procedureCode', e.target.value.toUpperCase())}
                          className="w-20 font-mono font-bold text-indigo-700 p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={item.procedureName}
                          onChange={e => handleItemChange(idx, 'procedureName', e.target.value)}
                          className="w-full font-medium p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={item.toothNumber || ''}
                          onChange={e => handleItemChange(idx, 'toothNumber', e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="16"
                          className="w-16 font-semibold p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          value={item.billedFee}
                          onChange={e => handleItemChange(idx, 'billedFee', Number(e.target.value))}
                          className="w-24 text-right font-bold text-slate-900 p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.estimatedCoveragePercent}
                          onChange={e => handleItemChange(idx, 'estimatedCoveragePercent', Number(e.target.value))}
                          className="w-16 text-center font-bold text-indigo-700 p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2 text-right font-extrabold text-indigo-700">
                        LKR {item.estimatedInsuranceAmount.toLocaleString()}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold">
              <span>Total Proposed Treatment Fee: LKR {totalFee.toLocaleString()}</span>
              <span className="text-indigo-700">Estimated Insurance Benefit: LKR {totalEstimated.toLocaleString()}</span>
              <span className="text-slate-600">Estimated Patient Due: LKR {totalPatientPortion.toLocaleString()}</span>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
              <span>Diagnostic Radiographs & Pre-Op Photos</span>
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Radiograph Description (e.g. Pre-Op Periapical Tooth #16)"
                value={newAttTitle}
                onChange={e => setNewAttTitle(e.target.value)}
                className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg grow"
              />
              <select
                value={newAttType}
                onChange={e => setNewAttType(e.target.value)}
                className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
              >
                <option value="Periapical X-Ray">Periapical Radiograph</option>
                <option value="Bitewing">Bitewing Radiograph</option>
                <option value="Panorex">Panoramic Radiograph</option>
                <option value="Intraoral Photo">Intraoral Photo</option>
              </select>
              <button
                type="button"
                onClick={handleAddAttachment}
                className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200"
              >
                + Attach
              </button>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {attachments.map((att, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800"
                  >
                    <span>{att.title} ({att.imageType})</span>
                    <button
                      type="button"
                      onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="px-5 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Transmitting...' : 'Transmit Preauthorization'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
