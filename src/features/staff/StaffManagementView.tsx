import React, { useState, useEffect } from 'react';
import { useConfirm } from '../../components/ui';
import {
  Users,
  Stethoscope,
  Award,
  Calendar,
  Clock,
  DollarSign,
  TrendingUp,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Search,
  Filter,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
  Phone,
  Mail,
  Edit,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Lock,
  Unlock,
  Printer,
  BadgeAlert,
  Percent,
} from 'lucide-react';
import {
  DentistProfile,
  StaffProfile,
  StaffWorkSchedule,
  StaffLeave,
  StaffAttendance,
  StaffPayroll,
  StaffDocument,
  StaffPerformanceReport,
  StaffOverviewSummary,
  Branch,
  User,
  UserRole,
} from '../../types/dental';
import { api } from '../../services/api';
import { DentistProfileModal } from './DentistProfileModal';
import { StaffProfileModal } from './StaffProfileModal';
import { ApplyLeaveModal, ReviewLeaveModal } from './LeaveModals';
import { PayslipModal, GeneratePayrollModal } from './PayrollModals';
import { ClockInModal } from './AttendanceModals';
import { StaffDocumentModal } from './StaffDocumentModal';

interface StaffManagementViewProps {
  branches: Branch[];
  activeBranchId: string;
  currentUser: User;
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  branches,
  activeBranchId,
  currentUser,
}) => {
  // Master Active Tab
  const { confirm, dialog } = useConfirm();
  const [activeTab, setActiveTab] = useState<'dentists' | 'staff' | 'schedules' | 'attendance' | 'leaves' | 'payroll' | 'performance'>('dentists');

  // Datasets
  const [dentists, setDentists] = useState<DentistProfile[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [schedules, setSchedules] = useState<StaffWorkSchedule[]>([]);
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);
  const [attendances, setAttendances] = useState<StaffAttendance[]>([]);
  const [payrolls, setPayrolls] = useState<StaffPayroll[]>([]);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [performanceReports, setPerformanceReports] = useState<StaffPerformanceReport[]>([]);
  const [overview, setOverview] = useState<StaffOverviewSummary | null>(null);

  // Filters & State
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('ALL');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedPayMonth, setSelectedPayMonth] = useState(new Date().getMonth() + 1);
  const [selectedPayYear, setSelectedPayYear] = useState(new Date().getFullYear());

  // Modals state
  const [dentistModalOpen, setDentistModalOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] = useState<DentistProfile | null>(null);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffProfile | null>(null);

  const [applyLeaveModalOpen, setApplyLeaveModalOpen] = useState(false);
  const [reviewLeaveModalOpen, setReviewLeaveModalOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<StaffLeave | null>(null);

  const [clockInModalOpen, setClockInModalOpen] = useState(false);

  const [payslipModalOpen, setPayslipModalOpen] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<StaffPayroll | null>(null);
  const [generatePayrollModalOpen, setGeneratePayrollModalOpen] = useState(false);

  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [selectedStaffForDocs, setSelectedStaffForDocs] = useState<string | undefined>(undefined);

  // Check HR/Payroll administrative permissions
  const isHrOrAdmin = [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'HR Manager',
    'Accountant',
  ].includes(currentUser.role);

  // Load all operational data
  const loadData = async () => {
    try {
      setLoading(true);
      // Synchronize active user context on the client API service
      api.setUserContext(currentUser.name, currentUser.role, currentUser.id);

      const [
        ovRes,
        denRes,
        stfRes,
        schRes,
        lvsRes,
        attRes,
        payRes,
        perfRes,
      ] = await Promise.all([
        api.getStaffOverview(activeBranchId),
        api.getDentists(activeBranchId, undefined, false),
        api.getStaff(activeBranchId),
        api.getStaffSchedules(undefined, activeBranchId),
        api.getStaffLeaves(undefined, activeBranchId),
        api.getStaffAttendance(attendanceDate, undefined, activeBranchId),
        api.getStaffPayrolls(selectedPayMonth, selectedPayYear, undefined, activeBranchId),
        api.getStaffPerformance(activeBranchId, selectedPayMonth, selectedPayYear),
      ]);

      setOverview(ovRes);
      setDentists(denRes);
      setStaffList(stfRes);
      setSchedules(schRes);
      setLeaves(lvsRes);
      setAttendances(attRes);
      setPayrolls(payRes);
      setPerformanceReports(perfRes);
    } catch (err) {
      console.error('Failed to load staff/dentist data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBranchId, attendanceDate, selectedPayMonth, selectedPayYear]);

  // Handlers: Dentists
  const handleSaveDentist = async (data: Partial<DentistProfile>) => {
    await api.saveDentist(data);
    await loadData();
  };

  const handleUpdateDentistAvailability = async (id: string, status: string) => {
    await api.updateDentistAvailability(id, status);
    await loadData();
  };

  // Handlers: Staff
  const handleSaveStaff = async (data: Partial<StaffProfile>) => {
    await api.saveStaff(data);
    await loadData();
  };

  const handleToggleAccountAccess = async (staffMember: StaffProfile) => {
    const nextStatus = staffMember.accountAccessStatus === 'Active' ? 'Suspended' : 'Active';
    await api.updateStaffAccountAccess(staffMember.id, {
      accountAccessStatus: nextStatus,
      reason: `Account access ${nextStatus.toLowerCase()} by ${currentUser.name}`,
    });
    await loadData();
  };

  // Handlers: Leaves
  const handleApplyLeave = async (data: any) => {
    await api.applyStaffLeave(data);
    await loadData();
  };

  const handleReviewLeave = async (id: string, decision: 'Approved' | 'Rejected', notes: string) => {
    await api.reviewStaffLeave(id, decision, notes, currentUser.name);
    await loadData();
  };

  // Handlers: Attendance
  const handlePunchAttendance = async (staffId: string, action: 'ClockIn' | 'ClockOut', branchId?: string, notes?: string) => {
    await api.punchAttendance(staffId, action, branchId, notes);
    await loadData();
  };

  // Handlers: Payroll
  const handleGeneratePayroll = async (m: number, y: number) => {
    await api.generatePayroll(m, y, activeBranchId);
    await loadData();
  };

  const handleUpdatePayrollStatus = async (id: string, status: 'Draft' | 'Approved' | 'Paid') => {
    await api.updatePayrollStatus(id, status, 'Bank Transfer', new Date().toISOString().split('T')[0]);
    await loadData();
  };

  // Handlers: Documents
  const handleUploadDocument = async (data: Partial<StaffDocument>) => {
    await api.uploadStaffDocument(data);
    if (selectedStaffForDocs) {
      const docs = await api.getStaffDocuments(selectedStaffForDocs);
      setDocuments(docs);
    }
  };

  // Filtered Dentists
  const filteredDentists = dentists.filter(d => {
    const matchesSearch =
      d.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.licenseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.specialization.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSpec = specializationFilter === 'ALL' || d.specialization.includes(specializationFilter);
    return matchesSearch && matchesSpec;
  });

  // Filtered Staff
  const filteredStaff = staffList.filter(s => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.employeeNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery);
    const matchesDept = departmentFilter === 'ALL' || s.department === departmentFilter;
    const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
    return matchesSearch && matchesDept && matchesRole;
  });

  // Filtered Leaves
  const filteredLeaves = leaves.filter(l => {
    const matchesStatus = leaveStatusFilter === 'ALL' || l.Status === leaveStatusFilter || l.status === leaveStatusFilter;
    return matchesStatus;
  });

  return (
    <div className="space-y-6">
      {dialog}
      {/* Top Banner & KPI Stat Cards */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-sm border border-slate-700/50">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-700/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">Staff, Dentist, & Clinic Operations</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  HR & Clinical Governance
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Manage practitioner credentials, duty schedules, clinical privileges, daily attendance, leaves, and basic payroll
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setClockInModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors shadow-xs"
            >
              <Clock className="w-4 h-4" />
              <span>Time Clock Punch</span>
            </button>
            <button
              onClick={() => setApplyLeaveModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>Apply Leave</span>
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors"
              title="Refresh clinic staff data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 6 Metric KPI Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-5">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">Total Dentists</span>
              <Stethoscope className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-xl font-bold text-white">{overview?.totalDentistsCount || dentists.length}</div>
            <div className="text-[10px] text-teal-400 mt-0.5 font-medium">
              {overview?.activeDentistsCount || dentists.length} Active Practitioners
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">Total Staff</span>
              <UserCheck className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl font-bold text-white">{overview?.totalStaffCount || staffList.length}</div>
            <div className="text-[10px] text-blue-400 mt-0.5 font-medium">All Clinical & Support Roles</div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">Present Today</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400">{overview?.presentTodayCount || attendances.length}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">Clocked-in on site</div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">On Leave</span>
              <Calendar className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400">{overview?.onLeaveTodayCount || 0}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium">Approved clinical absence</div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">Pending Leaves</span>
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-xl font-bold text-rose-400">{overview?.pendingLeavesCount || leaves.filter(l => l.status === 'Pending').length}</div>
            <div className="text-[10px] text-rose-300 mt-0.5 font-medium">Awaiting Manager Review</div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-semibold uppercase">Monthly Payroll</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-white">
              {isHrOrAdmin ? `Rs. ${(overview?.totalMonthlyPayroll || payrolls.reduce((sum, p) => sum + p.netSalary, 0)).toLocaleString()}` : 'Confidential'}
            </div>
            <div className="text-[10px] text-emerald-400 mt-0.5 font-medium">
              {isHrOrAdmin ? `${payrolls.length} active payslips` : 'Role Restricted'}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: 'dentists', label: 'Dentists & Specialists', icon: Stethoscope, count: dentists.length },
          { id: 'staff', label: 'Staff Directory', icon: Users, count: staffList.length },
          { id: 'schedules', label: 'Duty Shifts & Roster', icon: Clock, count: schedules.length },
          { id: 'attendance', label: 'Daily Attendance', icon: UserCheck, count: attendances.length },
          { id: 'leaves', label: 'Leave Requests', icon: Calendar, count: leaves.filter(l => l.status === 'Pending').length, alertBadge: true },
          { id: 'payroll', label: 'Basic Payroll & Payslips', icon: DollarSign, count: payrolls.length },
          { id: 'performance', label: 'Performance & KPIs', icon: TrendingUp },
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-all ${
                active
                  ? 'border-teal-600 text-teal-700 bg-teal-50/50 rounded-t-xl'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 rounded-t-xl'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  tab.alertBadge && tab.count > 0
                    ? 'bg-rose-100 text-rose-700 animate-pulse'
                    : active
                    ? 'bg-teal-200 text-teal-900'
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB 1: DENTISTS & SPECIALISTS
         ========================================================================= */}
      {activeTab === 'dentists' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full md:w-auto flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search dentist by name, license number, or specialty..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <select
                value={specializationFilter}
                onChange={e => setSpecializationFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-teal-500 font-medium"
              >
                <option value="ALL">All Specializations</option>
                <option value="General Dentistry">General Dentistry</option>
                <option value="Oral & Maxillofacial">Oral & Maxillofacial</option>
                <option value="Orthodontics">Orthodontics</option>
                <option value="Endodontics">Endodontics</option>
                <option value="Periodontics">Periodontics</option>
                <option value="Prosthodontics">Prosthodontics</option>
              </select>
            </div>

            {isHrOrAdmin && (
              <button
                onClick={() => {
                  setSelectedDentist(null);
                  setDentistModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Register New Dentist</span>
              </button>
            )}
          </div>

          {/* Dentists Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDentists.map(dentist => {
              let workingDays: string[] = [];
              try {
                if (dentist.workingDaysJson) workingDays = JSON.parse(dentist.workingDaysJson);
              } catch {}

              let permissions: string[] = [];
              try {
                if (dentist.treatmentPermissionsJson) permissions = JSON.parse(dentist.treatmentPermissionsJson);
              } catch {}

              const isAvailable = dentist.availabilityStatus === 'Available';
              const isInSurgery = dentist.availabilityStatus === 'In Surgery';
              const isOnLeave = dentist.availabilityStatus === 'On Leave';

              return (
                <div
                  key={dentist.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
                >
                  <div>
                    {/* Top Row: Avatar & Specialization */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            dentist.avatarUrl ||
                            'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&h=150&fit=crop&crop=face'
                          }
                          alt={dentist.fullName}
                          className="w-13 h-13 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{dentist.fullName}</h3>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              {dentist.employeeId}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-teal-700 mt-0.5">{dentist.specialization}</p>
                          <p className="text-[11px] text-slate-500">{dentist.qualifications}</p>
                        </div>
                      </div>

                      {/* Availability Dropdown */}
                      <select
                        value={dentist.availabilityStatus}
                        onChange={e => handleUpdateDentistAvailability(dentist.id, e.target.value)}
                        className={`text-[11px] font-bold rounded-full px-3 py-1 border transition-colors cursor-pointer ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : isInSurgery
                            ? 'bg-purple-50 text-purple-800 border-purple-300'
                            : isOnLeave
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        <option value="Available">🟢 Available</option>
                        <option value="In Surgery">🟣 In Surgery</option>
                        <option value="In Consultation">🔵 In Consultation</option>
                        <option value="On Leave">🟡 On Leave</option>
                        <option value="Off-Duty">⚪ Off-Duty</option>
                        <option value="Inactive">🔴 Inactive</option>
                      </select>
                    </div>

                    {/* License & Credentials Row */}
                    <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Practicing License</span>
                        <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                          <Award className="w-3.5 h-3.5 text-teal-600" />
                          <span>{dentist.licenseNumber}</span>
                        </div>
                        <span className="text-[10px] text-slate-500">Exp: {dentist.licenseExpiryDate || '2027-12-31'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Primary Branch</span>
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800 truncate">
                          <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          <span className="truncate">{dentist.primaryBranchName || dentist.primaryBranchId}</span>
                        </div>
                        <span className="text-[10px] text-slate-500">Slot: {dentist.defaultAppointmentDurationMinutes} mins</span>
                      </div>
                    </div>

                    {/* Working Days Badges */}
                    <div className="mt-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Roster Working Days</span>
                      <div className="flex flex-wrap gap-1">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
                          const fullDay = {
                            Mon: 'Monday',
                            Tue: 'Tuesday',
                            Wed: 'Wednesday',
                            Thu: 'Thursday',
                            Fri: 'Friday',
                            Sat: 'Saturday',
                            Sun: 'Sunday',
                          }[day]!;
                          const isWorking = workingDays.includes(fullDay);
                          return (
                            <span
                              key={day}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                isWorking
                                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
                                  : 'bg-slate-50 text-slate-400 border border-slate-200/50 line-through opacity-60'
                              }`}
                            >
                              {day}
                            </span>
                          );
                        })}
                        <span className="text-[10px] text-slate-500 ml-1 self-center">
                          (Break: {dentist.breakStartTime} - {dentist.breakEndTime})
                        </span>
                      </div>
                    </div>

                    {/* Financial Consultation Fees & Commission */}
                    <div className="mt-3.5 p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 grid grid-cols-3 gap-2 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Consultation</span>
                        <span className="font-bold text-slate-900">Rs. {dentist.consultationFee.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Follow-up</span>
                        <span className="font-bold text-slate-900">Rs. {dentist.followUpFee.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Commission</span>
                        <span className="font-bold text-teal-700">{dentist.commissionRate}% cut</span>
                      </div>
                    </div>

                    {/* Clinical Privileges Checklist Preview */}
                    <div className="mt-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Clinical Privileges ({permissions.length} Procedures Authorized)
                      </span>
                      <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto">
                        {permissions.slice(0, 5).map(p => (
                          <span key={p} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            ✓ {p}
                          </span>
                        ))}
                        {permissions.length > 5 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-500 font-semibold">
                            +{permissions.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[140px]">{dentist.email}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{dentist.phone}</span>
                      </span>
                    </div>

                    {isHrOrAdmin && (
                      <button
                        onClick={() => {
                          setSelectedDentist(dentist);
                          setDentistModalOpen(true);
                        }}
                        className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800 px-3 py-1.5 rounded-lg border border-teal-200 hover:bg-teal-50 transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Configure</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: STAFF DIRECTORY
         ========================================================================= */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {/* Search & Department Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search staff by name, employee ID, role..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={departmentFilter}
                onChange={e => setDepartmentFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="ALL">All Departments</option>
                <option value="Clinical Support">Clinical Support</option>
                <option value="Front Desk & Patient Relations">Front Desk</option>
                <option value="Billing & Finance">Billing & Finance</option>
                <option value="Clinic Administration & HR">Admin & HR</option>
                <option value="Dental Laboratory">Dental Laboratory</option>
              </select>

              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="ALL">All Roles</option>
                <option value="Dental Nurse">Dental Nurse</option>
                <option value="Dental Assistant">Dental Assistant</option>
                <option value="Dental Hygienist">Dental Hygienist</option>
                <option value="Receptionist">Receptionist</option>
                <option value="Cashier">Cashier</option>
                <option value="Accountant">Accountant</option>
              </select>
            </div>

            {isHrOrAdmin && (
              <button
                onClick={() => {
                  setSelectedStaff(null);
                  setStaffModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Register Staff Member</span>
              </button>
            )}
          </div>

          {/* Staff Directory Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Employee Details</th>
                    <th className="py-3.5 px-4">Department & Role</th>
                    <th className="py-3.5 px-4">Contact Info</th>
                    <th className="py-3.5 px-4">Hire Date</th>
                    <th className="py-3.5 px-4">Today's Status</th>
                    {isHrOrAdmin && <th className="py-3.5 px-4 text-right">Base Salary</th>}
                    <th className="py-3.5 px-4 text-center">Account Access</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.map(staff => {
                    const isClockedIn = staff.todayAttendanceStatus === 'Present';
                    const isSuspended = staff.accountAccessStatus === 'Suspended';

                    return (
                      <tr key={staff.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs border border-blue-200">
                              {staff.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 block">{staff.fullName}</span>
                              <span className="text-[10px] font-mono font-semibold text-slate-400">
                                {staff.employeeNumber} • {staff.gender}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">{staff.role}</span>
                          <span className="text-[11px] text-slate-500">{staff.department}</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="text-slate-800 block">{staff.phone}</span>
                          <span className="text-[11px] text-slate-400">{staff.email}</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800">{staff.hireDate}</span>
                          <span className="block text-[10px] text-slate-400">{staff.employmentType}</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isClockedIn
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                            {staff.todayAttendanceStatus || 'Not Clocked In'}
                          </span>
                        </td>

                        {isHrOrAdmin && (
                          <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                            Rs. {staff.baseSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        )}

                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleToggleAccountAccess(staff)}
                            disabled={!isHrOrAdmin}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                              isSuspended
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title={isHrOrAdmin ? 'Click to toggle access suspension' : 'Access status'}
                          >
                            {isSuspended ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            <span>{staff.accountAccessStatus}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedStaffForDocs(staff.userId);
                                setDocumentModalOpen(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                              title="Upload / View Certifications & Documents"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            {isHrOrAdmin && (
                              <button
                                onClick={() => {
                                  setSelectedStaff(staff);
                                  setStaffModalOpen(true);
                                }}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit Staff Profile"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: DUTY SHIFTS & ROSTERS
         ========================================================================= */}
      {activeTab === 'schedules' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Weekly Clinical Shift Timetable</h3>
              <p className="text-xs text-slate-500">Scheduled duty shifts, branch stations, and break intervals</p>
            </div>
            {isHrOrAdmin && (
              <button
                onClick={async () => {
                  const staff = staffList[0];
                  if (!staff) return;
                  await api.saveStaffSchedule({
                    staffId: staff.userId,
                    staffName: staff.fullName,
                    role: staff.role,
                    department: staff.department,
                    branchId: activeBranchId,
                    dayOfWeek: 'Monday',
                    shiftName: 'Morning Clinical Support',
                    startTime: '08:00',
                    endTime: '16:30',
                    breakMinutes: 60,
                    isWorkingDay: true,
                  });
                  await loadData();
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign Shift</span>
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Staff Member</th>
                    <th className="py-3.5 px-4">Department & Role</th>
                    <th className="py-3.5 px-4">Day of Week</th>
                    <th className="py-3.5 px-4">Shift Name</th>
                    <th className="py-3.5 px-4">Duty Hours</th>
                    <th className="py-3.5 px-4 text-center">Break</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.map(sch => (
                    <tr key={sch.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{sch.staffName}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{sch.role}</span>
                        <span className="block text-[11px] text-slate-500">{sch.department}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                          {sch.dayOfWeek}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{sch.shiftName}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-teal-700">
                        {sch.startTime} — {sch.endTime}
                      </td>
                      <td className="py-3.5 px-4 text-center text-slate-600">{sch.breakMinutes} min</td>
                      <td className="py-3.5 px-4 text-right">
                        {isHrOrAdmin && (
                          <button
                            onClick={async () => {
                              if (await confirm({ title: 'Remove shift', message: 'Delete shift schedule?', confirmLabel: 'Remove', danger: true })) {
                                await api.deleteStaffSchedule(sch.id);
                                await loadData();
                              }
                            }}
                            className="text-xs text-rose-600 hover:text-rose-800 font-semibold"
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: DAILY ATTENDANCE & TIME CLOCK
         ========================================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Attendance Date:</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={e => setAttendanceDate(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>
            <button
              onClick={() => setClockInModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-xs"
            >
              <Clock className="w-4 h-4" />
              <span>Record Clock In / Out Punch</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Staff Member</th>
                    <th className="py-3.5 px-4">Role & Dept</th>
                    <th className="py-3.5 px-4">Clock In Time</th>
                    <th className="py-3.5 px-4">Clock Out Time</th>
                    <th className="py-3.5 px-4 text-center">Hours Worked</th>
                    <th className="py-3.5 px-4 text-center">Overtime</th>
                    <th className="py-3.5 px-4 text-center">Punctuality Status</th>
                    <th className="py-3.5 px-4">Verification Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendances.map(att => (
                    <tr key={att.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{att.staffName}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{att.role}</span>
                        <span className="block text-[11px] text-slate-500">{att.department}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                        {att.clockInTime || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">
                        {att.clockOutTime || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                        {att.totalHoursWorked.toFixed(2)} hrs
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-amber-700">
                        {att.overtimeHours > 0 ? `+${att.overtimeHours.toFixed(2)} hrs` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {att.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {att.verificationMethod}
                      </td>
                    </tr>
                  ))}
                  {attendances.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                        No clock-in attendance records found for {attendanceDate}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: LEAVE MANAGEMENT
         ========================================================================= */}
      {activeTab === 'leaves' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Filter Status:</label>
              <select
                value={leaveStatusFilter}
                onChange={e => setLeaveStatusFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-200 px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <button
              onClick={() => setApplyLeaveModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Apply for Leave</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Leave Number</th>
                    <th className="py-3.5 px-4">Staff Member</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Dates & Duration</th>
                    <th className="py-3.5 px-4">Reason & Handover</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeaves.map(leave => {
                    const isPending = leave.status === 'Pending';
                    const isApproved = leave.status === 'Approved';

                    return (
                      <tr key={leave.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{leave.leaveNumber}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{leave.staffName}</span>
                          <span className="text-[11px] text-slate-500">{leave.role}</span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{leave.leaveType}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-900">{leave.startDate} to {leave.endDate}</span>
                          <span className="block text-[11px] text-slate-500">{leave.totalDays} Day(s)</span>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <span className="text-slate-800 block truncate">{leave.reason}</span>
                          {leave.coveringStaffName && (
                            <span className="text-[11px] text-teal-700 font-medium">Relief: {leave.coveringStaffName}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : isPending
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}>
                            {leave.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isHrOrAdmin && isPending && (
                            <button
                              onClick={() => {
                                setSelectedLeave(leave);
                                setReviewLeaveModalOpen(true);
                              }}
                              className="px-3 py-1 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                            >
                              Review
                            </button>
                          )}
                          {!isPending && leave.approvedByName && (
                            <span className="text-[10px] text-slate-500">By {leave.approvedByName}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: BASIC PAYROLL & PAYSLIPS
         ========================================================================= */}
      {activeTab === 'payroll' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Pay Period:</label>
              <select
                value={selectedPayMonth}
                onChange={e => setSelectedPayMonth(parseInt(e.target.value, 10))}
                className="text-xs rounded-xl border border-slate-200 px-3 py-1.5 focus:outline-hidden font-semibold"
              >
                {[
                  'January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'
                ].map((name, i) => (
                  <option key={name} value={i + 1}>{name}</option>
                ))}
              </select>
              <select
                value={selectedPayYear}
                onChange={e => setSelectedPayYear(parseInt(e.target.value, 10))}
                className="text-xs rounded-xl border border-slate-200 px-3 py-1.5 focus:outline-hidden font-semibold"
              >
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
                <option value={2027}>2027</option>
              </select>
            </div>

            {isHrOrAdmin && (
              <button
                onClick={() => setGeneratePayrollModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs"
              >
                <DollarSign className="w-4 h-4" />
                <span>Run Monthly Payroll Calculation</span>
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Payroll Advice #</th>
                    <th className="py-3.5 px-4">Employee / Clinician</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4 text-right">Base Salary</th>
                    <th className="py-3.5 px-4 text-right">Doctor Commissions</th>
                    <th className="py-3.5 px-4 text-right">Allowances</th>
                    <th className="py-3.5 px-4 text-right">Deductions</th>
                    <th className="py-3.5 px-4 text-right font-black text-slate-900">Net Remuneration</th>
                    <th className="py-3.5 px-4 text-center">Payment Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payrolls.map(pay => {
                    const isPaid = pay.paymentStatus === 'Paid';

                    return (
                      <tr key={pay.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{pay.payrollNumber}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">{pay.staffName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{pay.role}</td>
                        <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                          Rs. {pay.baseSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-teal-700">
                          {pay.commissionAmount > 0 ? `Rs. ${pay.commissionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                          Rs. {pay.allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium text-rose-700">
                          -Rs. {(pay.taxDeductions + pay.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-emerald-800 text-sm">
                          Rs. {pay.netSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {pay.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedPayroll(pay);
                              setPayslipModalOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-slate-800 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Payslip</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {payrolls.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-xs text-slate-500">
                        No payroll records found for {selectedPayMonth}/{selectedPayYear}. Click "Run Monthly Payroll Calculation" to generate.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 7: PERFORMANCE & QUALITY REPORTING
         ========================================================================= */}
      {activeTab === 'performance' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Clinician & Staff Operational KPIs</h3>
              <p className="text-xs text-slate-500">Treatments completed, revenue generated, attendance punctuality, and patient satisfaction ratings</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Staff Member</th>
                    <th className="py-3.5 px-4">Department & Role</th>
                    <th className="py-3.5 px-4 text-center">Completed Procedures</th>
                    <th className="py-3.5 px-4 text-right">Revenue Generated</th>
                    <th className="py-3.5 px-4 text-center">Punctuality Score</th>
                    <th className="py-3.5 px-4 text-center">Hours Logged</th>
                    <th className="py-3.5 px-4 text-center">Annual Leaves</th>
                    <th className="py-3.5 px-4 text-center">Satisfaction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performanceReports.map(rep => (
                    <tr key={rep.staffId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{rep.staffName}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{rep.role}</span>
                        <span className="block text-[11px] text-slate-500">{rep.department}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                        {rep.completedTreatments}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-teal-700">
                        {rep.totalRevenueGenerated > 0 ? `Rs. ${rep.totalRevenueGenerated.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-emerald-700">
                        {rep.punctualityRatePercentage}%
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-800">
                        {rep.totalHoursLoggedThisMonth} hrs
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-600">
                        {rep.leavesTakenThisYear} days
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-amber-600">
                        ⭐ {rep.patientSatisfactionRating} / 5.0
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <DentistProfileModal
        dentist={selectedDentist}
        branches={branches}
        isOpen={dentistModalOpen}
        onClose={() => setDentistModalOpen(false)}
        onSave={handleSaveDentist}
      />

      <StaffProfileModal
        staff={selectedStaff}
        branches={branches}
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        onSave={handleSaveStaff}
        canEditSalary={isHrOrAdmin}
      />

      <ApplyLeaveModal
        staffList={staffList}
        dentists={dentists}
        currentUserId={currentUser.id}
        isOpen={applyLeaveModalOpen}
        onClose={() => setApplyLeaveModalOpen(false)}
        onSubmit={handleApplyLeave}
      />

      <ReviewLeaveModal
        leave={selectedLeave}
        isOpen={reviewLeaveModalOpen}
        onClose={() => setReviewLeaveModalOpen(false)}
        onReview={handleReviewLeave}
      />

      <ClockInModal
        staffList={staffList}
        dentists={dentists}
        branches={branches}
        currentUserId={currentUser.id}
        isOpen={clockInModalOpen}
        onClose={() => setClockInModalOpen(false)}
        onPunch={handlePunchAttendance}
      />

      <PayslipModal
        payroll={selectedPayroll}
        isOpen={payslipModalOpen}
        onClose={() => setPayslipModalOpen(false)}
        onUpdateStatus={handleUpdatePayrollStatus}
        canApprove={isHrOrAdmin}
      />

      <GeneratePayrollModal
        isOpen={generatePayrollModalOpen}
        onClose={() => setGeneratePayrollModalOpen(false)}
        onGenerate={handleGeneratePayroll}
      />

      <StaffDocumentModal
        staffList={staffList}
        dentists={dentists}
        targetStaffId={selectedStaffForDocs}
        isOpen={documentModalOpen}
        onClose={() => setDocumentModalOpen(false)}
        onUpload={handleUploadDocument}
      />
    </div>
  );
};
