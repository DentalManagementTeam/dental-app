import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  ListOrdered,
  ClipboardList,
  Users,
  Layers,
  CreditCard,
  Package,
  Sparkles,
  FileText,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Lock,
  Stethoscope,
  HeartPulse,
  Pill,
  Image as ImageIcon,
  FolderOpen,
  FolderX,
  FileSearch,
  ShieldCheck,
  FlaskConical,
  Share2,
  BellRing,
  UserCheck,
  Briefcase,
  History,
  Bot,
  Type,
} from 'lucide-react';
import { Branch, UserRole } from '../../types/dental';
import { hasRouteAccess } from '../guards/ProtectedRoute';

interface SidebarProps {
  currentTab: string;
  pathname?: string;
  onTabChange: (tab: string) => void;
  open: boolean;
  onClose: () => void;
  onToggle?: () => void;
  activeBranch?: Branch;
  userRole?: UserRole;
}

type NavLeaf = { id: string; label: string; children?: NavLeaf[] };

const controlChildren: NavLeaf[] = [
  {
    id: 'cc-masters',
    label: 'Masters',
    children: [
      { id: 'insurance', label: 'Insurances' },
      { id: 'staff', label: 'Dentists' },
      { id: 'hr/departments', label: 'Department' },
      { id: 'chart-setup', label: 'Templates' },
    ],
  },
  {
    id: 'cc-data',
    label: 'Data',
    children: [
      { id: 'control/macro-fields', label: 'Macro Fields' },
      { id: 'control/macro-groups', label: 'Macro Groups' },
      { id: 'control/macro-field-groups', label: 'Macro Field Groups' },
      { id: 'control/macros', label: 'Macros' },
      { id: 'group-types', label: 'Group Types' },
      { id: 'group-data', label: 'Group Data' },
    ],
  },
  {
    id: 'cc-codes',
    label: 'Codes',
    children: [
      { id: 'document-tabs', label: 'Tab Master' },
      { id: 'document-titles', label: 'Document Titles' },
      { id: 'icd10', label: 'ICD-10' },
      { id: 'aftercare-instructions', label: 'Aftercare Instructions' },
      { id: 'special-instructions', label: 'Special Instructions' },
    ],
  },
  {
    id: 'cc-setup',
    label: 'Setup',
    children: [
      { id: 'branches', label: 'Location Setup' },
      { id: 'settings', label: 'Clinic Setup' },
    ],
  },
  {
    id: 'cc-billing',
    label: 'Billing',
    children: [
      { id: 'billing', label: 'Billing & invoicing' },
    ],
  },
  {
    id: 'cc-users',
    label: 'User Management',
    children: [
      { id: 'user-profiles', label: 'User Profiles' },
      { id: 'user-groups', label: 'User Groups' },
      { id: 'user-policies', label: 'User Policies' },
    ],
  },
  {
    id: 'cc-utility',
    label: 'Utility',
    children: [
      { id: 'notifications', label: 'Communications' },
    ],
  },
];

const firstRoute = (nodes?: NavLeaf[]): string | undefined => {
  for (const node of nodes || []) {
    if (node.children?.length) {
      const found = firstRoute(node.children);
      if (found) return found;
    } else {
      return node.id;
    }
  }
  return undefined;
};

const flatRoutes = (nodes?: NavLeaf[]): string[] => (nodes || []).flatMap(node => (node.children?.length ? flatRoutes(node.children) : [node.id]));

