import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  DollarSign,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  Paperclip,
  Clock,
  Send,
  Eye,
  RefreshCw,
  ExternalLink,
  Info,
  Check,
  X,
  CreditCard,
  UserCheck,
  FileCheck,
  Scale,
} from 'lucide-react';
import {
  Patient,
  Branch,
  ClinicalEncounter,
  Invoice,
  DentalClaim,
  PreauthorizationRequest,
  PatientInsurancePolicy,
  InsurancePlan,
  InsuranceProvider,
  InsuranceEstimateResult,
} from '../../types/dental';
import { api } from '../../services/api';

// Modals
import { CreateClaimModal } from './CreateClaimModal';
import { AdjudicateClaimModal } from './AdjudicateClaimModal';
import { ResubmitClaimModal } from './ResubmitClaimModal';
import { ReconcilePaymentModal } from './ReconcilePaymentModal';
import { CreatePreauthModal } from './CreatePreauthModal';
import { CreatePolicyModal } from './CreatePolicyModal';
import { CreateProviderModal } from './CreateProviderModal';
import { CreatePlanModal } from './CreatePlanModal';
import { ClaimDetailModal } from './ClaimDetailModal';
import { getErrorMessage } from '../../lib/errors';

interface InsuranceViewProps {
  patients: Patient[];
  branches?: Branch[];
  encounters?: ClinicalEncounter[];
  invoices?: Invoice[];
  onSelectPatient?: (patientId: string) => void;
}

