import React, { useState } from 'react';
import { X, GitMerge, AlertTriangle, Check, ArrowRight, ShieldAlert, FileText, Calendar, DollarSign } from 'lucide-react';
import { Patient, User } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface PatientMergeModalProps {
  patients: Patient[];
  preselectedPrimaryId?: string;
  preselectedSecondaryId?: string;
  currentUser: User;
  onClose: () => void;
  onMergePatients: (
    primaryId: string,
    secondaryId: string,
    overrides: Partial<Patient>,
    reason: string
  ) => Promise<void>;
}

export const PatientMergeModal: React.FC<PatientMergeModalProps> = ({
  patients,
  preselectedPrimaryId,
  preselectedSecondaryId,
  currentUser,
  onClose,
  onMergePatients,
}) => {
  const [primaryId, setPrimaryId] = useState(preselectedPrimaryId || patients[0]?.id || '');
  const [secondaryId, setSecondaryId] = useState(preselectedSecondaryId || patients[1]?.id || '');
  const [mergeReason, setMergeReason] = useState('Duplicate registration entered at reception');
  const [confirmText, setConfirmText] = useState('');
  const [isMerging, setIsMerging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Field-level selection: choose which field to keep from Primary or Secondary
  const primaryPatient = patients.find(p => p.id === primaryId);
  const secondaryPatient = patients.find(p => p.id === secondaryId);

  const [fieldPicks, setFieldPicks] = useState<Record<string, 'primary' | 'secondary'>>({
    name: 'primary',
    phone: 'primary',
    email: 'primary',
    address: 'primary',
    nationalId: 'primary',
    emergencyContact: 'primary',
    insurance: 'primary',
  });

  const handlePick = (field: string, source: 'primary' | 'secondary') => {
    setFieldPicks(prev => ({ ...prev, [field]: source }));
  };

  const handleExecuteMerge = async () => {
    if (!primaryPatient || !secondaryPatient) return;
    if (primaryId === secondaryId) {
      setErrorMessage('Primary and Secondary patient records cannot be the same.');
      return;
    }
    if (confirmText.trim().toUpperCase() !== 'MERGE') {
      setErrorMessage('Please type "MERGE" to verify this irreversible clinical action.');
      return;
    }

    setIsMerging(true);
    setErrorMessage(null);

    try {
      // Build merged override data
      const mergedOverrides: Partial<Patient> = {
        firstName: fieldPicks.name === 'primary' ? primaryPatient.firstName : secondaryPatient.firstName,
        lastName: fieldPicks.name === 'primary' ? primaryPatient.lastName : secondaryPatient.lastName,
        phone: fieldPicks.phone === 'primary' ? primaryPatient.phone : secondaryPatient.phone,
        secondaryPhone: primaryPatient.secondaryPhone || secondaryPatient.secondaryPhone || secondaryPatient.phone,
        email: fieldPicks.email === 'primary' ? primaryPatient.email : secondaryPatient.email,
        address: fieldPicks.address === 'primary' ? primaryPatient.address : secondaryPatient.address,
        nationalId: fieldPicks.nationalId === 'primary' ? primaryPatient.nationalId : secondaryPatient.nationalId,
        emergencyContact: fieldPicks.emergencyContact === 'primary' ? primaryPatient.emergencyContact : secondaryPatient.emergencyContact,
        insuranceProvider: fieldPicks.insurance === 'primary' ? primaryPatient.insuranceProvider : secondaryPatient.insuranceProvider,
        insurancePolicyNumber: fieldPicks.insurance === 'primary' ? primaryPatient.insurancePolicyNumber : secondaryPatient.insurancePolicyNumber,
        // Combine arrays uniquely
        allergies: Array.from(new Set([...primaryPatient.allergies, ...secondaryPatient.allergies])),
        medicalAlerts: Array.from(new Set([...primaryPatient.medicalAlerts, ...secondaryPatient.medicalAlerts])),
        medications: Array.from(new Set([...primaryPatient.medications, ...secondaryPatient.medications])),
      };

      await onMergePatients(primaryId, secondaryId, mergedOverrides, mergeReason);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err) || 'Failed to merge patient records.');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Controlled Duplicate Patient Merge</h2>
              <p className="text-xs text-slate-400">
                Audited clinical reconciliation protocol · Operator: {currentUser.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
          
          {/* Warning Notice */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">Controlled Clinical Merge Policy</div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Merging transfers all clinical encounters, odontogram records, appointments, treatment plans, prescriptions, invoices, and lab orders from the Secondary patient into the Primary surviving record. The secondary record will be archived with an audit pointer.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. Record Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Primary (Survivor) */}
            <div className="p-4 rounded-xl border-2 border-emerald-500/80 bg-emerald-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  Primary Record (Surviving Master)
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Retains Identity
                </span>
              </div>
              <select
                value={primaryId}
                onChange={e => setPrimaryId(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.patientNumber} — {p.firstName} {p.lastName} ({p.phone})
                  </option>
                ))}
              </select>

              {primaryPatient && (
                <div className="text-[11px] space-y-1 text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                  <div><strong>DOB:</strong> {primaryPatient.dateOfBirth} ({primaryPatient.age}y)</div>
                  <div><strong>NIC:</strong> {primaryPatient.nationalId || 'Not set'}</div>
                  <div><strong>Address:</strong> {primaryPatient.address}</div>
                  <div><strong>Allergies:</strong> {primaryPatient.allergies.join(', ') || 'None'}</div>
                </div>
              )}
            </div>

            {/* Secondary (Duplicate to Merge) */}
            <div className="p-4 rounded-xl border-2 border-rose-400 bg-rose-50/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                  Secondary Record (To Be Absorbed)
                </span>
                <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                  Will Be Archived
                </span>
              </div>
              <select
                value={secondaryId}
                onChange={e => setSecondaryId(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-rose-500"
              >
                {patients
                  .filter(p => p.id !== primaryId)
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.patientNumber} — {p.firstName} {p.lastName} ({p.phone})
                    </option>
                  ))}
              </select>

              {secondaryPatient && (
                <div className="text-[11px] space-y-1 text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                  <div><strong>DOB:</strong> {secondaryPatient.dateOfBirth} ({secondaryPatient.age}y)</div>
                  <div><strong>NIC:</strong> {secondaryPatient.nationalId || 'Not set'}</div>
                  <div><strong>Address:</strong> {secondaryPatient.address}</div>
                  <div><strong>Allergies:</strong> {secondaryPatient.allergies.join(', ') || 'None'}</div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Field-by-Field Reconciliation Picker */}
          {primaryPatient && secondaryPatient && (
            <div>
              <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-1 mb-2.5">
                Field Conflict Resolution (Select which value to keep in final record)
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white shadow-2xs">
                {[
                  { key: 'name', label: 'Full Legal Name', pVal: `${primaryPatient.firstName} ${primaryPatient.lastName}`, sVal: `${secondaryPatient.firstName} ${secondaryPatient.lastName}` },
                  { key: 'phone', label: 'Primary Contact No.', pVal: primaryPatient.phone, sVal: secondaryPatient.phone },
                  { key: 'email', label: 'Email Address', pVal: primaryPatient.email || '(empty)', sVal: secondaryPatient.email || '(empty)' },
                  { key: 'address', label: 'Residential Address', pVal: primaryPatient.address, sVal: secondaryPatient.address },
                  { key: 'nationalId', label: 'NIC / Passport', pVal: primaryPatient.nationalId || '(empty)', sVal: secondaryPatient.nationalId || '(empty)' },
                  { key: 'insurance', label: 'Insurance Provider', pVal: primaryPatient.insuranceProvider || '(none)', sVal: secondaryPatient.insuranceProvider || '(none)' },
                ].map(row => (
                  <div key={row.key} className="p-3 grid grid-cols-1 sm:grid-cols-5 items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-700 sm:col-span-1">{row.label}</span>
                    
                    {/* Primary Option */}
                    <button
                      type="button"
                      onClick={() => handlePick(row.key, 'primary')}
                      className={`sm:col-span-2 p-2 rounded-lg border text-left transition-all flex items-center justify-between ${
                        fieldPicks[row.key] === 'primary'
                          ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-950 ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <span className="truncate">{row.pVal}</span>
                      {fieldPicks[row.key] === 'primary' && <Check className="w-4 h-4 text-emerald-600 shrink-0 ml-1" />}
                    </button>

                    {/* Secondary Option */}
                    <button
                      type="button"
                      onClick={() => handlePick(row.key, 'secondary')}
                      className={`sm:col-span-2 p-2 rounded-lg border text-left transition-all flex items-center justify-between ${
                        fieldPicks[row.key] === 'secondary'
                          ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-950 ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <span className="truncate">{row.sVal}</span>
                      {fieldPicks[row.key] === 'secondary' && <Check className="w-4 h-4 text-emerald-600 shrink-0 ml-1" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Automatic Data Merging Summary */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-[11px]">
            <div className="font-bold text-slate-800 uppercase tracking-wide">Automatic Clinical Aggregation Summary:</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="flex items-center gap-1.5 text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>Appointments: Combined</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>Invoices & Balances: Unified</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Clinical Notes & Chart: Merged</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>Allergies: Cumulative union</span>
              </div>
            </div>
          </div>

          {/* 4. Audit Justification & Confirmation */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Reason for Merge (Required for Audit Compliance)
              </label>
              <select
                value={mergeReason}
                onChange={e => setMergeReason(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
              >
                <option value="Duplicate registration entered at reception">Duplicate registration entered at reception desk</option>
                <option value="Name spelling discrepancy on phone booking">Name spelling discrepancy on phone booking</option>
                <option value="Patient re-registered with alternative phone number">Patient re-registered with alternative phone number</option>
                <option value="Administrative correction / Single patient profile request">Administrative correction / Single patient profile request</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Type <span className="font-mono text-rose-600 font-extrabold">MERGE</span> to confirm irreversible execution:
              </label>
              <input
                type="text"
                placeholder='Type "MERGE"'
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                className="w-full sm:w-64 p-2 font-mono uppercase bg-white border border-slate-300 rounded-lg text-xs font-bold focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleExecuteMerge}
            disabled={isMerging || confirmText.trim().toUpperCase() !== 'MERGE'}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
          >
            <GitMerge className="w-4 h-4" />
            <span>{isMerging ? 'Merging Records...' : 'Execute Controlled Merge'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
