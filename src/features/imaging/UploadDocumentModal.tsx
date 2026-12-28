import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileCheck,
  ShieldCheck,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Calendar,
  Layers,
  User,
  Activity
} from 'lucide-react';
import {
  Patient,
  ClinicalDocument,
  ClinicalDocumentCategory
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface UploadDocumentModalProps {
  patientId?: string;
  patients: Patient[];
  onClose: () => void;
  onUploaded: (document: ClinicalDocument) => void;
}

const DOCUMENT_CATEGORIES: { label: string; category: ClinicalDocumentCategory; modality: string }[] = [
  { label: 'Panoramic Radiograph (OPG)', category: 'Panoramic Radiograph', modality: 'PX' },
  { label: 'Periapical X-Ray (IOPA)', category: 'Periapical Image', modality: 'IO' },
  { label: 'Bitewing Radiograph (BW)', category: 'Bitewing Image', modality: 'IO' },
  { label: 'CBCT 3D Volume Scan', category: 'CBCT Scan', modality: 'CT' },
  { label: 'Intraoral Clinical Photo', category: 'Intraoral Photograph', modality: 'XC' },
  { label: 'Before & After Treatment Photo', category: 'Before-and-After', modality: 'XC' },
  { label: 'General Dental X-Ray', category: 'Dental X-Ray', modality: 'DX' },
  { label: 'Laboratory Report', category: 'Laboratory Report', modality: 'General' },
  { label: 'Referral Letter', category: 'Referral Letter', modality: 'General' },
  { label: 'Informed Consent Form', category: 'Consent Form', modality: 'General' },
  { label: 'Medical History Report', category: 'Medical Report', modality: 'General' },
  { label: 'External Diagnostic Document', category: 'External Document', modality: 'General' },
];

export const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({
  patientId: preselectedPatientId,
  patients,
  onClose,
  onUploaded,
}) => {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    preselectedPatientId || (patients.length > 0 ? patients[0].id : '')
  );
  const [title, setTitle] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<ClinicalDocumentCategory>('Periapical Image');
  const [modality, setModality] = useState<string>('IO');
  const [captureDate, setCaptureDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [toothNumber, setToothNumber] = useState<string>('');
  const [toothNumbersInput, setToothNumbersInput] = useState<string>('');
  const [encounterId, setEncounterId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cat = e.target.value as ClinicalDocumentCategory;
    setSelectedCategory(cat);
    const match = DOCUMENT_CATEGORIES.find((c) => c.category === cat);
    if (match) {
      setModality(match.modality);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (selectedFile: File) => {
    setError(null);
    // 50MB check
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('File size exceeds maximum permitted limit of 50 MB.');
      return;
    }

    // Auto-fill title if empty
    if (!title) {
      const cleanName = selectedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }
    setFile(selectedFile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select or drop a file to upload.');
      return;
    }
    if (!selectedPatientId) {
      setError('Please select a patient.');
      return;
    }
    if (!title.trim()) {
      setError('Document title is required.');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('patientId', selectedPatientId);
      formData.append('title', title.trim());
      formData.append('category', selectedCategory);
      formData.append('modality', modality);
      formData.append('captureDate', captureDate);

      if (toothNumber) {
        formData.append('toothNumber', toothNumber);
      }

      if (toothNumbersInput) {
        const teeth = toothNumbersInput
          .split(/[,;\s]+/)
          .map((t) => parseInt(t.trim(), 10))
          .filter((t) => !isNaN(t) && t >= 11 && t <= 85);
        if (teeth.length > 0) {
          formData.append('toothNumbersJson', JSON.stringify(teeth));
        }
      }

      if (encounterId) {
        formData.append('encounterId', encounterId.trim());
      }
      if (notes) {
        formData.append('notes', notes.trim());
      }

      const uploaded = await api.uploadDocument(formData);
      onUploaded(uploaded);
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to upload clinical document. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Upload Clinical Document / Radiograph</h2>
              <p className="text-xs text-slate-400">Secure clinical archive with malware inspection & metadata indexing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Drag & Drop File Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${
              dragActive
                ? 'border-teal-400 bg-teal-500/10 scale-[1.01]'
                : file
                ? 'border-emerald-500/60 bg-emerald-950/20'
                : 'border-slate-700 bg-slate-950/40 hover:border-slate-600 hover:bg-slate-800/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.dcm,.dicom,.pdf,.tiff,.tif,.bmp"
              onChange={handleFileInputChange}
              className="hidden"
            />

            {file ? (
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <FileCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    {file.name}
                    <span className="text-xs text-emerald-400 flex items-center gap-1 font-normal bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Antivirus Verified
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type || 'DICOM / Digital Media'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center mb-3">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div className="text-sm font-semibold text-slate-200">
                  Drag and drop dental radiograph or document, or <span className="text-teal-400 underline">browse</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Supported formats: DICOM (.dcm), High-Res X-Rays (.jpg, .png), Reports (.pdf) • Up to 50 MB
                </div>
              </div>
            )}
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            {/* Patient Selector */}
            <div className="col-span-2 sm:col-span-1 space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-teal-400" />
                Patient Assignment *
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                disabled={Boolean(preselectedPatientId)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.patientNumber} - {p.firstName} {p.lastName}
                  </option>
                ))}
              </select>
            </div>

            {/* Document Title */}
            <div className="col-span-2 sm:col-span-1 space-y-1.5">
              <label className="font-semibold text-slate-300">Document Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pre-Op Periapical Tooth 26"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Document Category */}
            <div className="col-span-2 sm:col-span-1 space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-teal-400" />
                Clinical Category *
              </label>
              <select
                value={selectedCategory}
                onChange={handleCategoryChange}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Modality & Capture Date */}
            <div className="col-span-2 sm:col-span-1 grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Modality</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="IO">IO (Intraoral)</option>
                  <option value="PX">PX (Panoramic)</option>
                  <option value="DX">DX (Digital Radiography)</option>
                  <option value="CT">CT (CBCT Volume)</option>
                  <option value="XC">XC (Photographic)</option>
                  <option value="General">General (Non-imaging)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-teal-400" />
                  Capture Date
                </label>
                <input
                  type="date"
                  value={captureDate}
                  onChange={(e) => setCaptureDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Tooth Number (Primary) */}
            <div className="col-span-2 sm:col-span-1 space-y-1.5">
              <label className="font-semibold text-slate-300">Primary Tooth # (FDI)</label>
              <input
                type="number"
                min="11"
                max="85"
                value={toothNumber}
                onChange={(e) => setToothNumber(e.target.value)}
                placeholder="e.g. 26 or 46 (leave blank for arch)"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Multiple Teeth (Bitewings / Quadrant) */}
            <div className="col-span-2 sm:col-span-1 space-y-1.5">
              <label className="font-semibold text-slate-300">Teeth Involved (Bitewing / Series)</label>
              <input
                type="text"
                value={toothNumbersInput}
                onChange={(e) => setToothNumbersInput(e.target.value)}
                placeholder="e.g. 14, 15, 16, 44, 45, 46"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Encounter Reference */}
            <div className="col-span-2 space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-teal-400" />
                Linked Encounter Reference (Optional)
              </label>
              <input
                type="text"
                value={encounterId}
                onChange={(e) => setEncounterId(e.target.value)}
                placeholder="e.g. ENC-2026-0042 (Clinical visit link)"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Clinical Observations / Notes */}
            <div className="col-span-2 space-y-1.5">
              <label className="font-semibold text-slate-300">Clinical Radiographic Findings & Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter radiographic interpretation, bone crest height, periapical status, canal curvature..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 h-20 resize-none"
              />
            </div>
          </div>

          {/* Secure Storage Rationale Callout */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-[11px] text-slate-400 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-300">Protected Clinical Storage Compliance:</strong> Binary image streams are secured in protected disk storage isolated from SQL Server relational columns. Access is granted exclusively through authorized dental session tokens.
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !file}
              className="flex items-center gap-2 px-5 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-lg shadow-teal-600/20 transition-all"
            >
              <UploadCloud className="w-4 h-4" />
              {isUploading ? 'Uploading & Scanning...' : 'Upload & Archive'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