export const InsuranceView: React.FC<InsuranceViewProps> = ({
  patients,
  branches = [],
  encounters = [],
  invoices = [],
  onSelectPatient,
}) => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<'claims' | 'preauths' | 'policies' | 'plans' | 'providers' | 'estimator'>('claims');
  const [loading, setLoading] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Core Data
  const [claims, setClaims] = useState<DentalClaim[]>([]);
  const [preauthorizations, setPreauthorizations] = useState<PreauthorizationRequest[]>([]);
  const [policies, setPolicies] = useState<PatientInsurancePolicy[]>([]);
  const [plans, setPlans] = useState<InsurancePlan[]>([]);
  const [providers, setProviders] = useState<InsuranceProvider[]>([]);

  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payerFilter, setPayerFilter] = useState('All');

  // Modals state
  const [showCreateClaim, setShowCreateClaim] = useState(false);
  const [showCreatePreauth, setShowCreatePreauth] = useState(false);
  const [showCreatePolicy, setShowCreatePolicy] = useState(false);
  const [showCreateProvider, setShowCreateProvider] = useState(false);
  const [showCreatePlan, setShowCreatePlan] = useState(false);

  const [selectedClaim, setSelectedClaim] = useState<DentalClaim | null>(null);
  const [adjudicatingClaim, setAdjudicatingClaim] = useState<DentalClaim | null>(null);
  const [resubmittingClaim, setResubmittingClaim] = useState<DentalClaim | null>(null);
  const [reconcilingClaim, setReconcilingClaim] = useState<DentalClaim | null>(null);

  // Estimator State
  const [estimatorPatientId, setEstimatorPatientId] = useState<string>(patients[0]?.id || '');
  const [estimatorSelectedCodes, setEstimatorSelectedCodes] = useState<string[]>(['D0150', 'D0210']);
  const [estimatorResult, setEstimatorResult] = useState<InsuranceEstimateResult | null>(null);
  const [estimatingLoading, setEstimatingLoading] = useState(false);

  // Pre-determination quick adjudication modal
  const [preauthToAdjudicate, setPreauthToAdjudicate] = useState<PreauthorizationRequest | null>(null);
  const [preauthDecision, setPreauthDecision] = useState<{
    status: 'Approved' | 'Partially Approved' | 'Rejected';
    authCode: string;
    approvedFee: number;
    notes: string;
  }>({
    status: 'Approved',
    authCode: `AUTH-${Date.now().toString().slice(-6)}`,
    approvedFee: 0,
    notes: 'Approved per standard dental benefit schedule guidelines.',
  });

  // Load all datasets
  const loadInsuranceData = async () => {
    setLoading(true);
    try {
      const [provList, planList, polList, clmList, paList] = await Promise.all([
        api.getInsuranceProviders(),
        api.getInsurancePlans(),
        api.getPatientPolicies(),
        api.getDentalClaims(),
        api.getPreauthorizations(),
      ]);
      setProviders(provList);
      setPlans(planList);
      setPolicies(polList);
      setClaims(clmList);
      setPreauthorizations(paList);
    } catch (err: unknown) {
      console.error('Failed to load insurance datasets:', err);
      showToast('Failed to load insurance data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsuranceData();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // KPI Calculations
  const kpis = useMemo(() => {
    const totalBilled = claims.reduce((s, c) => s + (c.totalBilledAmount || 0), 0);
    const totalEstimated = claims.reduce((s, c) => s + (c.estimatedInsuranceCoverage || 0), 0);
    const totalApproved = claims.reduce((s, c) => s + (c.approvedAmount || 0), 0);
    const totalRemitted = claims.reduce((s, c) => s + (c.paymentReceivedAmount || 0), 0);
    const totalPatientResp = claims.reduce((s, c) => s + (c.patientResponsibility || 0), 0);
    const pendingPreauths = preauthorizations.filter(p => p.status === 'Submitted' || p.status === 'Draft').length;
    const activePolicies = policies.filter(p => p.verificationStatus === 'Active' || p.verificationStatus === 'Verified').length;

    return {
      totalBilled,
      totalEstimated,
      totalApproved,
      totalRemitted,
      totalPatientResp,
      pendingPreauths,
      activePolicies,
      totalClaimsCount: claims.length,
    };
  }, [claims, preauthorizations, policies]);

  // Filtered Claims
  const filteredClaims = useMemo(() => {
    return claims.filter(c => {
      const matchesSearch =
        c.claimNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.insuranceProviderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.payerClaimControlNumber && c.payerClaimControlNumber.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesPayer = payerFilter === 'All' || c.insuranceProviderName === payerFilter;

      return matchesSearch && matchesStatus && matchesPayer;
    });
  }, [claims, searchQuery, statusFilter, payerFilter]);

  // Actions
  const handleSaveClaim = async (claimData: Partial<DentalClaim>, autoSubmit: boolean) => {
    try {
      const created = await api.createDentalClaim(claimData);
      if (autoSubmit && created.id) {
        await api.submitDentalClaim(created.id);
        showToast(`Claim ${created.claimNumber} created and submitted electronically to payer.`);
      } else {
        showToast(`Claim ${created.claimNumber} saved as draft.`);
      }
      setShowCreateClaim(false);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to save claim', 'error');
    }
  };

  const handleManualSubmitClaim = async (claimId: string) => {
    try {
      const res = await api.submitDentalClaim(claimId);
      showToast(res.message || 'Claim submitted successfully to payer.');
      if (selectedClaim?.id === claimId) {
        setSelectedClaim(null);
      }
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Claim submission failed', 'error');
    }
  };

  const handleAdjudicateClaim = async (data: any) => {
    try {
      await api.adjudicateDentalClaim(data);
      showToast(`Remittance / EOB adjudicated for claim successfully.`);
      setAdjudicatingClaim(null);
      if (selectedClaim?.id === data.claimId) setSelectedClaim(null);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to adjudicate claim', 'error');
    }
  };

  const handleResubmitClaim = async (data: any) => {
    try {
      await api.resubmitDentalClaim(data);
      showToast(`Claim resubmitted with appeal documentation successfully.`);
      setResubmittingClaim(null);
      if (selectedClaim?.id === data.claimId) setSelectedClaim(null);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to resubmit claim', 'error');
    }
  };

  const handleReconcilePayment = async (data: any) => {
    try {
      await api.reconcileClaimPayment(data);
      showToast(`Payer remittance reconciled and posted to billing.`);
      setReconcilingClaim(null);
      if (selectedClaim?.id === data.claimId) setSelectedClaim(null);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to reconcile claim payment', 'error');
    }
  };

  const handleVerifyPolicy = async (policyId: string) => {
    try {
      setLoading(true);
      const res = await api.verifyInsuranceEligibility(policyId);
      showToast(`Eligibility verified with payer: ${res.statusMessage} (Payer Ref: ${res.verificationReference})`);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to verify eligibility', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreauth = async (paData: Partial<PreauthorizationRequest>, autoSubmit: boolean) => {
    try {
      const created = await api.createPreauthorization(paData);
      if (autoSubmit && created.id) {
        await api.submitPreauthorization(created.id);
        showToast(`Preauthorization ${created.preauthorizationNumber} submitted to payer.`);
      } else {
        showToast(`Preauthorization ${created.preauthorizationNumber} created.`);
      }
      setShowCreatePreauth(false);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to create preauthorization', 'error');
    }
  };

  const handleAdjudicatePreauthConfirm = async () => {
    if (!preauthToAdjudicate) return;
    try {
      await api.adjudicatePreauthorization({
        preauthId: preauthToAdjudicate.id,
        status: preauthDecision.status,
        payerAuthorizationCode: preauthDecision.authCode,
        approvedTotalAmount: preauthDecision.approvedFee,
        adjudicationNotes: preauthDecision.notes,
        authorizationExpiryDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
      });
      showToast(`Preauthorization ${preauthToAdjudicate.preauthorizationNumber} adjudicated as ${preauthDecision.status}.`);
      setPreauthToAdjudicate(null);
      await loadInsuranceData();
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to adjudicate preauth', 'error');
    }
  };

  const handleRunEstimator = async () => {
    if (!estimatorPatientId || estimatorSelectedCodes.length === 0) {
      showToast('Please select a patient and at least one procedure', 'error');
      return;
    }
    try {
      setEstimatingLoading(true);
      const catalog: Record<string, { desc: string; fee: number; cat: string }> = {
        D0150: { desc: 'Comprehensive Oral Evaluation', fee: 4500, cat: 'Diagnostic' },
        D0210: { desc: 'Intraoral - Complete Series of Radiographic Images', fee: 8500, cat: 'Diagnostic' },
        D1110: { desc: 'Prophylaxis - Adult (Scaling & Polishing)', fee: 6500, cat: 'Preventative' },
        D2391: { desc: 'Resin-based Composite - 1 Surface, Posterior', fee: 5500, cat: 'Restorative' },
        D2392: { desc: 'Resin-based Composite - 2 Surfaces, Posterior', fee: 8000, cat: 'Restorative' },
        D3330: { desc: 'Endodontic Therapy - Molar Root Canal', fee: 28000, cat: 'Endodontic' },
        D4341: { desc: 'Periodontal Scaling & Root Planing - Per Quadrant', fee: 12000, cat: 'Periodontal' },
        D2740: { desc: 'Crown - Porcelain/Ceramic Substrate', fee: 38000, cat: 'Major' },
        D6010: { desc: 'Surgical Placement of Implant Body: Endosteal Implant', fee: 95000, cat: 'Major' },
        D8080: { desc: 'Comprehensive Orthodontic Treatment of the Adolescent Dentition', fee: 180000, cat: 'Orthodontic' },
      };

      const items = estimatorSelectedCodes.map(code => ({
        procedureCode: code,
        procedureName: catalog[code]?.desc || code,
        billedFee: catalog[code]?.fee || 5000,
        category: catalog[code]?.cat,
      }));

      const res = await api.estimateInsuranceCoverage({
        patientId: estimatorPatientId,
        items,
      });
      setEstimatorResult(res);
      showToast('Insurance coverage estimate calculated successfully.');
    } catch (err: unknown) {
      showToast(getErrorMessage(err) || 'Failed to calculate insurance estimate', 'error');
    } finally {
      setEstimatingLoading(false);
    }
  };

  // Helper badge for claim status
  const getClaimStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
      case 'Reconciled':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Partially Approved':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'Submitted':
      case 'Under Review':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Appealed':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Rejected':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 transition-all ${
            notification.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : notification.type === 'info'
              ? 'bg-blue-50 border-blue-300 text-blue-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
          <span className="text-sm font-semibold">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-2 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Insurance & Dental Claims Management</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                HIPAA 837D Electronic Claim Generation, Preauthorizations, Benefit Plans, Remittance Reconciliation & CARC Tracking
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowCreateClaim(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Claim</span>
          </button>
          <button
            onClick={() => setShowCreatePreauth(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Request Preauth</span>
          </button>
          <button
            onClick={() => setShowCreatePolicy(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 transition-colors"
          >
            <UserCheck className="w-4 h-4 text-slate-600" />
            <span>Enroll Policy</span>
          </button>
          <button
            onClick={loadInsuranceData}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-300 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Statutory Disclaimer Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 shadow-2xs">
        <Scale className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-0.5">
          <span className="font-bold uppercase tracking-wide text-amber-800">Clinical & Financial Governance Rule: </span>
          <span>
            Insurance estimates are calculated projections based on patient benefit schedules and category rules. Estimates do <strong>NOT</strong> constitute a legal guarantee of reimbursement. Confirmed benefits and payments are recognized exclusively upon electronic adjudication through Explanation of Benefits (EOB) or 835 Remittance Advice (ERA).
          </span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* 1. Claims Count */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Claims</div>
          <div className="text-lg font-bold text-slate-900 mt-1">{kpis.totalClaimsCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{claims.filter(c => c.status === 'Draft').length} drafts</div>
        </div>

        {/* 2. Total Billed */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Billed</div>
          <div className="text-lg font-bold text-slate-900 mt-1">LKR {kpis.totalBilled.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">100% provider fee</div>
        </div>

        {/* 3. Estimated Coverage */}
        <div className="bg-white p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/30 shadow-2xs">
          <div className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">Estimated Cov.</div>
          <div className="text-lg font-bold text-indigo-900 mt-1">LKR {kpis.totalEstimated.toLocaleString()}</div>
          <div className="text-[10px] text-indigo-600 mt-0.5">Projected benefit</div>
        </div>

        {/* 4. Confirmed Approved */}
        <div className="bg-white p-3.5 rounded-xl border border-teal-200 bg-teal-50/30 shadow-2xs">
          <div className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">Approved Amount</div>
          <div className="text-lg font-bold text-teal-900 mt-1">LKR {kpis.totalApproved.toLocaleString()}</div>
          <div className="text-[10px] text-teal-600 mt-0.5">Confirmed by payer</div>
        </div>

        {/* 5. Remitted Payments */}
        <div className="bg-white p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
          <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Payments Remitted</div>
          <div className="text-lg font-bold text-emerald-900 mt-1">LKR {kpis.totalRemitted.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-600 mt-0.5">Reconciled to ledger</div>
        </div>

        {/* 6. Patient Co-Pay / Resp */}
        <div className="bg-white p-3.5 rounded-xl border border-amber-200 bg-amber-50/30 shadow-2xs">
          <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Patient Resp.</div>
          <div className="text-lg font-bold text-amber-900 mt-1">LKR {kpis.totalPatientResp.toLocaleString()}</div>
          <div className="text-[10px] text-amber-600 mt-0.5">Co-pays & deductibles</div>
        </div>

        {/* 7. Pending Preauths & Policies */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Active Policies</div>
          <div className="text-lg font-bold text-slate-900 mt-1">{kpis.activePolicies}</div>
          <div className="text-[10px] text-purple-600 font-medium mt-0.5">{kpis.pendingPreauths} preauths pending</div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-200 px-4 pt-3 overflow-x-auto gap-2 bg-slate-50/60">
          <button
            onClick={() => setActiveTab('claims')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'claims'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-700" />
            <span>Claims Tracking ({claims.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('preauths')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'preauths'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>Preauthorizations ({preauthorizations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('policies')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'policies'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Patient Policies ({policies.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('plans')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'plans'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-purple-600" />
            <span>Benefit Plans ({plans.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('providers')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'providers'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 text-sky-600" />
            <span>Payers & Adapters ({providers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('estimator')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-t border-x transition-all ${
              activeTab === 'estimator'
                ? 'bg-white text-teal-800 border-slate-200 border-b-transparent shadow-xs'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Coverage Estimator</span>
          </button>
        </div>

        {/* Tab 1: Claims Tracking & Adjudication */}
        {activeTab === 'claims' && (
          <div className="p-5 space-y-4">
            {/* Filter bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by Claim #, Patient, Payer ID, or ICN / Control #..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold shrink-0">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span>Status:</span>
                </div>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white text-slate-700"
                >
                  <option value="All">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Partially Approved">Partially Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Appealed">Appealed</option>
                  <option value="Reconciled">Reconciled</option>
                </select>

                <select
                  value={payerFilter}
                  onChange={e => setPayerFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white text-slate-700"
                >
                  <option value="All">All Payers</option>
                  {providers.map(p => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Claims Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Claim Info</th>
                    <th className="p-3">Patient</th>
                    <th className="p-3">Payer & Plan</th>
                    <th className="p-3 text-right">Billed Fee</th>
                    <th className="p-3 text-right">Est. Insurance</th>
                    <th className="p-3 text-right">Approved</th>
                    <th className="p-3 text-right">Remitted</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClaims.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        No dental claims found matching the search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredClaims.map(claim => (
                      <tr key={claim.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{claim.claimNumber}</div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-600">
                              {claim.claimType}
                            </span>
                            <span>• {claim.dateOfService}</span>
                          </div>
                          {claim.clearinghouseTraceId && (
                            <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                              Trace: {claim.clearinghouseTraceId.slice(0, 16)}...
                            </div>
                          )}
                        </td>

                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{claim.patientName}</div>
                          <div className="text-[10px] text-slate-500">ID: {claim.subscriberId || claim.patientId}</div>
                        </td>

                        <td className="p-3">
                          <div className="font-semibold text-slate-800">{claim.insuranceProviderName}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px]">{claim.planName}</div>
                        </td>

                        <td className="p-3 text-right font-mono font-semibold text-slate-900">
                          LKR {claim.totalBilledAmount.toLocaleString()}
                        </td>

                        <td className="p-3 text-right font-mono font-medium text-indigo-700 bg-indigo-50/30">
                          LKR {claim.estimatedInsuranceCoverage.toLocaleString()}
                        </td>

                        <td className="p-3 text-right font-mono font-bold text-teal-800 bg-teal-50/30">
                          LKR {claim.approvedAmount.toLocaleString()}
                        </td>

                        <td className="p-3 text-right font-mono font-bold text-emerald-800 bg-emerald-50/30">
                          LKR {claim.paymentReceivedAmount.toLocaleString()}
                        </td>

                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-block ${getClaimStatusBadge(
                              claim.status
                            )}`}
                          >
                            {claim.status}
                          </span>
                          {claim.rejectionReason && (
                            <div className="text-[9px] text-rose-600 truncate max-w-[120px] mt-0.5" title={claim.rejectionReason}>
                              {claim.rejectionReason}
                            </div>
                          )}
                        </td>

                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* View Detail */}
                            <button
                              onClick={() => setSelectedClaim(claim)}
                              className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                              title="View Full Claim & Electronic Payload"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Submit / Transmit */}
                            {claim.status === 'Draft' && (
                              <button
                                onClick={() => handleManualSubmitClaim(claim.id)}
                                className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Submit Claim Electronically via Payer Adapter"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            )}

                            {/* Adjudicate EOB */}
                            {(claim.status === 'Submitted' ||
                              claim.status === 'Under Review' ||
                              claim.status === 'Appealed') && (
                              <button
                                onClick={() => setAdjudicatingClaim(claim)}
                                className="p-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-colors"
                                title="Record Remittance / EOB Adjudication"
                              >
                                <FileCheck className="w-4 h-4" />
                              </button>
                            )}

                            {/* Appeal / Resubmit */}
                            {(claim.status === 'Rejected' || claim.status === 'Partially Approved') && (
                              <button
                                onClick={() => setResubmittingClaim(claim)}
                                className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Appeal / Resubmit Claim with Documentation"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}

                            {/* Reconcile Payment */}
                            {(claim.status === 'Approved' ||
                              claim.status === 'Partially Approved' ||
                              claim.approvedAmount > 0) &&
                              claim.paymentReceivedAmount < claim.approvedAmount && (
                                <button
                                  onClick={() => setReconcilingClaim(claim)}
                                  className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors"
                                  title="Reconcile Remitted Payment & Auto-Post to Patient Invoice"
                                >
                                  <DollarSign className="w-4 h-4" />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Preauthorizations */}
        {activeTab === 'preauths' && (
          <div className="p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-800">Pre-determinations & Preauthorizations</h2>
              <button
                onClick={() => setShowCreatePreauth(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Preauthorization Request</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Preauth #</th>
                    <th className="p-3">Patient</th>
                    <th className="p-3">Payer & Plan</th>
                    <th className="p-3">Request Date</th>
                    <th className="p-3 text-right">Proposed Fee</th>
                    <th className="p-3 text-right">Approved Amount</th>
                    <th className="p-3 text-center">Auth Code / Expiry</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preauthorizations.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        No preauthorizations recorded.
                      </td>
                    </tr>
                  ) : (
                    preauthorizations.map(pa => (
                      <tr key={pa.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 font-bold text-slate-900">
                          {pa.preauthorizationNumber}
                          <div className="text-[10px] text-slate-500">{pa.dentistName}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{pa.patientName}</div>
                          <div className="text-[10px] text-slate-500">ID: {pa.subscriberId || pa.patientId}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-800">{pa.insuranceProviderName}</div>
                          <div className="text-[10px] text-slate-500">{pa.planName}</div>
                        </td>
                        <td className="p-3 text-slate-600">{pa.requestDate}</td>
                        <td className="p-3 text-right font-mono font-semibold text-slate-900">
                          LKR {pa.totalProposedAmount.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-teal-800 bg-teal-50/20">
                          LKR {pa.approvedTotalAmount.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          {pa.payerAuthorizationCode ? (
                            <div>
                              <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                                {pa.payerAuthorizationCode}
                              </span>
                              {pa.authorizationExpiryDate && (
                                <div className="text-[9px] text-slate-400 mt-0.5">Exp: {pa.authorizationExpiryDate}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">None</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-block ${
                              pa.status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : pa.status === 'Partially Approved'
                                ? 'bg-teal-100 text-teal-800 border-teal-300'
                                : pa.status === 'Submitted'
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : pa.status === 'Rejected'
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            {pa.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {pa.status === 'Draft' && (
                              <button
                                onClick={async () => {
                                  await api.submitPreauthorization(pa.id);
                                  showToast('Preauthorization submitted to payer.');
                                  await loadInsuranceData();
                                }}
                                className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-semibold text-[11px] transition-colors"
                              >
                                Submit
                              </button>
                            )}

                            {(pa.status === 'Submitted' || pa.status === 'Draft') && (
                              <button
                                onClick={() => {
                                  setPreauthToAdjudicate(pa);
                                  setPreauthDecision({
                                    status: 'Approved',
                                    authCode: `AUTH-${Date.now().toString().slice(-6)}`,
                                    approvedFee: pa.totalProposedAmount,
                                    notes: 'Approved per standard benefit schedule guidelines.',
                                  });
                                }}
                                className="px-2.5 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-lg font-semibold text-[11px] transition-colors"
                              >
                                Adjudicate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Patient Policies & Electronic Eligibility Verification */}
        {activeTab === 'policies' && (
          <div className="p-5 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Patient Insurance Policies & Benefit Entitlements</h2>
                <p className="text-xs text-slate-500">Real-time electronic eligibility verification via HIPAA 270/271 inquiry</p>
              </div>
              <button
                onClick={() => setShowCreatePolicy(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enroll Patient Policy</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {policies.map(pol => (
                <div key={pol.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs hover:shadow-sm transition-all space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{pol.patientName}</div>
                      <div className="text-xs text-slate-500">{pol.insuranceProviderName} • {pol.planName}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        pol.verificationStatus === 'Active' || pol.verificationStatus === 'Verified'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-amber-50 text-amber-700 border-amber-300'
                      }`}
                    >
                      {pol.verificationStatus}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-2.5 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Member ID:</span>
                      <span className="font-mono font-semibold text-slate-800">{pol.memberId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Policy / Group:</span>
                      <span className="font-mono text-slate-800">{pol.policyNumber} {pol.groupNumber ? `/ ${pol.groupNumber}` : ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Effective Dates:</span>
                      <span>{pol.coverageStartDate} to {pol.coverageEndDate || 'Ongoing'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Relationship:</span>
                      <span className="font-medium text-slate-800">{pol.relationshipToSubscriber}</span>
                    </div>
                  </div>

                  {/* Financial caps */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 bg-indigo-50/50 border border-indigo-100 rounded-lg">
                      <span className="text-indigo-600 font-semibold block">Deductible Met</span>
                      <span className="font-mono font-bold text-indigo-900">
                        LKR {pol.deductibleMet.toLocaleString()} / {pol.individualDeductible.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2 bg-teal-50/50 border border-teal-100 rounded-lg">
                      <span className="text-teal-600 font-semibold block">Annual Benefit</span>
                      <span className="font-mono font-bold text-teal-900">
                        LKR {pol.annualBenefitUsed.toLocaleString()} / {pol.annualMaximum.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {pol.lastVerifiedDate && (
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Last verified: {new Date(pol.lastVerifiedDate).toLocaleDateString()}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => handleVerifyPolicy(pol.id)}
                      disabled={loading}
                      className="flex items-center gap-1.5 px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                      <span>Verify Eligibility</span>
                    </button>

                    <button
                      onClick={() => {
                        setEstimatorPatientId(pol.patientId);
                        setActiveTab('estimator');
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                    >
                      Estimate Benefits →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Benefit Plans & Fee Schedules */}
        {activeTab === 'plans' && (
          <div className="p-5 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Dental Benefit Plans & Coverage Category Tables</h2>
                <p className="text-xs text-slate-500">Configurable coverage percentages, annual caps, and preauthorization rules</p>
              </div>
              <button
                onClick={() => setShowCreatePlan(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Benefit Plan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map(plan => (
                <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{plan.planName}</div>
                      <div className="text-xs text-slate-500">{plan.insuranceProviderName} • Type: {plan.planType}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      Group #{plan.groupNumber || 'INDIVIDUAL'}
                    </span>
                  </div>

                  {/* Financial Parameters */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Annual Max</span>
                      <span className="font-mono font-bold text-slate-800">LKR {plan.annualMaximum.toLocaleString()}</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Ind. Deductible</span>
                      <span className="font-mono font-bold text-slate-800">LKR {plan.individualDeductible.toLocaleString()}</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Preventive Waived</span>
                      <span className={`font-semibold ${plan.deductibleWaivedForPreventive ? 'text-emerald-700' : 'text-slate-600'}`}>
                        {plan.deductibleWaivedForPreventive ? 'Yes (Waived)' : 'No'}
                      </span>
                    </div>
                  </div>

                  {/* Coverage Category Breakdown */}
                  <div>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block mb-1.5">
                      Category Coverage Percentages
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                      <div className="p-1.5 bg-emerald-50 rounded border border-emerald-100">
                        <span className="text-[10px] text-emerald-600 block">Diagnostic</span>
                        <span className="font-bold text-emerald-900">{plan.coveragePercentageDiagnostic}%</span>
                      </div>
                      <div className="p-1.5 bg-emerald-50 rounded border border-emerald-100">
                        <span className="text-[10px] text-emerald-600 block">Preventative</span>
                        <span className="font-bold text-emerald-900">{plan.coveragePercentagePreventative}%</span>
                      </div>
                      <div className="p-1.5 bg-blue-50 rounded border border-blue-100">
                        <span className="text-[10px] text-blue-600 block">Restorative</span>
                        <span className="font-bold text-blue-900">{plan.coveragePercentageRestorative}%</span>
                      </div>
                      <div className="p-1.5 bg-amber-50 rounded border border-amber-100">
                        <span className="text-[10px] text-amber-600 block">Major</span>
                        <span className="font-bold text-amber-900">{plan.coveragePercentageMajor}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Specific procedure rules */}
                  {plan.coverageRules && plan.coverageRules.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-500 uppercase block mb-1">
                        Procedure-Level Rules & Preauth
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {plan.coverageRules.map(r => (
                          <span
                            key={r.procedureCode}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                              r.requiresPreauthorization
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {r.procedureCode}: {r.coveragePercentage}% {r.requiresPreauthorization && '(Preauth Req)'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Providers & Integration Adapters */}
        {activeTab === 'providers' && (
          <div className="p-5 space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Insurance Providers & Electronic Integration Adapters</h2>
                <p className="text-xs text-slate-500">
                  Provider-specific integration interfaces: HIPAA ASC X12N 837D, REST API, Clearinghouse Portal & Paper ADA
                </p>
              </div>
              <button
                onClick={() => setShowCreateProvider(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Insurance Provider</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {providers.map(prov => (
                <div key={prov.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{prov.name}</div>
                      <div className="text-xs text-slate-500 font-mono">Payer ID: {prov.payerId}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        prov.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {prov.isActive ? 'Active Adapter' : 'Inactive'}
                    </span>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-lg space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Submission Mode:</span>
                      <span className="font-bold font-mono text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 text-[10px]">
                        {prov.submissionMode}
                      </span>
                    </div>
                    {prov.contactPhone && (
                      <div className="flex justify-between text-slate-600">
                        <span className="text-slate-400">Phone:</span>
                        <span>{prov.contactPhone}</span>
                      </div>
                    )}
                    {prov.contactEmail && (
                      <div className="flex justify-between text-slate-600">
                        <span className="text-slate-400">Email:</span>
                        <span className="truncate max-w-[150px]">{prov.contactEmail}</span>
                      </div>
                    )}
                    {prov.claimsMailingAddress && (
                      <div className="text-slate-600 pt-1 border-t border-slate-200 text-[10px]">
                        <span className="text-slate-400 block">Claims Mailing:</span>
                        <span>{prov.claimsMailingAddress}</span>
                      </div>
                    )}
                  </div>

                  {prov.claimsPortalUrl && (
                    <a
                      href={prov.claimsPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Payer Claims Portal</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: Real-time Coverage & Co-Pay Estimator */}
        {activeTab === 'estimator' && (
          <div className="p-5 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Real-Time Dental Insurance & Co-Pay Estimator</h2>
              <p className="text-xs text-slate-500">
                Calculates projected deductible application, category tier percentages, annual maximum exhaustion, and patient responsibility
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Form Input */}
              <div className="lg:col-span-1 space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Patient</label>
                  <select
                    value={estimatorPatientId}
                    onChange={e => setEstimatorPatientId(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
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
                    Select Planned Procedures (CDT Codes)
                  </label>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    {[
                      { code: 'D0150', name: 'Comprehensive Oral Evaluation', fee: 4500, cat: 'Diagnostic' },
                      { code: 'D0210', name: 'Full Mouth Radiographs (18 films)', fee: 8500, cat: 'Diagnostic' },
                      { code: 'D1110', name: 'Adult Prophylaxis (Scaling & Polish)', fee: 6500, cat: 'Preventative' },
                      { code: 'D2391', name: 'Resin Composite - 1 Surface, Posterior', fee: 5500, cat: 'Restorative' },
                      { code: 'D2392', name: 'Resin Composite - 2 Surfaces, Posterior', fee: 8000, cat: 'Restorative' },
                      { code: 'D3330', name: 'Endodontic Therapy - Molar RCT', fee: 28000, cat: 'Endodontic' },
                      { code: 'D4341', name: 'Scaling & Root Planing - Per Quad', fee: 12000, cat: 'Periodontal' },
                      { code: 'D2740', name: 'Crown - Porcelain / Ceramic', fee: 38000, cat: 'Major' },
                      { code: 'D6010', name: 'Implant Body Surgical Placement', fee: 95000, cat: 'Major' },
                      { code: 'D8080', name: 'Comprehensive Orthodontic (Adolescent)', fee: 180000, cat: 'Orthodontic' },
                    ].map(proc => {
                      const isSelected = estimatorSelectedCodes.includes(proc.code);
                      return (
                        <div
                          key={proc.code}
                          onClick={() => {
                            if (isSelected) {
                              setEstimatorSelectedCodes(estimatorSelectedCodes.filter(c => c !== proc.code));
                            } else {
                              setEstimatorSelectedCodes([...estimatorSelectedCodes, proc.code]);
                            }
                          }}
                          className={`p-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${
                            isSelected
                              ? 'bg-teal-50 border-teal-300 text-teal-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div>
                            <span className="font-mono text-xs">{proc.code}</span> - {proc.name}
                            <div className="text-[10px] text-slate-500">{proc.cat}</div>
                          </div>
                          <span className="font-mono font-bold text-slate-900">LKR {proc.fee.toLocaleString()}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={handleRunEstimator}
                  disabled={estimatingLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{estimatingLoading ? 'Calculating Estimate...' : 'Calculate Benefit & Co-Pay'}</span>
                </button>
              </div>

              {/* Estimate Calculation Results */}
              <div className="lg:col-span-2 space-y-4">
                {estimatorResult ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                    {/* Header info */}
                    <div className="flex items-start justify-between pb-3 border-b border-slate-200">
                      <div>
                        <div className="font-bold text-slate-900 text-base">{estimatorResult.patientName}</div>
                        <div className="text-xs text-slate-500 font-medium">
                          Policy: {estimatorResult.policyNumber} • {estimatorResult.insuranceProviderName} ({estimatorResult.planName})
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-semibold text-slate-400 block uppercase">Calculation Date</span>
                        <span className="text-xs font-medium text-slate-700">{estimatorResult.calculationDate}</span>
                      </div>
                    </div>

                    {/* Breakdown table */}
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="p-2.5">CDT Procedure</th>
                            <th className="p-2.5 text-right">Fee</th>
                            <th className="p-2.5 text-right">Deductible</th>
                            <th className="p-2.5 text-center">Cov %</th>
                            <th className="p-2.5 text-right">Est. Insurance</th>
                            <th className="p-2.5 text-right">Est. Patient Co-Pay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {estimatorResult.lineResults.map((line, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5">
                                <span className="font-mono font-bold text-slate-800">{line.procedureCode}</span>
                                <div className="text-[10px] text-slate-500">{line.procedureName}</div>
                                {line.requiresPreauthorization && (
                                  <span className="inline-block mt-0.5 text-[9px] bg-rose-50 text-rose-700 px-1.5 py-0.2 rounded border border-rose-200 font-semibold">
                                    Preauth Required
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 text-right font-mono font-medium">
                                LKR {line.billedFee.toLocaleString()}
                              </td>
                              <td className="p-2.5 text-right font-mono text-amber-700">
                                LKR {line.deductibleApplied.toLocaleString()}
                              </td>
                              <td className="p-2.5 text-center font-bold text-slate-700">
                                {line.coveragePercentage}%
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-teal-700 bg-teal-50/20">
                                LKR {line.estimatedInsuranceCoverage.toLocaleString()}
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-900 bg-slate-50">
                                LKR {line.estimatedPatientCoPay.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Summary Totals */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase block">Total Treatment Fee</span>
                        <span className="text-base font-bold text-slate-900 font-mono mt-1 block">
                          LKR {estimatorResult.totalBilledAmount.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                        <span className="text-[10px] font-semibold text-amber-700 uppercase block">Deductible Applied</span>
                        <span className="text-base font-bold text-amber-900 font-mono mt-1 block">
                          LKR {estimatorResult.totalDeductibleApplied.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-3 bg-teal-50 rounded-xl border border-teal-200">
                        <span className="text-[10px] font-semibold text-teal-700 uppercase block">Estimated Insurance</span>
                        <span className="text-base font-bold text-teal-900 font-mono mt-1 block">
                          LKR {estimatorResult.totalEstimatedInsurance.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200">
                        <span className="text-[10px] font-semibold text-indigo-700 uppercase block">Est. Patient Co-Pay</span>
                        <span className="text-base font-bold text-indigo-900 font-mono mt-1 block">
                          LKR {estimatorResult.totalEstimatedPatientCoPay.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Legal disclaimer on estimate */}
                    <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg text-[11px] text-amber-900 flex items-start gap-2">
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>{estimatorResult.disclaimer}</div>
                    </div>
                  </div>
                ) : (
                  <div className="h-64 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Sparkles className="w-8 h-8 text-slate-300" />
                    <span className="text-xs font-semibold">
                      Select patient and procedures, then click 'Calculate Benefit & Co-Pay'
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Adjudication Modal for Pre-determinations */}
      {preauthToAdjudicate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">
                Adjudicate Preauthorization #{preauthToAdjudicate.preauthorizationNumber}
              </h3>
              <button onClick={() => setPreauthToAdjudicate(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Decision Status</label>
                <select
                  value={preauthDecision.status}
                  onChange={e => setPreauthDecision({ ...preauthDecision, status: e.target.value as any })}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                >
                  <option value="Approved">Approved</option>
                  <option value="Partially Approved">Partially Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payer Authorization Code</label>
                <input
                  type="text"
                  value={preauthDecision.authCode}
                  onChange={e => setPreauthDecision({ ...preauthDecision, authCode: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Approved Total Amount (LKR)</label>
                <input
                  type="number"
                  value={preauthDecision.approvedFee}
                  onChange={e => setPreauthDecision({ ...preauthDecision, approvedFee: parseFloat(e.target.value) || 0 })}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjudication Notes / Narrative</label>
                <textarea
                  rows={2}
                  value={preauthDecision.notes}
                  onChange={e => setPreauthDecision({ ...preauthDecision, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setPreauthToAdjudicate(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleAdjudicatePreauthConfirm}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs"
              >
                Save Decision
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateClaim && (
        <CreateClaimModal
          isOpen={showCreateClaim}
          onClose={() => setShowCreateClaim(false)}
          onSave={handleSaveClaim}
          patients={patients}
          policies={policies}
          encounters={encounters}
          invoices={invoices}
          initialPatientId={patients[0]?.id}
        />
      )}

      {showCreatePreauth && (
        <CreatePreauthModal
          isOpen={showCreatePreauth}
          onClose={() => setShowCreatePreauth(false)}
          onSave={handleSavePreauth}
          patients={patients}
          policies={policies}
          initialPatientId={patients[0]?.id}
        />
      )}

      {showCreatePolicy && (
        <CreatePolicyModal
          isOpen={showCreatePolicy}
          onClose={() => setShowCreatePolicy(false)}
          onSave={async policyData => {
            await api.createPatientPolicy(policyData);
            showToast('Patient insurance policy enrolled successfully.');
            setShowCreatePolicy(false);
            await loadInsuranceData();
          }}
          patients={patients}
          providers={providers}
          plans={plans}
        />
      )}

      {showCreateProvider && (
        <CreateProviderModal
          isOpen={showCreateProvider}
          onClose={() => setShowCreateProvider(false)}
          onSave={async provData => {
            await api.createInsuranceProvider(provData);
            showToast('Insurance provider & adapter configuration saved.');
            setShowCreateProvider(false);
            await loadInsuranceData();
          }}
        />
      )}

      {showCreatePlan && (
        <CreatePlanModal
          isOpen={showCreatePlan}
          onClose={() => setShowCreatePlan(false)}
          onSave={async planData => {
            await api.createInsurancePlan(planData);
            showToast('Insurance benefit plan saved successfully.');
            setShowCreatePlan(false);
            await loadInsuranceData();
          }}
          providers={providers}
        />
      )}

      {selectedClaim && (
        <ClaimDetailModal
          isOpen={!!selectedClaim}
          onClose={() => setSelectedClaim(null)}
          claim={selectedClaim}
          onOpenAdjudicate={c => {
            setSelectedClaim(null);
            setAdjudicatingClaim(c);
          }}
          onOpenResubmit={c => {
            setSelectedClaim(null);
            setResubmittingClaim(c);
          }}
          onOpenReconcile={c => {
            setSelectedClaim(null);
            setReconcilingClaim(c);
          }}
          onSubmitClaim={handleManualSubmitClaim}
        />
      )}

      {adjudicatingClaim && (
        <AdjudicateClaimModal
          isOpen={!!adjudicatingClaim}
          onClose={() => setAdjudicatingClaim(null)}
          onAdjudicate={handleAdjudicateClaim}
          claim={adjudicatingClaim}
        />
      )}

      {resubmittingClaim && (
        <ResubmitClaimModal
          isOpen={!!resubmittingClaim}
          onClose={() => setResubmittingClaim(null)}
          onResubmit={handleResubmitClaim}
          claim={resubmittingClaim}
        />
      )}

      {reconcilingClaim && (
        <ReconcilePaymentModal
          isOpen={!!reconcilingClaim}
          onClose={() => setReconcilingClaim(null)}
          onReconcile={handleReconcilePayment}
          claim={reconcilingClaim}
        />
      )}
    </div>
  );
};
