import React, { useState } from 'react';
import { X, FileText, Upload, Shield, CheckCircle2 } from 'lucide-react';
import { StaffProfile, DentistProfile, StaffDocument } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface StaffDocumentModalProps {
  staffList: StaffProfile[];
  dentists: DentistProfile[];
  targetStaffId?: string;
  isOpen: boolean;
  onClose: () => void;
  onUpload: (data: Partial<StaffDocument>) => Promise<void>;
}

const DOCUMENT_TYPES = [
  'Employment Contract',
  'License/Registration',
  'Academic Degree',
  'ID/Passport',
  'Hep-B Immunization',
  'Performance Review',
  'CPR & BLS Certification',
  'Radiation Safety Certificate',
  'Other',
];

export const StaffDocumentModal: React.FC<StaffDocumentModalProps> = ({
  staffList,
  dentists,
  targetStaffId,
  isOpen,
  onClose,
  onUpload,
}) => {
  const allPersons = [
    ...dentists.map(d => ({ id: d.userId, name: d.fullName, role: 'Dentist' })),
    ...staffList.map(s => ({ id: s.userId, name: s.fullName, role: s.role })),
  ];

  const [staffId, setStaffId] = useState(targetStaffId || (allPersons[0]?.id || ''));
  const [documentType, setDocumentType] = useState('Employment Contract');
  const [title, setTitle] = useState('');
  const [fileName, setFileName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      alert('Please provide a document title.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onUpload({
        staffId,
        documentType,
        title,
        fileName: fileName || `${title.replace(/\s+/g, '_')}.pdf`,
        fileUrl: `/documents/staff/${staffId}/${fileName || 'doc.pdf'}`,
        fileSize: '1.5 MB',
        expiryDate: expiryDate || undefined,
        isConfidential,
      });
      onClose();
    } catch (err: unknown) {
      alert(getErrorMessage(err) || 'Failed to upload staff document');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm font-bold text-white">Upload Staff Credential Document</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Member *</label>
            <select
              value={staffId}
              onChange={e => setStaffId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-medium"
            >
              {allPersons.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.role})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category *</label>
            <select
              value={documentType}
              onChange={e => setDocumentType(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            >
              {DOCUMENT_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. SLMC Annual Practicing Certificate 2026"
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">File Name (Attachment)</label>
            <input
              type="text"
              value={fileName}
              onChange={e => setFileName(e.target.value)}
              placeholder="e.g. SLMC_Cert_2026.pdf"
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry / Renewal Date (if applicable)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={e => setExpiryDate(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isConfidential"
              checked={isConfidential}
              onChange={e => setIsConfidential(e.target.checked)}
              className="w-4 h-4 text-purple-600 rounded-sm"
            />
            <label htmlFor="isConfidential" className="text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-purple-600" />
              <span>Mark as Confidential HR Document (Restricted to HR/Admins)</span>
            </label>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
            >
              {isSubmitting ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
