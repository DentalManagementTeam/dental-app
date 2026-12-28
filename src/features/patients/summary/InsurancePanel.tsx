import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BadgeCheck, Eye, Loader2, Pencil, Plus, RefreshCw, ShieldCheck, Star } from 'lucide-react';
import { StatusBadge, type StatusTone } from '../../../components/ui';
import { getErrorMessage } from '../../../lib/errors';
import { api } from '../../../services/api';
import type { InsurancePlan, InsuranceProvider, Patient, PatientInsurancePolicy } from '../../../types/dental';
import { CreatePolicyModal } from '../../insurance/CreatePolicyModal';
import { SummaryDialog } from './SummaryDialog';

interface InsurancePanelProps {
  patient: Patient;
  canManage: boolean;
  onPoliciesLoaded?: (count: number) => void;
}

const verificationTone = (status: string): StatusTone => {
  if (status === 'Verified') return 'success';
  if (status === 'Expired' || status === 'Terminated') return 'danger';
  if (status === 'Requires Re-verification') return 'warning';
  return 'neutral';
};

const money = (value?: number) => `LKR ${(value ?? 0).toLocaleString('en-LK', { maximumFractionDigits: 2 })}`;

const priorityRank: Record<string, number> = { Primary: 0, Secondary: 1, Tertiary: 2 };

