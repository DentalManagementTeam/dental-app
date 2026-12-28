import React, { useState, useEffect } from 'react';
import { X, FileSpreadsheet, Plus, Trash2, AlertCircle, Sparkles, Send, Paperclip, ShieldAlert, DollarSign } from 'lucide-react';
import { Patient, PatientInsurancePolicy, ClinicalEncounter, Invoice, DentalClaim, ClaimServiceLine, ClaimAttachment, InsuranceSubmissionMode } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface CreateClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (claim: Partial<DentalClaim>, autoSubmit: boolean) => Promise<void>;
  patients: Patient[];
  policies: PatientInsurancePolicy[];
  encounters?: ClinicalEncounter[];
  invoices?: Invoice[];
  initialPatientId?: string | null;
}

export const CreateClaimModal: React.FC<CreateClaimModalProps> = ({
  isOpen,
  onClose,
  onSave,
  patients,
  policies,
  encounters = [],
  invoices = [],
  initialPatientId,
}) => {
  const [patientId, setPatientId] = useState(initialPatientId || patients[0]?.id || '');
  const [policyId, setPolicyId] = useState('');
  const [claimType, setClaimType] = useState<'Primary' | 'Secondary' | 'Preauthorization Follow-up'>('Primary');
  const [dentistName, setDentistName] = useState('Dr. Rohan Wickramasinghe');
  const [branchId, setBranchId] = useState('b-central');
  const [relatedEncounterId, setRelatedEncounterId] = useState<string>('');
  const [relatedInvoiceId, setRelatedInvoiceId] = useState<string>('');
  const [dateOfService, setDateOfService] = useState(new Date().toISOString().split('T')[0]);
  const [submissionMode, setSubmissionMode] = useState<InsuranceSubmissionMode>('EDI_837D');

  // Service Lines
  const [serviceLines, setServiceLines] = useState<ClaimServiceLine[]>([
    {
      lineId: 'line-1',
      procedureCode: 'D0150',
      procedureName: 'Comprehensive Oral Evaluation',
      billedFee: 4500,
      allowedAmount: 0,
      deductibleApplied: 0,
      coPayAmount: 0,
      approvedAmount: 0,
      rejectedAmount: 0,
      patientResponsibility: 0,
      status: 'Pending',
    },
  ]);

  // Attachments
  const [attachments, setAttachments] = useState<ClaimAttachment[]>([]);
  const [newAttTitle, setNewAttTitle] = useState('');
  const [newAttType, setNewAttType] = useState('Periapical X-Ray');

  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Available policies for selected patient
  const patientPolicies = policies.filter(p => p.patientId === patientId && p.isActive);

  useEffect(() => {
    if (patientPolicies.length > 0 && (!policyId || !patientPolicies.some(p => p.id === policyId))) {
      setPolicyId(patientPolicies[0].id);
    }
  }, [patientId, patientPolicies, policyId]);

  if (!isOpen) return null;

  const totalBilled = serviceLines.reduce((sum, line) => sum + (Number(line.billedFee) || 0), 0);
  const totalEstimatedCoverage = totalBilled * 0.8; // Standard estimate indicator
  const totalPatientPortion = totalBilled - totalEstimatedCoverage;

  const handleAddLine = () => {
    setServiceLines(prev => [
      ...prev,
      {
        lineId: `line-${Date.now()}`,
        procedureCode: 'D2391',
        procedureName: 'Resin Composite - Posterior Surface',
        toothNumber: 16,
        toothSurfaces: 'O',
        billedFee: 12000,
        allowedAmount: 0,
        deductibleApplied: 0,
        coPayAmount: 0,
        approvedAmount: 0,
        rejectedAmount: 0,
        patientResponsibility: 2400,
        status: 'Pending',
      },
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (serviceLines.length === 1) return;
    setServiceLines(prev => prev.filter((_, i) => i !== index));
  };

  const handleLineChange = (index: number, field: keyof ClaimServiceLine, val: any) => {
    setServiceLines(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleAddAttachment = () => {
    if (!newAttTitle.trim()) return;
    setAttachments(prev => [
      ...prev,
      {
        fileId: `att-${Date.now()}`,
        title: newAttTitle.trim(),
        imageType: newAttType,
        url: `/storage/imaging/${Date.now()}.png`,
        captureDate: dateOfService,
      },
    ]);
    setNewAttTitle('');
  };

  const handleSubmit = async (autoSubmit: boolean) => {
    const selectedPolicy = policies.find(p => p.id === policyId);
    if (!patientId || !selectedPolicy) {
      setError('A valid patient and active dental insurance policy must be selected.');
      return;
    }
    if (serviceLines.length === 0) {
      setError('Please add at least one procedure service line to the claim.');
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
          patientPolicyId: selectedPolicy.id,
          insuranceProviderId: selectedPolicy.insuranceProviderId,
          providerName: selectedPolicy.providerName,
          planName: selectedPolicy.planName,
          payerId: 'PAYER-EDI',
          claimType,
          dentistId: 'u-dentist-1',
          dentistName,
          branchId,
          relatedEncounterId: relatedEncounterId || undefined,
          relatedInvoiceId: relatedInvoiceId || undefined,
          dateOfService,
          serviceLines,
          totalBilledAmount: totalBilled,
          estimatedInsuranceCoverage: totalEstimatedCoverage,
          patientResponsibility: totalPatientPortion,
          submissionMode,
          attachments,
          notes: notes.trim() || undefined,
        },
        autoSubmit
      );
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to generate claim.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create Dental Insurance Claim</h2>
              <p className="text-xs text-indigo-200/80">
                Itemize billable CDT procedure lines, link active policy & generate electronic EDI/837D payload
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

          {/* Core Rule Callout */}
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2 text-amber-950 text-xs">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Clinical & Financial Safeguard: </span>
              <span>Insurance estimates are purely calculated projections. Confirmed coverage is recorded only upon formal adjudication (EOB/ERA) or preauthorization approval from the insurer.</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Patient *
              </label>
              <select
                value={patientId}
                onChange={e => setPatientId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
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
                Active Insurance Policy *
              </label>
              {patientPolicies.length > 0 ? (
                <select
                  value={policyId}
                  onChange={e => setPolicyId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-indigo-700 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  {patientPolicies.map(pol => (
                    <option key={pol.id} value={pol.id}>
                      {pol.providerName} - {pol.planName} (Pol #{pol.policyNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                  No active policy on record for patient.
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Claim Type *
              </label>
              <select
                value={claimType}
                onChange={e => setClaimType(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <option value="Primary">Primary Insurance Claim</option>
                <option value="Secondary">Secondary / COB Claim</option>
                <option value="Preauthorization Follow-up">Preauthorization Follow-up Claim</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Date of Service (DOS)
              </label>
              <input
                type="date"
                value={dateOfService}
                onChange={e => setDateOfService(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Treating Dentist
              </label>
              <input
                type="text"
                value={dentistName}
                onChange={e => setDentistName(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Related Encounter
              </label>
              <select
                value={relatedEncounterId}
                onChange={e => setRelatedEncounterId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              >
                <option value="">None / Standalone</option>
                {encounters.filter(e => e.patientId === patientId).map(enc => (
                  <option key={enc.id} value={enc.id}>
                    {enc.encounterNumber} ({enc.date} - {enc.visitType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Submission Protocol
              </label>
              <select
                value={submissionMode}
                onChange={e => setSubmissionMode(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-indigo-700"
              >
                <option value="EDI_837D">HIPAA 837D Electronic EDI</option>
                <option value="DIRECT_API">Direct Payer REST API</option>
                <option value="CLEARINGHOUSE_PORTAL">Clearinghouse Portal</option>
                <option value="PAPER_ADA">Paper ADA 2024 Form</option>
              </select>
            </div>
          </div>

          {/* Procedure Service Lines */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
                <span>Service Lines (CDT Procedures & Fees)</span>
              </h3>
              <button
                type="button"
                onClick={handleAddLine}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Procedure Line</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Procedure Description</th>
                    <th className="py-2.5 px-2 w-20">Tooth #</th>
                    <th className="py-2.5 px-2 w-24">Surfaces</th>
                    <th className="py-2.5 px-3 w-32 text-right">Billed Fee</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceLines.map((line, idx) => (
                    <tr key={line.lineId} className="hover:bg-slate-50/50">
                      <td className="p-2">
                        <input
                          type="text"
                          value={line.procedureCode}
                          onChange={e => handleLineChange(idx, 'procedureCode', e.target.value.toUpperCase())}
                          className="w-20 font-mono font-bold text-indigo-700 p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={line.procedureName}
                          onChange={e => handleLineChange(idx, 'procedureName', e.target.value)}
                          className="w-full font-medium p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={line.toothNumber || ''}
                          onChange={e => handleLineChange(idx, 'toothNumber', e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="e.g. 16"
                          className="w-16 font-semibold p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={line.toothSurfaces || ''}
                          onChange={e => handleLineChange(idx, 'toothSurfaces', e.target.value.toUpperCase())}
                          placeholder="MOD"
                          className="w-16 font-semibold p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          value={line.billedFee}
                          onChange={e => handleLineChange(idx, 'billedFee', Number(e.target.value))}
                          className="w-28 text-right font-bold text-slate-900 p-1.5 border border-slate-300 rounded-lg"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                          title="Remove Line"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-semibold block">Total Billed to Insurance:</span>
                <span className="text-base font-extrabold text-slate-900">LKR {totalBilled.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-indigo-600 font-semibold block">Estimated Ins. Coverage (80% Avg):</span>
                <span className="text-base font-extrabold text-indigo-700">LKR {totalEstimatedCoverage.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Estimated Patient Portion:</span>
                <span className="text-base font-extrabold text-slate-700">LKR {totalPatientPortion.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
              <span>Supporting Clinical Attachments (X-Rays & Perio Charts)</span>
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Attachment Title / Description"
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
                <option value="Intraoral Photo">Intraoral Photograph</option>
                <option value="Periodontal Chart">Periodontal Charting</option>
                <option value="Narrative">Clinical Narrative</option>
              </select>
              <button
                type="button"
                onClick={handleAddAttachment}
                className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200"
              >
                + Add Attachment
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

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Internal Claim Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Tooth #16 restorative treatment following approved preauthorization"
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
            />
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
              Save as Draft
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting...' : 'Save & Submit Claim'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
