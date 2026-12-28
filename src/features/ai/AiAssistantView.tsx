import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  ShieldCheck,
  ShieldAlert,
  Lock,
  UserCheck,
  FileText,
  FileCheck,
  Search,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  ChevronRight,
  Send,
  Eye,
  Sliders,
  Database,
  Building,
  HelpCircle,
  FileSearch,
  MessageSquare,
  BookOpen,
  PieChart,
  Stethoscope,
  X
} from 'lucide-react';
import {
  User,
  Branch,
  Patient,
  ClinicalEncounter,
  AiProviderConfig,
  AiDraftResult,
  AiAuditRecord,
  ClinicDocumentationArticle
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface AiAssistantViewProps {
  currentUser: User;
  branches: Branch[];
  patients?: Patient[];
  encounters?: ClinicalEncounter[];
  activeBranchId?: string;
}

type ToolTab =
  | 'visits'
  | 'soap'
  | 'reports'
  | 'patientGuide'
  | 'missingInfo'
  | 'adminInsights'
  | 'recall'
  | 'docSearch'
  | 'auditLedger';

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  currentUser,
  branches,
  patients = [],
  encounters = [],
  activeBranchId
}) => {
  const [activeTab, setActiveTab] = useState<ToolTab>('visits');
  const [config, setConfig] = useState<AiProviderConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(true);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Active Draft Output
  const [currentResult, setCurrentResult] = useState<AiDraftResult | null>(null);
  const [editableDraft, setEditableDraft] = useState<string>('');

  // Signoff Modal
  const [showSignoffModal, setShowSignoffModal] = useState<boolean>(false);
  const [signoffEncounterId, setSignoffEncounterId] = useState<string>('');
  const [signoffNotes, setSignoffNotes] = useState<string>('');

  // Form states for the 8 tools
  // 1. Visits Summarizer
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id || '');
  const [maxEncounters, setMaxEncounters] = useState<number>(3);

  // 2. SOAP Note Drafter
  const [soapEncounterId, setSoapEncounterId] = useState<string>(encounters[0]?.id || '');
  const [soapComplaint, setSoapComplaint] = useState<string>('Persistent sensitivity on molar with sweet and cold foods');
  const [soapProcedures, setSoapProcedures] = useState<string>('Caries excavation, pulp protection with calcium silicate, composite resin restoration');
  const [soapObservations, setSoapObservations] = useState<string>('Deep dentinal caries on occlusal surface, vital pulp, sound periodontal support');
  const [soapTooth, setSoapTooth] = useState<string>('Tooth #16 (Occlusal)');

  // 3. Report Summarizer
  const [reportTitle, setReportTitle] = useState<string>('CBCT Cross-Sectional Scan - Right Posterior Maxilla');
  const [reportType, setReportType] = useState<string>('Radiology');
  const [reportText, setReportText] = useState<string>(
    'Cross-sectional CBCT examination of tooth #16 demonstrates radiolucency in coronal pulp horn. Distance to sinus floor is 3.5mm without cortical perforation. Schneiderian membrane appears within normal limits (thickness 1.2mm). Bone height adequate for endodontic therapy.'
  );

  // 4. Patient Friendly Explanation
  const [treatmentTitle, setTreatmentTitle] = useState<string>('Root Canal Treatment & Ceramic Crown');
  const [clinicalTerms, setClinicalTerms] = useState<string>(
    'Irreversible pulpitis secondary to deep dentinal caries on tooth #16 with periapical periodontitis'
  );
  const [altOptions, setAltOptions] = useState<string>('Tooth extraction and single implant or bridge');
  const [estVisits, setEstVisits] = useState<number>(2);

  // 5. Missing Info Detector
  const [scanNotes, setScanNotes] = useState<string>(
    'Patient attended for tooth filling. Numbed upper quadrant. Removed decay and placed composite restoration. Discharged home.'
  );

  // 6. Admin Insights
  const [adminReportType, setAdminReportType] = useState<string>('PracticeGrowthAndRevenue');
  const [adminTimeframe, setAdminTimeframe] = useState<string>('CurrentMonth');

  // 7. Recall Drafter
  const [recallPatientId, setRecallPatientId] = useState<string>(patients[0]?.id || '');
  const [recallType, setRecallType] = useState<string>('Routine6MonthPreventiveHygiene');
  const [recallChannel, setRecallChannel] = useState<'SMS' | 'WhatsApp' | 'Email'>('WhatsApp');

  // 8. Doc Search
  const [docQuery, setDocQuery] = useState<string>('autoclave biological spore monitoring temperature holding time');
  const [docCategory, setDocCategory] = useState<string>('');

  // 9. Audit Ledger State
  const [auditRecords, setAuditRecords] = useState<AiAuditRecord[]>([]);

  // Load config & audit on mount
  const loadConfig = async () => {
    try {
      setLoadingConfig(true);
      const res = await api.getAiConfig();
      setConfig(res);
    } catch (err: unknown) {
      console.error('Failed to load AI config:', err);
    } finally {
      setLoadingConfig(false);
    }
  };

  const loadAuditRecords = async () => {
    try {
      const records = await api.getAiAuditRecords();
      setAuditRecords(records);
    } catch (err: unknown) {
      console.error('Failed to load AI audit records:', err);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  useEffect(() => {
    if (activeTab === 'auditLedger') {
      loadAuditRecords();
    }
  }, [activeTab]);

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    try {
      setActionLoading(true);
      const updated = await api.updateAiConfig({
        provider: config.provider,
        isEnabled: config.isEnabled,
        modelName: config.modelName,
        apiEndpoint: config.apiEndpoint,
        requireClinicianSignoff: config.requireClinicianSignoff,
        anonymizeHealthData: config.anonymizeHealthData,
        verifyPatientConsent: config.verifyPatientConsent,
        allowExternalApiCalls: config.allowExternalApiCalls
      });
      setConfig(updated);
      setShowConfigModal(false);
      setSuccessMessage('AI Provider configuration and privacy safeguards updated successfully.');
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to update AI configuration.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerate = async (generator: () => Promise<AiDraftResult>) => {
    try {
      setActionLoading(true);
      setError(null);
      setCurrentResult(null);
      const res = await generator();
      setCurrentResult(res);
      setEditableDraft(res.draftText);
      setSignoffEncounterId(soapEncounterId || encounters[0]?.id || '');
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'AI generation failed. Please try again or use clinical heuristics.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editableDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplySignoff = async (action: 'ApprovedAndApplied' | 'ModifiedAndApplied' | 'Rejected') => {
    if (!currentResult?.auditRecordId) {
      setError('No active audit record associated with this draft.');
      return;
    }

    try {
      setActionLoading(true);
      await api.applyAiDraftToRecord({
        auditRecordId: currentResult.auditRecordId,
        targetEntity: 'ClinicalEncounter',
        targetEntityId: signoffEncounterId || 'general',
        finalClinicianContent: editableDraft,
        action,
        clinicianNotes: signoffNotes
      });

      setShowSignoffModal(false);
      setSuccessMessage(`Clinician verification logged (${action}). Appended to immutable clinical encounter record.`);
      setTimeout(() => setSuccessMessage(null), 5000);
      loadAuditRecords();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to apply clinician signoff.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Top Banner: Optional Controlled Integration Notice */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-xl shadow-xs">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-gray-900">Clinical & Practice AI Assistant</h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Optional & Controlled Layer
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Draft clinical visit summaries, SOAP notes, report analysis, treatment explanations, and approved documentation search.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center space-x-2 px-3.5 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span>AI Provider & Safeguards</span>
          </button>
        </div>
      </div>

      {/* Safety & Non-Dependency Safeguards Banner */}
      <div className="p-4 rounded-xl border bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 text-blue-950 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <ShieldCheck className="w-5 h-5 text-indigo-600 flex-shrink-0" />
          <div>
            <span className="font-bold text-sm text-indigo-950">Strict Clinical Safeguards Enforced:</span>
            <p className="text-gray-600 mt-0.5">
              1. Never invents examination findings or diagnoses. 2. All outputs remain marked as unverified drafts. 3. Zero automated prescription of medications. 4. Patient identifiers de-identified prior to inference. 5. Core clinical and billing workflows function independently if AI is disabled.
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-[11px] font-bold text-indigo-900 bg-white/80 px-3 py-1.5 rounded-lg border border-blue-200 shrink-0">
          <span>Provider: {config?.provider ?? 'InternalHeuristic'}</span>
          <span className="text-gray-300">|</span>
          <span className={config?.isEnabled ? 'text-emerald-600' : 'text-gray-400'}>
            {config?.isEnabled ? '● Active' : '○ Disabled'}
          </span>
        </div>
      </div>

      {/* Alert Notifications */}
      {successMessage && (
        <div className="flex items-center space-x-3 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          <div className="flex-1 font-medium">{successMessage}</div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <div className="flex-1 font-medium">{error}</div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Navigation Tabs for the 8 Features + Audit */}
        <div className="lg:col-span-4 space-y-2">
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm space-y-1">
            <div className="px-3 py-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Clinical Assistance Tools
            </div>

            <button
              onClick={() => setActiveTab('visits')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'visits' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Clock className="w-4 h-4" />
                <span>1. Summarize Previous Visits</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('soap')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'soap' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <FileText className="w-4 h-4" />
                <span>2. Draft SOAP Clinical Note</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'reports' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <FileSearch className="w-4 h-4" />
                <span>3. Summarize Dental Reports</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('patientGuide')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'patientGuide' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <HelpCircle className="w-4 h-4" />
                <span>4. Patient-Friendly Treatment Guide</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('missingInfo')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'missingInfo' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <AlertTriangle className="w-4 h-4" />
                <span>5. Note Gap & Missing Info Check</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <div className="px-3 pt-3 pb-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Practice Management & Protocols
            </div>

            <button
              onClick={() => setActiveTab('adminInsights')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'adminInsights' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <PieChart className="w-4 h-4" />
                <span>6. Administrative Practice Insights</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('recall')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'recall' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <MessageSquare className="w-4 h-4" />
                <span>7. Draft Recall & Follow-ups</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('docSearch')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'docSearch' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <BookOpen className="w-4 h-4" />
                <span>8. Approved Protocol Search (RAG)</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <div className="px-3 pt-3 pb-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Governance & Governance
            </div>

            <button
              onClick={() => setActiveTab('auditLedger')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'auditLedger' ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <ShieldCheck className="w-4 h-4" />
                <span>AI Audit Ledger & Signoffs</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>
          </div>
        </div>

        {/* Right Side: Tool Workspace & Output Box */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Tool Form Panel */}
          {activeTab !== 'auditLedger' && (
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
              {/* Tool 1: Visits Summarizer */}
              {activeTab === 'visits' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Summarize Historical Dental Visits</h3>
                  <p className="text-xs text-gray-500">
                    Constructs a chronological progression timeline of previous encounters, treatments, procedures, and complaints.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Select Patient</label>
                      <select
                        value={selectedPatientId}
                        onChange={e => setSelectedPatientId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        {patients.map(p => (
                          <option key={p.id} value={p.id}>{p.firstName} {p.lastName} ({p.patientNumber})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Max Historical Visits</label>
                      <select
                        value={maxEncounters}
                        onChange={e => setMaxEncounters(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        <option value={3}>3 Most Recent Visits</option>
                        <option value={5}>5 Most Recent Visits</option>
                        <option value={10}>10 Most Recent Visits</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.summarizeVisitsAi({ patientId: selectedPatientId, maxEncountersCount: maxEncounters }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Synthesizing Records...' : 'Generate Visits Summary'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 2: SOAP Drafter */}
              {activeTab === 'soap' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Draft SOAP Clinical Note</h3>
                  <p className="text-xs text-gray-500">
                    Assists clinicians by drafting structured Subjective, Objective, Assessment, and Plan notes based on examination findings.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Target Tooth / Site</label>
                      <input
                        type="text"
                        value={soapTooth}
                        onChange={e => setSoapTooth(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Chief Complaint</label>
                      <input
                        type="text"
                        value={soapComplaint}
                        onChange={e => setSoapComplaint(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="text-xs">
                    <label className="block font-medium text-gray-700 mb-1">Dentist Observations & Examination</label>
                    <textarea
                      value={soapObservations}
                      onChange={e => setSoapObservations(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="text-xs">
                    <label className="block font-medium text-gray-700 mb-1">Procedures Performed</label>
                    <textarea
                      value={soapProcedures}
                      onChange={e => setSoapProcedures(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.draftClinicalNoteAi({
                        encounterId: soapEncounterId,
                        chiefComplaint: soapComplaint,
                        proceduresPerformed: soapProcedures,
                        dentistObservations: soapObservations,
                        toothSurfaces: soapTooth
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Drafting Note...' : 'Draft SOAP Clinical Note'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 3: Report Summarizer */}
              {activeTab === 'reports' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Summarize Uploaded Dental Reports</h3>
                  <p className="text-xs text-gray-500">
                    Extracts key findings from radiographic, biopsy, or laboratory reports into an executive clinical summary.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Report Title</label>
                      <input
                        type="text"
                        value={reportTitle}
                        onChange={e => setReportTitle(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Report Category</label>
                      <select
                        value={reportType}
                        onChange={e => setReportType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        <option value="Radiology">Radiology / CBCT / OPG</option>
                        <option value="Histopathology">Histopathology / Biopsy</option>
                        <option value="Hematology">Hematology / Blood Profile</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-xs">
                    <label className="block font-medium text-gray-700 mb-1">Report Narrative Text</label>
                    <textarea
                      value={reportText}
                      onChange={e => setReportText(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.summarizeDentalReportAi({
                        reportTitle,
                        reportType,
                        reportText
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Analyzing Report...' : 'Summarize Dental Report'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 4: Patient Friendly Explanation */}
              {activeTab === 'patientGuide' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Prepare Patient-Friendly Treatment Explanation</h3>
                  <p className="text-xs text-gray-500">
                    Translates complex clinical terminology and procedures into clear, reassuring language for patients and guardians.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Treatment Title</label>
                      <input
                        type="text"
                        value={treatmentTitle}
                        onChange={e => setTreatmentTitle(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Estimated Visits</label>
                      <input
                        type="number"
                        value={estVisits}
                        onChange={e => setEstVisits(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="text-xs">
                    <label className="block font-medium text-gray-700 mb-1">Clinical Diagnosis & Terminology</label>
                    <textarea
                      value={clinicalTerms}
                      onChange={e => setClinicalTerms(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="text-xs">
                    <label className="block font-medium text-gray-700 mb-1">Alternative Options Discussed</label>
                    <input
                      type="text"
                      value={altOptions}
                      onChange={e => setAltOptions(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.explainTreatmentAi({
                        treatmentTitle,
                        clinicalTerminology: clinicalTerms,
                        alternativeOptions: altOptions,
                        estimatedVisits: estVisits
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Drafting Guide...' : 'Generate Layman Guide'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 5: Missing Info Detector */}
              {activeTab === 'missingInfo' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Suggest Missing Information in Clinical Notes</h3>
                  <p className="text-xs text-gray-500">
                    Scans procedure notes against clinical record standards (anesthesia dosage, tooth surfaces, post-op instructions, medical history review).
                  </p>
                  <div className="text-xs pt-1">
                    <label className="block font-medium text-gray-700 mb-1">Procedure Notes to Inspect</label>
                    <textarea
                      value={scanNotes}
                      onChange={e => setScanNotes(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-xs"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.detectMissingClinicalInfoAi({
                        procedureNotes: scanNotes,
                        visitType: 'Restorative'
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Auditing Notes...' : 'Scan for Documentation Gaps'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 6: Admin Report Insights */}
              {activeTab === 'adminInsights' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Generate Administrative Reports from Authorized Data</h3>
                  <p className="text-xs text-gray-500">
                    Synthesizes authorized practice KPIs, chair utilization, and revenue breakdowns into an executive narrative.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Report Category</label>
                      <select
                        value={adminReportType}
                        onChange={e => setAdminReportType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        <option value="PracticeGrowthAndRevenue">Practice Growth & Revenue Overview</option>
                        <option value="ChairAndDentistUtilization">Chair & Dentist Utilization Rate</option>
                        <option value="PreventiveHygieneRecallHealth">Preventive Hygiene & Recalls</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Timeframe</label>
                      <select
                        value={adminTimeframe}
                        onChange={e => setAdminTimeframe(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        <option value="CurrentMonth">Current Month</option>
                        <option value="LastQuarter">Last Quarter (Q3 2026)</option>
                        <option value="YearToDate">Year-to-Date (2026)</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.generateAdminReportInsightAi({
                        reportType: adminReportType,
                        timeframe: adminTimeframe
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Aggregating Data...' : 'Generate Practice Narrative'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 7: Recall & Follow-ups */}
              {activeTab === 'recall' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Draft Recall & Follow-up Communications</h3>
                  <p className="text-xs text-gray-500">
                    Prepares warm, compliant, and personalized follow-up or preventive hygiene messages formatted for SMS, WhatsApp, or Email.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Select Patient</label>
                      <select
                        value={recallPatientId}
                        onChange={e => setRecallPatientId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        {patients.map(p => (
                          <option key={p.id} value={p.id}>{p.firstName} {p.lastName} ({p.phone})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Preferred Channel</label>
                      <select
                        value={recallChannel}
                        onChange={e => setRecallChannel(e.target.value as any)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      >
                        <option value="WhatsApp">WhatsApp (Formatted with emojis)</option>
                        <option value="SMS">SMS (160 Characters Safe)</option>
                        <option value="Email">Email (Formal letter)</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.draftRecallMessageAi({
                        patientId: recallPatientId,
                        recallType,
                        preferredChannel: recallChannel
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Drafting Message...' : 'Draft Recall Message'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tool 8: Approved Protocol Search */}
              {activeTab === 'docSearch' && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">Search Approved Clinic Documentation</h3>
                  <p className="text-xs text-gray-500">
                    Assists dental nurses, assistants, and dentists in querying approved standard operating procedures, infection control protocols, and clinical standards.
                  </p>
                  <div className="text-xs pt-1">
                    <label className="block font-medium text-gray-700 mb-1">Search Keywords or Query</label>
                    <input
                      type="text"
                      value={docQuery}
                      onChange={e => setDocQuery(e.target.value)}
                      placeholder="e.g. autoclave holding time, anaphylaxis adrenaline dose, crown impression dual cord"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleGenerate(() => api.searchApprovedDocumentationAi({
                        query: docQuery,
                        category: docCategory || undefined
                      }))}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{actionLoading ? 'Searching Approved Docs...' : 'Search Approved Protocols'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DRAFT OUTPUT WORKSPACE (Visible whenever result is generated) */}
          {activeTab !== 'auditLedger' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gray-50 p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider flex items-center">
                    <AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-700" />
                    Preliminary AI Draft
                  </span>
                  {currentResult && (
                    <span className="text-xs text-gray-500">
                      via {currentResult.provider} ({currentResult.model})
                    </span>
                  )}
                </div>

                {currentResult && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleCopy}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg transition"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      onClick={() => setShowSignoffModal(true)}
                      className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Verify & Apply to Record</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Draft Warning Banner */}
              <div className="p-3 bg-amber-50/70 border-b border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
                <span className="font-medium">
                  {currentResult?.warningDisclaimer ||
                    'AI-generated content is strictly preliminary and must be reviewed, verified, and signed off by a licensed clinician before entering medical records.'}
                </span>
              </div>

              {/* Output Content */}
              <div className="p-4">
                {currentResult ? (
                  <textarea
                    value={editableDraft}
                    onChange={e => setEditableDraft(e.target.value)}
                    rows={14}
                    className="w-full p-3 font-mono text-xs border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none leading-relaxed"
                  />
                ) : (
                  <div className="py-16 text-center text-gray-400 text-xs space-y-2">
                    <Bot className="w-8 h-8 text-gray-300 mx-auto" />
                    <p>Select any clinical or administrative tool on the left and click Generate.</p>
                    <p className="text-[11px] text-gray-400">All responses will be presented here as reviewable drafts.</p>
                  </div>
                )}
              </div>

              {/* Guardrail verification indicators */}
              {currentResult && (
                <div className="p-3 bg-gray-50 border-t border-gray-200 text-[11px] text-gray-600 flex flex-wrap items-center justify-between gap-4 font-mono">
                  <div className="flex items-center space-x-4">
                    <span>
                      PII Tokens Masked:{' '}
                      <strong className="text-gray-900">{currentResult.piiTokensMaskedCount}</strong>
                    </span>
                    <span>
                      Consent Verified:{' '}
                      <strong className="text-emerald-700">
                        {currentResult.patientConsentVerified ? 'Yes' : 'Consent Advisory'}
                      </strong>
                    </span>
                    <span>
                      Latency: <strong className="text-gray-900">{currentResult.executionDurationMs}ms</strong>
                    </span>
                  </div>
                  <div>
                    Audit ID: <span className="text-gray-500 truncate">{currentResult.auditRecordId.slice(0, 12)}...</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 9: AI AUDIT LEDGER */}
          {activeTab === 'auditLedger' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <span>Immutable AI Audit & Governance Ledger</span>
                  </h3>
                  <button
                    onClick={loadAuditRecords}
                    className="p-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Every AI inference, de-identification event, clinician review, and applied record modification is permanently recorded with SHA-256 seal integrity.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs text-gray-700">
                  <thead className="bg-gray-50 border-b border-gray-200 uppercase font-bold text-[10px] text-gray-500 tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Feature</th>
                      <th className="py-3 px-4">Clinician / Operator</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">PII Masked</th>
                      <th className="py-3 px-4">Clinician Action</th>
                      <th className="py-3 px-4 text-right">Seal Checksum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {auditRecords.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          No AI audit records logged yet.
                        </td>
                      </tr>
                    ) : (
                      auditRecords.map(aud => (
                        <tr key={aud.key} className="hover:bg-gray-50 transition">
                          <td className="py-3 px-4 font-mono text-[11px] text-gray-600 whitespace-nowrap">
                            {new Date(aud.createdDateTime).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-semibold text-gray-900">
                            {aud.featureKey}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-medium text-gray-800">{aud.userName}</span>
                            <span className="text-[10px] text-gray-400 block">{aud.userRole}</span>
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-800">
                            {aud.patientName || 'De-Identified'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">
                              {aud.piiTokensMaskedCount} tokens
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              aud.clinicianAction === 'ApprovedAndApplied'
                                ? 'bg-emerald-100 text-emerald-800'
                                : aud.clinicianAction === 'ModifiedAndApplied'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {aud.clinicianAction}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[9px]">
                              <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                              {aud.recordChecksum.slice(0, 8)}...
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: AI Provider & Privacy Configuration */}
      {showConfigModal && config && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2">
                <Sliders className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-gray-900">AI Provider & Governance Settings</h3>
              </div>
              <button onClick={() => setShowConfigModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateConfig} className="space-y-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-gray-900 block">Enable Optional AI Layer</span>
                  <span className="text-[11px] text-gray-500">Core clinical charting and billing operate normally if disabled</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.isEnabled}
                  onChange={e => setConfig({ ...config, isEnabled: e.target.checked })}
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Supported Provider</label>
                  <select
                    value={config.provider}
                    onChange={e => setConfig({ ...config, provider: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="InternalHeuristic">Internal Clinical Heuristics (Offline Safe)</option>
                    <option value="OpenAI">OpenAI (Direct API)</option>
                    <option value="AzureOpenAI">Azure OpenAI (HIPAA Compliant)</option>
                    <option value="AnthropicClaude">Anthropic Claude</option>
                    <option value="GoogleGemini">Google Gemini Medical</option>
                    <option value="OllamaLocal">Ollama (On-Premises / Air-Gapped)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Model</label>
                  <input
                    type="text"
                    value={config.modelName}
                    onChange={e => setConfig({ ...config, modelName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">API Key / Integration Token</label>
                <input
                  type="password"
                  placeholder="Enter new API key to update..."
                  onChange={e => setConfig({ ...config, maskedApiKey: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  Current key: {config.maskedApiKey || 'None'}
                </span>
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <span className="font-bold text-gray-800 block text-xs">Statutory Safeguards (Regulatory Mandated):</span>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.requireClinicianSignoff}
                    disabled
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="font-medium text-gray-700">Require Licensed Clinician Verification & Sign-off</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.anonymizeHealthData}
                    onChange={e => setConfig({ ...config, anonymizeHealthData: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="font-medium text-gray-700">De-Identify Health Data (Scrub Name, Phone, NIC, Email before call)</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.verifyPatientConsent}
                    onChange={e => setConfig({ ...config, verifyPatientConsent: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="font-medium text-gray-700">Verify Patient Consent for Data Processing</span>
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Clinician Verification & Signoff */}
      {showSignoffModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2">
                <UserCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-gray-900">Clinician Review & Signoff</h3>
              </div>
              <button onClick={() => setShowSignoffModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-gray-600">
                As the attending licensed clinician, you must verify that the content is accurate and grounded in your examination. The content will be permanently appended to the encounter notes with your credentials.
              </p>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Target Clinical Encounter</label>
                <select
                  value={signoffEncounterId}
                  onChange={e => setSignoffEncounterId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                >
                  {encounters.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.encounterNumber} - {e.patientName} ({e.date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Final Clinician Content (Review & Edit)</label>
                <textarea
                  value={editableDraft}
                  onChange={e => setEditableDraft(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Clinician Inspection Notes</label>
                <input
                  type="text"
                  value={signoffNotes}
                  onChange={e => setSignoffNotes(e.target.value)}
                  placeholder="e.g. Findings confirmed during microscopic inspection"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900">
                <span className="font-bold block">Attending Clinician:</span>
                <span>{currentUser.name} ({currentUser.specialization || currentUser.role})</span>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleApplySignoff('Rejected')}
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg"
                >
                  Reject Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleApplySignoff('ModifiedAndApplied')}
                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg"
                >
                  Modified & Sign-off
                </button>
                <button
                  type="button"
                  onClick={() => handleApplySignoff('ApprovedAndApplied')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-sm"
                >
                  Approve & Sign-off
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