export const InsurancePanel: React.FC<InsurancePanelProps> = ({ patient, canManage, onPoliciesLoaded }) => {
  const [policies, setPolicies] = useState<PatientInsurancePolicy[]>([]);
  const [providers, setProviders] = useState<InsuranceProvider[]>([]);
  const [plans, setPlans] = useState<InsurancePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<PatientInsurancePolicy | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState<PatientInsurancePolicy | null>(null);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await api.getPatientPolicies(patient.id);
      const sorted = rows
        .filter(p => p.patientId === patient.id)
        .sort((a, b) => Number(b.isActive) - Number(a.isActive) || (priorityRank[a.coveragePriority] ?? 9) - (priorityRank[b.coveragePriority] ?? 9));
      setPolicies(sorted);
      onPoliciesLoaded?.(sorted.length);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Insurance policies could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [patient.id, onPoliciesLoaded]);

  useEffect(() => {
    void loadPolicies();
  }, [loadPolicies]);

  const openForm = async (policy: PatientInsurancePolicy | null) => {
    setError('');
    try {
      if (providers.length === 0 || plans.length === 0) {
        const [providerRows, planRows] = await Promise.all([api.getInsuranceProviders(), api.getInsurancePlans()]);
        setProviders(providerRows);
        setPlans(planRows);
      }
      setEditing(policy);
      setShowForm(true);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Insurance providers could not be loaded.'));
    }
  };

  const savePolicy = async (data: Partial<PatientInsurancePolicy>) => {
    if (editing) await api.updatePatientPolicy(editing.id, { ...editing, ...data });
    else await api.createPatientPolicy({ ...data, patientId: patient.id });
    setShowForm(false);
    setEditing(null);
    await loadPolicies();
  };

  const runAction = async (id: string, action: () => Promise<unknown>, fallback: string) => {
    setBusyId(id);
    setError('');
    try {
      await action();
      await loadPolicies();
    } catch (err: unknown) {
      setError(getErrorMessage(err, fallback));
    } finally {
      setBusyId(null);
    }
  };

  const verify = (policy: PatientInsurancePolicy) =>
    runAction(policy.id, () => api.verifyPolicyEligibility(policy.id), 'Eligibility could not be verified.');

  const setPrimary = (policy: PatientInsurancePolicy) =>
    runAction(policy.id, async () => {
      const currentPrimary = policies.filter(p => p.id !== policy.id && p.coveragePriority === 'Primary');
      for (const p of currentPrimary) await api.updatePatientPolicy(p.id, { ...p, coveragePriority: 'Secondary' });
      await api.updatePatientPolicy(policy.id, { ...policy, coveragePriority: 'Primary' });
    }, 'The primary policy could not be changed.');

  const primary = policies.find(p => p.isActive && p.coveragePriority === 'Primary') ?? policies.find(p => p.isActive);
  const others = policies.filter(p => p !== primary);

  const iconButton = (title: string, icon: React.ReactNode, onClick: () => void) => (
    <button type="button" title={title} onClick={onClick} className="grid h-6 w-6 place-items-center rounded-sm border border-slate-200 text-slate-600 hover:bg-[#edf7f2] hover:text-[#05825D]">
      {icon}
    </button>
  );

  const fact = (label: string, value: React.ReactNode) => (
    <div>
      <div className="text-[10px] font-bold uppercase text-slate-500">{label}</div>
      <div className="font-semibold text-slate-900">{value}</div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 rounded-sm border border-slate-200 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-[#edf7f2] text-[#05825D]"><ShieldCheck className="h-4 w-4" /></span>
          <div>
            <div className="text-[13px] font-semibold text-slate-900">Patient Insurance Coverage & Payer Eligibility</div>
            <div className="text-[11px] text-slate-500">Policies, benefits used, deductibles, and eligibility checks</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" title="Refresh" onClick={() => void loadPolicies()} className="grid h-8 w-8 place-items-center rounded-sm border border-slate-300 text-slate-600 hover:bg-[#edf7f2]">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => void openForm(null)}
              className="flex h-8 items-center gap-1.5 rounded-sm border border-[#036348] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[11px] font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Insurance Policy
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-1.5 rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      {loading && policies.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-10 text-[12px] text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading policies…</div>
      ) : policies.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center">
          <ShieldCheck className="h-6 w-6 text-slate-300" />
          <div className="text-[12px] font-semibold text-slate-600">No insurance policies on file (Self-Pay Patient)</div>
          {patient.insuranceProvider && (
            <div className="text-[11px] text-slate-500">
              Registration form lists <strong>{patient.insuranceProvider}</strong>
              {patient.insurancePolicyNumber ? ` · policy ${patient.insurancePolicyNumber}` : ''}. Add it as a policy to use it for estimates and claims.
            </div>
          )}
        </div>
      ) : (
        <>
          {primary && (
            <section className="relative rounded-sm border-2 border-[#05825D] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
              <span className="absolute right-0 top-0 flex items-center gap-1 bg-[#05825D] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                <Star className="h-3 w-3" />
                {primary.coveragePriority === 'Primary' ? 'Primary Policy' : 'Active Policy'}
              </span>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-3 pb-2 pt-3">
                <div>
                  <div className="text-[14px] font-bold text-slate-900">{primary.providerName}</div>
                  <div className="text-[11px] text-slate-500">{primary.planName}</div>
                  <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-slate-600">
                    <span>Member ID: <strong className="font-mono text-slate-900">{primary.memberId || '—'}</strong></span>
                    <span>Policy: <strong className="font-mono text-slate-900">{primary.policyNumber}</strong></span>
                    <span>Group: <strong className="font-mono text-slate-900">{primary.groupNumber || '—'}</strong></span>
                  </div>
                </div>
                <div className="mt-4 flex flex-col items-end gap-1">
                  <StatusBadge label={primary.verificationStatus} tone={verificationTone(primary.verificationStatus)} />
                  {primary.verifiedDate && <span className="text-[10px] text-slate-500">Checked {primary.verifiedDate}</span>}
                  {canManage && (
                    <button
                      type="button"
                      disabled={busyId === primary.id}
                      onClick={() => void verify(primary)}
                      className="flex h-6 items-center gap-1 rounded-sm border border-[#8fd4ae] bg-[#edf7f2] px-2 text-[10px] font-semibold text-[#053824] hover:bg-[#d4f5e4] disabled:opacity-60"
                    >
                      {busyId === primary.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <BadgeCheck className="h-3 w-3" />}
                      Verify Eligibility
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 px-3 py-2 text-[11px] md:grid-cols-4">
                {fact('Subscriber', `${primary.subscriberName} (${primary.relationshipToSubscriber})`)}
                {fact('Annual maximum', money(primary.annualMaximum))}
                {fact('Benefit remaining', money(primary.remainingAnnualBenefit ?? primary.annualMaximum - primary.annualBenefitUsed))}
                {fact('Deductible remaining', money(primary.remainingDeductible ?? primary.individualDeductible - primary.deductibleMet))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500">
                <span>Effective {primary.policyStartDate} → {primary.policyEndDate}</span>
                <div className="flex gap-1">
                  {iconButton('View details', <Eye className="h-3.5 w-3.5" />, () => setViewing(primary))}
                  {canManage && iconButton('Edit', <Pencil className="h-3.5 w-3.5" />, () => void openForm(primary))}
                </div>
              </div>
            </section>
          )}

          {others.length > 0 && (
            <section className="space-y-2">
              <div className="text-[12px] font-semibold text-slate-900">Secondary & Supplemental Policies ({others.length})</div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {others.map(policy => (
                  <div key={policy.id} className={`rounded-sm border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ${policy.isActive ? '' : 'opacity-70'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[12px] font-bold text-slate-900">{policy.providerName}</div>
                        <div className="text-[11px] text-slate-500">{policy.planName} · {policy.coveragePriority}{policy.isActive ? '' : ' · Inactive'}</div>
                      </div>
                      <StatusBadge label={policy.verificationStatus} tone={verificationTone(policy.verificationStatus)} />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                      {fact('Policy', <span className="font-mono">{policy.policyNumber}</span>)}
                      {fact('Member ID', <span className="font-mono">{policy.memberId || '—'}</span>)}
                      {fact('Annual maximum', money(policy.annualMaximum))}
                      {fact('Effective', `${policy.policyStartDate} → ${policy.policyEndDate}`)}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                      {canManage && policy.isActive ? (
                        <button
                          type="button"
                          disabled={busyId === policy.id}
                          onClick={() => void setPrimary(policy)}
                          className="flex h-6 items-center gap-1 rounded-sm border border-slate-200 px-2 text-[10px] font-semibold text-slate-700 hover:bg-[#edf7f2] disabled:opacity-60"
                        >
                          {busyId === policy.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Star className="h-3 w-3" />}
                          Set as Primary
                        </button>
                      ) : <span />}
                      <div className="flex gap-1">
                        {iconButton('View details', <Eye className="h-3.5 w-3.5" />, () => setViewing(policy))}
                        {canManage && iconButton('Verify eligibility', <BadgeCheck className="h-3.5 w-3.5" />, () => void verify(policy))}
                        {canManage && iconButton('Edit', <Pencil className="h-3.5 w-3.5" />, () => void openForm(policy))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {viewing && (
        <SummaryDialog
          title={`${viewing.providerName} · ${viewing.policyNumber}`}
          icon={<ShieldCheck className="h-4 w-4" />}
          onClose={() => setViewing(null)}
          width="max-w-2xl"
          footer={viewing.verifiedBy ? `Last verified by ${viewing.verifiedBy}` : 'Not verified yet'}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {fact('Plan', viewing.planName)}
            {fact('Coverage priority', viewing.coveragePriority)}
            {fact('Status', <StatusBadge label={viewing.verificationStatus} tone={verificationTone(viewing.verificationStatus)} />)}
            {fact('Member ID', viewing.memberId || '—')}
            {fact('Group number', viewing.groupNumber || '—')}
            {fact('Active', viewing.isActive ? 'Yes' : 'No')}
            {fact('Subscriber', viewing.subscriberName)}
            {fact('Relationship', viewing.relationshipToSubscriber)}
            {fact('Subscriber DOB', viewing.subscriberDob || '—')}
            {fact('Policy start', viewing.policyStartDate)}
            {fact('Policy end', viewing.policyEndDate)}
            {fact('Verified on', viewing.verifiedDate || '—')}
            {fact('Annual maximum', money(viewing.annualMaximum))}
            {fact('Benefit used', money(viewing.annualBenefitUsed))}
            {fact('Benefit remaining', money(viewing.remainingAnnualBenefit ?? viewing.annualMaximum - viewing.annualBenefitUsed))}
            {fact('Deductible', money(viewing.individualDeductible))}
            {fact('Deductible met', money(viewing.deductibleMet))}
            {fact('Deductible remaining', money(viewing.remainingDeductible ?? viewing.individualDeductible - viewing.deductibleMet))}
          </div>
          {viewing.verificationNotes && (
            <div className="mt-3 rounded-sm border border-slate-200 bg-slate-50 p-2">
              <div className="text-[10px] font-bold uppercase text-slate-500">Verification notes</div>
              {viewing.verificationNotes}
            </div>
          )}
        </SummaryDialog>
      )}

      {showForm && (
        <CreatePolicyModal
          isOpen={showForm}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSave={savePolicy}
          patients={[patient]}
          providers={providers}
          plans={plans}
          policyToEdit={editing}
          selectedPatientId={patient.id}
        />
      )}
    </div>
  );
};
