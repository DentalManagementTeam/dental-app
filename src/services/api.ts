/**
 * DentFlow Frontend API Client
 * Connects to /api/v1 REST endpoints with active operator header
 */

import {
  Branch,
  DentalChair,
  User,
  Patient,
  Appointment,
  ToothRecord,
  TreatmentPlan,
  ApproveTreatmentPlanPayload,
  RecordProcedurePerformedPayload,
  ClinicalEncounter,
  EncounterStatus,
  LinkEncounterModulesPayload,
  Prescription,
  PrescriptionItem,
  MedicationCatalogItem,
  SafetyCheckResult,
  Invoice,
  Payment,
  PaymentAllocation,
  PaymentPlan,
  PatientBillingSummary,
  InventoryItem,

  SterilizationCycle,
  SterilizationEquipment,
  EquipmentMaintenanceRecord,
  InstrumentSet,
  InstrumentItem,
  InstrumentEncounterUsage,
  SterilizationOverviewSummary,
  DentalLabCase,
  LabProvider,
  LabCaseCommunication,
  LabCaseStatusHistory,
  LabCaseOverviewSummary,
  ClinicalDocument,
  DocumentAnnotation,
  DocumentVersion,
  DicomMetadata,
  RecallRecord,
  RecallCommunicationLog,
  RecallTemplate,
  RecallOverviewSummary,
  AutomatedRecallScanResult,
  AuditLog,
  ToothSurfaceFinding,
  ToothCondition,
  InsuranceProvider,
  InsurancePlan,
  PatientInsurancePolicy,
  PreauthorizationRequest,
  DentalClaim,
  InsuranceEstimateResult,
  InsuranceOverviewSummary,
  DentalReferral,
  ReferralCommunication,
  SpecialistDirectoryEntry,
  ReferralOverviewSummary,
  DentistProfile,
  StaffProfile,
  StaffWorkSchedule,
  StaffLeave,
  StaffAttendance,
  StaffPayroll,
  StaffDocument,
  StaffPerformanceReport,
  StaffOverviewSummary,
  BranchOperatingHour,
  BranchSettings,
  BranchPricingRule,
  StockTransfer,
  StockTransferItem,
  CrossBranchAccessLog,
  BranchPerformanceItem,
  ConsolidatedBranchPerformance,
  ReportFilter,
  ReportExportRequest,
  ExportResult,
  PatientAnalyticsReport,
  AppointmentAnalyticsReport,
  ClinicalAnalyticsReport,
  FinancialAnalyticsReport,
  InventoryAnalyticsReport,
  NotificationMessage,
  NotificationDeliveryLog,
  NotificationTemplate,
  UserNotificationPreference,
  NotificationOverviewStats,
  NotificationEventDefinition,
  DispatchNotificationRequest,
  RetryDeliveryResult,
  ConsentCategory,
  ConsentFormTemplate,
  PatientConsentRecord,
  ConsentAuditEntry,
  CreateConsentRecordPayload,
  WithdrawConsentPayload,
  LegalHoldPayload,
  ConsentComplianceOverview,
  ClinicMasterSettings,
  UpdateClinicSettingsPayload,
  TriggerBackupResult,
  SchemaAuditReport,
  AuditFilter,
  AuditLogEntry,
  CreateAuditLogRequest,
  TrackSensitiveAccessRequest,
  AmendClinicalNoteRequest,
  ClinicalNoteAmendment,
  ReversePaymentRequest,
  PaymentReversal,
  VoidInvoiceRequest,
  InvoiceVoidRecord,
  IntegrityCheckResult,
  AuditPagedResult,
  AiProviderConfig,
  UpdateAiConfigPayload,
  AiDraftResult,
  SummarizeVisitsPayload,
  DraftClinicalNotePayload,
  SummarizeDentalReportPayload,
  GeneratePatientFriendlyExplanationPayload,
  DetectMissingClinicalInfoPayload,
  GenerateAdminReportInsightPayload,
  DraftRecallMessagePayload,
  SearchApprovedDocumentationPayload,
  ClinicDocumentationArticle,
  ApplyAiDraftPayload,
  AiAuditRecord,
  PagedResult,
  SystemPerformanceMetrics,
  BackupRestorationTestResult,
} from '../types/dental';

let sessionRedirected = false;

class ApiService {
  private operatorName = 'Dr. Rohan Wickramasinghe';
  private userRole = 'Clinic Owner';
  private userId = 'u-admin';

  public setOperator(name: string) {
    this.operatorName = name;
  }

  public setUserContext(name: string, role: string, id: string) {
    this.operatorName = name;
    this.userRole = role;
    this.userId = id;
  }

  public getOperator(): string {
    return this.operatorName;
  }

  public getUserRole(): string {
    return this.userRole;
  }

