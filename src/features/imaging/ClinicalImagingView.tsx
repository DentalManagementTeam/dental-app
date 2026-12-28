import React, { useState, useEffect } from 'react';
import { useConfirm } from '../../components/ui';
import {
  Search,
  Filter,
  UploadCloud,
  Layers,
  Image as ImageIcon,
  Columns,
  Grid,
  List,
  Calendar,
  Eye,
  Download,
  Share2,
  Trash2,
  ShieldCheck,
  Plus,
  RefreshCw,
  FileText,
  AlertCircle,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronRight,
  User
} from 'lucide-react';
import {
  ClinicalDocument,
  ClinicalDocumentCategory,
  Patient
} from '../../types/dental';
import { api } from '../../services/api';
import { DentalImageViewerModal } from './DentalImageViewerModal';
import { UploadDocumentModal } from './UploadDocumentModal';
import { getErrorMessage } from '../../lib/errors';

export const ClinicalImagingView: React.FC = () => {
  const { confirm, dialog } = useConfirm();
  const [documents, setDocuments] = useState<ClinicalDocument[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [selectedTooth, setSelectedTooth] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals
  const [viewerDoc, setViewerDoc] = useState<ClinicalDocument | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // Load initial data
  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [docsData, ptsData] = await Promise.all([
        api.getDocuments(selectedPatientId || undefined),
        api.getPatients(),
      ]);
      setDocuments(docsData);
      setPatients(ptsData);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Failed to load imaging records.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedPatientId]);

  const handleDeleteDocument = async (id: string, title: string) => {
    if (await confirm({ title: 'Delete document', message: `Are you sure you want to permanently delete '${title}'?`, confirmLabel: 'Delete', danger: true })) {
      try {
        await api.deleteDocument(id);
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        if (viewerDoc?.id === id) setViewerDoc(null);
      } catch (err: unknown) {
        alert(`Failed to delete document: ${getErrorMessage(err)}`);
      }
    }
  };

  const handleDocumentUpdated = (updated: ClinicalDocument) => {
    setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    setViewerDoc(updated);
  };

  // Filtered documents
  const filteredDocs = documents.filter((doc) => {
    // Category tab filter
    if (selectedCategoryTab !== 'all') {
      if (selectedCategoryTab === 'xrays') {
        const isXray =
          doc.category.includes('X-Ray') ||
          doc.category.includes('Radiograph') ||
          doc.category.includes('Periapical') ||
          doc.category.includes('Bitewing') ||
          doc.category.includes('Panoramic');
        if (!isXray) return false;
      } else if (selectedCategoryTab === 'cbct') {
        if (!doc.category.toLowerCase().includes('cbct')) return false;
      } else if (selectedCategoryTab === 'photos') {
        if (!doc.category.toLowerCase().includes('photo') && !doc.category.includes('Before-and-After')) return false;
      } else if (selectedCategoryTab === 'reports') {
        if (!doc.category.includes('Report') && !doc.category.includes('Letter') && !doc.category.includes('Consent')) return false;
      } else if (doc.category !== selectedCategoryTab) {
        return false;
      }
    }

    // Tooth filter
    if (selectedTooth) {
      const tNum = parseInt(selectedTooth, 10);
      if (doc.toothNumber !== tNum && !(doc.toothNumbers && doc.toothNumbers.includes(tNum))) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = doc.title.toLowerCase().includes(q);
      const matchPatient = doc.patientName?.toLowerCase().includes(q) || doc.patientId.toLowerCase().includes(q);
      const matchNotes = doc.notes?.toLowerCase().includes(q);
      const matchCategory = doc.category.toLowerCase().includes(q);
      return matchTitle || matchPatient || matchNotes || matchCategory;
    }

    return true;
  });

  // Calculate Metrics
  const totalScans = documents.length;
  const xrayCount = documents.filter((d) =>
    d.category.includes('X-Ray') ||
    d.category.includes('Radiograph') ||
    d.category.includes('Periapical') ||
    d.category.includes('Bitewing') ||
    d.category.includes('Panoramic')
  ).length;
  const cbctCount = documents.filter((d) => d.category.toLowerCase().includes('cbct')).length;
  const photoCount = documents.filter((d) => d.category.toLowerCase().includes('photo') || d.category.includes('Before-and-After')).length;
  const reportCount = documents.filter((d) => d.category.includes('Report') || d.category.includes('Letter') || d.category.includes('Consent')).length;

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {dialog}
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dental Imaging & Document Studio</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
              Clinical PACS & Dossier
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-0.5">
            Interactive radiographic examination, high-definition zooming, contrast inversion, calibrated measurements, and DICOM management.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadData()}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh imaging records"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-teal-600/20 transition-all hover:shadow-lg"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Document / Radiograph
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{totalScans}</div>
            <div className="text-xs text-slate-500 font-medium">Total Documents</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{xrayCount}</div>
            <div className="text-xs text-slate-500 font-medium">Dental X-Rays</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{cbctCount}</div>
            <div className="text-xs text-slate-500 font-medium">CBCT 3D Scans</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{photoCount}</div>
            <div className="text-xs text-slate-500 font-medium">Intraoral Photos</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{reportCount}</div>
            <div className="text-xs text-slate-500 font-medium">Reports & Consents</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-4">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-100">
          {[
            { id: 'all', label: 'All Documents' },
            { id: 'xrays', label: 'Dental X-Rays & OPG' },
            { id: 'cbct', label: 'CBCT 3D Scans' },
            { id: 'photos', label: 'Clinical Photos & Before/After' },
            { id: 'reports', label: 'Diagnostic Reports & Consents' },
            { id: 'Periapical Image', label: 'Periapical (IOPA)' },
            { id: 'Panoramic Radiograph', label: 'Panoramic (OPG)' },
            { id: 'Bitewing Image', label: 'Bitewings' },
            { id: 'Consent Form', label: 'Consent Forms' },
            { id: 'Laboratory Report', label: 'Lab Reports' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedCategoryTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategoryTab === tab.id
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sub-Filters and View Mode Toggle */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 w-full sm:w-auto flex-1">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scans by title, notes, tooth #, or patient..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Patient Filter */}
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 max-w-[200px]"
            >
              <option value="">All Patients</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName}
                </option>
              ))}
            </select>

            {/* Tooth Selector */}
            <select
              value={selectedTooth}
              onChange={(e) => setSelectedTooth(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">All Teeth</option>
              {Array.from({ length: 32 }, (_, i) => {
                // FDI permanent teeth: 11-18, 21-28, 31-38, 41-48
                const quad = Math.floor(i / 8) + 1;
                const tooth = (i % 8) + 1;
                const fdi = quad * 10 + tooth;
                return (
                  <option key={fdi} value={fdi}>
                    Tooth #{fdi}
                  </option>
                );
              })}
            </select>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-end sm:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid Cards"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table' ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
          <p className="text-sm font-medium">Loading clinical imaging records...</p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center flex flex-col items-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
            <ImageIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">No Clinical Documents Found</h3>
          <p className="text-xs text-slate-500 mb-6">
            There are no radiographs or medical documents matching the active filter criteria. Upload radiographs to start digital charting.
          </p>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-teal-600/20 hover:bg-teal-700 transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Upload First Scan
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        // Grid View
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredDocs.map((doc) => {
            const imageUrl = doc.url.startsWith('http') || doc.url.startsWith('/') ? doc.url : `/${doc.url}`;
            return (
              <div
                key={doc.id}
                className="group bg-white rounded-2xl border border-slate-100 hover:border-teal-200 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
              >
                {/* Visual Thumbnail Area */}
                <div
                  onClick={() => setViewerDoc(doc)}
                  className="h-44 bg-slate-900 relative flex items-center justify-center cursor-pointer overflow-hidden"
                >
                  <img
                    src={imageUrl}
                    alt={doc.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100"
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = 'none';
                      if (target.parentElement) {
                        const fb = document.createElement('div');
                        fb.className = 'w-full h-full flex flex-col items-center justify-center bg-slate-900 text-teal-400 p-4';
                        fb.innerHTML = `
                          <div class="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center font-bold mb-2">${doc.modality || 'DX'}</div>
                          <span class="text-xs text-slate-400 font-medium">${doc.category}</span>
                        `;
                        target.parentElement.appendChild(fb);
                      }
                    }}
                  />

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-sm text-[10px] font-bold text-teal-400 border border-teal-500/30">
                      {doc.modality || 'DX'}
                    </span>
                    {doc.toothNumber && (
                      <span className="px-2 py-0.5 rounded-lg bg-blue-950/80 backdrop-blur-sm text-[10px] font-bold text-blue-300 border border-blue-500/30">
                        #{doc.toothNumber}
                      </span>
                    )}
                  </div>

                  {/* Annotations & Security Indicator */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 z-10">
                    {doc.annotations && doc.annotations.length > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-950/80 backdrop-blur-sm text-[10px] font-bold text-amber-300 border border-amber-500/30">
                        {doc.annotations.length} Notes
                      </span>
                    )}
                    {doc.isMalwareScanned && (
                      <span className="p-1 rounded-lg bg-emerald-950/80 backdrop-blur-sm text-emerald-400 border border-emerald-500/30">
                        <ShieldCheck className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  {/* Hover Overlay Button */}
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button className="px-3.5 py-1.5 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow-lg flex items-center gap-1.5 hover:bg-teal-400 transition-colors">
                      <Eye className="w-3.5 h-3.5" />
                      Open Studio
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover:text-teal-700 transition-colors">
                      {doc.title}
                    </h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <User className="w-3 h-3 text-slate-400" />
                      <span className="font-medium text-slate-600 truncate">{doc.patientName || doc.patientId}</span>
                    </div>
                  </div>

                  {doc.notes && (
                    <p className="text-[11px] text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                      "{doc.notes}"
                    </p>
                  )}

                  {/* Footer Meta & Actions */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {doc.captureDate || doc.date}
                    </span>

                    <div className="flex items-center gap-1">
                      <a
                        href={doc.downloadUrl || doc.url}
                        download
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                        title="Download file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => handleDeleteDocument(doc.id, doc.title)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        // Table View
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Modality</th>
                <th className="py-3.5 px-4">Title & Details</th>
                <th className="py-3.5 px-4">Patient</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Teeth</th>
                <th className="py-3.5 px-4">Captured</th>
                <th className="py-3.5 px-4">Uploader</th>
                <th className="py-3.5 px-4">Safety</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-teal-700">
                    <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200">
                      {doc.modality || 'DX'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-800">{doc.title}</div>
                    {doc.notes && <div className="text-[11px] text-slate-400 truncate max-w-xs">{doc.notes}</div>}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700">
                    {doc.patientName || doc.patientId}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{doc.category}</td>
                  <td className="py-3 px-4">
                    {doc.toothNumber ? (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                        #{doc.toothNumber}
                      </span>
                    ) : doc.toothNumbers && doc.toothNumbers.length > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-medium">
                        {doc.toothNumbers.join(', ')}
                      </span>
                    ) : (
                      <span className="text-slate-400">Arch</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{doc.captureDate || doc.date}</td>
                  <td className="py-3 px-4 text-slate-500">{doc.uploaderName || 'Dr. Rohan'}</td>
                  <td className="py-3 px-4">
                    {doc.isMalwareScanned ? (
                      <span className="text-emerald-600 flex items-center gap-1 font-medium text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Clean
                      </span>
                    ) : (
                      <span className="text-amber-500 text-[11px]">Unscanned</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewerDoc(doc)}
                        className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold transition-colors flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                      <button
                        onClick={() => handleDeleteDocument(doc.id, doc.title)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Interactive Radiograph & Document Studio Modal */}
      {viewerDoc && (
        <DentalImageViewerModal
          document={viewerDoc}
          allDocuments={documents}
          onClose={() => setViewerDoc(null)}
          onDocumentUpdated={handleDocumentUpdated}
          onDeleteDocument={(id) => {
            setDocuments((prev) => prev.filter((d) => d.id !== id));
            setViewerDoc(null);
          }}
        />
      )}

      {/* Upload Document Modal */}
      {isUploadModalOpen && (
        <UploadDocumentModal
          patientId={selectedPatientId || undefined}
          patients={patients}
          onClose={() => setIsUploadModalOpen(false)}
          onUploaded={(newDoc) => {
            setDocuments((prev) => [newDoc, ...prev]);
            setViewerDoc(newDoc); // Immediately preview
          }}
        />
      )}
    </div>
  );
};