const hrChildren = [
  { id: 'hr/dashboard', label: 'HR dashboard' },
  { id: 'hr/employees', label: 'Employees' },
  { id: 'hr/departments', label: 'Departments' },
  { id: 'hr/roster', label: 'Shifts & roster' },
  { id: 'hr/attendance', label: 'Attendance' },
  { id: 'hr/leave', label: 'Leave' },
  { id: 'hr/expiry', label: 'Expiry & documents' },
  { id: 'hr/payroll', label: 'Reports & payroll' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  pathname = '',
  onTabChange,
  open,
  onClose,
  onToggle,
  userRole = 'Clinic Owner',
}) => {
  const [flyout, setFlyout] = useState<{ id: string; top: number } | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ hr: currentTab === 'hr' });
  useEffect(() => {
    const path = pathname.replace(/^\//, '');
    const next: Record<string, boolean> = {};
    if (currentTab === 'hr') next.hr = true;
    const category = controlChildren.find(group => group.children?.some(leaf => leaf.id === path));
    if (category) {
      next.control = true;
      next[category.id] = true;
    }
    if (Object.keys(next).length) setOpenGroups(value => ({ ...value, ...next }));
  }, [currentTab, pathname]);
  const closeTimer = useRef<number | null>(null);
  const cancelClose = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setFlyout(null), 180);
  };
  const openFlyout = (id: string, el: HTMLElement) => {
    if (open) return;
    cancelClose();
    const rect = el.getBoundingClientRect();
    setFlyout({ id, top: Math.max(8, Math.min(rect.top - 8, window.innerHeight - 96)) });
  };
  type NavItem = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; children?: NavLeaf[] };
  const sections: { title: string; items: NavItem[] }[] = [
    {
      title: 'Care delivery',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'patients', label: 'Patients', icon: Users },
        { id: 'appointments', label: 'Appointments', icon: Calendar },
        { id: 'practice', label: 'Practice board', icon: ClipboardList },
        { id: 'queue', label: 'Patient Queue', icon: ListOrdered },
      ],
    },
    {
      title: 'Clinical',
      items: [
        { id: 'charting', label: 'Treatments & Charts', icon: Layers },
        { id: 'encounters', label: 'Encounters & Visits', icon: Stethoscope },
        { id: 'ehr', label: 'EHR', icon: HeartPulse },
        { id: 'imaging', label: 'Imaging & X-Rays', icon: ImageIcon },
        { id: 'edocs', label: 'E-Docs Uploading', icon: FolderOpen },
        { id: 'edocs-unindex', label: 'E-Docs Unindexing', icon: FolderX },
        { id: 'edocs-patient', label: 'Patient E-docs View', icon: FileSearch },
        { id: 'prescriptions', label: 'Prescriptions & e-Rx', icon: Pill },
        { id: 'lab-cases', label: 'Dental Lab Orders', icon: FlaskConical },
        { id: 'sterilization', label: 'Sterilization & Sets', icon: Sparkles },
        { id: 'referrals', label: 'Dental Referrals', icon: Share2 },
        { id: 'recalls', label: 'Recalls & Follow-ups', icon: BellRing },
      ],
    },
    {
      title: 'Administration',
      items: [
        { id: 'billing', label: 'Billing & Invoicing', icon: CreditCard },
        { id: 'inventory', label: 'Inventory', icon: Package },
        { id: 'hr', label: 'Human resources', icon: Briefcase, children: hrChildren },
        { id: 'compliance', label: 'Consent & Compliance', icon: ShieldCheck },
        { id: 'control', label: 'Control Center', icon: Type, children: controlChildren },
        { id: 'ai', label: 'Clinical AI Assistant', icon: Bot },
        { id: 'reports', label: 'Reports', icon: FileText },
        { id: 'audit', label: 'Audit & Record Integrity', icon: History },
      ],
    },
  ];
  const navItems = sections.flatMap(section => section.items);


  const isItemActive = (id: string) => {
    if (id === 'charting') {
      return currentTab === 'charting' || currentTab === 'treatment-plans';
    }
    if (id === 'encounters') {
      return currentTab === 'encounters';
    }
    if (id === 'compliance') {
      return currentTab === 'compliance';
    }
    if (id === 'notifications') {
      return currentTab === 'notifications';
    }
    if (id === 'ai') {
      return currentTab === 'ai';
    }
    if (id === 'audit') {
      return currentTab === 'audit';
    }
    if (id === 'settings') {
      return currentTab === 'settings';
    }
    if (id === 'hr') return currentTab === 'hr';
    if (id === 'control') return flatRoutes(controlChildren).some(route => pathname === `/${route}`);
    return currentTab === id;
  };

  const routeActive = (id: string) => pathname === `/${id}`;
  const renderLeaves = (nodes: NavLeaf[], nested = false) => nodes.map(node => {
    if (node.children?.length) {
      const openGroup = openGroups[node.id];
      return (
        <div key={node.id} className={nested ? '' : 'mt-0.5'}>
          <button type="button" onClick={() => setOpenGroups(value => ({ ...value, [node.id]: !value[node.id] }))} className="mx-1 flex w-[calc(100%-8px)] items-center justify-between rounded-md px-2 py-1 text-left text-[12px] font-semibold text-[#053824] hover:bg-[#05825D] hover:text-white">
            <span className="truncate">{node.label}</span>
            <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${openGroup ? 'rotate-180' : ''}`} />
          </button>
          {openGroup && <div className="ml-2 border-l border-[#8fd4ae] pl-1">{renderLeaves(node.children, true)}</div>}
        </div>
      );
    }
    const permitted = hasRouteAccess(node.id.split('/')[0], userRole);
    return (
      <button key={node.id} type="button" onClick={() => handleItemClick(node.id)} className={`mx-1 flex w-[calc(100%-8px)] items-center gap-2 truncate rounded-md px-2 py-1 text-left text-[12px] ${routeActive(node.id) ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] font-semibold text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]' : permitted ? 'font-medium text-[#053824] hover:bg-[#05825D] hover:text-white' : 'text-slate-400'}`}>
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${routeActive(node.id) ? 'bg-[#05825D]' : 'bg-[#8fd4ae]'}`} />
        {node.label}
      </button>
    );
  });

  const handleItemClick = (id: string) => {
    onTabChange(id);
    if (open) {
      onClose(); // Auto-collapse to icon mode on selection when expanded
    }
  };

  return (
    <>
      {/* 1. Desktop Sidebar: Collapsible between Icons-Only (Hide Mode) and Expanded Full Width */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-[#c7ead8] bg-[#f7fff9] h-full select-none transition-all duration-300 ease-in-out z-20 ${
          open ? 'w-[220px]' : 'w-16'
        }`}
      >
        <nav className="flex-1 overflow-y-auto px-2 py-2">
          {sections.map((section, sectionIndex) => (
          <div key={section.title} className={sectionIndex > 0 ? 'mt-3 space-y-0.5' : 'space-y-0.5'}>
          {open && (
            <p className="mb-1 rounded-md bg-[#edf7f2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#05825D]">{section.title}</p>
          )}
          {!open && sectionIndex > 0 && <div className="mx-auto my-1.5 h-px w-7 bg-slate-200" />}
          {section.items.map(item => {
            const Icon = item.icon;
            const active = isItemActive(item.id);
            const isPermitted = hasRouteAccess(item.id, userRole);

            if (!open) {
              return (
                <div key={item.id} className="flex justify-center" onMouseEnter={event => openFlyout(item.id, event.currentTarget)} onMouseLeave={scheduleClose}>
                  <button
                    onClick={() => handleItemClick(firstRoute(item.children) || item.id)}
                    aria-label={item.label}
                    className={`group/item w-10 h-10 flex items-center justify-center rounded-md transition-all duration-200 relative ${
                      active
                        ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] text-[#053824] shadow-[inset_3px_0_0_0_#3dae78]'
                        : isPermitted
                        ? 'bg-[#f7fff9] text-[#05825D] hover:bg-[#05825D] hover:text-white'
                        : 'bg-[#f7fff9] text-slate-400 opacity-60'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {!isPermitted && (
                      <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                </div>
              );
            }

            return (
              <div key={item.id}>
                <div className={`group/item flex items-center rounded-md transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] text-[#053824] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_3px_0_0_0_#3dae78]'
                    : isPermitted
                    ? 'bg-[#f4fbf7] text-[#053824] hover:bg-[#05825D] hover:text-white'
                    : 'bg-[#f4fbf7] text-slate-400 opacity-70'
                }`}>
                  <button
                    onClick={() => item.children?.some(child => child.children?.length) ? setOpenGroups(value => ({ ...value, [item.id]: !value[item.id] })) : handleItemClick(firstRoute(item.children) || item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-[13px] font-semibold"
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${active ? 'bg-gradient-to-tr from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'bg-white text-[#05825D] shadow-sm ring-1 ring-[#8fd4ae] group-hover/item:bg-[#05825D] group-hover/item:text-white group-hover/item:ring-[#05825D]'}`}>
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                  {item.children && (
                    <button type="button" aria-label={`Show ${item.label}`} onClick={() => setOpenGroups(value => ({ ...value, [item.id]: !value[item.id] }))} className="mr-1 rounded p-1 text-current/70 hover:bg-[#03553c] hover:text-white">
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openGroups[item.id] ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                  {!isPermitted && <Lock className="mr-2 h-3.5 w-3.5 shrink-0 text-slate-400" />}
                </div>
                {item.children && openGroups[item.id] && (
                  <div className="mb-1.5 ml-4 mt-0.5 max-h-[min(52vh,420px)] overflow-y-auto rounded-md border border-[#c7ead8] bg-white py-1">
                    {renderLeaves(item.children)}
                  </div>
                )}
              </div>
            );
          })}
          </div>
          ))}
        </nav>

        {/* Bottom indicator */}
        {!open && (
          <div className="border-t border-slate-100 p-2 text-center">
            <button
              onClick={onToggle || onClose}
              className="flex w-full items-center justify-center py-1 text-slate-400 hover:text-slate-600"
              title="Expand menu labels"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {!open && flyout && (() => {
        const item = navItems.find(entry => entry.id === flyout.id);
        if (!item) return null;
        const permitted = hasRouteAccess(item.id, userRole);
        return (
          <div
            className="fixed z-50 hidden w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-300/60 md:block"
            style={{ left: 72, top: flyout.top }}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            role="menu"
          >
            <p className="rounded-md bg-[#edf7f2] px-2.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-[#05825D]">{item.label}</p>
            <div className="max-h-[70vh] overflow-y-auto">
              {(item.children || [{ id: item.id, label: item.label }]).map(child => child.children?.length ? (
                <div key={child.id} className="mt-1">
                  <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{child.label}</p>
                  {child.children.map(leaf => (
                    <button key={leaf.id} type="button" role="menuitem" onClick={() => { setFlyout(null); handleItemClick(leaf.id); }} className={`flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium ${pathname === `/${leaf.id}` ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] font-semibold text-[#053824]' : 'text-[#053824] hover:bg-[#05825D] hover:text-white'}`}>{leaf.label}</button>
                  ))}
                </div>
              ) : (
                <button
                  key={child.id}
                  type="button"
                  role="menuitem"
                  onClick={() => { setFlyout(null); handleItemClick(child.id); }}
                  className={`mt-1 flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium ${
                    pathname === `/${child.id}` || (!item.children && isItemActive(item.id)) ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] font-semibold text-[#053824]' : 'text-[#053824] hover:bg-[#05825D] hover:text-white'
                  }`}
                >
                  <span className="truncate">{child.label}</span>
                  {!permitted && <span className="text-[10px] font-semibold text-rose-700">Restricted</span>}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* 2. Mobile Drawer Backdrop (When opened on mobile phones) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs md:hidden"
          onClick={onClose}
        />
      )}

      {/* 3. Mobile Slide-Over Drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#f7fff9] shadow-2xl transition-transform duration-300 md:hidden flex flex-col ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <span className="font-extrabold text-base tracking-tight text-[#05825D] font-sans">
            <span className="italic">Dental</span><span className="text-[#0f172a] not-italic">OS</span>
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-2">
          {sections.map(section => (
            <div key={section.title} className="mb-2">
              <p className="mb-1 rounded-md bg-[#edf7f2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#05825D]">{section.title}</p>
              {section.items.map(item => {
                const Icon = item.icon;
                const active = isItemActive(item.id);
                const isPermitted = hasRouteAccess(item.id, userRole);
                return (
                  <div key={item.id}>
                    <button
                      onClick={() => item.children?.some(child => child.children?.length) ? setOpenGroups(value => ({ ...value, [item.id]: !value[item.id] })) : handleItemClick(firstRoute(item.children) || item.id)}
                      className={`group/item flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-semibold ${
                        active
                          ? 'bg-gradient-to-r from-[#d4f5e4] via-[#8fd4ae] to-[#d4f5e4] text-[#053824] shadow-[inset_3px_0_0_0_#3dae78]'
                          : isPermitted ? 'bg-[#f4fbf7] text-[#053824] hover:bg-[#05825D] hover:text-white' : 'bg-[#f4fbf7] text-slate-400 opacity-70'
                      }`}
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${active ? 'bg-gradient-to-tr from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'bg-white text-[#05825D] ring-1 ring-[#8fd4ae]'}`}>
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                    {openGroups[item.id] && item.children && <div className="mb-1.5 ml-3 mt-0.5 rounded-md border border-[#c7ead8] bg-white py-1">{renderLeaves(item.children)}</div>}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
    </>
  );
};
