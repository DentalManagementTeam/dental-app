import React, { useState } from 'react';
import {
  Menu,
  Bell,
  ChevronDown,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Check,
  LogOut
} from 'lucide-react';
import { Branch, User, UserRole, NotificationMessage } from '../../types/dental';
import { api } from '../../services/api';

interface NavbarProps {
  currentTab: string;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onMobileMenuToggle: () => void;
  branches: Branch[];
  activeBranchId: string;
  onBranchChange: (branchId: string) => void;
  currentUser: User;
  onRoleChange: (role: UserRole) => void;
  alertCount: number;
  onNavigateToTab?: (tab: string) => void;
  notifications?: NotificationMessage[];
  onRefreshNotifications?: () => void;
  onLogout?: () => void;
}

const ALL_ROLES: UserRole[] = [
  'Clinic Owner',
  'Dentist',
  'Dental Surgeon',
  'Receptionist',
  'Cashier',
  'Dental Nurse',
  'Dental Hygienist',
  'Inventory Manager',
  'Laboratory Technician',
  'Super Administrator',
  'Accountant',
  'Auditor',
];

const TAB_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  appointments: 'Appointments',
  practice: 'Practice board',
  edocs: 'E-Docs Uploading',
  'edocs-unindex': 'E-Docs Unindexing',
  'edocs-patient': 'Patient E-docs View',
  queue: 'Patient Queue',
  patients: 'Patient Registry & Clinical Dossiers',
  charting: 'Treatments & Charts',
  ehr: 'EHR',
  'treatment-plans': 'Treatments & Charts',
  prescriptions: 'AI Assistant',
  billing: 'Billing & Insurance',
  inventory: 'Clinic Performance',
  sterilization: 'Sterilization Logs',
  'lab-cases': 'Dental Lab Cases',
  compliance: 'Consent & Compliance',
  'chart-setup': 'Templates',
  'aftercare-instructions': 'Aftercare instructions',
  'special-instructions': 'Special Instructions',
  'group-types': 'Group types',
  'group-data': 'Group data',
  'document-tabs': 'Tab master',
  'document-titles': 'Document titles',
  'icd10': 'ICD-10',
  'user-policies': 'User policies',
  'user-groups': 'User groups',
  'user-profiles': 'User profiles',
  control: 'Control Center',
  notifications: 'Communications & Alerts',
  reports: 'Reports',
  hr: 'Human Resources',
  settings: 'Settings & Administration',
};

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  sidebarOpen = false,
  onToggleSidebar,
  onMobileMenuToggle,
  branches,
  activeBranchId,
  onBranchChange,
  currentUser,
  onRoleChange,
  alertCount,
  onNavigateToTab,
  notifications = [],
  onRefreshNotifications,
  onLogout,
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showNotificationsPopover, setShowNotificationsPopover] = useState(false);

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];
  const screenTitle = TAB_TITLES[currentTab] || 'Treatments & Charts';
  const unreadNotifications = notifications.filter(n => !n.isRead);
  const effectiveAlertCount = unreadNotifications.length > 0 ? unreadNotifications.length : alertCount;

  return (
    <header className="w-full bg-white border-b border-slate-200 z-30 shrink-0 select-none shadow-2xs">
      <div className="px-3 sm:px-5">
        <div className="flex items-center justify-between h-11 sm:h-12 gap-2.5">
          
          {/* Left Side: Expand Menu Button + DentalOS Logo | Screen Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Expand / Hide Left Menu Button (Prominent, compact) */}
            <button
              onClick={onToggleSidebar || onMobileMenuToggle}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shadow-2xs transition-all ${
                sidebarOpen
                  ? 'bg-emerald-50 text-[#05825D] border-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 hover:border-slate-400'
              }`}
              title={sidebarOpen ? "Hide Left Menu Panel" : "Expand Left Menu Panel"}
            >
              <Menu className="w-3.5 h-3.5 text-[#05825D]" />
              <span>{sidebarOpen ? 'Hide Menu' : 'Menu'}</span>
            </button>

            {/* Brand Logo: DentalOS */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[#05825D] font-sans">
                <span className="italic">Dental</span><span className="text-[#0f172a] not-italic">OS</span>
              </span>
            </div>

            {/* Vertical Divider */}
            <span className="text-slate-300 font-light text-sm hidden sm:inline select-none">|</span>

            {/* Current Active Screen Title */}
            <span className="text-xs font-semibold text-slate-700 truncate hidden sm:inline">
              {screenTitle}
            </span>
          </div>

          {/* Right Side: Branch Selector + Bell + Doctor Badge + Role Switcher */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            
            {/* Branch Selector Pill */}
            <div className="relative">
              <button
                onClick={() => setShowBranchMenu(!showBranchMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-amber-950 bg-amber-100/75 hover:bg-amber-100 border border-amber-300/80 rounded-md transition-colors shadow-2xs"
                title="Switch Active Clinic Branch"
              >
                <span className="truncate max-w-[130px] sm:max-w-none">{activeBranch?.name || 'Downtown Clinic'}</span>
                <ChevronDown className="w-3 h-3 text-amber-800 shrink-0" />
              </button>

              {showBranchMenu && (
                <div className="absolute right-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fadeIn">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Select Clinic Location
                  </div>
                  {branches.map(b => (
                    <button
                      key={b.id}
                      onClick={() => {
                        onBranchChange(b.id);
                        setShowBranchMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex flex-col transition-colors ${
                        b.id === activeBranchId ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{b.name}</span>
                      <span className="text-[11px] text-slate-400">{b.address} · {b.chairsCount} Operatories</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Alert Bell with Interactive Popover */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationsPopover(prev => !prev)}
                className={`p-1 sm:p-1.5 rounded-md transition-colors relative ${
                  showNotificationsPopover ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Notifications & Alerts"
              >
                <Bell className="w-3.5 h-3.5" />
                {effectiveAlertCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    {effectiveAlertCount > 9 ? '9+' : effectiveAlertCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {showNotificationsPopover && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-fadeIn">
                  <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">Notifications & Alerts</span>
                      {unreadNotifications.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                          {unreadNotifications.length} unread
                        </span>
                      )}
                    </div>
                    {unreadNotifications.length > 0 && (
                      <button
                        onClick={async () => {
                          await api.markAllNotificationsRead({ role: currentUser.role, branchId: activeBranchId });
                          onRefreshNotifications?.();
                        }}
                        className="text-[11px] font-semibold text-teal-700 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No notifications to display.
                      </div>
                    ) : (
                      notifications.slice(0, 5).map(n => (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (!n.isRead) {
                              api.markNotificationRead(n.id, true).then(() => onRefreshNotifications?.());
                            }
                            if (onNavigateToTab) {
                              onNavigateToTab('notifications');
                              setShowNotificationsPopover(false);
                            }
                          }}
                          className={`p-3 text-xs hover:bg-slate-50 cursor-pointer transition-colors ${
                            !n.isRead ? 'bg-teal-50/40 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-slate-800 truncate">{n.title}</span>
                            <span className="text-[10px] text-slate-400 shrink-0 font-normal">
                              {new Date(n.createdAtUtc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono">Realtime SignalR Gateway</span>
                    <button
                      onClick={() => {
                        setShowNotificationsPopover(false);
                        onNavigateToTab?.('notifications');
                      }}
                      className="text-xs font-bold text-teal-800 hover:text-teal-900 flex items-center gap-1"
                    >
                      Open Communication Center ➔
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Doctor User Badge - Circular DR Avatar + Name */}
            <div className="flex items-center gap-1.5 pl-1 sm:pl-1.5">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#05825D] text-white flex items-center justify-center text-[10px] sm:text-xs font-bold shadow-2xs shrink-0">
                DR
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-800">
                {currentUser?.name || 'Dr. Sarah Mitchell'}
              </span>
            </div>

            {/* Role Switcher Pill */}
            <div className="relative hidden xl:block">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-md transition-colors"
                title="Switch Staff Role"
              >
                <UserCheck className="w-3 h-3 text-emerald-700" />
                <span className="truncate max-w-[90px]">{currentUser.role}</span>
                <ChevronDown className="w-3 h-3 text-emerald-700" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 max-h-80 overflow-y-auto animate-fadeIn">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    Switch Staff Role
                  </div>
                  {ALL_ROLES.map(role => (
                    <button
                      key={role}
                      onClick={() => {
                        onRoleChange(role);
                        setShowRoleMenu(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors flex items-center justify-between ${
                        role === currentUser.role ? 'bg-emerald-50 text-emerald-900 font-bold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{role}</span>
                      {role === currentUser.role && <span className="text-[10px] text-emerald-600 font-semibold">Active</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sign Out Action Button */}
            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-750 bg-rose-50/80 hover:bg-rose-100 border border-rose-200/80 rounded-md transition-all shadow-2xs cursor-pointer ml-0.5"
                title="Sign Out of Operatory Session"
              >
                <LogOut className="w-3 h-3 text-rose-500" />
                <span className="hidden lg:inline">Sign Out</span>
              </button>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
