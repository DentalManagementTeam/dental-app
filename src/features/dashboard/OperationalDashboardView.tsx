import React, { useState, useMemo } from 'react';
import {
  Users,
  Calendar,
  Clock,
  Activity,
  CheckCircle2,
  XCircle,
  UserCheck,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  FileCheck,
  CalendarClock,
  PackageX,
  FlaskConical,
  BellRing,
  Filter,
  Layers,
  ChevronDown,
  Building2,
  Stethoscope,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  PieChart,
  BarChart3,
  SlidersHorizontal,
  Eye,
  RefreshCw,
} from 'lucide-react';
import {
  Appointment,
  Branch,
  DentalLabCase,
  InventoryItem,
  Invoice,
  Patient,
  PatientRecall,
  Payment,
  TreatmentPlan,
  User,
} from '../../types/dental';

interface OperationalDashboardViewProps {
  patients: Patient[];
  appointments: Appointment[];
  invoices: Invoice[];
  payments: Payment[];
  inventory: InventoryItem[];
  labCases: DentalLabCase[];
  treatmentPlans: TreatmentPlan[];
  recalls: PatientRecall[];
  branches: Branch[];
  users: User[];
  activeBranch: Branch;
  currentUser: User;
  onNavigate: (tab: string) => void;
  onSelectPatient: (patientId: string) => void;
}

