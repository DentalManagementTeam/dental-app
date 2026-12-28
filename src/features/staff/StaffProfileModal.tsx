import React, { useState, useEffect } from 'react';
import {
  X,
  UserCheck,
  Building2,
  Mail,
  Phone,
  Calendar,
  DollarSign,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { StaffProfile, Branch, UserRole } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface StaffProfileModalProps {
  staff?: StaffProfile | null;
  branches: Branch[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<StaffProfile>) => Promise<void>;
  canEditSalary?: boolean;
}

const DEPARTMENTS = [
  'Clinical Support',
  'Front Desk & Patient Relations',
  'Billing & Finance',
  'Inventory & Sterilization',
  'Clinic Administration & HR',
  'Dental Laboratory',
];

const ROLES: UserRole[] = [
  'Dental Nurse',
  'Dental Assistant',
  'Dental Hygienist',
  'Receptionist',
  'Cashier',
  'Accountant',
  'Inventory Manager',
  'Laboratory Technician',
  'Insurance Coordinator',
  'HR Manager',
  'Branch Administrator',
  'Clinic Owner',
  'Super Administrator',
];

export const StaffProfileModal: React.FC<StaffProfileModalProps> = ({
  staff,
  branches,
  isOpen,
  onClose,
  onSave,
  canEditSalary = true,
}) => {
  const [formData, setFormData] = useState<Partial<StaffProfile>>({
    fullName: '',
    gender: 'Unspecified',
    email: '',
    phone: '',
    nationalId: '',
    address: '',
    department: 'Clinical Support',
    designation: '',
    role: 'Dental Nurse',
    employmentType: 'Full-Time',
    hireDate: new Date().toISOString().split('T')[0],
    primaryBranchId: branches[0]?.id || 'b-central',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    baseSalary: 120000,
    hourlyRate: 700,
    bankName: 'Commercial Bank of Ceylon',
    bankAccountNumber: '',
    status: 'Active',
    accountAccessStatus: 'Active',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (staff) {
      setFormData({
        ...staff,
      });
    } else {
      setFormData({
        fullName: '',
        gender: 'Unspecified',
        email: '',
        phone: '',
        nationalId: '',
        address: '',
        department: 'Clinical Support',
        designation: '',
        role: 'Dental Nurse',
        employmentType: 'Full-Time',
        hireDate: new Date().toISOString().split('T')[0],
        primaryBranchId: branches[0]?.id || 'b-central',
        emergencyContactName: '',
        emergencyContactPhone: '',
        emergencyContactRelation: '',
        baseSalary: 120000,
        hourlyRate: 700,
        bankName: 'Commercial Bank of Ceylon',
        bankAccountNumber: '',
        status: 'Active',
        accountAccessStatus: 'Active',
      });
    }
  }, [staff, branches, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.phone) {
      alert('Please fill in required fields: Full Name, Email, and Phone.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave(formData);
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to save staff profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {staff ? `Edit Staff Profile: ${staff.fullName}` : 'Register New Clinic Staff Member'}
              </h3>
              <p className="text-xs text-slate-300">
                Departmental assignment, job role, access credentials, and payroll configuration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Section 1: Demographics */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">1. Personal & Contact Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName || ''}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Kasun Silva"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={formData.gender || 'Unspecified'}
                  onChange={e => setFormData({ ...formData, gender: e.target.value as any })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Unspecified">Unspecified</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="staff@dentflow.clinic"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={formData.phone || ''}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+94 77 123 4567"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">National ID / Passport</label>
                <input
                  type="text"
                  value={formData.nationalId || ''}
                  onChange={e => setFormData({ ...formData, nationalId: e.target.value })}
                  placeholder="e.g. 920841920V"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address</label>
              <input
                type="text"
                value={formData.address || ''}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Street address, city"
                className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Section 2: Job Role & Department */}
          <div className="pt-3 border-t border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">2. Job Role & Organization</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                <select
                  value={formData.department}
                  onChange={e => setFormData({ ...formData, department: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-medium"
                >
                  {DEPARTMENTS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">System Job Role *</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-medium"
                >
                  {ROLES.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Title</label>
                <input
                  type="text"
                  value={formData.designation || ''}
                  onChange={e => setFormData({ ...formData, designation: e.target.value })}
                  placeholder="e.g. Lead Surgery Assistant"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
                <select
                  value={formData.employmentType || 'Full-Time'}
                  onChange={e => setFormData({ ...formData, employmentType: e.target.value as any })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Locum">Locum / Temporary</option>
                  <option value="Contract">Fixed-Term Contract</option>
                  <option value="Intern">Trainee / Intern</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Branch</label>
                <select
                  value={formData.primaryBranchId}
                  onChange={e => setFormData({ ...formData, primaryBranchId: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hire Date</label>
                <input
                  type="date"
                  value={formData.hireDate || ''}
                  onChange={e => setFormData({ ...formData, hireDate: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Access Status</label>
                <select
                  value={formData.accountAccessStatus || 'Active'}
                  onChange={e => setFormData({ ...formData, accountAccessStatus: e.target.value as any })}
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-semibold"
                >
                  <option value="Active">Active (Permitted Login Access)</option>
                  <option value="Suspended">Suspended (Access Temporarily Revoked)</option>
                  <option value="Locked">Locked</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Sensitive Payroll & Compensation (Authorized Roles Only) */}
          {canEditSalary && (
            <div className="pt-3 border-t border-slate-200 bg-slate-50/50 p-3.5 rounded-xl border">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">3. Payroll & Compensation (Confidential)</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Base Salary (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={formData.baseSalary || 0}
                    onChange={e => setFormData({ ...formData, baseSalary: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-bold text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hourly Overtime Rate (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formData.hourlyRate || 0}
                    onChange={e => setFormData({ ...formData, hourlyRate: parseFloat(e.target.value) || 0 })}
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-bold text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bankName || ''}
                    onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                    placeholder="e.g. Commercial Bank of Ceylon"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account Number</label>
                  <input
                    type="text"
                    value={formData.bankAccountNumber || ''}
                    onChange={e => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                    placeholder="e.g. 8004592011"
                    className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Emergency Contact */}
          <div className="pt-3 border-t border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">4. Emergency Contact</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name</label>
                <input
                  type="text"
                  value={formData.emergencyContactName || ''}
                  onChange={e => setFormData({ ...formData, emergencyContactName: e.target.value })}
                  placeholder="e.g. Sunil Perera"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={formData.emergencyContactPhone || ''}
                  onChange={e => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                  placeholder="+94 77 999 8888"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
                <input
                  type="text"
                  value={formData.emergencyContactRelation || ''}
                  onChange={e => setFormData({ ...formData, emergencyContactRelation: e.target.value })}
                  placeholder="e.g. Spouse / Parent"
                  className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs flex items-center gap-2"
            >
              {isSubmitting ? (
                <span>Saving...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{staff ? 'Update Staff Member' : 'Register Staff Member'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
