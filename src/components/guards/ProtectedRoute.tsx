import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { UserRole } from '../../types/dental';

export interface ProtectedRouteProps {
  children: React.ReactNode;
  userRole: UserRole;
  allowedRoles?: UserRole[];
  redirectPath?: string;
}

/**
 * Access-Control Matrix defining which roles can access which section
 */
export const ROUTE_PERMISSIONS: Record<string, UserRole[]> = {
  // Dashboard: accessible to all staff
  dashboard: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Receptionist',
    'Cashier',
    'Accountant',
    'Dental Nurse',
    'Dental Hygienist',
    'Dental Assistant',
    'Pharmacist',
    'Inventory Manager',
    'Laboratory Technician',
    'Insurance Coordinator',
    'Auditor',
  ],

  practice: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Receptionist',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Hygienist',
    'Cashier',
  ],

  queue: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Receptionist',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Hygienist',
    'Dental Assistant',
    'Cashier',
  ],

  // Appointments: Reception, Doctors, Nurses, Admins
  appointments: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Receptionist',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Hygienist',
    'Cashier',
  ],

  // Patients: Doctors, Reception, Nurses, Admins
  patients: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Receptionist',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Hygienist',
    'Cashier',
    'Insurance Coordinator',
  ],

  // Charting & Clinical Odontogram: Clinical Doctors and Hygienists
  ehr: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
    'Dental Assistant',
  ],

  charting: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
  ],

  // Clinical Encounters & Visits: Doctors, Assistants, Hygienists, Nurses, Owners, Admins, Receptionists
  encounters: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Assistant',
    'Dental Nurse',
    'Dental Hygienist',
    'Receptionist',
  ],

  // Billing & Financial Ledger: Clinic Owners, Cashiers, Accountants, Admins
  billing: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Cashier',
    'Accountant',
    'Insurance Coordinator',
    'Auditor',
  ],

  // Insurance & Dental Claims: Clinic Owners, Admins, Insurance Coordinator, Cashiers, Accountants, Dentists
  insurance: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Insurance Coordinator',
    'Cashier',
    'Accountant',
    'Dentist',
    'Dental Surgeon',
    'Auditor',
  ],

  // Inventory & Sterilization: Clinic Owners, Nurses, Inventory Managers, Admins
  inventory: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Inventory Manager',
    'Dental Nurse',
    'Dental Assistant',
    'Pharmacist',
  ],

  // Sterilization and Instrument Tracking
  sterilization: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Inventory Manager',
    'Dental Nurse',
    'Dental Assistant',
    'Dentist',
    'Dental Surgeon',
  ],

  // Dental Laboratory & Prosthetics Management
  'lab-cases': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Assistant',
    'Dental Nurse',
  ],

  // Dental Referral Management
  referrals: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Assistant',
    'Dental Nurse',
    'Receptionist',
  ],

  // Follow-ups, Recalls, and Preventive Care
  recalls: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Assistant',
    'Dental Nurse',
    'Dental Hygienist',
    'Receptionist',
  ],

  hr: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'HR Manager',
    'Accountant',
    'Auditor',
  ],

  // Staff, Dentist, and Clinic Management
  staff: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'HR Manager',
    'Accountant',
    'Dentist',
    'Dental Surgeon',
    'Dental Assistant',
    'Dental Nurse',
    'Dental Hygienist',
    'Receptionist',
    'Cashier',
    'Inventory Manager',
    'Laboratory Technician',
    'Insurance Coordinator',
    'Pharmacist',
    'Auditor',
  ],

  // AI Clinical Assistant / Prescriptions: Prescribing Doctors
  prescriptions: [
    'Super Administrator',
    'Clinic Owner',
    'Dentist',
    'Dental Surgeon',
    'Pharmacist',
  ],

  // Executive Reports: Clinic Owners, Accountants, Auditors, Super Admins
  reports: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Accountant',
    'Auditor',
  ],

  // Dental Imaging & Document Management (PACS)
  imaging: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
    'Dental Assistant',
  ],

  'edocs-patient': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
    'Dental Assistant',
    'Receptionist',
    'Accountant',
  ],

  'edocs-unindex': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
    'Dental Assistant',
    'Receptionist',
    'Accountant',
  ],

  edocs: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Hygienist',
    'Dental Nurse',
    'Dental Assistant',
    'Receptionist',
    'Accountant',
  ],

  // Communications & Notifications Center: accessible to all clinic personnel
  notifications: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Receptionist',
    'Cashier',
    'Accountant',
    'Dental Nurse',
    'Dental Hygienist',
    'Dental Assistant',
    'Pharmacist',
    'Inventory Manager',
    'Laboratory Technician',
    'Insurance Coordinator',
    'Auditor',
  ],

  'chart-setup': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'aftercare-instructions': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'special-instructions': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'group-types': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'group-data': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'document-tabs': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'document-titles': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'icd10': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  'user-policies': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
  ],

  'user-groups': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
  ],

  'user-profiles': [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
  ],

  control: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
  ],

  // Consent, Compliance, and Clinical Safety
  compliance: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Hygienist',
    'Dental Assistant',
    'Receptionist',
    'Auditor',
  ],

  // Administrative Settings: Super Admins & Clinic Owners
  settings: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
  ],

  // Multi-Branch Operations & Central Admin
  branches: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Accountant',
    'Auditor',
  ],

  // Audit Trail & Record Integrity
  audit: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Accountant',
    'Auditor',
    'Dentist',
    'Dental Surgeon',
  ],

  // Clinical AI Assistant (Optional, controlled integration)
  ai: [
    'Super Administrator',
    'Clinic Owner',
    'Branch Administrator',
    'Dentist',
    'Dental Surgeon',
    'Dental Nurse',
    'Dental Assistant',
    'Receptionist',
    'Auditor',
  ],
};


/**
 * Helper to check if a given user role can access a section
 */
export function hasRouteAccess(sectionKey: string, role: UserRole): boolean {
  const allowed = ROUTE_PERMISSIONS[sectionKey];
  if (!allowed) return true;
  return allowed.includes(role);
}

/**
 * Access Denied Fallback Screen when router guard blocks entry
 */
export const AccessDeniedView: React.FC<{
  userRole: UserRole;
  requiredRoles?: UserRole[];
}> = ({ userRole, requiredRoles }) => {
  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-slate-50 min-h-[60vh]">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-rose-200 p-8 text-center animate-fadeIn">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-200 shadow-inner">
          <ShieldAlert className="w-9 h-9" />
        </div>
        <h1 className="text-xl font-black text-slate-900 mb-1">Access Restricted</h1>
        <p className="text-xs text-slate-500 mb-4">
          Router Guard: Your current role (<span className="font-bold text-rose-700">{userRole}</span>) does not have sufficient permissions to view this clinical module.
        </p>

        {requiredRoles && requiredRoles.length > 0 && (
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-left mb-6">
            <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
              Permitted Roles:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {requiredRoles.map(r => (
                <span
                  key={r}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>
          <a
            href="/dashboard"
            className="px-4 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold rounded-lg text-xs shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return to Dashboard</span>
          </a>
        </div>
      </div>
    </div>
  );
};

/**
 * Router Guard Component: ProtectedRoute
 * Checks whether user has permission. If not, displays the AccessDeniedView or redirects.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  userRole,
  allowedRoles,
  redirectPath,
}) => {
  const location = useLocation();

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    if (redirectPath) {
      return <Navigate to={redirectPath} state={{ from: location }} replace />;
    }
    return <AccessDeniedView userRole={userRole} requiredRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
