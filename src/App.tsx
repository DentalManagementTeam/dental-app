/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from './services/api';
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
  Prescription,
  Invoice,
  Payment,
  InventoryItem,
  SterilizationCycle,
  DentalLabCase,
  ClinicalDocument,
  RecallRecord,
  AuditLog,
  UserRole,
  PatientMedicalHistory,
  EncounterStatus,
  NotificationMessage,
} from './types/dental';

import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { DashboardView } from './features/dashboard/DashboardView';
import { PatientListView } from './features/patients/PatientListView';
import { PatientProfileModal } from './features/patients/PatientProfileModal';
import { PatientRegistrationFormPrintModal } from './features/patients/PatientRegistrationFormPrintModal';
import { PatientIdCardModal } from './features/patients/PatientIdCardModal';
import { AppointmentBoardView } from './features/appointments/AppointmentBoardView';
import { InteractiveOdontogram } from './components/odontogram/InteractiveOdontogram';
import { TreatmentPlanView } from './features/treatment-plans/TreatmentPlanView';
import { ClinicalEncountersView } from './features/clinical/ClinicalEncountersView';
import { PrescriptionView } from './features/prescriptions/PrescriptionView';
import { QueueDashboardView } from './features/queue/QueueDashboardView';
import { PracticeBoardView } from './features/practice/PracticeBoardView';
import { BillingView } from './features/billing/BillingView';
import { InsuranceView } from './features/insurance/InsuranceView';
import { InventoryView } from './features/inventory/InventoryView';
import { SterilizationView } from './features/sterilization/SterilizationView';
import { LabCasesView } from './features/laboratory/LabCasesView';
import { ReportsView } from './features/reports/ReportsView';
import { ClinicalImagingView } from './features/imaging/ClinicalImagingView';
import { EdocsUploadView } from './features/edocs/EdocsUploadView';
import { EdocsUnindexView } from './features/edocs/EdocsUnindexView';
import { EdocsPatientView } from './features/edocs/EdocsPatientView';
import { ReferralsView } from './features/referrals/ReferralsView';
import { RecallsView } from './features/recalls/RecallsView';
import { StaffManagementView } from './features/staff/StaffManagementView';
import { HrModuleView } from './features/hr/HrModuleView';
import { BranchManagementView } from './features/branches/BranchManagementView';
import { NotificationsView } from './features/notifications/NotificationsView';
import { ConsentComplianceView } from './features/compliance/ConsentComplianceView';
import { ChartAdminView } from './features/administration/ChartAdminView';
import { AftercareInstructionsView } from './features/administration/AftercareInstructionsView';
import { SpecialInstructionsView } from './features/administration/SpecialInstructionsView';
import { GroupDataView, GroupTypesView } from './features/administration/DataGroupAdminView';
import { DocumentTabsView, DocumentTitlesView, Icd10View } from './features/administration/ClinicMastersView';
import { UserGroupsView, UserPoliciesView, UserProfilesView } from './features/administration/UserAccessView';
import { MacroFieldsView } from './features/administration/MacroFieldsView';
import { MacroGroupsView } from './features/administration/MacroGroupsView';
import { MacroFieldGroupsView } from './features/administration/MacroFieldGroupsView';
import { MacrosView } from './features/administration/MacrosView';
import { SettingsView } from './features/settings/SettingsView';
import { AuditTrailView } from './features/audit/AuditTrailView';
import { AiAssistantView } from './features/ai/AiAssistantView';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ProtectedRoute, ROUTE_PERMISSIONS } from './components/guards/ProtectedRoute';
import { ClinicalEncounterModal } from './features/clinical/ClinicalEncounterModal';
import { EhrVisitView } from './features/clinical/EhrVisitView';
import { LoginPage } from './features/auth/LoginPage';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // Derive current active section from location path (e.g. /patients -> patients)
  const currentTab = location.pathname.replace(/^\//, '').split('/')[0] || 'dashboard';

  const handleTabChange = (tab: string) => {
    navigate(`/${tab}`);
  };

  const [activeBranchId, setActiveBranchId] = useState<string>('b-central');
  const [loading, setLoading] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Core Data Stores
  const [branches, setBranches] = useState<Branch[]>([]);
  const [chairs, setChairs] = useState<DentalChair[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const saved = localStorage.getItem('dentflow_user');
      if (saved) return JSON.parse(saved);
    } catch { }
    return {
      id: 'u-admin',
      name: 'Dr. Rohan Wickramasinghe',
      email: 'rohan.w@dentflow.clinic',
      role: 'Clinic Owner',
      branchId: 'b-central',
      specialization: 'Oral & Maxillofacial Surgeon, Implantologist (BDS, MS)',
      licenseNumber: 'SLMC-DEN-4821',
      phone: '+94 77 123 4567',
    };
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('dentflow_user') && !!localStorage.getItem('dentflow_access_token');
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('dentflow_user');
      const token = localStorage.getItem('dentflow_access_token');
      if (!saved || !token) return;
      const user = JSON.parse(saved) as User;
      api.setUserContext(user.name, user.role, user.id);
    } catch {
      localStorage.removeItem('dentflow_access_token');
      localStorage.removeItem('dentflow_user');
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      api.getBranches().then(b => {
        if (b && b.length > 0) setBranches(b);
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleLoginSuccess = (user: User, branchId: string) => {
    setCurrentUser(user);
    setActiveBranchId(branchId);
    setIsAuthenticated(true);
    api.setUserContext(user.name, user.role, user.id);
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    await api.logout();
    setIsAuthenticated(false);
  };

  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsWarning, setAppointmentsWarning] = useState<string | null>(null);
  const [toothRecords, setToothRecords] = useState<ToothRecord[]>([]);
  const [treatmentPlans, setTreatmentPlans] = useState<TreatmentPlan[]>([]);
  const [encounters, setEncounters] = useState<ClinicalEncounter[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sterilizationCycles, setSterilizationCycles] = useState<SterilizationCycle[]>([]);
  const [labCases, setLabCases] = useState<DentalLabCase[]>([]);
  const [documents, setDocuments] = useState<ClinicalDocument[]>([]);
  const [recalls, setRecalls] = useState<RecallRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  const [metrics, setMetrics] = useState<any>({
    totalPatients: 0,
    todayAppointments: 0,
    inChair: 0,
    waiting: 0,
    completedToday: 0,
    scheduledUpcoming: 0,
    totalRevenueBilled: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    lowStockCount: 0,
    activeLabCases: 0,
    availableDentistsCount: 0,
    totalChairs: 0,
  });

  // Modals & Selected Patient
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [bookingForPatientId, setBookingForPatientId] = useState<string | undefined>(undefined);
  const [encounterPatientId, setEncounterPatientId] = useState<string | null>(null);
  const [encounterToEdit, setEncounterToEdit] = useState<ClinicalEncounter | null>(null);
  const [printingFormPatient, setPrintingFormPatient] = useState<Patient | null>(null);
  const [printingIdCardPatient, setPrintingIdCardPatient] = useState<Patient | null>(null);

  // Load all initial clinical datasets
  const refreshData = async (): Promise<boolean> => {
    try {
      const results = await Promise.allSettled([
        api.getBranches(),
        api.getChairs(activeBranchId),
        api.getUsers(),
        api.getPatients(),
        api.getAppointments({ branchId: activeBranchId }),
        api.getTreatmentPlans(),
        api.getEncounters(),
        api.getPrescriptions(),
        api.getInvoices(undefined, activeBranchId),
        api.getPayments(),
        api.getInventory(),
        api.getSterilizationCycles(activeBranchId),
        api.getLabCases(),
        api.getDocuments(),
        api.getRecalls(),
        api.getMetrics(activeBranchId),
        api.getAuditLogs(),
        api.getNotifications({ branchId: activeBranchId }),
      ]);

      const val = <T,>(result: PromiseSettledResult<T>, fallback: T): T =>
        result.status === 'fulfilled' ? result.value : fallback;

      const [
        bRes, cRes, uRes, pRes, aRes, tpRes, eRes, rxRes,
        invRes, payRes, stockRes, sterRes, labRes, docRes, recRes, mRes, logRes, notifRes
      ] = results;

      const apiDown = results.some(res =>
        res.status === 'rejected' && /not reachable/i.test(String((res.reason as Error)?.message || res.reason))
      );
      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          console.warn(`Dataset at index ${idx} failed to load:`, res.reason);
        }
      });

      const bList = val(bRes, []);
      const cList = val(cRes, []);
      const uList = val(uRes, []);
      const pList = val(pRes, []);
      const tpList = val(tpRes, []);
      const eList = val(eRes, []);
      const rxList = val(rxRes, []);
      const invList = val(invRes, []);
      const payList = val(payRes, []);
      const stockList = val(stockRes, []);
      const sterList = val(sterRes, []);
      const labList = val(labRes, []);
      const docList = val(docRes, []);
      const recList = val(recRes, []);
      const mList = val(mRes, null);
      const logList = val(logRes, []);
      const notifList = val(notifRes, []);

      setBranches(bList);
      setChairs(cList);
      setUsers(uList);
      setPatients(pList);
      if (aRes.status === 'fulfilled') {
        setAppointments(aRes.value);
        setAppointmentsWarning(null);
      } else {
        setAppointmentsWarning('The appointment list did not refresh. A slot can still be booked in the database, so it is not offered as free.');
      }
      setTreatmentPlans(tpList);
      setEncounters(eList);
      setPrescriptions(rxList);
      setInvoices(invList);
      setPayments(payList);
      setInventory(stockList);
      setSterilizationCycles(sterList);
      setLabCases(labList);
      setDocuments(docList);
      setRecalls(recList);
      if (mList) setMetrics(mList);
      setAuditLogs(logList);
      setNotifications(notifList);

      // Load chart for first patient or selected patient
      const targetPid = selectedPatientId || pList[0]?.id;
      if (targetPid) {
        try {
          const chart = await api.getPatientChart(targetPid);
          setToothRecords(chart);
        } catch (chartErr) {
          console.warn('Failed to load patient chart:', chartErr);
        }
      }
      return !apiDown;
    } catch (err) {
      console.error('Failed to load clinical data:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    const run = async () => {
      const loaded = await refreshData();
      if (cancelled || loaded || attempt >= 24) return;
      attempt += 1;
      timer = setTimeout(run, 5000);
    };
    void run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [activeBranchId, isAuthenticated]);

  // When selected patient changes, load their chart
  useEffect(() => {
    if (selectedPatientId) {
      api.getPatientChart(selectedPatientId).then(setToothRecords).catch(console.error);
    }
  }, [selectedPatientId]);

  // Role Switcher Handler
  const handleRoleChange = (role: UserRole) => {
    setCurrentUser(prev => ({
      ...prev,
      role,
    }));
    api.setOperator(`${currentUser.name} (${role})`);
  };

  // Patient Actions
  const handleRegisterPatient = async (pData: any) => {
    await api.createPatient(pData);
    await refreshData();
  };

  const handleUpdatePatient = async (id: string, updates: Partial<Patient>) => {
    await api.updatePatient(id, updates);
    await refreshData();
  };

  const handleDeletePatient = async (id: string) => {
    await api.deletePatient(id);
    await refreshData();
  };

  // Appointment Actions
  const handleBookAppointment = async (data: any) => {
    await api.createAppointment(data);
    await refreshData();
  };

  const handleUpdateAppointmentStatus = async (id: string, status: Appointment['status']) => {
    await api.updateAppointmentStatus(id, status);
    await refreshData();
  };

  // Tooth Chart Finding
  const handleUpdateFinding = async (
    toothNumber: number,
    surface: any,
    condition: any,
    generalCondition: any,
    notes: string,
    finding?: any
  ) => {
    const pId = selectedPatientId || patients[0]?.id;
    if (!pId) return;

    await api.updateToothFinding(pId, toothNumber, { surface, condition }, generalCondition, notes, finding);
    const updatedChart = await api.getPatientChart(pId);
    setToothRecords(updatedChart);
    refreshData();
  };

  const handleDeleteFinding = async (toothNumber: number, findingId: string) => {
    const pId = selectedPatientId || patients[0]?.id;
    if (!pId) return;

    await api.deleteToothFinding(pId, toothNumber, findingId);
    const updatedChart = await api.getPatientChart(pId);
    setToothRecords(updatedChart);
    refreshData();
  };

  const handleUpdatePeriodontal = async (toothNumber: number, depths: any) => {
    const pId = selectedPatientId || patients[0]?.id;
    if (!pId) return;

    await api.updatePeriodontal(pId, toothNumber, depths);
    const updatedChart = await api.getPatientChart(pId);
    setToothRecords(updatedChart);
    refreshData();
  };

  // Treatment Plan Actions
  const handleCreatePlan = async (data: any) => {
    await api.createTreatmentPlan(data);
    await refreshData();
  };

  const handleUpdatePlan = async (id: string, updates: Partial<TreatmentPlan>, changeReason?: string) => {
    await api.updateTreatmentPlan(id, updates, changeReason);
    await refreshData();
  };

  const handleApprovePlan = async (id: string, payload: ApproveTreatmentPlanPayload | string) => {
    await api.approveTreatmentPlan(id, payload);
    await refreshData();
  };

  const handleRecordProcedure = async (planId: string, itemId: string, payload: RecordProcedurePerformedPayload) => {
    await api.recordProcedurePerformed(planId, itemId, payload);
    await refreshData();
  };

  // Prescription Actions
  const handleCreatePrescription = async (data: any) => {
    await api.createPrescription(data);
    await refreshData();
  };

  // Billing Actions
  const handleCreateInvoice = async (data: any) => {
    await api.createInvoice(data);
    await refreshData();
  };

  const handleRecordPayment = async (invoiceId: string, amount: number, method: any, ref?: string, notes?: string) => {
    await api.recordPayment(invoiceId, amount, method, ref, notes);
    await refreshData();
  };

  // Inventory Actions
  const handleAdjustStock = async (itemId: string, delta: number, reason: string) => {
    await api.adjustStock(itemId, delta, reason);
    await refreshData();
  };

  // Sterilization Actions
  const handleRecordCycle = async (data: any) => {
    await api.recordSterilizationCycle(data);
    await refreshData();
  };

  // Dental Lab Actions
  const handleUpdateLabStatus = async (id: string, status: any) => {
    await api.updateLabCaseStatus(id, status);
    await refreshData();
  };

  // Clinical Encounter Actions
  const handleSaveEncounter = async (data: Partial<ClinicalEncounter>) => {
    if (encounterToEdit && encounterToEdit.id && !encounterToEdit.id.startsWith('enc-draft-temp-')) {
      await api.updateEncounter(encounterToEdit.id, data);
    } else {
      await api.createEncounter(data);
    }
    await refreshData();
    setEncounterPatientId(null);
    setEncounterToEdit(null);
  };

  const handleSignEncounter = async (id: string, licenseNumber?: string) => {
    await api.signEncounter(id, currentUser.name, licenseNumber);
    await refreshData();
  };

  const handleAmendEncounter = async (id: string, reason: string, text: string, licenseNumber?: string) => {
    await api.amendEncounter(id, reason, text, currentUser.name, licenseNumber);
    await refreshData();
  };

  const handleUpdateEncounterStatus = async (id: string, status: EncounterStatus) => {
    await api.updateEncounterStatus(id, status);
    await refreshData();
  };

  const handleUpdateMedicalHistory = async (patientId: string, history: Partial<PatientMedicalHistory>) => {
    await api.updateMedicalHistory(patientId, history);
    await refreshData();
  };

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0] || {
    id: 'b-central',
    name: 'Apex Dental Hospital — Central',
    code: 'ADH-01',
    address: 'Colombo 02',
    phone: '',
    email: '',
    operatingHours: '',
    chairsCount: 6,
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const encounterPatient = patients.find(p => p.id === encounterPatientId);
  const dentists = users.filter(u => u.role === 'Dentist' || u.role === 'Dental Surgeon' || u.role === 'Clinic Owner');

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        branches={branches}
        activeBranchId={activeBranchId}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-white">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-base font-bold">Initializing DentFlow Clinical Core...</div>
          <div className="text-xs text-slate-400">Loading branch chairs, odontogram mappings, and patient registry</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white text-slate-900 font-sans antialiased">
      <Navbar
        currentTab={currentTab}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
        onMobileMenuToggle={() => setSidebarOpen(prev => !prev)}
        branches={branches}
        activeBranchId={activeBranchId}
        onBranchChange={setActiveBranchId}
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        alertCount={metrics.lowStockCount}
        onNavigateToTab={handleTabChange}
        notifications={notifications}
        onRefreshNotifications={refreshData}
        onLogout={handleLogout}
      />
      <div className="relative flex min-h-0 flex-1 overflow-hidden bg-white">
        <Sidebar
          currentTab={currentTab}
          pathname={location.pathname}
          onTabChange={tab => {
            handleTabChange(tab);
            setSidebarOpen(false);
          }}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onToggle={() => setSidebarOpen(prev => !prev)}
          activeBranch={activeBranch}
          userRole={currentUser.role}
        />
        <main className={currentTab === 'appointments' || currentTab === 'patients' || currentTab === 'practice' || currentTab === 'edocs' || currentTab === 'edocs-unindex' || currentTab === 'edocs-patient' || currentTab === 'ehr' ? 'flex min-h-0 flex-1 flex-col overflow-hidden bg-white' : 'min-h-0 flex-1 overflow-y-auto bg-white px-4 pb-6 pt-2 sm:px-6 sm:pt-3 lg:px-8'}>
          <Routes>
            {/* Root redirect to /dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 1. Dashboard: Accessible to all authorized clinic personnel */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.dashboard}>
                  <DashboardView
                    metrics={metrics}
                    todayAppointments={appointments.filter(a => a.date === '2026-10-28')}
                    activeBranch={activeBranch}
                    currentUser={currentUser}
                    onNavigate={handleTabChange}
                    onSelectPatient={setSelectedPatientId}
                    onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
                    patients={patients}
                    appointments={appointments}
                    invoices={invoices}
                    payments={payments}
                    inventory={inventory}
                    labCases={labCases}
                    treatmentPlans={treatmentPlans}
                    recalls={recalls}
                    branches={branches}
                    users={users}
                  />
                </ProtectedRoute>
              }
            />

            {/* 2. Patients: Protected by ROUTE_PERMISSIONS.patients */}
            <Route
              path="/patients"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.patients}>
                  <PatientListView
                    patients={patients}
                    branches={branches}
                    dentists={dentists}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                    onSelectPatient={setSelectedPatientId}
                    onRegisterPatient={handleRegisterPatient}
                    onUpdatePatient={handleUpdatePatient}
                    onDeletePatient={handleDeletePatient}
                    onMergePatients={async (primaryId, secondaryId, overrides, _reason) => {
                      await handleUpdatePatient(primaryId, overrides);
                      await handleUpdatePatient(secondaryId, { status: 'Archived' });
                      await refreshData();
                    }}
                    onNavigateToChart={pId => {
                      setSelectedPatientId(pId);
                      handleTabChange('charting');
                    }}
                    onNavigateToBooking={pId => {
                      setBookingForPatientId(pId);
                      handleTabChange('appointments');
                    }}
                  />
                </ProtectedRoute>
              }
            />

            {/* 3. Appointments: Protected by ROUTE_PERMISSIONS.appointments */}
            <Route
              path="/appointments"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.appointments}>
                  <AppointmentBoardView
                    appointments={appointments}
                    appointmentsWarning={appointmentsWarning}
                    patients={patients}
                    dentists={dentists}
                    chairs={chairs}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    onChanged={refreshData}
                    onUpdatePatient={handleUpdatePatient}
                    onSelectPatient={setSelectedPatientId}
                    preselectedPatientId={bookingForPatientId}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/practice"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.practice}>
                  <PracticeBoardView
                    branchId={activeBranchId}
                    onOpenChart={patientId => { setSelectedPatientId(patientId); handleTabChange('charting'); }}
                    onOpenOrders={patientId => { setSelectedPatientId(patientId); handleTabChange('treatment-plans'); }}
                    onNavigate={(path, patientId) => { if (patientId) setSelectedPatientId(patientId); handleTabChange(path); }}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/queue"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.queue}>
                  <QueueDashboardView branchId={activeBranchId} />
                </ProtectedRoute>
              }
            />

            <Route path="/ehr/:checkInKey" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.ehr}><EhrVisitView /></ProtectedRoute>} />
            <Route path="/ehr" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.ehr}><EhrVisitView /></ProtectedRoute>} />

            {/* 4. Charting & Odontogram: Protected by ROUTE_PERMISSIONS.charting */}
            <Route
              path="/charting"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.charting}>
                  <div className="space-y-4">
                    {/* Quick Patient Switcher for Odontogram */}
                    <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-500">Active Patient Chart:</span>
                        <select
                          value={selectedPatientId || patients[0]?.id || ''}
                          onChange={e => setSelectedPatientId(e.target.value)}
                          className="p-1.5 border border-slate-300 rounded-lg font-bold text-slate-900 bg-white"
                        >
                          {patients.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.firstName} {p.lastName} ({p.patientNumber}) {p.allergies.length ? `[Allergies: ${p.allergies.join(', ')}]` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() => setEncounterPatientId(selectedPatientId || patients[0]?.id)}
                        className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg shadow-xs"
                      >
                        + Start Clinical Encounter for Patient
                      </button>
                    </div>

                    <InteractiveOdontogram
                      patientId={selectedPatientId || patients[0]?.id}
                      patientName={selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : (patients[0] ? `${patients[0].firstName} ${patients[0].lastName}` : 'Patient')}
                      patientNumber={selectedPatient?.patientNumber || patients[0]?.patientNumber}
                      patientDob={selectedPatient?.dateOfBirth || patients[0]?.dateOfBirth}
                      patientGender={selectedPatient?.gender || patients[0]?.gender}
                      toothRecords={toothRecords}
                      treatmentPlans={treatmentPlans.filter(tp => tp.patientId === (selectedPatientId || patients[0]?.id))}
                      currentUser={currentUser}
                      onUpdateFinding={handleUpdateFinding}
                      onDeleteFinding={handleDeleteFinding}
                      onUpdatePeriodontal={handleUpdatePeriodontal}
                    />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* 5. Treatment Plans: Protected by ROUTE_PERMISSIONS.charting */}
            <Route
              path="/treatment-plans"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.charting}>
                  <TreatmentPlanView
                    treatmentPlans={treatmentPlans}
                    patients={patients}
                    dentists={dentists}
                    onCreatePlan={handleCreatePlan}
                    onUpdatePlan={handleUpdatePlan}
                    onApprovePlan={handleApprovePlan}
                    onRecordProcedure={handleRecordProcedure}
                    onSelectPatient={setSelectedPatientId}
                  />
                </ProtectedRoute>
              }
            />

            {/* 5b. Encounters & Treatment Records: Protected by ROUTE_PERMISSIONS.encounters */}
            <Route
              path="/encounters"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.encounters}>
                  <ClinicalEncountersView
                    encounters={encounters}
                    patients={patients}
                    dentists={dentists}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                    onOpenEncounter={(pId, enc) => {
                      setEncounterPatientId(pId);
                      setEncounterToEdit(enc || null);
                    }}
                    onUpdateStatus={handleUpdateEncounterStatus}
                    onSelectPatient={setSelectedPatientId}
                    onNavigateToTab={handleTabChange}
                  />
                </ProtectedRoute>
              }
            />

            {/* 5b. Clinical Imaging & Radiographs: Protected by ROUTE_PERMISSIONS.imaging */}
            <Route
              path="/imaging"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.imaging}>
                  <ClinicalImagingView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/edocs"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.edocs}>
                  <EdocsUploadView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/edocs-unindex"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['edocs-unindex']}>
                  <EdocsUnindexView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/edocs-patient"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['edocs-patient']}>
                  <EdocsPatientView />
                </ProtectedRoute>
              }
            />

            {/* 6. Prescriptions: Protected by ROUTE_PERMISSIONS.prescriptions */}
            <Route
              path="/prescriptions"

              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.prescriptions}>
                  <PrescriptionView
                    prescriptions={prescriptions}
                    patients={patients}
                    dentists={dentists}
                    encounters={encounters}
                    onCreatePrescription={handleCreatePrescription}
                    onSelectPatient={setSelectedPatientId}
                    onRefreshData={refreshData}
                  />
                </ProtectedRoute>
              }
            />

            {/* 7. Billing & Invoicing: Protected by ROUTE_PERMISSIONS.billing */}
            <Route
              path="/billing"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.billing}>
                  <BillingView
                    invoices={invoices}
                    payments={payments}
                    patients={patients}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    encounters={encounters}
                    onCreateInvoice={handleCreateInvoice}
                    onRecordPayment={handleRecordPayment}
                    onSelectPatient={setSelectedPatientId}
                    onRefreshData={refreshData}
                  />
                </ProtectedRoute>
              }
            />

            {/* 7b. Insurance & Claims Management: Protected by ROUTE_PERMISSIONS.insurance */}
            <Route
              path="/insurance"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.insurance}>
                  <InsuranceView
                    patients={patients}
                    branches={branches}
                    encounters={encounters}
                    invoices={invoices}
                    onSelectPatient={setSelectedPatientId}
                  />
                </ProtectedRoute>
              }
            />

            {/* 8. Inventory & Performance: Protected by ROUTE_PERMISSIONS.inventory */}
            <Route
              path="/inventory"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.inventory}>
                  <InventoryView
                    inventory={inventory}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    encounters={encounters}
                    patients={patients}
                    onAdjustStock={handleAdjustStock}
                    onRefreshData={refreshData}
                  />
                </ProtectedRoute>
              }
            />

            {/* 9. Sterilization: Protected by ROUTE_PERMISSIONS.sterilization */}
            <Route
              path="/sterilization"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.sterilization}>
                  <SterilizationView
                    cycles={sterilizationCycles}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    onRecordCycle={handleRecordCycle}
                    encounters={encounters}
                    patients={patients}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            {/* 10. Lab Cases: Protected by ROUTE_PERMISSIONS['lab-cases'] */}
            <Route
              path="/lab-cases"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['lab-cases'] || ROUTE_PERMISSIONS.charting}>
                  <LabCasesView
                    labCases={labCases}
                    onUpdateStatus={handleUpdateLabStatus}
                    onSelectPatient={setSelectedPatientId}
                    patients={patients}
                    dentists={dentists}
                    treatmentPlans={treatmentPlans}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            {/* 11. Dental Referral Management: Protected by ROUTE_PERMISSIONS.referrals */}
            <Route
              path="/referrals"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.referrals || ROUTE_PERMISSIONS.charting}>
                  <ReferralsView
                    patients={patients}
                    dentists={dentists}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            {/* 11b. Follow-ups, Recalls & Preventive Care: Protected by ROUTE_PERMISSIONS.recalls */}
            <Route
              path="/recalls"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.recalls || ROUTE_PERMISSIONS.appointments}>
                  <RecallsView
                    patients={patients}
                    dentists={dentists}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/hr"
              element={<Navigate to="/hr/dashboard" replace />}
            />
            <Route
              path="/hr/:section"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.hr}>
                  <HrModuleView
                    branches={branches}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            {/* 11c. Staff, Dentist, and Clinic Management: Protected by ROUTE_PERMISSIONS.staff */}
            <Route
              path="/staff"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.staff || ROUTE_PERMISSIONS.dashboard}>
                  <StaffManagementView
                    branches={branches}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                  />
                </ProtectedRoute>
              }
            />

            {/* 11d. Multi-Branch Operations & Central Administration: Protected by ROUTE_PERMISSIONS.branches */}
            <Route
              path="/branches"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.branches || ROUTE_PERMISSIONS.settings}>
                  <BranchManagementView
                    branches={branches}
                    activeBranchId={activeBranchId}
                    currentUser={currentUser}
                    onRefreshData={refreshData}
                  />
                </ProtectedRoute>
              }
            />

            {/* 11e. Centralized Notifications & Communication Center: Protected by ROUTE_PERMISSIONS.notifications */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.notifications}>
                  <NotificationsView
                    currentUser={currentUser}
                    branches={branches}
                    activeBranchId={activeBranchId}
                    patients={patients}
                    onSelectPatient={setSelectedPatientId}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="/group-types"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['group-types']}>
                  <GroupTypesView />
                </ProtectedRoute>
              }
            />
            <Route path="/document-tabs" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['document-tabs']}><DocumentTabsView /></ProtectedRoute>} />
            <Route path="/document-titles" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['document-titles']}><DocumentTitlesView /></ProtectedRoute>} />
            <Route path="/icd10" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['icd10']}><Icd10View /></ProtectedRoute>} />
            <Route path="/user-policies" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['user-policies']}><UserPoliciesView /></ProtectedRoute>} />
            <Route path="/user-groups" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['user-groups']}><UserGroupsView /></ProtectedRoute>} />
            <Route path="/user-profiles" element={<ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['user-profiles']}><UserProfilesView /></ProtectedRoute>} />

            <Route
              path="/group-data"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['group-data']}>
                  <GroupDataView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/special-instructions"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['special-instructions']}>
                  <SpecialInstructionsView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/aftercare-instructions"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['aftercare-instructions']}>
                  <AftercareInstructionsView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/chart-setup"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS['chart-setup']}>
                  <ChartAdminView activeBranchId={activeBranchId} />
                </ProtectedRoute>
              }
            />

            <Route path="/macros" element={<Navigate to="/control/macros" replace />} />
            <Route path="/control" element={<Navigate to="/control/macro-fields" replace />} />
            <Route
              path="/control/macro-fields"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.control}>
                  <MacroFieldsView activeBranchId={activeBranchId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/control/macro-groups"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.control}>
                  <MacroGroupsView activeBranchId={activeBranchId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/control/macro-field-groups"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.control}>
                  <MacroFieldGroupsView activeBranchId={activeBranchId} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/control/macros"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.control}>
                  <MacrosView activeBranchId={activeBranchId} />
                </ProtectedRoute>
              }
            />

            {/* 11f. Consent, Compliance, and Clinical Safety: Protected by ROUTE_PERMISSIONS.compliance */}
            <Route
              path="/compliance"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.compliance}>
                  <ConsentComplianceView
                    currentUser={currentUser}
                    branches={branches}
                    patients={patients}
                    activeBranchId={activeBranchId}
                    onSelectPatient={setSelectedPatientId}
                    preselectedPatientId={selectedPatientId || undefined}
                  />
                </ProtectedRoute>
              }
            />

            {/* 12. Reports: Protected by ROUTE_PERMISSIONS.reports */}
            <Route
              path="/reports"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.reports}>
                  <ReportsView
                    metrics={metrics}
                    auditLogs={auditLogs}
                    branches={branches}
                    activeBranchId={activeBranchId}
                  />
                </ProtectedRoute>
              }
            />

            {/* 12. Audit Trail & Record Integrity: Protected by ROUTE_PERMISSIONS.audit */}
            <Route
              path="/audit"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.audit}>
                  <AuditTrailView
                    currentUser={currentUser}
                    branches={branches}
                    patients={patients}
                    encounters={encounters}
                    invoices={invoices}
                    payments={payments}
                    activeBranchId={activeBranchId}
                  />
                </ProtectedRoute>
              }
            />

            {/* 13. Clinical AI Assistant: Protected by ROUTE_PERMISSIONS.ai */}
            <Route
              path="/ai"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.ai}>
                  <AiAssistantView
                    currentUser={currentUser}
                    branches={branches}
                    patients={patients}
                    encounters={encounters}
                    activeBranchId={activeBranchId}
                  />
                </ProtectedRoute>
              }
            />

            {/* 14. Settings: Protected by ROUTE_PERMISSIONS.settings */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute userRole={currentUser.role} allowedRoles={ROUTE_PERMISSIONS.settings}>
                  <SettingsView
                    currentUser={currentUser}
                    branches={branches}
                    onRefreshBranches={refreshData}
                  />
                </ProtectedRoute>
              }
            />

            {/* Catch-all unknown routes redirect to /dashboard */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {/* Patient Dossier Modal */}
      {selectedPatient && (
        <PatientProfileModal
          patient={selectedPatient}
          toothRecords={toothRecords}
          appointments={appointments.filter(a => a.patientId === selectedPatient.id)}
          treatmentPlans={treatmentPlans.filter(tp => tp.patientId === selectedPatient.id)}
          encounters={encounters.filter(e => e.patientId === selectedPatient.id)}
          prescriptions={prescriptions.filter(rx => rx.patientId === selectedPatient.id)}
          invoices={invoices.filter(i => i.patientId === selectedPatient.id)}
          documents={documents.filter(d => d.patientId === selectedPatient.id)}
          recalls={recalls.filter(r => r.patientId === selectedPatient.id)}
          labCases={labCases.filter(l => l.patientId === selectedPatient.id)}
          payments={payments.filter(p => p.patientId === selectedPatient.id)}
          branches={branches}
          dentists={dentists}
          currentUser={currentUser}
          onUpdatePatient={handleUpdatePatient}
          onPrintRegistrationForm={p => setPrintingFormPatient(p)}
          onPrintIdCard={p => setPrintingIdCardPatient(p)}
          onClose={() => setSelectedPatientId(null)}
          onUpdateFinding={handleUpdateFinding}
          onDeleteFinding={handleDeleteFinding}
          onUpdatePeriodontal={handleUpdatePeriodontal}
          onBookAppointment={pId => {
            setBookingForPatientId(pId);
            setSelectedPatientId(null);
            handleTabChange('appointments');
          }}
          onNewEncounter={(pId, enc) => {
            setEncounterPatientId(pId);
            setEncounterToEdit(enc || null);
          }}
          onNewTreatmentPlan={() => {
            setSelectedPatientId(null);
            handleTabChange('treatment-plans');
          }}
          onUpdateMedicalHistory={handleUpdateMedicalHistory}
          onSignEncounter={handleSignEncounter}
          onAmendEncounter={handleAmendEncounter}
          onNavigateToCompliance={pId => {
            setSelectedPatientId(pId);
            handleTabChange('compliance');
          }}
        />
      )}

      {/* Registration Form Printable Modal */}
      {printingFormPatient && (
        <PatientRegistrationFormPrintModal
          patient={printingFormPatient}
          branch={branches.find(b => b.id === printingFormPatient.preferredBranchId)}
          dentist={dentists.find(d => d.id === printingFormPatient.assignedDentistId)}
          onClose={() => setPrintingFormPatient(null)}
        />
      )}

      {/* Patient Identification Card Modal */}
      {printingIdCardPatient && (
        <PatientIdCardModal
          patient={printingIdCardPatient}
          branch={branches.find(b => b.id === printingIdCardPatient.preferredBranchId)}
          onClose={() => setPrintingIdCardPatient(null)}
        />
      )}

      {/* Chairside Encounter Documentation Modal */}
      {encounterPatient && (
        <ClinicalEncounterModal
          patient={encounterPatient}
          dentists={dentists}
          currentDentist={currentUser}
          existingEncounter={encounterToEdit}
          onClose={() => {
            setEncounterPatientId(null);
            setEncounterToEdit(null);
          }}
          onSubmitEncounter={handleSaveEncounter}
          onSignEncounter={handleSignEncounter}
          onAmendEncounter={handleAmendEncounter}
        />
      )}
    </div>
  );
}