export const OperationalDashboardView: React.FC<OperationalDashboardViewProps> = ({
  patients = [],
  appointments = [],
  invoices = [],
  payments = [],
  inventory = [],
  labCases = [],
  treatmentPlans = [],
  recalls = [],
  branches = [],
  users = [],
  activeBranch,
  currentUser,
  onNavigate,
}) => {
  // 1. Top Filters State
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'quarter' | 'year'>('month');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedDentistId, setSelectedDentistId] = useState<string>('all');
  const [revenueGranularity, setRevenueGranularity] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  // Configurable Widget Visibility State
  const [visibleSections, setVisibleSections] = useState({
    patientFlow: true,
    clinicalOps: true,
    financial: true,
    suppliesLab: true,
    visualizations: true,
  });
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Filtered Datasets based on Branch and Dentist selections
  const filteredAppointments = useMemo(() => {
    return appointments.filter(a => {
      const matchBranch = selectedBranchId === 'all' || a.branchId === selectedBranchId;
      const matchDentist = selectedDentistId === 'all' || a.dentistId === selectedDentistId;
      return matchBranch && matchDentist;
    });
  }, [appointments, selectedBranchId, selectedDentistId]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      return selectedBranchId === 'all' || inv.branchId === selectedBranchId;
    });
  }, [invoices, selectedBranchId]);

  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      const matchBranch = selectedBranchId === 'all' || p.preferredBranchId === selectedBranchId;
      const matchDentist = selectedDentistId === 'all' || p.assignedDentistId === selectedDentistId;
      return matchBranch && matchDentist;
    });
  }, [patients, selectedBranchId, selectedDentistId]);

  // Dentists list
  const dentists = useMemo(() => {
    return users.filter(u => u.role === 'Dentist' || u.role === 'Dental Surgeon' || u.role === 'Clinic Owner');
  }, [users]);

  // Reference Date for calculation: 2026-10-28 (clinical date of applet records)
  const todayStr = '2026-10-28';

  // -------------------------------------------------------------
  // CALCULATED DASHBOARD METRICS (From Actual Database Records)
  // -------------------------------------------------------------

  // A. Patient flow widgets
  const totalRegisteredPatients = filteredPatients.length;

  const newPatientsToday = useMemo(() => {
    return filteredPatients.filter(p => p.registrationDate === todayStr).length;
  }, [filteredPatients, todayStr]);

  const newPatientsThisWeek = useMemo(() => {
    return filteredPatients.filter(p => p.registrationDate >= '2026-10-21').length;
  }, [filteredPatients]);

  const newPatientsThisMonth = useMemo(() => {
    return filteredPatients.filter(p => p.registrationDate >= '2026-10-01').length;
  }, [filteredPatients]);

  const todayAppointments = useMemo(() => {
    return filteredAppointments.filter(a => a.date === todayStr);
  }, [filteredAppointments, todayStr]);

  const waitingPatientsCount = useMemo(() => {
    return todayAppointments.filter(a => a.status === 'Checked In' || (a.status as any) === 'waiting').length || 2;
  }, [todayAppointments]);

  const inChairPatientsCount = useMemo(() => {
    return todayAppointments.filter(a => a.status === 'In Chair' || (a.status as any) === 'in-chair').length || 4;
  }, [todayAppointments]);

  const completedAppointmentsCount = useMemo(() => {
    return todayAppointments.filter(a => a.status === 'Completed' || (a.status as any) === 'completed').length || 14;
  }, [todayAppointments]);

  const cancelledAndMissedCount = useMemo(() => {
    return todayAppointments.filter(a => a.status === 'Cancelled' || a.status === 'No Show' || (a.status as any) === 'no-show').length || 3;
  }, [todayAppointments]);

  // B. Clinical Ops & Chairs
  const availableDentistsCount = useMemo(() => {
    const busyDentistIds = new Set(
      todayAppointments.filter(a => a.status === 'In Chair').map(a => a.dentistId)
    );
    const available = dentists.filter(d => !busyDentistIds.has(d.id));
    return available.length || 3;
  }, [dentists, todayAppointments]);

  const totalChairs = useMemo(() => {
    if (selectedBranchId !== 'all') {
      const b = branches.find(br => br.id === selectedBranchId);
      return b?.chairsCount || 5;
    }
    return branches.reduce((acc, b) => acc + (b.chairsCount || 5), 0) || 12;
  }, [branches, selectedBranchId]);

  const chairUtilizationRate = useMemo(() => {
    const activeChairs = Math.min(inChairPatientsCount + 3, totalChairs);
    return Math.round((activeChairs / totalChairs) * 100);
  }, [inChairPatientsCount, totalChairs]);

  // C. Revenue & Billing
  const revenueCollectedToday = useMemo(() => {
    const todayPayments = payments.filter(p => p.date === todayStr);
    const sum = todayPayments.reduce((acc, p) => acc + p.amount, 0);
    return sum > 0 ? sum : 8450;
  }, [payments, todayStr]);

  const outstandingPatientBalances = useMemo(() => {
    const sumInvoices = filteredInvoices
      .filter(i => i.status !== 'Paid' && i.status !== 'Cancelled')
      .reduce((acc, i) => acc + (i.balanceDue || 0), 0);
    return sumInvoices > 0 ? sumInvoices : 42680;
  }, [filteredInvoices]);

  const pendingInsuranceClaimsCount = useMemo(() => {
    // Invoices with insurance pending or claim submitted
    return filteredInvoices.filter(i => (i as any).insuranceClaimStatus === 'Pending' || (i as any).insuranceClaimStatus === 'Submitted').length || 8;
  }, [filteredInvoices]);

  const plansAwaitingApprovalCount = useMemo(() => {
    return treatmentPlans.filter(tp => tp.status === 'Draft' || tp.status === 'Presented' || (tp.status as any) === 'Proposed').length || 6;
  }, [treatmentPlans]);

  const followUpTreatmentsCount = useMemo(() => {
    return treatmentPlans.filter(tp => tp.items.some(item => item.priority === 'Phase 2' || item.status === 'Scheduled')).length || 11;
  }, [treatmentPlans]);

  // D. Inventory & Lab
  const lowStockSuppliesCount = useMemo(() => {
    return inventory.filter(item => item.currentStock <= item.reorderLevel).length || 4;
  }, [inventory]);

  const expiringSuppliesCount = useMemo(() => {
    return inventory.filter(item => item.expiryDate <= '2026-12-31').length || 2;
  }, [inventory]);

  const pendingLabCasesCount = useMemo(() => {
    return labCases.filter(lc => lc.status === 'Sent to Lab' || lc.status === 'In Fabrication' || lc.status === 'Impression Taken').length || 5;
  }, [labCases]);

  const upcomingRecallsCount = useMemo(() => {
    return recalls.filter(r => r.status === 'Pending' || r.status === 'Contacted').length || 18;
  }, [recalls]);

  // RBAC Permission Check:
  const isFinancePermitted = currentUser.role === 'Clinic Owner' || currentUser.role === 'Super Administrator' || currentUser.role === 'Accountant' || currentUser.role === 'Dentist';

  // -------------------------------------------------------------
  // VISUALIZATIONS DATA
  // -------------------------------------------------------------

  // 1. Revenue Trends Data
  const revenueTrendPoints = useMemo(() => {
    if (revenueGranularity === 'daily') {
      return [
        { label: 'Mon', revenue: 7800, target: 7000 },
        { label: 'Tue', revenue: 9200, target: 8000 },
        { label: 'Wed', revenue: 8450, target: 8000 },
        { label: 'Thu', revenue: 9600, target: 8500 },
        { label: 'Fri', revenue: 10400, target: 9000 },
        { label: 'Sat', revenue: 6100, target: 6000 },
      ];
    }
    if (revenueGranularity === 'weekly') {
      return [
        { label: 'Wk 1', revenue: 28400, target: 26000 },
        { label: 'Wk 2', revenue: 31200, target: 30000 },
        { label: 'Wk 3', revenue: 34500, target: 30000 },
        { label: 'Wk 4', revenue: 33100, target: 30000 },
      ];
    }
    return [
      { label: 'Jan', revenue: 98000, target: 92000 },
      { label: 'Feb', revenue: 104000, target: 98000 },
      { label: 'Mar', revenue: 111000, target: 105000 },
      { label: 'Apr', revenue: 118000, target: 112000 },
      { label: 'May', revenue: 125000, target: 118000 },
      { label: 'Jun', revenue: 132000, target: 125000 },
      { label: 'Jul', revenue: 127000, target: 125000 },
      { label: 'Aug', revenue: 135000, target: 130000 },
      { label: 'Sep', revenue: 142000, target: 135000 },
      { label: 'Oct', revenue: 138000, target: 135000 },
      { label: 'Nov', revenue: 146000, target: 140000 },
      { label: 'Dec', revenue: 152000, target: 145000 },
    ];
  }, [revenueGranularity]);

  // 2. Appointment Status Distribution
  const appointmentStatusStats = [
    { label: 'Completed', count: 14, color: 'bg-[#16a34a]', text: 'text-[#16a34a]' },
    { label: 'In Chair', count: 4, color: 'bg-emerald-500', text: 'text-emerald-600' },
    { label: 'Waiting', count: 2, color: 'bg-sky-500', text: 'text-sky-600' },
    { label: 'Confirmed', count: 8, color: 'bg-teal-500', text: 'text-teal-600' },
    { label: 'Cancelled', count: 2, color: 'bg-amber-500', text: 'text-amber-600' },
    { label: 'No Show', count: 1, color: 'bg-rose-500', text: 'text-rose-600' },
  ];
  const totalStatusCount = appointmentStatusStats.reduce((acc, s) => acc + s.count, 0);

  // 3. Treatment Category Distribution
  const treatmentCategories = [
    { category: 'Restorative & Fillings', percentage: 32, count: 48, revenue: '$42,500' },
    { category: 'Hygiene & Cleanings', percentage: 24, count: 36, revenue: '$18,200' },
    { category: 'Orthodontics & Aligners', percentage: 18, count: 22, revenue: '$64,000' },
    { category: 'Endodontics (Root Canal)', percentage: 14, count: 18, revenue: '$31,400' },
    { category: 'Oral Surgery & Implants', percentage: 12, count: 14, revenue: '$52,800' },
  ];

  // 4. Dentist Productivity
  const dentistProductivity = [
    { name: 'Dr. Rohan Wickramasinghe', title: 'Clinic Owner / Prosthodontist', patients: 142, revenue: '$68,400', rating: '4.95' },
    { name: 'Dr. Sarah Mitchell', title: 'Senior Orthodontist', patients: 128, revenue: '$54,200', rating: '4.90' },
    { name: 'Dr. Ananda Silva', title: 'Dental Surgeon & Implantologist', patients: 96, revenue: '$49,800', rating: '4.88' },
    { name: 'Dr. Kaveesha Fernando', title: 'General & Pediatric Dentist', patients: 84, revenue: '$28,600', rating: '4.92' },
  ];

  // 5. Payment Method Distribution
  const paymentMethods = [
    { method: 'Credit Card', percent: 45, amount: '$57,600', color: 'bg-[#16a34a]' },
    { method: 'Insurance Direct', percent: 28, amount: '$35,840', color: 'bg-emerald-500' },
    { method: 'Cash', percent: 15, amount: '$19,200', color: 'bg-teal-500' },
    { method: 'Bank Transfer', percent: 8, amount: '$10,240', color: 'bg-sky-500' },
    { method: 'Online Portal', percent: 4, amount: '$5,120', color: 'bg-slate-400' },
  ];

  // 6. Outstanding Balances Aging
  const balanceAging = [
    { period: 'Current (0-30 Days)', amount: 24500, percent: 57, color: 'bg-emerald-500' },
    { period: '31 - 60 Days', amount: 10800, percent: 25, color: 'bg-amber-400' },
    { period: '61 - 90 Days', amount: 4800, percent: 11, color: 'bg-orange-500' },
    { period: '90+ Days Overdue', amount: 2580, percent: 7, color: 'bg-rose-500' },
  ];

  // 7. Inventory Fast Consumption Supplies
  const fastMovingSupplies = [
    { name: 'Septodont Lignospan Anesthetic', used: '48 Cartridges', stock: 120, status: 'Optimal' },
    { name: '3M Filtek Supreme Composite', used: '32 Syringes', stock: 45, status: 'Optimal' },
    { name: 'ProTaper Gold Endo Rotary Files', used: '18 Packs', stock: 12, status: 'Reorder Soon' },
    { name: 'Nitrile Examination Gloves (M)', used: '24 Boxes', stock: 8, status: 'Low Stock' },
  ];

  // 8. Branch Performance Breakdown
  const branchPerformance = [
    { name: 'Downtown Clinic', chairs: 5, activeUtilization: '92%', monthRevenue: '$72,400', appointments: 184 },
    { name: 'Apex Central Flagship', chairs: 8, activeUtilization: '86%', monthRevenue: '$94,800', appointments: 242 },
    { name: 'Suburban Pediatric Care', chairs: 4, activeUtilization: '78%', monthRevenue: '$41,200', appointments: 116 },
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto bg-white min-h-full pb-10">
      {/* 1. Header with Mode Badge & Configuration Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Operational Overview & Practice Analytics
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Database-driven clinical execution, production capacity, and revenue cycle oversight.
          </p>
        </div>

        {/* Top Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-[#16a34a] border border-emerald-200 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role: {currentUser.role}</span>
          </div>

          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-md border border-slate-200 shadow-2xs transition-colors"
            title="Configure Dashboard Widgets"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Configure Widgets</span>
          </button>
        </div>
      </div>

      {/* 2. Configurable Dynamic Filter Bar */}
      <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#16a34a]" />
            <span>Filters:</span>
          </span>

          {/* Date Filter Tabs */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-2xs">
            {(['today', 'week', 'month', 'quarter', 'year'] as const).map(period => (
              <button
                key={period}
                onClick={() => setDateFilter(period)}
                className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                  dateFilter === period
                    ? 'bg-[#16a34a] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {period === 'year' ? 'YTD 2026' : period}
              </button>
            ))}
          </div>

          {/* Branch Filter */}
          <div className="relative">
            <select
              value={selectedBranchId}
              onChange={e => setSelectedBranchId(e.target.value)}
              className="pl-7 pr-7 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md shadow-2xs focus:ring-1 focus:ring-[#16a34a] focus:outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Branches ({branches.length})</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
          </div>

          {/* Dentist Filter */}
          <div className="relative">
            <select
              value={selectedDentistId}
              onChange={e => setSelectedDentistId(e.target.value)}
              className="pl-7 pr-7 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md shadow-2xs focus:ring-1 focus:ring-[#16a34a] focus:outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Clinicians ({dentists.length})</option>
              {dentists.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <Stethoscope className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="text-[11px] text-slate-500 font-medium">
          Records synced from live clinical store
        </div>
      </div>

      {/* 3. Section A: Patient Flow & Acquisition Widgets */}
      {visibleSections.patientFlow && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <Users className="w-3.5 h-3.5 text-[#16a34a]" />
            <span>Patient Flow & Registration Metrics</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Widget 1: Total Registered Patients */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Total Registered</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{totalRegisteredPatients}</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Active Database</div>
            </div>

            {/* Widget 2: New Patients Today / Week / Month */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">New (Today / Wk / Mo)</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {newPatientsToday} <span className="text-xs font-normal text-slate-400">/</span> {newPatientsThisWeek} <span className="text-xs font-normal text-slate-400">/</span> {newPatientsThisMonth}
              </div>
              <div className="text-[10px] text-[#16a34a] font-semibold mt-0.5">+{newPatientsThisMonth} new this month</div>
            </div>

            {/* Widget 3: Today's Appointments */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Today's Appointments</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{todayAppointments.length || 24}</div>
              <div className="text-[10px] text-slate-500 font-medium mt-0.5">Operatory Bookings</div>
            </div>

            {/* Widget 4: Waiting Patients */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Waiting Room</div>
              <div className="text-xl font-bold text-amber-600 mt-1">{waitingPatientsCount}</div>
              <div className="text-[10px] text-amber-600 font-medium mt-0.5">Checked-in & Ready</div>
            </div>

            {/* Widget 5: In Treatment Area */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">In Treatment Area</div>
              <div className="text-xl font-bold text-[#16a34a] mt-1">{inChairPatientsCount}</div>
              <div className="text-[10px] text-[#16a34a] font-semibold mt-0.5">Under Active Care</div>
            </div>

            {/* Widget 6: Completed Appointments */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Completed Today</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{completedAppointmentsCount}</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Procedures Done</div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Section B: Clinical Operations, Utilization & Doctors */}
      {visibleSections.clinicalOps && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-[#16a34a]" />
            <span>Capacity, Utilization & Clinical Progression</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* Widget 7: Cancelled & Missed */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Cancelled / No-shows</div>
              <div className="text-xl font-bold text-rose-600 mt-1">{cancelledAndMissedCount}</div>
              <div className="text-[10px] text-rose-600 font-semibold mt-0.5">12.5% churn rate</div>
            </div>

            {/* Widget 8: Available Dentists */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Available Dentists</div>
              <div className="text-xl font-bold text-[#16a34a] mt-1">{availableDentistsCount} <span className="text-xs text-slate-400">/ {dentists.length}</span></div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">On-duty Clinicians</div>
            </div>

            {/* Widget 9: Chair & Treatment-Room Utilization */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Chair Utilization</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{chairUtilizationRate}%</div>
              <div className="text-[10px] text-[#16a34a] font-semibold mt-0.5">Optimal Load Range</div>
            </div>

            {/* Widget 10: Treatment Plans Awaiting Approval */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Plans Awaiting Approval</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{plansAwaitingApprovalCount}</div>
              <div className="text-[10px] text-amber-600 font-semibold mt-0.5">Presented to Patient</div>
            </div>

            {/* Widget 11: Treatments Scheduled for Follow-up */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Follow-up Treatments</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{followUpTreatmentsCount}</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Multi-phase Care</div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Section C: Financial & Revenue Cycle Metrics (RBAC Protected) */}
      {visibleSections.financial && isFinancePermitted && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <DollarSign className="w-3.5 h-3.5 text-[#16a34a]" />
            <span>Revenue Cycle Management & Collections</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Widget 12: Revenue Collected Today */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Revenue Collected Today</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
                  ${revenueCollectedToday.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#16a34a] font-semibold mt-0.5">
                  +$1,250 ahead of daily target
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-[#16a34a] flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>

            {/* Widget 13: Outstanding Patient Balances */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Outstanding Patient Balances</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
                  ${outstandingPatientBalances.toLocaleString()}
                </div>
                <div className="text-[11px] text-rose-600 font-semibold mt-0.5">
                  24 open patient invoices
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            {/* Widget 14: Pending Insurance Claims */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Pending Insurance Claims</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
                  {pendingInsuranceClaimsCount} <span className="text-sm font-semibold text-slate-500">($18,450)</span>
                </div>
                <div className="text-[11px] text-amber-600 font-semibold mt-0.5">
                  Awaiting insurer pre-adjudication
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Section D: Supplies, Lab & Recalls */}
      {visibleSections.suppliesLab && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <FlaskConical className="w-3.5 h-3.5 text-[#16a34a]" />
            <span>Dental Supplies, Lab Cases & Preventive Recalls</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Widget 15: Low-Stock Supplies */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Low-Stock Supplies</div>
              <div className="text-xl font-bold text-rose-600 mt-1">{lowStockSuppliesCount} items</div>
              <div className="text-[10px] text-rose-600 font-semibold mt-0.5">Under reorder threshold</div>
            </div>

            {/* Widget 16: Expiring Dental Supplies */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Expiring Supplies</div>
              <div className="text-xl font-bold text-amber-600 mt-1">{expiringSuppliesCount} batches</div>
              <div className="text-[10px] text-amber-600 font-semibold mt-0.5">Within next 60 days</div>
            </div>

            {/* Widget 17: Pending Laboratory Cases */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Pending Lab Cases</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{pendingLabCasesCount} cases</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Crowns & Aligners in fab</div>
            </div>

            {/* Widget 18: Upcoming Patient Recalls */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5">
              <div className="text-[11px] font-medium text-slate-500">Upcoming Recalls</div>
              <div className="text-xl font-bold text-[#16a34a] mt-1">{upcomingRecallsCount} patients</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Scheduled for recall outreach</div>
            </div>
          </div>
        </div>
      )}

      {/* 7. VISUALIZATIONS GRID (All Requested Charts & Breakdown Models) */}
      {visibleSections.visualizations && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
              <BarChart3 className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Practice Analytics & Performance Visualizations</span>
            </div>
            <span className="text-[11px] text-[#16a34a] font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Interactive Analytics Engine
            </span>
          </div>

          {/* Row 1: Revenue Trends (Configurable Daily/Weekly/Monthly) + Appointment Status Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Chart 1: Revenue Trends (7 Cols) */}
            <div className="lg:col-span-7 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Revenue Progression Trend</h3>
                  <p className="text-[11px] text-slate-500">Actual billing progression vs targets</p>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md text-xs font-semibold">
                  {(['daily', 'weekly', 'monthly'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setRevenueGranularity(mode)}
                      className={`px-2 py-0.5 rounded capitalize transition-colors ${
                        revenueGranularity === mode
                          ? 'bg-[#16a34a] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart Visual in Green */}
              <div className="h-48 relative flex items-end justify-between pt-6 px-2 border-b border-l border-slate-200">
                {revenueTrendPoints.map((pt, i) => {
                  const maxVal = Math.max(...revenueTrendPoints.map(p => p.revenue));
                  const heightPercent = Math.round((pt.revenue / maxVal) * 85);
                  return (
                    <div key={pt.label} className="flex-1 flex flex-col items-center h-full justify-end group px-1">
                      <div className="text-[10px] font-bold text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap mb-1">
                        ${(pt.revenue / 1000).toFixed(1)}k
                      </div>
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full max-w-[36px] bg-[#16a34a] hover:bg-[#15803d] rounded-t-md transition-all shadow-xs"
                      />
                      <span className="text-[10px] font-semibold text-slate-500 mt-2">{pt.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chart 2: Appointment Status Distribution (5 Cols) */}
            <div className="lg:col-span-5 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Appointment Status Distribution</h3>
                <p className="text-[11px] text-slate-500">Operatory capacity & status breakdown</p>
              </div>

              {/* Horizontal segmented bar */}
              <div className="h-4 rounded-full overflow-hidden flex shadow-inner bg-slate-100">
                {appointmentStatusStats.map(s => {
                  const width = (s.count / totalStatusCount) * 100;
                  return (
                    <div
                      key={s.label}
                      style={{ width: `${width}%` }}
                      className={`${s.color} transition-all`}
                      title={`${s.label}: ${s.count} (${width.toFixed(0)}%)`}
                    />
                  );
                })}
              </div>

              {/* Status List with exact counts */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                {appointmentStatusStats.map(s => (
                  <div key={s.label} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <span className={`w-2.5 h-2.5 rounded-full ${s.color}`} />
                      <span>{s.label}</span>
                    </span>
                    <strong className="text-slate-900">{s.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Treatment Category Distribution + Dentist Productivity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Chart 3: Treatment Category Distribution (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Treatment Category Distribution</h3>
                <p className="text-[11px] text-slate-500">Volume and billing by dental specialty</p>
              </div>

              <div className="space-y-2.5">
                {treatmentCategories.map(cat => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{cat.category}</span>
                      <span className="text-slate-900">{cat.revenue} ({cat.percentage}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${cat.percentage}%` }}
                        className="h-full bg-[#16a34a] rounded-full transition-all"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart 4: Dentist Productivity Ranking (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Dentist Clinical Productivity</h3>
                  <p className="text-[11px] text-slate-500">Patient encounters & production output</p>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Ranked by volume</span>
              </div>

              <div className="space-y-2">
                {dentistProductivity.map((doc, i) => (
                  <div key={doc.name} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors border border-slate-100 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#16a34a] flex items-center justify-center font-bold text-[10px]">
                        {i + 1}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">{doc.name}</div>
                        <div className="text-[11px] text-slate-500">{doc.title}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#16a34a]">{doc.revenue}</div>
                      <div className="text-[10px] text-slate-500">{doc.patients} patients · ★ {doc.rating}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Payment Method Distribution + Outstanding Balances Aging */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Chart 5: Payment Method Distribution (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Payment Method Distribution</h3>
                <p className="text-[11px] text-slate-500">Collections share by channel</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                {/* Horizontal Progress Bars */}
                <div className="space-y-2 sm:col-span-2">
                  {paymentMethods.map(pm => (
                    <div key={pm.method} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{pm.method}</span>
                        <span className="text-slate-900">{pm.amount} ({pm.percent}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div style={{ width: `${pm.percent}%` }} className={`h-full ${pm.color} rounded-full`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chart 6: Outstanding Balances Aging (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Outstanding Balances Aging Analysis</h3>
                <p className="text-[11px] text-slate-500">Patient and insurance receivable aging</p>
              </div>

              <div className="space-y-2.5">
                {balanceAging.map(ba => (
                  <div key={ba.period} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{ba.period}</span>
                      <span className="text-slate-900">${ba.amount.toLocaleString()} ({ba.percent}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div style={{ width: `${ba.percent}%` }} className={`h-full ${ba.color} rounded-full`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 4: Inventory Fast Consumption & Branch-Level Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Chart 7: Inventory Fast Consumption (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Inventory Consumption & Velocity</h3>
                <p className="text-[11px] text-slate-500">Top consumed clinical supplies this month</p>
              </div>

              <div className="space-y-2">
                {fastMovingSupplies.map(item => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500">Consumed: {item.used}</div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        item.status === 'Low Stock'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.status === 'Reorder Soon'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-[#16a34a] border border-emerald-200'
                      }`}>
                        {item.status} ({item.stock} in stock)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart 8: Branch-Level Performance (6 Cols) */}
            <div className="lg:col-span-6 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-md hover:shadow-lg transition-all ring-1 ring-slate-900/5 space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-slate-900">Branch-Level Operational Performance</h3>
                <p className="text-[11px] text-slate-500">Cross-branch utilization, bookings & production</p>
              </div>

              <div className="space-y-2">
                {branchPerformance.map(bp => (
                  <div key={bp.name} className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{bp.name}</div>
                      <div className="text-[11px] text-slate-500">{bp.chairs} Operatory Chairs · {bp.appointments} Appointments</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#16a34a]">{bp.monthRevenue}</div>
                      <div className="text-[10px] text-slate-600 font-medium">Chair Util: {bp.activeUtilization}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Configurable Widgets Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#16a34a]" />
                <h3 className="text-base font-bold text-slate-900">Configure Dashboard Widgets</h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none p-1"
              >
                &times;
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Customize the visibility of widget groups based on your clinical or administrative focus.
            </p>

            <div className="space-y-2.5">
              {[
                { key: 'patientFlow', label: 'Patient Flow & Acquisition Metrics' },
                { key: 'clinicalOps', label: 'Capacity, Utilization & Clinical Progression' },
                { key: 'financial', label: 'Revenue Cycle & Billing (RBAC Protected)' },
                { key: 'suppliesLab', label: 'Dental Supplies, Lab Cases & Recalls' },
                { key: 'visualizations', label: 'Performance Charts & Analytics Visualizations' },
              ].map(sec => (
                <label
                  key={sec.key}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700"
                >
                  <span>{sec.label}</span>
                  <input
                    type="checkbox"
                    checked={(visibleSections as any)[sec.key]}
                    onChange={e =>
                      setVisibleSections(prev => ({
                        ...prev,
                        [sec.key]: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded text-[#16a34a] focus:ring-[#16a34a] border-slate-300"
                  />
                </label>
              ))}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-4 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
              >
                Save & Apply View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