  public getUserId(): string {
    return this.userId;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {}),
    };
    const token = localStorage.getItem('dentflow_access_token');
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`/api/v1${endpoint}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) sessionRedirected = false;
    if (res.status === 401 && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/refresh')) {
      const hadToken = !!localStorage.getItem('dentflow_access_token');
      localStorage.removeItem('dentflow_access_token');
      localStorage.removeItem('dentflow_user');
      // One reload only. A burst of 401s, or a page that is already signed out, must not assign('/') again.
      if (hadToken && !sessionRedirected) {
        sessionRedirected = true;
        window.location.assign('/');
      }
    }
    if (!res.ok || data.success === false) {
      throw new Error(data.error || data.message || `HTTP error ${res.status}`);
    }

    return data.data as T;
  }


  // Branches & Chairs
  async getBranches(): Promise<Branch[]> {
    return this.request<Branch[]>('/branches');
  }

  async getBranchById(id: string): Promise<Branch> {
    return this.request<Branch>(`/branches/${id}`);
  }

  async saveBranch(data: Partial<Branch>): Promise<Branch> {
    return this.request<Branch>('/branches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBranchSettings(branchId: string, settings: BranchSettings): Promise<Branch> {
    return this.request<Branch>(`/branches/${branchId}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  }

  async getBranchPricingRules(branchId?: string, procedureCode?: string): Promise<BranchPricingRule[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (procedureCode) params.append('procedureCode', procedureCode);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<BranchPricingRule[]>(`/branches/pricing-rules${q}`);
  }

  async saveBranchPricingRule(rule: Partial<BranchPricingRule>): Promise<BranchPricingRule> {
    return this.request<BranchPricingRule>('/branches/pricing-rules', {
      method: 'POST',
      body: JSON.stringify(rule),
    });
  }

  async deleteBranchPricingRule(id: string): Promise<boolean> {
    return this.request<boolean>(`/branches/pricing-rules/${id}`, {
      method: 'DELETE',
    });
  }

  async resolveProcedurePrice(
    branchId: string,
    procedureCode: string,
    defaultBasePrice = 0
  ): Promise<{
    procedureCode: string;
    procedureName: string;
    branchId: string;
    basePrice: number;
    finalPrice: number;
    hasBranchOverride: boolean;
    overrideRuleId?: string;
    overrideNotes?: string;
  }> {
    return this.request(
      `/branches/${branchId}/resolve-price?procedureCode=${encodeURIComponent(procedureCode)}&defaultBasePrice=${defaultBasePrice}`
    );
  }

  async getStockTransfers(sourceBranchId?: string, destinationBranchId?: string, status?: string): Promise<StockTransfer[]> {
    const params = new URLSearchParams();
    if (sourceBranchId) params.append('sourceBranchId', sourceBranchId);
    if (destinationBranchId) params.append('destinationBranchId', destinationBranchId);
    if (status) params.append('status', status);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StockTransfer[]>(`/branches/stock-transfers${q}`);
  }

  async getStockTransferById(id: string): Promise<StockTransfer> {
    return this.request<StockTransfer>(`/branches/stock-transfers/${id}`);
  }

  async createStockTransfer(payload: {
    sourceBranchId: string;
    destinationBranchId: string;
    requestedBy: string;
    notes?: string;
    items: StockTransferItem[];
  }): Promise<StockTransfer> {
    return this.request<StockTransfer>('/branches/stock-transfers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateStockTransferStatus(
    id: string,
    payload: { status: string; actionBy: string; trackingNumber?: string; notes?: string }
  ): Promise<StockTransfer> {
    return this.request<StockTransfer>(`/branches/stock-transfers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async getCrossBranchLogs(patientId?: string, accessingBranchId?: string): Promise<CrossBranchAccessLog[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (accessingBranchId) params.append('accessingBranchId', accessingBranchId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<CrossBranchAccessLog[]>(`/branches/cross-branch-logs${q}`);
  }

  async logCrossBranchAccess(payload: {
    patientId: string;
    accessingBranchId: string;
    accessReason: string;
    clinicalModulesViewed: string;
  }): Promise<CrossBranchAccessLog> {
    return this.request<CrossBranchAccessLog>('/branches/cross-branch-logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getConsolidatedBranchPerformance(): Promise<ConsolidatedBranchPerformance> {
    return this.request<ConsolidatedBranchPerformance>('/branches/consolidated-performance');
  }

  async getChairs(branchId?: string): Promise<DentalChair[]> {
    const query = branchId ? `?branchId=${branchId}` : '';
    return this.request<DentalChair[]>(`/chairs${query}`);
  }

  // Users
  async getUsers(branchId?: string): Promise<User[]> {
    const query = branchId ? `?branchId=${branchId}` : '';
    return this.request<User[]>(`/users${query}`);
  }

  // Patients
  async getPatients(search?: string, branchId?: string): Promise<Patient[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (branchId) params.append('branchId', branchId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<Patient[]>(`/patients${qs}`);
  }

  async getPatientById(id: string): Promise<Patient> {
    return this.request<Patient>(`/patients/${id}`);
  }

  async createPatient(patientData: Omit<Patient, 'id' | 'patientNumber' | 'registrationDate' | 'balanceDue' | 'status'>): Promise<Patient> {
    return this.request<Patient>('/patients', {
      method: 'POST',
      body: JSON.stringify(patientData),
    });
  }

  async updatePatient(id: string, updates: Partial<Patient>): Promise<Patient> {
    return this.request<Patient>(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async updateMedicalHistory(
    patientId: string,
    data: {
      medicalHistory: any;
      medicalAlerts: string[];
      allergies: string[];
      medications: string[];
    }
  ): Promise<Patient> {
    return this.request<Patient>(`/patients/${patientId}/medical-history`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePatient(id: string): Promise<boolean> {
    const res = await this.request<{ success: boolean }>(`/patients/${id}`, {
      method: 'DELETE',
    });
    return res.success;
  }

  // Appointments
  async getAppointments(filters?: { date?: string; branchId?: string; dentistId?: string; status?: string }): Promise<Appointment[]> {
    const params = new URLSearchParams();
    if (filters?.date) params.append('date', filters.date);
    if (filters?.branchId) params.append('branchId', filters.branchId);
    if (filters?.dentistId) params.append('dentistId', filters.dentistId);
    if (filters?.status) params.append('status', filters.status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<Appointment[]>(`/appointments${qs}`);
  }

  async createAppointment(data: Omit<Appointment, 'id' | 'appointmentNumber'>): Promise<Appointment> {
    return this.request<Appointment>('/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAppointmentStatus(id: string, status: Appointment['status']): Promise<Appointment> {
    return this.request<Appointment>(`/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Tooth Chart
  async getPatientChart(patientId: string): Promise<ToothRecord[]> {
    return this.request<ToothRecord[]>(`/patients/${patientId}/chart`);
  }

  async updateToothFinding(
    patientId: string,
    toothNumber: number,
    surfaceFinding: ToothSurfaceFinding,
    generalCondition: ToothCondition,
    notes: string,
    finding?: Partial<import('../types/dental').ToothFinding>
  ): Promise<ToothRecord> {
    return this.request<ToothRecord>(`/patients/${patientId}/chart/findings`, {
      method: 'POST',
      body: JSON.stringify({ toothNumber, surfaceFinding, generalCondition, notes, finding }),
    });
  }

  async deleteToothFinding(patientId: string, toothNumber: number, findingId: string): Promise<ToothRecord> {
    return this.request<ToothRecord>(`/patients/${patientId}/chart/findings/${toothNumber}/${findingId}`, {
      method: 'DELETE',
    });
  }

  async updatePeriodontal(patientId: string, toothNumber: number, depths: NonNullable<ToothRecord['periodontalDepths']>): Promise<ToothRecord> {
    return this.request<ToothRecord>(`/patients/${patientId}/chart/periodontal`, {
      method: 'PUT',
      body: JSON.stringify({ toothNumber, depths }),
    });
  }

  // Clinical Encounters
  async getEncounters(patientId?: string): Promise<ClinicalEncounter[]> {
    const qs = patientId ? `?patientId=${patientId}` : '';
    return this.request<ClinicalEncounter[]>(`/encounters${qs}`);
  }

  async getEncounterById(id: string): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}`);
  }

  async createEncounter(data: Partial<ClinicalEncounter>): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>('/encounters', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEncounter(id: string, data: Partial<ClinicalEncounter>): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateEncounterStatus(id: string, status: EncounterStatus): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  }

  async linkEncounterModules(id: string, payload: LinkEncounterModulesPayload): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}/link-modules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async signEncounter(id: string, licenseNumber?: string): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}/sign`, {
      method: 'POST',
      body: JSON.stringify({ licenseNumber }),
    });
  }

  async amendEncounter(id: string, reasonForAmendment: string, amendedText: string, licenseNumber?: string): Promise<ClinicalEncounter> {
    return this.request<ClinicalEncounter>(`/encounters/${id}/amend`, {
      method: 'POST',
      body: JSON.stringify({ reasonForAmendment, amendedText, licenseNumber }),
    });
  }

  // Treatment Plans
  async getTreatmentPlans(patientId?: string): Promise<TreatmentPlan[]> {
    const qs = patientId ? `?patientId=${patientId}` : '';
    return this.request<TreatmentPlan[]>(`/treatment-plans${qs}`);
  }

  async getTreatmentPlanById(id: string): Promise<TreatmentPlan> {
    return this.request<TreatmentPlan>(`/treatment-plans/${id}`);
  }

  async createTreatmentPlan(data: Omit<TreatmentPlan, 'id' | 'planNumber'>): Promise<TreatmentPlan> {
    return this.request<TreatmentPlan>('/treatment-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTreatmentPlan(id: string, data: Partial<TreatmentPlan>, changeReason?: string): Promise<TreatmentPlan> {
    return this.request<TreatmentPlan>(`/treatment-plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...data, changeReason }),
    });
  }

  async approveTreatmentPlan(id: string, payload: string | ApproveTreatmentPlanPayload): Promise<TreatmentPlan> {
    const body = typeof payload === 'string' ? { signature: payload } : payload;
    return this.request<TreatmentPlan>(`/treatment-plans/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async recordProcedurePerformed(
    planId: string,
    itemId: string,
    payload: RecordProcedurePerformedPayload
  ): Promise<TreatmentPlan> {
    return this.request<TreatmentPlan>(`/treatment-plans/${planId}/items/${itemId}/record-procedure`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Prescriptions & Medications
  async getPrescriptions(patientId?: string, encounterId?: string, status?: string): Promise<Prescription[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (encounterId) params.append('encounterId', encounterId);
    if (status) params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<Prescription[]>(`/prescriptions${qs}`);
  }

  async getPrescriptionById(id: string): Promise<Prescription> {
    return this.request<Prescription>(`/prescriptions/${id}`);
  }

  async createPrescription(data: Partial<Prescription>): Promise<Prescription> {
    return this.request<Prescription>('/prescriptions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePrescriptionStatus(id: string, status: string): Promise<Prescription> {
    return this.request<Prescription>(`/prescriptions/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  }

  async cancelPrescription(id: string, reason: string, cancelledBy?: string, licenseNumber?: string): Promise<Prescription> {
    return this.request<Prescription>(`/prescriptions/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, cancelledBy, licenseNumber }),
    });
  }

  async amendPrescription(
    id: string,
    reason: string,
    updatedItems: PrescriptionItem[],
    updatedSpecialAdvice?: string,
    amendedBy?: string,
    licenseNumber?: string
  ): Promise<Prescription> {
    return this.request<Prescription>(`/prescriptions/${id}/amend`, {
      method: 'POST',
      body: JSON.stringify({ reason, amendedBy, licenseNumber, updatedItems, updatedSpecialAdvice }),
    });
  }

  async getMedicationCatalog(search?: string, category?: string): Promise<MedicationCatalogItem[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (category) params.append('category', category);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<MedicationCatalogItem[]>(`/medications${qs}`);
  }

  async checkPrescriptionSafety(patientId: string, items: PrescriptionItem[]): Promise<SafetyCheckResult> {
    return this.request<SafetyCheckResult>('/prescriptions/safety-check', {
      method: 'POST',
      body: JSON.stringify({ patientId, items }),
    });
  }

  // Invoices & Billing
  async getInvoices(patientId?: string, branchId?: string, status?: string): Promise<Invoice[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (branchId) params.append('branchId', branchId);
    if (status) params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<Invoice[]>(`/invoices${qs}`);
  }

  async getInvoiceById(id: string): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${id}`);
  }

  async createInvoice(data: Partial<Invoice>): Promise<Invoice> {
    return this.request<Invoice>('/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async finalizeInvoice(
    id: string,
    payload: {
      discount?: number;
      discountType?: string;
      discountReason?: string;
      discountAuthorizedBy?: string;
      taxRatePercent?: number;
      taxRuleName?: string;
      dueDate?: string;
      notes?: string;
    }
  ): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${id}/finalize`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async cancelInvoice(id: string, reason: string, authorizedBy?: string): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, authorizedBy }),
    });
  }

  async setupPaymentPlan(
    id: string,
    payload: { totalInstallments: number; frequency: string; firstDueDate: string }
  ): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${id}/payment-plan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Payments, Deposits, Refunds & Ledger
  async getPayments(patientId?: string, invoiceId?: string): Promise<Payment[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (invoiceId) params.append('invoiceId', invoiceId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<Payment[]>(`/payments${qs}`);
  }

  async getPaymentById(id: string): Promise<Payment> {
    return this.request<Payment>(`/payments/${id}`);
  }

  async recordPayment(data: {
    patientId: string;
    invoiceId?: string;
    amount: number;
    paymentMethod: string;
    transactionType?: string;
    referenceNumber?: string;
    notes?: string;
    idempotencyKey?: string;
    allocations?: PaymentAllocation[];
  }): Promise<Payment> {
    return this.request<Payment>('/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async processRefund(data: {
    paymentId: string;
    amount: number;
    refundReason: string;
    paymentMethod?: string;
    authorizedBy?: string;
  }): Promise<Payment> {
    return this.request<Payment>('/payments/refund', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async allocateDeposit(data: {
    depositPaymentId: string;
    allocations: PaymentAllocation[];
  }): Promise<Payment> {
    return this.request<Payment>('/payments/allocate-deposit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPatientBillingSummary(patientId: string): Promise<PatientBillingSummary> {
    return this.request<PatientBillingSummary>(`/payments/patient-summary/${patientId}`);
  }


  // Inventory & Dental Supplies Management
  async getInventory(params?: { category?: string; branchId?: string; status?: string; search?: string }): Promise<InventoryItem[]> {
    const qs = new URLSearchParams();
    if (params?.category) qs.append('category', params.category);
    if (params?.branchId) qs.append('branchId', params.branchId);
    if (params?.status) qs.append('status', params.status);
    if (params?.search) qs.append('search', params.search);
    const queryString = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<InventoryItem[]>(`/inventory${queryString}`);
  }

  async getInventoryItemById(id: string): Promise<InventoryItem> {
    return this.request<InventoryItem>(`/inventory/${id}`);
  }

  async createInventoryItem(data: Partial<InventoryItem>): Promise<InventoryItem> {
    return this.request<InventoryItem>('/inventory', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInventoryItem(id: string, data: Partial<InventoryItem>): Promise<InventoryItem> {
    return this.request<InventoryItem>(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async adjustStock(itemId: string, delta: number, reason: string): Promise<InventoryItem> {
    return this.request<InventoryItem>('/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({ itemId, delta, reason }),
    });
  }

  async transferStock(req: StockTransferRequest): Promise<StockMovement> {
    return this.request<StockMovement>('/inventory/transfer', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async getStockMovements(params?: { itemId?: string; movementType?: string; branchId?: string }): Promise<StockMovement[]> {
    const qs = new URLSearchParams();
    if (params?.itemId) qs.append('itemId', params.itemId);
    if (params?.movementType) qs.append('movementType', params.movementType);
    if (params?.branchId) qs.append('branchId', params.branchId);
    const queryString = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<StockMovement[]>(`/inventory/movements${queryString}`);
  }

  async getProcedureMaterialConfigs(): Promise<ProcedureMaterialConfig[]> {
    return this.request<ProcedureMaterialConfig[]>('/inventory/procedure-materials');
  }

  async saveProcedureMaterialConfig(config: ProcedureMaterialConfig): Promise<ProcedureMaterialConfig> {
    return this.request<ProcedureMaterialConfig>('/inventory/procedure-materials', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async recordClinicalMaterialUsage(payload: RecordClinicalMaterialUsagePayload): Promise<StockMovement[]> {
    return this.request<StockMovement[]>('/inventory/clinical-consumption', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getPurchaseOrders(params?: { branchId?: string; status?: string }): Promise<PurchaseOrder[]> {
    const qs = new URLSearchParams();
    if (params?.branchId) qs.append('branchId', params.branchId);
    if (params?.status) qs.append('status', params.status);
    const queryString = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<PurchaseOrder[]>(`/inventory/purchase-orders${queryString}`);
  }

  async getPurchaseOrderById(id: string): Promise<PurchaseOrder> {
    return this.request<PurchaseOrder>(`/inventory/purchase-orders/${id}`);
  }

  async createPurchaseOrder(data: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    return this.request<PurchaseOrder>('/inventory/purchase-orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async receiveGoods(req: ReceiveGoodsRequest): Promise<PurchaseOrder> {
    return this.request<PurchaseOrder>('/inventory/goods-received', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async getInventoryValuationSummary(branchId?: string): Promise<InventoryValuationSummary> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<InventoryValuationSummary>(`/inventory/valuation-summary${qs}`);
  }

  // Sterilization & Instrument Tracking
  async getSterilizationOverview(branchId?: string): Promise<SterilizationOverviewSummary> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<SterilizationOverviewSummary>(`/sterilization/overview${qs}`);
  }

  async getSterilizationCycles(branchId?: string): Promise<SterilizationCycle[]> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<SterilizationCycle[]>(`/sterilization/cycles${qs}`);
  }

  async recordSterilizationCycle(data: Partial<SterilizationCycle>): Promise<SterilizationCycle> {
    return this.request<SterilizationCycle>('/sterilization/cycles', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async releaseSterilizationCycle(cycleId: string, releasedBy: string, notes?: string): Promise<SterilizationCycle> {
    return this.request<SterilizationCycle>('/sterilization/cycles/release', {
      method: 'POST',
      body: JSON.stringify({ cycleId, releasedBy, notes: notes || '' }),
    });
  }

  async failSterilizationCycle(cycleId: string, failureReason: string, correctiveActionNotes?: string, recallProcessedSets: boolean = true): Promise<SterilizationCycle> {
    return this.request<SterilizationCycle>('/sterilization/cycles/fail', {
      method: 'POST',
      body: JSON.stringify({ cycleId, failureReason, correctiveActionNotes: correctiveActionNotes || '', recallProcessedSets }),
    });
  }

  async getSterilizationEquipment(branchId?: string): Promise<SterilizationEquipment[]> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<SterilizationEquipment[]>(`/sterilization/equipment${qs}`);
  }

  async saveSterilizationEquipment(data: Partial<SterilizationEquipment>): Promise<SterilizationEquipment> {
    return this.request<SterilizationEquipment>('/sterilization/equipment', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getEquipmentMaintenanceRecords(equipmentKey?: string): Promise<EquipmentMaintenanceRecord[]> {
    const qs = equipmentKey ? `?equipmentKey=${equipmentKey}` : '';
    return this.request<EquipmentMaintenanceRecord[]>(`/sterilization/equipment/maintenance${qs}`);
  }

  async recordEquipmentMaintenance(data: Partial<EquipmentMaintenanceRecord>): Promise<EquipmentMaintenanceRecord> {
    return this.request<EquipmentMaintenanceRecord>('/sterilization/equipment/maintenance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getInstrumentSets(branchId?: string, status?: string): Promise<InstrumentSet[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (status) params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<InstrumentSet[]>(`/sterilization/sets${qs}`);
  }

  async saveInstrumentSet(data: Partial<InstrumentSet>): Promise<InstrumentSet> {
    return this.request<InstrumentSet>('/sterilization/sets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getInstruments(branchId?: string, setKey?: string): Promise<InstrumentItem[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (setKey) params.append('setKey', setKey);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<InstrumentItem[]>(`/sterilization/instruments${qs}`);
  }

  async saveInstrument(data: Partial<InstrumentItem>): Promise<InstrumentItem> {
    return this.request<InstrumentItem>('/sterilization/instruments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getInstrumentEncounterUsages(encounterId?: string, patientId?: string): Promise<InstrumentEncounterUsage[]> {
    const params = new URLSearchParams();
    if (encounterId) params.append('encounterId', encounterId);
    if (patientId) params.append('patientId', patientId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<InstrumentEncounterUsage[]>(`/sterilization/encounter-usages${qs}`);
  }

  async recordInstrumentUsage(encounterId: string, setKeyOrCode: string, nurseOrAssistantName?: string, notes?: string): Promise<InstrumentEncounterUsage> {
    return this.request<InstrumentEncounterUsage>('/sterilization/encounter-usages', {
      method: 'POST',
      body: JSON.stringify({ encounterId, setKeyOrCode, nurseOrAssistantName, notes }),
    });
  }

  // Lab Cases & Dental Laboratory Management
  async getLabOverview(branchId?: string): Promise<LabCaseOverviewSummary> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<LabCaseOverviewSummary>(`/lab-cases/overview${qs}`);
  }

  async getLabCases(branchId?: string, status?: string, providerId?: string, patientId?: string): Promise<DentalLabCase[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (status && status !== 'all' && status !== 'ALL') params.append('status', status);
    if (providerId) params.append('providerId', providerId);
    if (patientId) params.append('patientId', patientId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<DentalLabCase[]>(`/lab-cases${qs}`);
  }

  async getLabCaseById(id: string): Promise<DentalLabCase> {
    return this.request<DentalLabCase>(`/lab-cases/${id}`);
  }

  async saveLabCase(data: Partial<DentalLabCase>): Promise<DentalLabCase> {
    return this.request<DentalLabCase>('/lab-cases', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateLabCaseStatus(
    id: string,
    req: {
      status: DentalLabCase['status'];
      notes?: string;
      remakeReason?: string;
      qualityReviewPassed?: boolean;
      qualityReviewNotes?: string;
      operatorName?: string;
    }
  ): Promise<DentalLabCase> {
    return this.request<DentalLabCase>(`/lab-cases/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
  }

  async getLabCaseHistory(labCaseId: string): Promise<LabCaseStatusHistory[]> {
    return this.request<LabCaseStatusHistory[]>(`/lab-cases/${labCaseId}/history`);
  }

  async getLabCommunications(labCaseId: string): Promise<LabCaseCommunication[]> {
    return this.request<LabCaseCommunication[]>(`/lab-cases/${labCaseId}/communications`);
  }

  async addLabCommunication(
    labCaseId: string,
    message: string,
    senderType: 'Clinic' | 'Laboratory' = 'Clinic',
    senderName?: string,
    attachmentUrl?: string
  ): Promise<LabCaseCommunication> {
    return this.request<LabCaseCommunication>(`/lab-cases/${labCaseId}/communications`, {
      method: 'POST',
      body: JSON.stringify({
        labCaseId,
        message,
        senderType,
        senderName,
        attachmentUrl,
      }),
    });
  }

  async getLabProviders(): Promise<LabProvider[]> {
    return this.request<LabProvider[]>('/lab-cases/providers');
  }

  async saveLabProvider(data: Partial<LabProvider>): Promise<LabProvider> {
    return this.request<LabProvider>('/lab-cases/providers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Documents & Clinical Imaging
  async getDocuments(
    patientId?: string,
    category?: string,
    modality?: string,
    toothNumber?: number,
    encounterId?: string
  ): Promise<ClinicalDocument[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (category) params.append('category', category);
    if (modality) params.append('modality', modality);
    if (toothNumber) params.append('toothNumber', toothNumber.toString());
    if (encounterId) params.append('encounterId', encounterId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<ClinicalDocument[]>(`/documents${qs}`);
  }

  async getDocumentById(id: string): Promise<ClinicalDocument> {
    return this.request<ClinicalDocument>(`/documents/${id}`);
  }

  async addDocument(data: Partial<ClinicalDocument>): Promise<ClinicalDocument> {
    return this.request<ClinicalDocument>('/documents', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async uploadDocument(formData: FormData): Promise<ClinicalDocument> {
    return this.request<ClinicalDocument>('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  }

  async saveAnnotations(id: string, annotations: DocumentAnnotation[]): Promise<ClinicalDocument> {
    return this.request<ClinicalDocument>(`/documents/${id}/annotations`, {
      method: 'POST',
      body: JSON.stringify({ annotations }),
    });
  }

  async uploadDocumentVersion(id: string, formData: FormData): Promise<ClinicalDocument> {
    return this.request<ClinicalDocument>(`/documents/${id}/versions`, {
      method: 'POST',
      body: formData,
    });
  }

  async generateDownloadToken(id: string, expiryMinutes: number = 60): Promise<{ token: string; downloadUrl: string; expiry: string }> {
    return this.request<{ token: string; downloadUrl: string; expiry: string }>(`/documents/${id}/token?expiryMinutes=${expiryMinutes}`, {
      method: 'POST',
    });
  }

  async deleteDocument(id: string): Promise<boolean> {
    return this.request<boolean>(`/documents/${id}`, {
      method: 'DELETE',
    });
  }


  // ==========================================
  // FOLLOW-UPS, RECALLS, AND PREVENTIVE CARE
  // ==========================================

  async getRecallsOverview(branchId?: string): Promise<RecallOverviewSummary> {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return this.request<RecallOverviewSummary>(`/recalls/overview${qs}`);
  }

  async getRecalls(params?: {
    branchId?: string;
    status?: string;
    recallType?: string;
    patientId?: string;
  }): Promise<RecallRecord[]> {
    const queryParts: string[] = [];
    if (params?.branchId) queryParts.push(`branchId=${encodeURIComponent(params.branchId)}`);
    if (params?.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
    if (params?.recallType) queryParts.push(`recallType=${encodeURIComponent(params.recallType)}`);
    if (params?.patientId) queryParts.push(`patientId=${encodeURIComponent(params.patientId)}`);
    const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.request<RecallRecord[]>(`/recalls${qs}`);
  }

  async getRecallById(id: string): Promise<RecallRecord> {
    return this.request<RecallRecord>(`/recalls/${id}`);
  }

  async saveRecall(data: Partial<RecallRecord>): Promise<RecallRecord> {
    return this.request<RecallRecord>('/recalls', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateRecallStatus(
    id: string,
    req: {
      status: string;
      bookedAppointmentDate?: string;
      clinicalNotes?: string;
      operatorName?: string;
    }
  ): Promise<RecallRecord> {
    return this.request<RecallRecord>(`/recalls/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
  }

  async sendRecallReminder(
    id: string,
    req: {
      channel?: string;
      templateId?: string;
      customMessage?: string;
      operatorName?: string;
    }
  ): Promise<RecallCommunicationLog> {
    return this.request<RecallCommunicationLog>(`/recalls/${id}/send-reminder`, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async runAutomatedRecallEngine(branchId?: string): Promise<AutomatedRecallScanResult> {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return this.request<AutomatedRecallScanResult>(`/recalls/run-engine${qs}`, {
      method: 'POST',
    });
  }

  async getRecallCommunications(recallId: string): Promise<RecallCommunicationLog[]> {
    return this.request<RecallCommunicationLog[]>(`/recalls/${recallId}/communications`);
  }

  async getRecallTemplates(): Promise<RecallTemplate[]> {
    return this.request<RecallTemplate[]>('/recalls/templates');
  }

  async saveRecallTemplate(data: Partial<RecallTemplate>): Promise<RecallTemplate> {
    return this.request<RecallTemplate>('/recalls/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Metrics & Logs
  async getMetrics(branchId?: string): Promise<any> {
    const qs = branchId ? `?branchId=${branchId}` : '';
    return this.request<any>(`/metrics${qs}`);
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    return this.request<AuditLog[]>('/audit-logs');
  }

  // ==========================================
  // Insurance & Claims Management API
  // ==========================================

  async getInsuranceOverview(): Promise<InsuranceOverviewSummary> {
    return this.request<InsuranceOverviewSummary>('/insurance/overview');
  }

  async getInsuranceProviders(): Promise<InsuranceProvider[]> {
    return this.request<InsuranceProvider[]>('/insurance/providers');
  }

  async getInsuranceProviderById(id: string): Promise<InsuranceProvider> {
    return this.request<InsuranceProvider>(`/insurance/providers/${id}`);
  }

  async createInsuranceProvider(data: Partial<InsuranceProvider>): Promise<InsuranceProvider> {
    return this.request<InsuranceProvider>('/insurance/providers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInsuranceProvider(id: string, data: Partial<InsuranceProvider>): Promise<InsuranceProvider> {
    return this.request<InsuranceProvider>(`/insurance/providers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getInsurancePlans(providerId?: string): Promise<InsurancePlan[]> {
    const qs = providerId ? `?providerId=${providerId}` : '';
    return this.request<InsurancePlan[]>(`/insurance/plans${qs}`);
  }

  async getInsurancePlanById(id: string): Promise<InsurancePlan> {
    return this.request<InsurancePlan>(`/insurance/plans/${id}`);
  }

  async createInsurancePlan(data: Partial<InsurancePlan>): Promise<InsurancePlan> {
    return this.request<InsurancePlan>('/insurance/plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInsurancePlan(id: string, data: Partial<InsurancePlan>): Promise<InsurancePlan> {
    return this.request<InsurancePlan>(`/insurance/plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getPatientPolicies(patientId?: string): Promise<PatientInsurancePolicy[]> {
    const qs = patientId ? `?patientId=${patientId}` : '';
    return this.request<PatientInsurancePolicy[]>(`/insurance/policies${qs}`);
  }

  async getPatientPolicyById(id: string): Promise<PatientInsurancePolicy> {
    return this.request<PatientInsurancePolicy>(`/insurance/policies/${id}`);
  }

  async createPatientPolicy(data: Partial<PatientInsurancePolicy>): Promise<PatientInsurancePolicy> {
    return this.request<PatientInsurancePolicy>('/insurance/policies', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePatientPolicy(id: string, data: Partial<PatientInsurancePolicy>): Promise<PatientInsurancePolicy> {
    return this.request<PatientInsurancePolicy>(`/insurance/policies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async verifyPolicyEligibility(id: string): Promise<any> {
    return this.request<any>(`/insurance/policies/${id}/verify`, {
      method: 'POST',
    });
  }

  async calculateInsuranceEstimate(data: {
    patientId: string;
    patientPolicyId?: string;
    items: Array<{
      procedureCode: string;
      procedureName: string;
      fee: number;
      toothNumber?: number;
      toothSurfaces?: string;
    }>;
  }): Promise<InsuranceEstimateResult> {
    return this.request<InsuranceEstimateResult>('/insurance/estimate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPreauthorizations(patientId?: string, status?: string): Promise<PreauthorizationRequest[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (status) params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<PreauthorizationRequest[]>(`/insurance/preauthorizations${qs}`);
  }

  async getPreauthorizationById(id: string): Promise<PreauthorizationRequest> {
    return this.request<PreauthorizationRequest>(`/insurance/preauthorizations/${id}`);
  }

  async createPreauthorization(data: Partial<PreauthorizationRequest>): Promise<PreauthorizationRequest> {
    return this.request<PreauthorizationRequest>('/insurance/preauthorizations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async submitPreauthorization(id: string): Promise<PreauthorizationRequest> {
    return this.request<PreauthorizationRequest>(`/insurance/preauthorizations/${id}/submit`, {
      method: 'POST',
    });
  }

  async adjudicatePreauthorization(id: string, decision: any): Promise<PreauthorizationRequest> {
    return this.request<PreauthorizationRequest>(`/insurance/preauthorizations/${id}/adjudicate`, {
      method: 'POST',
      body: JSON.stringify(decision),
    });
  }

  async getDentalClaims(patientId?: string, status?: string, reconciliationStatus?: string): Promise<DentalClaim[]> {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (status) params.append('status', status);
    if (reconciliationStatus) params.append('reconciliationStatus', reconciliationStatus);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<DentalClaim[]>(`/insurance/claims${qs}`);
  }

  async getDentalClaimById(id: string): Promise<DentalClaim> {
    return this.request<DentalClaim>(`/insurance/claims/${id}`);
  }

  async createDentalClaim(data: Partial<DentalClaim>): Promise<DentalClaim> {
    return this.request<DentalClaim>('/insurance/claims', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async submitDentalClaim(id: string): Promise<DentalClaim> {
    return this.request<DentalClaim>(`/insurance/claims/${id}/submit`, {
      method: 'POST',
    });
  }

  async adjudicateDentalClaim(data: {
    claimId: string;
    payerClaimControlNumber?: string;
    allowedAmount: number;
    deductibleApplied: number;
    approvedAmount: number;
    rejectedAmount: number;
    patientResponsibility: number;
    status: string;
    rejectionReason?: string;
    rejectionReasonCodes?: string[];
    adjudicatedLines?: any[];
  }): Promise<DentalClaim> {
    return this.request<DentalClaim>('/insurance/claims/adjudicate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async resubmitDentalClaim(data: {
    claimId: string;
    changesSummary: string;
    updatedLines?: any[];
    addedAttachments?: any[];
    notes?: string;
  }): Promise<DentalClaim> {
    return this.request<DentalClaim>('/insurance/claims/resubmit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async reconcileClaimPayment(data: {
    claimId: string;
    paymentReceivedAmount: number;
    payerPaymentReference: string;
    paymentDate?: string;
    reconciledBy?: string;
    autoPostToInvoice?: boolean;
    notes?: string;
  }): Promise<DentalClaim> {
    return this.request<DentalClaim>('/insurance/claims/reconcile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async exportClaimPayload(id: string): Promise<{ formatType: string; payloadData: string; contentType: string; generatedAt: string }> {
    return this.request<{ formatType: string; payloadData: string; contentType: string; generatedAt: string }>(`/insurance/claims/${id}/export`);
  }

  // ==========================================
  // DENTAL REFERRAL MANAGEMENT
  // ==========================================

  async getReferralsOverview(branchId?: string): Promise<ReferralOverviewSummary> {
    const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return this.request<ReferralOverviewSummary>(`/referrals/overview${query}`);
  }

  async getReferrals(params?: {
    branchId?: string;
    status?: string;
    priority?: string;
    type?: string;
    patientId?: string;
  }): Promise<DentalReferral[]> {
    const queryParts: string[] = [];
    if (params?.branchId) queryParts.push(`branchId=${encodeURIComponent(params.branchId)}`);
    if (params?.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
    if (params?.priority) queryParts.push(`priority=${encodeURIComponent(params.priority)}`);
    if (params?.type) queryParts.push(`type=${encodeURIComponent(params.type)}`);
    if (params?.patientId) queryParts.push(`patientId=${encodeURIComponent(params.patientId)}`);
    const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.request<DentalReferral[]>(`/referrals${qs}`);
  }

  async getReferralById(id: string): Promise<DentalReferral> {
    return this.request<DentalReferral>(`/referrals/${id}`);
  }

  async saveReferral(data: Partial<DentalReferral>): Promise<DentalReferral> {
    return this.request<DentalReferral>('/referrals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateReferralStatus(
    id: string,
    req: {
      status: string;
      appointmentDate?: string;
      appointmentOutcome?: string;
      specialistReport?: string;
      followUpRecommendations?: string;
      notes?: string;
      operatorName?: string;
    }
  ): Promise<DentalReferral> {
    return this.request<DentalReferral>(`/referrals/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
  }

  async getReferralCommunications(referralId: string): Promise<ReferralCommunication[]> {
    return this.request<ReferralCommunication[]>(`/referrals/${referralId}/communications`);
  }

  async addReferralCommunication(
    referralId: string,
    data: {
      message: string;
      messageType?: string;
      senderType?: string;
      senderName?: string;
      attachmentUrl?: string;
    }
  ): Promise<ReferralCommunication> {
    return this.request<ReferralCommunication>(`/referrals/${referralId}/communications`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getReferralLetterHtml(referralId: string): Promise<{ referralId: string; referralNumber: string; letterHtml: string }> {
    return this.request<{ referralId: string; referralNumber: string; letterHtml: string }>(`/referrals/${referralId}/letter`);
  }

  async getSpecialistDirectory(): Promise<SpecialistDirectoryEntry[]> {
    return this.request<SpecialistDirectoryEntry[]>('/referrals/specialists');
  }

  async saveSpecialistDirectoryEntry(data: Partial<SpecialistDirectoryEntry>): Promise<SpecialistDirectoryEntry> {
    return this.request<SpecialistDirectoryEntry>('/referrals/specialists', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ==========================================
  // Staff, Dentist, and Clinic Management
  // ==========================================

  // Dentists
  async getDentists(branchId?: string, specialization?: string, activeOnly: boolean = true): Promise<DentistProfile[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (specialization) params.append('specialization', specialization);
    if (!activeOnly) params.append('activeOnly', 'false');
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<DentistProfile[]>(`/dentists${q}`);
  }

  async getDentistById(id: string): Promise<DentistProfile> {
    return this.request<DentistProfile>(`/dentists/${id}`);
  }

  async saveDentist(data: Partial<DentistProfile>): Promise<DentistProfile> {
    return this.request<DentistProfile>('/dentists', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateDentistAvailability(id: string, availabilityStatus: string, notes?: string): Promise<DentistProfile> {
    return this.request<DentistProfile>(`/dentists/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ availabilityStatus, notes }),
    });
  }

  // Staff Overview
  async getStaffOverview(branchId?: string): Promise<StaffOverviewSummary> {
    const q = branchId ? `?branchId=${branchId}` : '';
    return this.request<StaffOverviewSummary>(`/staff/overview${q}`);
  }

  // Staff Profiles
  async getStaff(branchId?: string, department?: string, role?: string, search?: string): Promise<StaffProfile[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (department) params.append('department', department);
    if (role) params.append('role', role);
    if (search) params.append('search', search);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffProfile[]>(`/staff${q}`);
  }

  async getStaffById(id: string): Promise<StaffProfile> {
    return this.request<StaffProfile>(`/staff/${id}`);
  }

  async saveStaff(data: Partial<StaffProfile>): Promise<StaffProfile> {
    return this.request<StaffProfile>('/staff', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateStaffAccountAccess(id: string, req: { accountAccessStatus: string; role?: string; reason?: string }): Promise<StaffProfile> {
    return this.request<StaffProfile>(`/staff/${id}/account-access`, {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
  }

  // Work Schedules
  async getStaffSchedules(staffId?: string, branchId?: string, dayOfWeek?: string): Promise<StaffWorkSchedule[]> {
    const params = new URLSearchParams();
    if (staffId) params.append('staffId', staffId);
    if (branchId) params.append('branchId', branchId);
    if (dayOfWeek) params.append('dayOfWeek', dayOfWeek);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffWorkSchedule[]>(`/staff/schedules${q}`);
  }

  async saveStaffSchedule(data: Partial<StaffWorkSchedule>): Promise<StaffWorkSchedule> {
    return this.request<StaffWorkSchedule>('/staff/schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteStaffSchedule(id: string): Promise<boolean> {
    return this.request<boolean>(`/staff/schedules/${id}`, {
      method: 'DELETE',
    });
  }

  // Leaves
  async getStaffLeaves(staffId?: string, branchId?: string, status?: string): Promise<StaffLeave[]> {
    const params = new URLSearchParams();
    if (staffId) params.append('staffId', staffId);
    if (branchId) params.append('branchId', branchId);
    if (status) params.append('status', status);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffLeave[]>(`/staff/leaves${q}`);
  }

  async applyStaffLeave(data: {
    staffId: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    coveringStaffId?: string;
    coveringStaffName?: string;
    branchId?: string;
  }): Promise<StaffLeave> {
    return this.request<StaffLeave>('/staff/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async reviewStaffLeave(
    id: string,
    decision: 'Approved' | 'Rejected',
    decisionNotes?: string,
    reviewerName?: string
  ): Promise<StaffLeave> {
    return this.request<StaffLeave>(`/staff/leaves/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, decisionNotes, reviewerName }),
    });
  }

  // Attendance
  async getStaffAttendance(date?: string, staffId?: string, branchId?: string): Promise<StaffAttendance[]> {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (staffId) params.append('staffId', staffId);
    if (branchId) params.append('branchId', branchId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffAttendance[]>(`/staff/attendance${q}`);
  }

  async punchAttendance(staffId: string, action: 'ClockIn' | 'ClockOut', branchId?: string, notes?: string): Promise<StaffAttendance> {
    return this.request<StaffAttendance>('/staff/attendance/punch', {
      method: 'POST',
      body: JSON.stringify({ staffId, action, branchId, notes }),
    });
  }

  async saveManualAttendance(data: Partial<StaffAttendance>): Promise<StaffAttendance> {
    return this.request<StaffAttendance>('/staff/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Payroll
  async getStaffPayrolls(month?: number, year?: number, staffId?: string, branchId?: string): Promise<StaffPayroll[]> {
    const params = new URLSearchParams();
    if (month) params.append('month', month.toString());
    if (year) params.append('year', year.toString());
    if (staffId) params.append('staffId', staffId);
    if (branchId) params.append('branchId', branchId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffPayroll[]>(`/staff/payroll${q}`);
  }

  async getStaffPayrollById(id: string): Promise<StaffPayroll> {
    return this.request<StaffPayroll>(`/staff/payroll/${id}`);
  }

  async generatePayroll(month: number, year: number, branchId?: string): Promise<StaffPayroll[]> {
    return this.request<StaffPayroll[]>('/staff/payroll/generate', {
      method: 'POST',
      body: JSON.stringify({ month, year, branchId }),
    });
  }

  async updatePayrollStatus(
    id: string,
    paymentStatus: 'Draft' | 'Approved' | 'Paid',
    paymentMethod?: string,
    paymentDate?: string,
    notes?: string
  ): Promise<StaffPayroll> {
    return this.request<StaffPayroll>(`/staff/payroll/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus, paymentMethod, paymentDate, notes }),
    });
  }

  // Documents
  async getStaffDocuments(staffId?: string): Promise<StaffDocument[]> {
    const q = staffId ? `?staffId=${staffId}` : '';
    return this.request<StaffDocument[]>(`/staff/documents${q}`);
  }

  async uploadStaffDocument(data: Partial<StaffDocument>): Promise<StaffDocument> {
    return this.request<StaffDocument>('/staff/documents', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteStaffDocument(id: string): Promise<boolean> {
    return this.request<boolean>(`/staff/documents/${id}`, {
      method: 'DELETE',
    });
  }

  // Performance Reports
  async getStaffPerformance(branchId?: string, month?: number, year?: number): Promise<StaffPerformanceReport[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (month) params.append('month', month.toString());
    if (year) params.append('year', year.toString());
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<StaffPerformanceReport[]>(`/staff/performance${q}`);
  }

  // Reports & Business Analytics
  async getPatientReport(filter: ReportFilter = {}): Promise<PatientAnalyticsReport> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.branchId) params.append('branchId', filter.branchId);
    if (filter.dentistId) params.append('dentistId', filter.dentistId);
    if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<PatientAnalyticsReport>(`/reports/patients${q}`);
  }

  async getAppointmentReport(filter: ReportFilter = {}): Promise<AppointmentAnalyticsReport> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.branchId) params.append('branchId', filter.branchId);
    if (filter.dentistId) params.append('dentistId', filter.dentistId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<AppointmentAnalyticsReport>(`/reports/appointments${q}`);
  }

  async getClinicalReport(filter: ReportFilter = {}): Promise<ClinicalAnalyticsReport> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.branchId) params.append('branchId', filter.branchId);
    if (filter.dentistId) params.append('dentistId', filter.dentistId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<ClinicalAnalyticsReport>(`/reports/clinical${q}`);
  }

  async getFinancialReport(filter: ReportFilter = {}): Promise<FinancialAnalyticsReport> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.branchId) params.append('branchId', filter.branchId);
    if (filter.dentistId) params.append('dentistId', filter.dentistId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<FinancialAnalyticsReport>(`/reports/financial${q}`);
  }

  async getInventoryReport(filter: ReportFilter = {}): Promise<InventoryAnalyticsReport> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.branchId) params.append('branchId', filter.branchId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<InventoryAnalyticsReport>(`/reports/inventory${q}`);
  }

  async exportReport(req: ReportExportRequest): Promise<ExportResult> {
    return this.request<ExportResult>('/reports/export', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  // ==========================================
  // Notifications & Communication Center
  // ==========================================

  async getNotifications(filters: {
    userId?: string;
    targetRole?: string;
    branchId?: string;
    channel?: string;
    eventName?: string;
    status?: string;
    isRead?: boolean;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<NotificationMessage[]> {
    const params = new URLSearchParams();
    if (filters.userId) params.append('userId', filters.userId);
    if (filters.targetRole) params.append('targetRole', filters.targetRole);
    if (filters.branchId) params.append('branchId', filters.branchId);
    if (filters.channel) params.append('channel', filters.channel);
    if (filters.eventName) params.append('eventName', filters.eventName);
    if (filters.status) params.append('status', filters.status);
    if (filters.isRead !== undefined) params.append('isRead', String(filters.isRead));
    if (filters.search) params.append('search', filters.search);
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    if (filters.page) params.append('page', String(filters.page));
    if (filters.pageSize) params.append('pageSize', String(filters.pageSize));
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<NotificationMessage[]>(`/notifications${q}`);
  }

  async getNotificationById(id: string): Promise<NotificationMessage> {
    return this.request<NotificationMessage>(`/notifications/item/${id}`);
  }

  async markNotificationRead(id: string, isRead = true): Promise<boolean> {
    const res = await this.request<boolean>(`/notifications/${id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    });
    return res;
  }

  async markAllNotificationsRead(params: { userId?: string; role?: string; branchId?: string } = {}): Promise<number> {
    return this.request<number>('/notifications/mark-all-read', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async dispatchNotification(request: DispatchNotificationRequest): Promise<NotificationMessage> {
    return this.request<NotificationMessage>('/notifications/dispatch', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getNotificationDeliveryLogs(params: { notificationId?: string; channel?: string; status?: string } = {}): Promise<NotificationDeliveryLog[]> {
    const qs = new URLSearchParams();
    if (params.notificationId) qs.append('notificationId', params.notificationId);
    if (params.channel) qs.append('channel', params.channel);
    if (params.status) qs.append('status', params.status);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<NotificationDeliveryLog[]>(`/notifications/logs${q}`);
  }

  async retryNotificationDelivery(logId: string): Promise<RetryDeliveryResult> {
    return this.request<RetryDeliveryResult>(`/notifications/logs/${logId}/retry`, {
      method: 'POST',
    });
  }

  async getNotificationTemplates(eventName?: string, channel?: string): Promise<NotificationTemplate[]> {
    const qs = new URLSearchParams();
    if (eventName) qs.append('eventName', eventName);
    if (channel) qs.append('channel', channel);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<NotificationTemplate[]>(`/notifications/templates${q}`);
  }

  async saveNotificationTemplate(template: Partial<NotificationTemplate>): Promise<NotificationTemplate> {
    if (template.id) {
      return this.request<NotificationTemplate>(`/notifications/templates/${template.id}`, {
        method: 'PUT',
        body: JSON.stringify(template),
      });
    }
    return this.request<NotificationTemplate>('/notifications/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    });
  }

  async deleteNotificationTemplate(id: string): Promise<boolean> {
    return this.request<boolean>(`/notifications/templates/${id}`, {
      method: 'DELETE',
    });
  }

  async getUserNotificationPreferences(userId: string, userType?: string): Promise<UserNotificationPreference> {
    const qs = new URLSearchParams();
    qs.append('userId', userId);
    if (userType) qs.append('userType', userType);
    return this.request<UserNotificationPreference>(`/notifications/preferences?${qs.toString()}`);
  }

  async saveUserNotificationPreferences(preferences: Partial<UserNotificationPreference>): Promise<UserNotificationPreference> {
    return this.request<UserNotificationPreference>('/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }

  async getNotificationStats(branchId?: string): Promise<NotificationOverviewStats> {
    const q = branchId ? `?branchId=${branchId}` : '';
    return this.request<NotificationOverviewStats>(`/notifications/stats${q}`);
  }

  async getNotificationEvents(): Promise<NotificationEventDefinition[]> {
    return this.request<NotificationEventDefinition[]>('/notifications/events');
  }

  // Consent, Compliance, and Clinical Safety
  async getConsents(params?: {
    patientId?: string;
    category?: string;
    status?: string;
    branchId?: string;
  }): Promise<PatientConsentRecord[]> {
    const qs = new URLSearchParams();
    if (params?.patientId) qs.append('patientId', params.patientId);
    if (params?.category) qs.append('category', params.category);
    if (params?.status) qs.append('status', params.status);
    if (params?.branchId) qs.append('branchId', params.branchId);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<PatientConsentRecord[]>(`/consents${q}`);
  }

  async getConsentById(id: string): Promise<PatientConsentRecord> {
    return this.request<PatientConsentRecord>(`/consents/item/${id}`);
  }

  async createConsent(payload: CreateConsentRecordPayload): Promise<PatientConsentRecord> {
    return this.request<PatientConsentRecord>('/consents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async withdrawConsent(id: string, payload: WithdrawConsentPayload): Promise<PatientConsentRecord> {
    return this.request<PatientConsentRecord>(`/consents/item/${id}/withdraw`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async toggleConsentLegalHold(id: string, payload: LegalHoldPayload): Promise<PatientConsentRecord> {
    return this.request<PatientConsentRecord>(`/consents/item/${id}/legal-hold`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getConsentTemplates(category?: string, activeOnly = true): Promise<ConsentFormTemplate[]> {
    const qs = new URLSearchParams();
    if (category) qs.append('category', category);
    if (activeOnly !== undefined) qs.append('activeOnly', activeOnly.toString());
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<ConsentFormTemplate[]>(`/consents/templates${q}`);
  }

  async saveConsentTemplate(template: Partial<ConsentFormTemplate>): Promise<ConsentFormTemplate> {
    return this.request<ConsentFormTemplate>('/consents/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    });
  }

  async getConsentHistory(params?: { consentRecordId?: string; patientId?: string }): Promise<ConsentAuditEntry[]> {
    const qs = new URLSearchParams();
    if (params?.consentRecordId) qs.append('consentRecordId', params.consentRecordId);
    if (params?.patientId) qs.append('patientId', params.patientId);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<ConsentAuditEntry[]>(`/consents/history${q}`);
  }

  async getConsentComplianceOverview(branchId?: string): Promise<ConsentComplianceOverview> {
    const q = branchId ? `?branchId=${branchId}` : '';
    return this.request<ConsentComplianceOverview>(`/consents/overview${q}`);
  }

  // ==========================================
  // Settings and Configuration Module
  // ==========================================

  async getSettings(): Promise<ClinicMasterSettings> {
    return this.request<ClinicMasterSettings>('/settings');
  }

  async updateSettings(payload: UpdateClinicSettingsPayload): Promise<ClinicMasterSettings> {
    return this.request<ClinicMasterSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async triggerBackup(req: {
    includeAuditLogs?: boolean;
    includeDocuments?: boolean;
    backupType?: string;
  } = {}): Promise<TriggerBackupResult> {
    return this.request<TriggerBackupResult>('/settings/backup', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async getSchemaAudit(): Promise<SchemaAuditReport> {
    return this.request<SchemaAuditReport>('/core/schema-audit');
  }

  // ==========================================
  // Enterprise Audit Trail & Record Integrity
  // ==========================================

  async getAuditTrailLogs(filter: AuditFilter = {}): Promise<AuditPagedResult<AuditLogEntry>> {
    const params = new URLSearchParams();
    if (filter.startDate) params.append('startDate', filter.startDate);
    if (filter.endDate) params.append('endDate', filter.endDate);
    if (filter.userId) params.append('userId', filter.userId);
    if (filter.action) params.append('action', filter.action);
    if (filter.entityType) params.append('entityType', filter.entityType);
    if (filter.entityId) params.append('entityId', filter.entityId);
    if (filter.branchId) params.append('branchId', filter.branchId);
    if (filter.patientId) params.append('patientId', filter.patientId);
    if (filter.correlationId) params.append('correlationId', filter.correlationId);
    if (filter.isSensitiveOverrideOnly !== undefined) params.append('isSensitiveOverrideOnly', String(filter.isSensitiveOverrideOnly));
    if (filter.isAccessTrackingOnly !== undefined) params.append('isAccessTrackingOnly', String(filter.isAccessTrackingOnly));
    if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
    if (filter.page) params.append('page', String(filter.page));
    if (filter.pageSize) params.append('pageSize', String(filter.pageSize));

    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<AuditPagedResult<AuditLogEntry>>(`/audit/logs${q}`);
  }

  async recordAuditLog(payload: CreateAuditLogRequest): Promise<AuditLogEntry> {
    return this.request<AuditLogEntry>('/audit/log', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async trackSensitiveAccess(payload: TrackSensitiveAccessRequest): Promise<AuditLogEntry> {
    return this.request<AuditLogEntry>('/audit/track-access', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async amendClinicalNote(payload: AmendClinicalNoteRequest): Promise<ClinicalNoteAmendment> {
    return this.request<ClinicalNoteAmendment>('/audit/amend-note', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getNoteAmendments(noteId: string): Promise<ClinicalNoteAmendment[]> {
    return this.request<ClinicalNoteAmendment[]>(`/audit/notes/${noteId}/amendments`);
  }

  async reversePayment(payload: ReversePaymentRequest): Promise<PaymentReversal> {
    return this.request<PaymentReversal>('/audit/reverse-payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getPaymentReversals(params?: { paymentId?: string; patientId?: string }): Promise<PaymentReversal[]> {
    const qs = new URLSearchParams();
    if (params?.paymentId) qs.append('paymentId', params.paymentId);
    if (params?.patientId) qs.append('patientId', params.patientId);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<PaymentReversal[]>(`/audit/reversals${q}`);
  }

  async voidInvoice(payload: VoidInvoiceRequest): Promise<InvoiceVoidRecord> {
    return this.request<InvoiceVoidRecord>('/audit/void-invoice', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getInvoiceVoidRecords(params?: { invoiceId?: string; patientId?: string }): Promise<InvoiceVoidRecord[]> {
    const qs = new URLSearchParams();
    if (params?.invoiceId) qs.append('invoiceId', params.invoiceId);
    if (params?.patientId) qs.append('patientId', params.patientId);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<InvoiceVoidRecord[]>(`/audit/void-records${q}`);
  }

  async verifyIntegrity(): Promise<IntegrityCheckResult> {
    return this.request<IntegrityCheckResult>('/audit/integrity-check');
  }

  // ==========================================
  // Optional Controlled AI Integration Layer
  // ==========================================

  async getAiConfig(): Promise<AiProviderConfig> {
    return this.request<AiProviderConfig>('/ai/config');
  }

  async updateAiConfig(payload: UpdateAiConfigPayload): Promise<AiProviderConfig> {
    return this.request<AiProviderConfig>('/ai/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async summarizeVisitsAi(payload: SummarizeVisitsPayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/summarize-visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async draftClinicalNoteAi(payload: DraftClinicalNotePayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/draft-clinical-note', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async summarizeDentalReportAi(payload: SummarizeDentalReportPayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/summarize-report', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async explainTreatmentAi(payload: GeneratePatientFriendlyExplanationPayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/explain-treatment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async detectMissingClinicalInfoAi(payload: DetectMissingClinicalInfoPayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/detect-missing-info', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async generateAdminReportInsightAi(payload: GenerateAdminReportInsightPayload = {}): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/admin-report-insight', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async draftRecallMessageAi(payload: DraftRecallMessagePayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/draft-recall-message', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async searchApprovedDocumentationAi(payload: SearchApprovedDocumentationPayload): Promise<AiDraftResult> {
    return this.request<AiDraftResult>('/ai/search-documentation', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async applyAiDraftToRecord(payload: ApplyAiDraftPayload): Promise<AiAuditRecord> {
    return this.request<AiAuditRecord>('/ai/apply-draft-to-record', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getAiAuditRecords(params?: { patientId?: string; featureKey?: string }): Promise<AiAuditRecord[]> {
    const qs = new URLSearchParams();
    if (params?.patientId) qs.append('patientId', params.patientId);
    if (params?.featureKey) qs.append('featureKey', params.featureKey);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<AiAuditRecord[]>(`/ai/audit-records${q}`);
  }

  async getDocumentationArticles(category?: string): Promise<ClinicDocumentationArticle[]> {
    const q = category ? `?category=${category}` : '';
    return this.request<ClinicDocumentationArticle[]>(`/ai/documentation-articles${q}`);
  }

  // Performance & Reliability Diagnostics
  async getSystemPerformanceMetrics(): Promise<SystemPerformanceMetrics> {
    return this.request<SystemPerformanceMetrics>('/diagnostics/performance');
  }

  async getDetailedHealth(): Promise<any> {
    return this.request<any>('/diagnostics/health');
  }

  async clearSafeCache(): Promise<{ hits: number; misses: number; activeKeysCount: number; hitRatioPercent: number }> {
    return this.request<any>('/diagnostics/cache/clear', { method: 'POST' });
  }

  async enqueueTestJob(jobType: string = 'TestDiagnosticTask', idempotencyKey?: string): Promise<any> {
    return this.request<any>('/diagnostics/test-job', {
      method: 'POST',
      body: JSON.stringify({ jobType, idempotencyKey }),
    });
  }

  async testBackupRestoration(backupId?: string): Promise<BackupRestorationTestResult> {
    const q = backupId ? `?backupId=${encodeURIComponent(backupId)}` : '';
    return this.request<BackupRestorationTestResult>(`/settings/backup/test-restoration${q}`, {
      method: 'POST',
    });
  }

  // Server-Side Paged Queries
  async getPatientsPaged(params: { search?: string; branchId?: string; page?: number; pageSize?: number }): Promise<PagedResult<Patient>> {
    const qs = new URLSearchParams();
    if (params.search) qs.append('search', params.search);
    if (params.branchId) qs.append('branchId', params.branchId);
    if (params.page) qs.append('page', params.page.toString());
    if (params.pageSize) qs.append('pageSize', params.pageSize.toString());
    return this.request<PagedResult<Patient>>(`/patients/paged?${qs.toString()}`);
  }

  async getAppointmentsPaged(params: { date?: string; branchId?: string; dentistId?: string; status?: string; page?: number; pageSize?: number }): Promise<PagedResult<Appointment>> {
    const qs = new URLSearchParams();
    if (params.date) qs.append('date', params.date);
    if (params.branchId) qs.append('branchId', params.branchId);
    if (params.dentistId) qs.append('dentistId', params.dentistId);
    if (params.status) qs.append('status', params.status);
    if (params.page) qs.append('page', params.page.toString());
    if (params.pageSize) qs.append('pageSize', params.pageSize.toString());
    return this.request<PagedResult<Appointment>>(`/appointments/paged?${qs.toString()}`);
  }

  async getPracticeMenu(patient: boolean, checkin: boolean, appointmentKey?: string): Promise<{ label: string; items: { id: number; name: string; label: string; url?: string; disabled: boolean }[] }[]> {
    const qs = new URLSearchParams();
    if (patient) qs.set('patient', 'true');
    if (checkin) qs.set('checkin', 'true');
    if (appointmentKey) qs.set('appointmentKey', appointmentKey);
    return this.request(`/screen-admin/practice-menu?${qs.toString()}`);
  }

  async getEncountersPaged(params: { patientId?: string; branchId?: string; page?: number; pageSize?: number }): Promise<PagedResult<ClinicalEncounter>> {
    const qs = new URLSearchParams();
    if (params.patientId) qs.append('patientId', params.patientId);
    if (params.branchId) qs.append('branchId', params.branchId);
    if (params.page) qs.append('page', params.page.toString());
    if (params.pageSize) qs.append('pageSize', params.pageSize.toString());
    return this.request<PagedResult<ClinicalEncounter>>(`/encounters/paged?${qs.toString()}`);
  }

  async getInvoicesPaged(params: { patientId?: string; branchId?: string; status?: string; page?: number; pageSize?: number }): Promise<PagedResult<Invoice>> {
    const qs = new URLSearchParams();
    if (params.patientId) qs.append('patientId', params.patientId);
    if (params.branchId) qs.append('branchId', params.branchId);
    if (params.status) qs.append('status', params.status);
    if (params.page) qs.append('page', params.page.toString());
    if (params.pageSize) qs.append('pageSize', params.pageSize.toString());
    return this.request<PagedResult<Invoice>>(`/invoices/paged?${qs.toString()}`);
  }

  // Authentication & Session
  async login(payload: { usernameOrEmail: string; password: string; rememberMe?: boolean }): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresInSeconds: number;
    tokenType: string;
    user: User;
    permissions: string[];
  }> {
    const res = await this.request<{
      accessToken: string;
      refreshToken?: string;
      expiresInSeconds: number;
      tokenType: string;
      user: User;
      permissions: string[];
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.user) {
      this.setUserContext(res.user.name, res.user.role, res.user.id);
      if (res.accessToken) {
        localStorage.setItem('dentflow_access_token', res.accessToken);
        localStorage.setItem('dentflow_user', JSON.stringify(res.user));
      }
    }
    return res;
  }

  async logout(): Promise<boolean> {
    try {
      await this.request<boolean>('/auth/logout', { method: 'POST' });
    } catch { }
    localStorage.removeItem('dentflow_access_token');
    localStorage.removeItem('dentflow_user');
    return true;
  }

  async getCurrentUserProfile(): Promise<{
    id: string;
    name: string;
    email: string;
    role: string;
    branchId: string;
    specialization?: string;
    licenseNumber?: string;
    permissions: string[];
  }> {
    return this.request('/auth/me');
  }

  async changePassword(payload: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<boolean> {
    return this.request<boolean>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getBoardBlocks(branchId: string, from: string, to: string, dentistId?: string): Promise<BoardBlock[]> {
    const qs = new URLSearchParams({ branchId, from, to });
    if (dentistId) qs.set('dentistId', dentistId);
    return this.request<BoardBlock[]>(`/appointment-board/blocks?${qs.toString()}`);
  }

  async getAppointmentBoard(branchId: string, date: string): Promise<AppointmentBoardPayload> {
    const qs = new URLSearchParams({ branchId, date });
    return this.request<AppointmentBoardPayload>(`/appointment-board?${qs.toString()}`);
  }

  async bookBoardAppointment(payload: Record<string, unknown>): Promise<Appointment> {
    return this.request<Appointment>('/appointment-board/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async setBoardAppointmentStatus(id: string, status: string, reason?: string, incident?: { incidentId?: string; newCase?: boolean; chiefComplaint?: string }): Promise<Appointment> {
    return this.request<Appointment>(`/appointment-board/appointments/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, reason, chiefComplaint: incident?.chiefComplaint, incidentId: incident?.incidentId, newCase: incident?.newCase === true }),
    });
  }

  async getPatientIncidents(patientId: string): Promise<{ id: string; incidentNumber: number; patientId: string; branchId: string; status: string }[]> {
    const qs = new URLSearchParams({ patientId });
    return this.request(`/check-ins/incidents?${qs.toString()}`);
  }

  async dischargeIncident(incidentId: string): Promise<{ id: string; incidentNumber: number; status: string }> {
    return this.request(`/check-ins/incidents/${incidentId}/discharge`, { method: 'POST' });
  }

  async mergeIncidents(fromIncidentId: string, toIncidentId: string): Promise<{ id: string; incidentNumber: number; status: string }> {
    return this.request('/check-ins/incidents/merge', {
      method: 'POST',
      body: JSON.stringify({ fromIncidentId, toIncidentId }),
    });
  }

  async walkInCheckIn(payload: Record<string, unknown>): Promise<{ id: string; checkInNumber: string; incidentNumber?: number; status: string }> {
    return this.request('/check-ins/walk-in', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async rescheduleBoardAppointment(id: string, payload: Record<string, unknown>): Promise<Appointment> {
    return this.request<Appointment>(`/appointment-board/appointments/${id}/reschedule`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async remindBoardAppointment(id: string): Promise<boolean> {
    return this.request<boolean>(`/appointment-board/appointments/${id}/remind`, { method: 'POST' });
  }

  async getBoardAppointmentHistory(id: string): Promise<BoardHistoryRow[]> {
    return this.request<BoardHistoryRow[]>(`/appointment-board/appointments/${id}/history`);
  }

  async getPatientVisitEdges(patientId: string, date: string): Promise<PatientVisitEdges> {
    const qs = new URLSearchParams({ date });
    return this.request<PatientVisitEdges>(`/appointment-board/patients/${patientId}/edges?${qs.toString()}`);
  }

  async createBoardBlock(payload: Record<string, unknown>): Promise<BoardBlock> {
    return this.request<BoardBlock>('/appointment-board/blocks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateBoardBlock(id: string, payload: Record<string, unknown>): Promise<BoardBlock> {
    return this.request<BoardBlock>(`/appointment-board/blocks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async removeBoardBlock(id: string): Promise<boolean> {
    return this.request<boolean>(`/appointment-board/blocks/${id}`, { method: 'DELETE' });
  }

  async getBoardReport(branchId: string, date: string, kind: string, dentistId?: string, patientId?: string): Promise<BoardReportRow[]> {
    const qs = new URLSearchParams({ branchId, date, kind });
    if (dentistId) qs.set('dentistId', dentistId);
    if (patientId) qs.set('patientId', patientId);
    return this.request<BoardReportRow[]>(`/appointment-board/reports?${qs.toString()}`);
  }

  async saveBoardSettings(payload: Record<string, unknown>): Promise<AppointmentBoardPayload> {
    return this.request<AppointmentBoardPayload>('/appointment-board/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async saveBoardVisitType(payload: Record<string, unknown>): Promise<BoardVisitType> {
    return this.request<BoardVisitType>('/appointment-board/visit-types', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async saveBoardReason(payload: Record<string, unknown>): Promise<{ id: string; name: string; category: string }> {
    return this.request('/appointment-board/reasons', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async saveBoardResource(payload: Record<string, unknown>, id?: string): Promise<unknown> {
    return this.request(id ? `/appointment-board/resources/${id}` : '/appointment-board/resources', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
  }

  async saveBoardShifts(resourceId: string, shifts: { workDay: number; startTime: string; endTime: string; status?: string }[]): Promise<unknown> {
    return this.request('/appointment-board/resources/shifts', {
      method: 'PUT',
      body: JSON.stringify({ resourceId, shifts }),
    });
  }

  async getQueueDashboard(query: { branchId: string; date?: string; dentistId?: string; status?: string; priority?: string; visitType?: string }): Promise<import('../features/queue/QueueDashboardView').QueueDashboard> {
    const qs = new URLSearchParams({ branchId: query.branchId });
    if (query.date) qs.set('date', query.date);
    if (query.dentistId) qs.set('dentistId', query.dentistId);
    if (query.status) qs.set('status', query.status);
    if (query.priority) qs.set('priority', query.priority);
    if (query.visitType) qs.set('visitType', query.visitType);
    return this.request(`/queues/dashboard?${qs.toString()}`);
  }

  async callNextQueuePatient(branchId: string, date: string): Promise<import('../features/queue/QueueDashboardView').QueueTicket> {
    const qs = new URLSearchParams({ branchId, date });
    return this.request(`/queues/call-next?${qs.toString()}`, { method: 'POST' });
  }

  async actOnQueueTicket(id: string, action: string, body: { reason?: string; dentistId?: string; chairId?: string; priority?: string }): Promise<import('../features/queue/QueueDashboardView').QueueTicket> {
    return this.request(`/queues/tickets/${id}/actions/${action}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async getChartAdmin(): Promise<ChartAdminBundle> {
    return this.request<ChartAdminBundle>('/chart-admin');
  }

  async openEhr(checkInKey: string): Promise<EhrOpenResult> {
    return this.request<EhrOpenResult>(`/chart-admin/open/${encodeURIComponent(checkInKey)}`);
  }

  async getScreenAdmin(): Promise<ScreenAdminBundle> {
    return this.request<ScreenAdminBundle>('/screen-admin');
  }

  async saveTemplateGraph(payload: TemplateGraphPayload): Promise<ChartTemplateRow> {
    return this.request('/screen-admin/templates/graph', { method: 'POST', body: JSON.stringify(payload) });
  }

  async saveTemplateHeader(payload: ChartTemplateRow): Promise<ChartTemplateRow> {
    return this.request('/screen-admin/templates', { method: 'POST', body: JSON.stringify(payload) });
  }

  async saveChartScreen(payload: { id?: number; name: string; objectType?: number; sortOrder: number; url?: string }): Promise<ChartScreenRow> {
    return this.request('/chart-admin/screens', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteChartScreen(id: number): Promise<boolean> {
    return this.request(`/chart-admin/screens/${id}`, { method: 'DELETE' });
  }

  async saveChartGroup(payload: { id?: number; name: string; menuSideId: number; parentId?: number | null }): Promise<ChartGroupRow> {
    return this.request('/chart-admin/groups', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteChartGroup(id: number): Promise<boolean> {
    return this.request(`/chart-admin/groups/${id}`, { method: 'DELETE' });
  }

  async saveChartPlacement(payload: { templateCategoryId: number; ehrScreenId: number; ehrObjectGroupId: number }): Promise<unknown> {
    return this.request('/chart-admin/placements', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteChartPlacement(id: number): Promise<boolean> {
    return this.request(`/chart-admin/placements/${id}`, { method: 'DELETE' });
  }

  async saveChartMenuItem(payload: { templateId: number; ehrTemplateCategoryScreenId: number }): Promise<unknown> {
    return this.request('/chart-admin/menu-items', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteChartMenuItem(id: number): Promise<boolean> {
    return this.request(`/chart-admin/menu-items/${id}`, { method: 'DELETE' });
  }

  async saveChartVisit(payload: { id?: number; checkInKey: string; dentistId?: string; nurseName?: string; room?: string; branchId?: string; isPublish?: boolean; isReadyToCheckout?: boolean; isMedication?: boolean }): Promise<ChartVisitRow> {
    return this.request('/chart-admin/visits', { method: 'POST', body: JSON.stringify(payload) });
  }

  async markChartScreen(visitId: number, screenId: number, done: boolean): Promise<ChartVisitRow> {
    return this.request(`/chart-admin/visits/${visitId}/screens/${screenId}?done=${done}`, { method: 'POST' });
  }

  async saveAftercareCatalog(payload: { name: string; text?: string }): Promise<unknown> {
    return this.request('/chart-admin/aftercare-catalog', { method: 'POST', body: JSON.stringify(payload) });
  }

  async saveAftercareVisit(payload: { checkInKey: string; catalogIds: number[] }): Promise<unknown> {
    return this.request('/chart-admin/aftercare', { method: 'POST', body: JSON.stringify(payload) });
  }

  async saveSpecialCatalog(payload: { name: string; text?: string }): Promise<unknown> {
    return this.request('/chart-admin/special-catalog', { method: 'POST', body: JSON.stringify(payload) });
  }

  async saveSpecialVisit(payload: { checkInKey: string; catalogIds: number[] }): Promise<unknown> {
    return this.request('/chart-admin/special', { method: 'POST', body: JSON.stringify(payload) });
  }

  async searchAftercare(searchText = '', page = 1, pageSize = 25): Promise<AftercarePage> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/aftercare-instructions/search?${query}`);
  }

  async getAftercare(id: number): Promise<AftercareInstructionRow> {
    return this.request(`/aftercare-instructions/${id}`);
  }

  async aftercareBodyParts(): Promise<AftercareBodyPart[]> {
    return this.request('/aftercare-instructions/body-parts');
  }

  async saveAftercare(payload: AftercareInstructionRow): Promise<AftercareInstructionRow> {
    return this.request('/aftercare-instructions', { method: 'POST', body: JSON.stringify(payload) });
  }

  async searchGroupTypes(searchText = '', page = 1, pageSize = 25): Promise<DataGroupPage<GroupTypeRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/data-groups/types/search?${query}`);
  }

  async lookupGroupTypes(): Promise<GroupTypeRow[]> {
    return this.request('/data-groups/types/lookup');
  }

  async getGroupType(id: number): Promise<GroupTypeRow> {
    return this.request(`/data-groups/types/${id}`);
  }

  async saveGroupType(payload: GroupTypeRow): Promise<GroupTypeRow> {
    return this.request('/data-groups/types', { method: 'POST', body: JSON.stringify(payload) });
  }

  async searchGroupData(searchText = '', page = 1, pageSize = 25, groupTypeId = 0): Promise<DataGroupPage<GroupDataRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    if (groupTypeId) query.set('groupTypeId', String(groupTypeId));
    return this.request(`/data-groups/search?${query}`);
  }

  async getGroupData(id: number): Promise<GroupDataRow> {
    return this.request(`/data-groups/${id}`);
  }

  async saveGroupData(payload: GroupDataRow): Promise<GroupDataRow> {
    return this.request('/data-groups', { method: 'POST', body: JSON.stringify(payload) });
  }

  async searchDocumentTabs(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<DocumentTabRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/clinic-masters/tabs/search?${query}`);
  }
  async lookupDocumentTabs(): Promise<DocumentTabRow[]> { return this.request('/clinic-masters/tabs/lookup'); }
  async getDocumentTab(id: number): Promise<DocumentTabRow> { return this.request(`/clinic-masters/tabs/${id}`); }
  async saveDocumentTab(payload: DocumentTabRow): Promise<DocumentTabRow> { return this.request('/clinic-masters/tabs', { method: 'POST', body: JSON.stringify(payload) }); }

  async getEdocTree(): Promise<EdocTree> { return this.request('/edocs/tree'); }
  async createEdocFolder(name: string, parentId: number | null): Promise<EdocFolder> {
    return this.request('/edocs/folders', { method: 'POST', body: JSON.stringify({ name, parentId }) });
  }
  async deleteEdocFolder(id: number): Promise<boolean> { return this.request(`/edocs/folders/${id}`, { method: 'DELETE' }); }
  async uploadEdocFiles(folderId: number, files: File[]): Promise<EdocUploadResult> {
    const body = new FormData();
    body.append('folderId', String(folderId));
    files.forEach(file => body.append('files', file));
    return this.request('/edocs/files', { method: 'POST', body });
  }
  async deleteEdocFile(id: number): Promise<boolean> { return this.request(`/edocs/files/${id}`, { method: 'DELETE' }); }
  async getEdocVisits(patientId: string): Promise<EdocVisit[]> {
    return this.request(`/edocs/visits?patientId=${encodeURIComponent(patientId)}`);
  }
  async indexEdoc(payload: EdocIndexPayload): Promise<EdocIndexResult> {
    return this.request('/edocs/index', { method: 'POST', body: JSON.stringify(payload) });
  }
  async getIndexedEdocs(patientId: string): Promise<EdocIndexedRow[]> {
    return this.request(`/edocs/indexed?patientId=${encodeURIComponent(patientId)}`);
  }
  async unindexEdoc(id: number): Promise<boolean> {
    return this.request('/edocs/unindex', { method: 'PUT', body: JSON.stringify({ id }) });
  }

  async searchDocumentTitles(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<DocumentTitleRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/clinic-masters/titles/search?${query}`);
  }
  async getDocumentTitle(id: number): Promise<DocumentTitleRow> { return this.request(`/clinic-masters/titles/${id}`); }
  async saveDocumentTitle(payload: DocumentTitleRow): Promise<DocumentTitleRow> { return this.request('/clinic-masters/titles', { method: 'POST', body: JSON.stringify(payload) }); }

  async searchIcd10(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<Icd10ListRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/clinic-masters/icd10/search?${query}`);
  }
  async icd10Lookups(): Promise<{ oralSites: NamedId[]; aftercare: NamedId[] }> { return this.request('/clinic-masters/icd10/lookups'); }
  async getIcd10(id: number): Promise<Icd10Detail> { return this.request(`/clinic-masters/icd10/${id}`); }
  async saveIcd10(payload: Icd10Detail): Promise<Icd10Detail> { return this.request('/clinic-masters/icd10', { method: 'POST', body: JSON.stringify(payload) }); }

  async searchAccessPolicies(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<AccessPolicyRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/user-access/policies/search?${query}`);
  }
  async lookupAccessPolicies(): Promise<AccessPolicyRow[]> { return this.request('/user-access/policies/lookup'); }
  async getAccessPolicy(id: number): Promise<AccessPolicyDetail> { return this.request(`/user-access/policies/${id}`); }
  async saveAccessPolicy(payload: AccessPolicyDetail): Promise<AccessPolicyDetail> { return this.request('/user-access/policies', { method: 'POST', body: JSON.stringify(payload) }); }
  async getPolicyTree(): Promise<AccessTreeNode[]> { return this.request('/user-access/policy-tree'); }
  async getMyAccess(): Promise<UserAccess> { return this.request('/user-access/my-access'); }

  async searchAccessGroups(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<AccessGroupRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/user-access/groups/search?${query}`);
  }
  async lookupAccessGroups(): Promise<AccessGroupRow[]> { return this.request('/user-access/groups/lookup'); }
  async getAccessGroup(id: number): Promise<AccessGroupDetail> { return this.request(`/user-access/groups/${id}`); }
  async saveAccessGroup(payload: AccessGroupDetail): Promise<AccessGroupDetail> { return this.request('/user-access/groups', { method: 'POST', body: JSON.stringify(payload) }); }

  async searchUserProfiles(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<UserProfileListRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/user-access/profiles/search?${query}`);
  }
  async getUserProfile(id: number): Promise<UserProfileDetail> { return this.request(`/user-access/profiles/${id}`); }
  async saveUserProfile(payload: UserProfileDetail): Promise<UserProfileDetail> { return this.request('/user-access/profiles', { method: 'POST', body: JSON.stringify(payload) }); }

  async searchDepartments(searchText = '', page = 1, pageSize = 25): Promise<MasterPage<DepartmentRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/departments/search?${query}`);
  }
  async lookupDepartments(): Promise<DepartmentRow[]> { return this.request('/departments/lookup'); }
  async departmentVisitTypes(): Promise<{ practice: VisitTypeRow[]; appointment: VisitTypeRow[] }> { return this.request('/departments/visit-types'); }
  async getDepartment(id: number): Promise<DepartmentDetail> { return this.request(`/departments/${id}`); }
  async saveDepartment(payload: DepartmentDetail): Promise<DepartmentDetail> { return this.request('/departments', { method: 'POST', body: JSON.stringify(payload) }); }

  async searchMacroGroups(searchText = '', page = 1, pageSize = 25): Promise<MacroPage<MacroGroupRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/macro-admin/groups/search?${query}`);
  }

  async searchMacroFields(searchText = '', page = 1, pageSize = 25): Promise<MacroPage<MacroFieldRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/macro-admin/fields/search?${query}`);
  }

  async getMacroField(id: number): Promise<MacroFieldRow> {
    return this.request(`/macro-admin/fields/${id}`);
  }

  async searchMacroFieldGroups(searchText = '', page = 1, pageSize = 25): Promise<MacroPage<MacroFieldGroupRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/macro-admin/field-groups/search?${query}`);
  }

  async getMacroFieldGroup(id: number): Promise<MacroFieldGroupRow> {
    return this.request(`/macro-admin/field-groups/${id}`);
  }

  async searchMacroMasters(searchText = '', page = 1, pageSize = 25, macroGroupId?: number): Promise<MacroPage<MacroMasterRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    if (macroGroupId) query.set('macroGroupId', String(macroGroupId));
    return this.request(`/macro-admin/masters/search?${query}`);
  }

  async getMacroMaster(id: number): Promise<MacroMasterRow> {
    return this.request(`/macro-admin/masters/${id}`);
  }

  async searchMacroSpecials(searchText = '', page = 1, pageSize = 25): Promise<MacroPage<MacroSpecialRow>> {
    const query = new URLSearchParams({ searchText, page: String(page), pageSize: String(pageSize) });
    return this.request(`/macro-admin/special/search?${query}`);
  }

  async getMacroSpecial(id: number): Promise<MacroSpecialRow> {
    return this.request(`/macro-admin/special/${id}`);
  }

  async saveMacroSpecial(payload: { id?: number; title: string; instruction: string; recordStatusId: number }): Promise<MacroSpecialRow> {
    return this.request('/macro-admin/special', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroSpecial(id: number): Promise<boolean> {
    return this.request(`/macro-admin/special/${id}`, { method: 'DELETE' });
  }

  async getMacroAdmin(): Promise<MacroAdminBundle> {
    return this.request<MacroAdminBundle>('/macro-admin');
  }

  async saveMacroGroup(payload: { id?: number; name: string; branchId?: string; recordStatusId?: number }): Promise<unknown> {
    return this.request('/macro-admin/groups', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroGroup(id: number): Promise<boolean> {
    return this.request(`/macro-admin/groups/${id}`, { method: 'DELETE' });
  }

  async saveMacroGroupValue(payload: { macroGroupId: number; groupValue: string; serviceCode?: string; qty: number }): Promise<unknown> {
    return this.request('/macro-admin/group-values', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroGroupValue(id: number): Promise<boolean> {
    return this.request(`/macro-admin/group-values/${id}`, { method: 'DELETE' });
  }

  async saveMacroMaster(payload: { id?: number; macroGroupId: number; macroName: string; description?: string; branchId?: string; recordStatusId?: number }): Promise<unknown> {
    return this.request('/macro-admin/masters', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroMaster(id: number): Promise<boolean> {
    return this.request(`/macro-admin/masters/${id}`, { method: 'DELETE' });
  }

  async saveMacroPermission(payload: { macroMasterId: number; permissionType: number; bodyPart?: string; targetId?: number }): Promise<unknown> {
    return this.request('/macro-admin/permissions', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroPermission(id: number): Promise<boolean> {
    return this.request(`/macro-admin/permissions/${id}`, { method: 'DELETE' });
  }

  async saveMacroField(payload: { id?: number; name: string; description?: string; query?: string; branchId?: string; recordStatusId?: number; parameters?: { id?: number; parameter: string; type: number }[] }): Promise<unknown> {
    return this.request('/macro-admin/fields', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroField(id: number): Promise<boolean> {
    return this.request(`/macro-admin/fields/${id}`, { method: 'DELETE' });
  }

  async saveMacroParameter(payload: { macroFieldId: number; parameter: string; type: number }): Promise<unknown> {
    return this.request('/macro-admin/parameters', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroParameter(id: number): Promise<boolean> {
    return this.request(`/macro-admin/parameters/${id}`, { method: 'DELETE' });
  }

  async saveMacroFieldGroup(payload: { id?: number; name: string; branchId?: string; recordStatusId?: number; values?: { id?: number; groupValue: string; qty: number }[] }): Promise<unknown> {
    return this.request('/macro-admin/field-groups', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroFieldGroup(id: number): Promise<boolean> {
    return this.request(`/macro-admin/field-groups/${id}`, { method: 'DELETE' });
  }

  async saveMacroFieldGroupValue(payload: { macroFieldGroupId: number; groupValue: string; qty: number; chargeItemId?: number }): Promise<unknown> {
    return this.request('/macro-admin/field-group-values', { method: 'POST', body: JSON.stringify(payload) });
  }

  async deleteMacroFieldGroupValue(id: number): Promise<boolean> {
    return this.request(`/macro-admin/field-group-values/${id}`, { method: 'DELETE' });
  }

  async substituteBoardResource(payload: Record<string, unknown>): Promise<unknown> {
    return this.request('/appointment-board/substitutions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

export interface AppointmentBoardPayload {
  branchId: string;
  date: string;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  patientsPerSlot: number;
  cellHeight: number;
  cellWidth: number;
  cellFont: string;
  cellFontSize: number;
  headerFont: string;
  headerFontSize: number;
  refreshSeconds: number;
  bufferMinutes: number;
  cancellationWindowHours: number;
  maxAdvanceDays: number;
  onlineBookingEnabled: boolean;
  allowOverbooking: boolean;
  settingStatus: string;
  isOpen: boolean;
  providers: { id: string; dentistId: string; resourceKey: string; displayName: string; sortOrder: number; patientsPerSlot: number; slotMinutes: number; status: string; isOnline: boolean }[];
  blocks: BoardBlock[];
  visitTypes: BoardVisitType[];
  reasons: { id: string; name: string; category: string }[];
  colors: { status: string; colorCode: string }[];
  categoryColors: { status: string; colorCode: string }[];
  resources: { id: string; name: string; dentistId: string; chairId: string; slotMinutes: number; patientsPerSlot: number; department: string; departments: string[]; status: string; isOnline: boolean; visitTypeIds: string[] }[];
  shifts: { resourceId: string; workDay: number; startTime: string; endTime: string; status: string }[];
  substitutions: { id: string; resourceId: string; substituteResourceId: string; date: string; status: string }[];
  workingDays: { workingDay: number; isOpen: boolean; openTime: string; closeTime: string }[];
}

export interface BoardBlock {
  id: string;
  dentistId: string;
  chairId: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
  note?: string;
}

export interface BoardVisitType {
  id: string;
  name: string;
  code: string;
  category: string;
  classification?: string;
  defaultDurationMinutes: number;
  colorCode: string;
}

export interface BoardHistoryRow {
  at: string;
  kind: string;
  summary: string;
  actorName: string;
}

export interface BoardReportRow {
  when: string;
  appointmentNumber: string;
  patientName: string;
  dentistName: string;
  date: string;
  time: string;
  status: string;
  detail: string;
}

export interface PatientVisitEdges {
  previousAppointmentId?: string;
  previousDate?: string;
  previousTime?: string;
  nextAppointmentId?: string;
  nextDate?: string;
  nextTime?: string;
}

export interface ChartScreenRow { id: number; name: string; objectType: number; sortOrder: number; url?: string }
export interface ChartGroupRow { id: number; name: string; menuSideId: number; parentId?: number | null }
export interface ChartPlacementRow { id: number; templateCategoryId: number; ehrScreenId: number; ehrObjectGroupId: number; screenName?: string; groupName?: string }
export interface ChartMenuRow { id: number; templateId: number; ehrTemplateCategoryScreenId: number; label?: string }
export interface ChartVisitRow { id: number; checkInKey: string; dentistId?: string; providerSeenAt?: string; nurseName?: string; nurseSeenAt?: string; room?: string; branchId?: string; isPublish: boolean; isReadyToCheckout: boolean; isMedication: boolean; doneScreenIds: number[] }
export interface EhrScreenLayout { screenId: number; name: string; url?: string; mandatory: boolean; copyFromPrevious: boolean; ccValue?: number | null; sortOrder: number; done: boolean }
export interface EhrGroupLayout { groupId: number; name: string; sortOrder: number; screens: EhrScreenLayout[] }
export interface EhrOpenResult { checkInKey: string; patientId: string; patientName: string; visitType: string; date: string; startTime: string; checkInNumber?: string | null; incidentNumber?: number | null; providerName: string; dentistId: string; branchId: string; room?: string | null; status: string; templateId: number; templateName: string; message?: string | null; visit?: ChartVisitRow | null; groups: EhrGroupLayout[] }
export interface ChartTemplateRow { id: number; name: string; description?: string; templateTypeId: number; isDefaultTemplate: boolean; templateCategoryId: number; recordStatusId: number; masterTemplateId?: number | null }
export interface TemplateMenuRow { id: number; templateId: number; ehrTemplateCategoryScreenId: number; isMandatory: boolean; copyFromPrevious: boolean; ccValue?: number | null; sortOrder?: number | null; groupSortOrder?: number | null; menuSideId: number; groupId: number; screenId: number; groupName?: string; screenName?: string; screenUrl?: string }
export interface TemplateVisitTypeRow { id: number; templateId: number; visitTypeId: number; visitTypeCode?: string; visitTypeName?: string }
export interface TemplatePlacementRow { id: number; groupId: number; groupName: string; menuSideId: number; screenId: number; screenName: string; url?: string; sortOrder: number }
export interface PracticeLinkRow { templateId: number; subMenuItemId: number }
export interface ScreenMenuItemRow { id: number; name: string; displayName: string; sortOrder?: number | null; subMenuId?: number | null; screenLevel?: number; parentId?: number | null; isActiveInPatient: boolean; isActiveInCheckin: boolean }
export interface ScreenAdminBundle { templates: ChartTemplateRow[]; templateMenus: TemplateMenuRow[]; visitTypes: TemplateVisitTypeRow[]; placementDetails: TemplatePlacementRow[]; practiceLinks: PracticeLinkRow[]; menuItems: ScreenMenuItemRow[] }
export interface TemplateGraphPayload { template: ChartTemplateRow; visitTypes: { visitTypeCode: string; visitTypeName: string }[]; menus: { placementId: number; menuSideId: number; sortOrder: number; groupSortOrder: number; mandatory: boolean; copyFromPrevious: boolean; ccValue?: number | null }[]; practiceItemIds: number[] }
export interface InstructionCatalogRow { id: number; name: string; text?: string }
export interface VisitInstructionRow { id: number; checkInKey: string; catalogIds: number[]; names: string[] }
export interface AftercareBodyPart { id: number; name: string }
export interface AftercareInstructionRow { id: number; name: string; description: string; recordStatusId: number; bodyParts: AftercareBodyPart[] }
export interface AftercarePage { page: number; pageSize: number; totalRecords: number; data: AftercareInstructionRow[] }
export interface GroupTypeRow { id: number; description: string; isAllowDelete: boolean; recordStatusId: number }
export interface GroupDataRow { id: number; dataGroupTypeId: number; groupTypeDescription?: string; description: string; sequenceNumber?: number | null; recordStatusId: number }
export interface MasterPage<T> { page: number; pageSize: number; totalRecords: number; data: T[] }
export interface DocumentTabRow { id: number; description: string; recordStatusId: number }
export interface DocumentTitleRow { id: number; title: string; documentTabId: number; tabDescription?: string; attachToBill: boolean; attachToReferral: boolean; indexFromBoard: boolean; patientPortal: boolean; sensitiveDocument: boolean; activeDocument: boolean; yearsToRetain?: number | null; recordStatusId: number }
export interface EdocFileRow { id: number; folderId: number; name: string; contentType: string; sizeBytes: number }
export interface EdocFolder { id: number; name: string; parentId: number | null; files: EdocFileRow[] }
export interface EdocTree { folders: EdocFolder[] }
export interface EdocUploadResult { files: EdocFileRow[]; errors: string[] }
export interface EdocVisit { id: string; number: string; date: string; startTime: string; type: string; status: string; dentistId: string; dentistName: string; checkInNumber?: string | null; incidentNumber?: number | null }
export interface EdocIndexPayload { fileId: number; patientId: string; appointmentId: string; dentistId: string; documentTitleId: number; docDate: string; keywords?: string }
export interface EdocIndexResult { id: number; fileId: number; patientName: string; documentTitle: string; clinicalDocumentKey?: string | null }
export interface EdocIndexedRow { id: number; appointmentId?: string | null; visitDate: string; visitType: string; location: string; documentTitleId?: number | null; documentTitle: string; tabId?: number | null; tabName: string; dentistId?: string | null; providerName: string; fileName: string }
export interface NamedId { id: number; name: string }
export interface Icd10ListRow { id: number; code: string; shortDescription: string; recordStatusId: number }
export interface Icd10Detail { id: number; code: string; shortDescription: string; longDescription: string; diagnosisGroupCode?: string | null; isCommonDiagnosis: boolean; recordStatusId: number; oralSites: NamedId[]; aftercare: NamedId[] }
export interface AccessTreeNode { key: string; id: number; type: 'module' | 'screen' | 'permission'; label: string; children: AccessTreeNode[] }
export interface UserAccess { source: 'all' | 'policy' | 'role'; modules: string[]; screens: string[]; permissions: string[] }
export interface AccessPolicyRow { id: number; name: string; description: string; recordStatusId: number }
export interface AccessPolicyDetail extends AccessPolicyRow { permissionIds: number[]; screenIds?: number[] }
export interface AccessGroupRow { id: number; code: string; description: string; roleName: string; recordStatusId: number }
export interface AccessGroupDetail extends AccessGroupRow { policyIds: number[] }
export interface UserProfileListRow { id: number; firstName: string; lastName: string; loginId: string; email: string; department: string; recordStatusId: number }
export interface UserProfileDetail { id: number; firstName: string; lastName: string; initials?: string | null; title?: string | null; loginId: string; email: string; phone?: string | null; cellPhone?: string | null; department: string; accessGroupId: number; accessGroupCode?: string; defaultBranchKey: string; defaultBranchName?: string; branchKeys: string[]; isBiller: boolean; password?: string; recordStatusId: number }
export interface DepartmentRow { id: number; name: string; abbreviation: string; recordStatusId: number }
export interface VisitTypeRow { id: number; code: string; description: string }
export interface DepartmentDetail extends DepartmentRow { practiceVisitTypes: VisitTypeRow[]; appointmentVisitTypes: VisitTypeRow[] }
export interface DataGroupPage<T> { page: number; pageSize: number; totalRecords: number; data: T[] }
export interface MacroPage<T> { page: number; pageSize: number; totalRecords: number; data: T[] }
export interface MacroGroupRow { id: number; name: string; branchId?: string; recordStatusId: number }
export interface MacroSpecialRow { id: number; title: string; instruction: string; recordStatusId: number }
export interface MacroGroupValueRow { id: number; macroGroupId: number; groupValue: string; serviceCode: string; qty: number; groupName?: string }
export interface MacroMasterRow { id: number; macroGroupId: number; macroName: string; description: string; branchId?: string; groupName?: string; recordStatusId: number }
export interface MacroPermissionRow { id: number; macroMasterId: number; permissionType: number; targetId?: number; bodyPart?: string; bodyPartId?: number; macroName?: string }
export interface MacroFieldRow { id: number; name: string; description: string; query: string; branchId?: string; recordStatusId: number; parameters?: MacroParameterRow[] }
export interface MacroParameterRow { id: number; macroFieldId: number; parameter: string; type: number; fieldName?: string }
export interface MacroFieldGroupRow { id: number; name: string; branchId?: string; recordStatusId: number; values?: MacroFieldGroupValueRow[] }
export interface MacroFieldGroupValueRow { id: number; macroFieldGroupId: number; groupValue: string; chargeItemId?: number; qty: number; groupName?: string }
export interface MacroAdminBundle {
  groups: MacroGroupRow[];
  groupValues: MacroGroupValueRow[];
  masters: MacroMasterRow[];
  permissions: MacroPermissionRow[];
  fields: MacroFieldRow[];
  parameters: MacroParameterRow[];
  fieldGroups: MacroFieldGroupRow[];
  fieldGroupValues: MacroFieldGroupValueRow[];
}

export interface ChartAdminBundle {
  screens: ChartScreenRow[];
  groups: ChartGroupRow[];
  placements: ChartPlacementRow[];
  menuItems: ChartMenuRow[];
  visits: ChartVisitRow[];
  aftercareCatalog: InstructionCatalogRow[];
  aftercare: VisitInstructionRow[];
  specialCatalog: InstructionCatalogRow[];
  special: VisitInstructionRow[];
}

export const api = new ApiService();


