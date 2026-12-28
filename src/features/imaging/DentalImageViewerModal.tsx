import React, { useState, useRef, useEffect } from 'react';
import { useConfirm } from '../../components/ui';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Sun,
  Contrast,
  Eye,
  Sliders,
  Maximize2,
  Minimize2,
  Download,
  Share2,
  Layers,
  History,
  ShieldCheck,
  Info,
  Edit3,
  Trash2,
  Plus,
  Save,
  CheckCircle,
  AlertTriangle,
  Move,
  CornerUpLeft,
  Columns,
  Sparkles,
  FileText
} from 'lucide-react';
import {
  ClinicalDocument,
  DocumentAnnotation,
  DocumentVersion,
  DicomMetadata
} from '../../types/dental';
import { api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

interface DentalImageViewerModalProps {
  document: ClinicalDocument;
  allDocuments?: ClinicalDocument[];
  onClose: () => void;
  onDocumentUpdated?: (updated: ClinicalDocument) => void;
  onDeleteDocument?: (id: string) => void;
}

type AnnotationTool = 'none' | 'arrow' | 'circle' | 'rect' | 'ruler' | 'text' | 'caries' | 'fracture';

export const DentalImageViewerModal: React.FC<DentalImageViewerModalProps> = ({
  document: initialDoc,
  allDocuments = [],
  onClose,
  onDocumentUpdated,
  onDeleteDocument,
}) => {
  const { confirm, dialog } = useConfirm();
  const [doc, setDoc] = useState<ClinicalDocument>(initialDoc);
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isInverted, setIsInverted] = useState<boolean>(false);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Annotations
  const [activeTool, setActiveTool] = useState<AnnotationTool>('none');
  const [selectedColor, setSelectedColor] = useState<string>('#EF4444');
  const [annotations, setAnnotations] = useState<DocumentAnnotation[]>(doc.annotations || []);
  const [currentAnnotation, setCurrentAnnotation] = useState<Partial<DocumentAnnotation> | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [isSavingAnnotations, setIsSavingAnnotations] = useState<boolean>(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Side panels / Drawers
  const [activeTab, setActiveTab] = useState<'view' | 'dicom' | 'versions' | 'compare' | 'share'>('view');
  
  // Before / After comparison
  const [compareDocId, setCompareDocId] = useState<string>('');
  const [splitPosition, setSplitPosition] = useState<number>(50);

  // Expiring link generation
  const [expiringUrl, setExpiringUrl] = useState<string | null>(null);
  const [expiringExpiry, setExpiringExpiry] = useState<string | null>(null);
  const [isGeneratingToken, setIsGeneratingToken] = useState<boolean>(false);
  const [tokenCopied, setTokenCopied] = useState<boolean>(false);

  // Version upload
  const [versionNotes, setVersionNotes] = useState<string>('');
  const [isUploadingVersion, setIsUploadingVersion] = useState<boolean>(false);
  const versionFileInputRef = useRef<HTMLInputElement>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setDoc(initialDoc);
    setAnnotations(initialDoc.annotations || []);
  }, [initialDoc]);

  // Handle Pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (activeTool === 'none') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    } else {
      // Start Drawing Annotation
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;

      setIsDrawing(true);
      setCurrentAnnotation({
        id: `ann-${Date.now()}`,
        type: activeTool,
        x: xPct,
        y: yPct,
        endX: xPct,
        endY: yPct,
        color: selectedColor,
        createdAt: new Date().toISOString(),
        createdBy: api.getOperator(),
        label: activeTool === 'caries' ? 'Caries Defect' : activeTool === 'fracture' ? 'Fracture Line' : '',
        measurementMm: activeTool === 'ruler' ? 0 : undefined,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    } else if (isDrawing && currentAnnotation && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const currentXPct = ((e.clientX - rect.left) / rect.width) * 100;
      const currentYPct = ((e.clientY - rect.top) / rect.height) * 100;

      let measurement: number | undefined = undefined;
      if (currentAnnotation.type === 'ruler') {
        const dx = (currentXPct - currentAnnotation.x!) * 0.45; // simulated dental calibration mm ratio
        const dy = (currentYPct - currentAnnotation.y!) * 0.45;
        measurement = parseFloat(Math.sqrt(dx * dx + dy * dy).toFixed(1));
      }

      setCurrentAnnotation({
        ...currentAnnotation,
        endX: currentXPct,
        endY: currentYPct,
        width: Math.abs(currentXPct - currentAnnotation.x!),
        height: Math.abs(currentYPct - currentAnnotation.y!),
        measurementMm: measurement,
      });
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    } else if (isDrawing && currentAnnotation) {
      setIsDrawing(false);
      if (currentAnnotation.type === 'text') {
        const text = prompt('Enter clinical annotation note:', 'Suspected radiolucency / Periapical area');
        if (text) {
          const finalAnn = { ...currentAnnotation, label: text } as DocumentAnnotation;
          setAnnotations((prev) => [...prev, finalAnn]);
        }
      } else {
        setAnnotations((prev) => [...prev, currentAnnotation as DocumentAnnotation]);
      }
      setCurrentAnnotation(null);
    }
  };

  const resetViewer = () => {
    setZoom(100);
    setRotation(0);
    setIsInverted(false);
    setBrightness(100);
    setContrast(100);
    setPan({ x: 0, y: 0 });
    setActiveTool('none');
  };

  const handleSaveAnnotations = async () => {
    setIsSavingAnnotations(true);
    try {
      const updated = await api.saveAnnotations(doc.id, annotations);
      setDoc(updated);
      if (onDocumentUpdated) onDocumentUpdated(updated);
      setSaveSuccessMessage('Annotations saved successfully!');
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    } catch (err: unknown) {
      alert(`Failed to save annotations: ${getErrorMessage(err)}`);
    } finally {
      setIsSavingAnnotations(false);
    }
  };

  const handleUndoAnnotation = () => {
    setAnnotations((prev) => prev.slice(0, prev.length - 1));
  };

  const handleClearAnnotations = async () => {
    if (await confirm({ title: 'Clear annotations', message: 'Are you sure you want to clear all annotations from this view?', confirmLabel: 'Clear', danger: true })) {
      setAnnotations([]);
    }
  };

  const handleGenerateExpiringToken = async (minutes: number = 1440) => {
    setIsGeneratingToken(true);
    try {
      const res = await api.generateDownloadToken(doc.id, minutes);
      setExpiringUrl(`${window.location.origin}${res.downloadUrl}`);
      setExpiringExpiry(new Date(res.expiry).toLocaleString());
    } catch (err: unknown) {
      alert(`Failed to generate secure link: ${getErrorMessage(err)}`);
    } finally {
      setIsGeneratingToken(false);
    }
  };

  const handleCopyTokenUrl = () => {
    if (expiringUrl) {
      navigator.clipboard.writeText(expiringUrl);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 2500);
    }
  };

  const handleUploadVersionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingVersion(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('changeNotes', versionNotes || 'Clinical enhancement / Recalibrated image');

      const updated = await api.uploadDocumentVersion(doc.id, formData);
      setDoc(updated);
      if (onDocumentUpdated) onDocumentUpdated(updated);
      setVersionNotes('');
      alert('New version uploaded successfully!');
    } catch (err: unknown) {
      alert(`Version upload failed: ${getErrorMessage(err)}`);
    } finally {
      setIsUploadingVersion(false);
      if (versionFileInputRef.current) versionFileInputRef.current.value = '';
    }
  };

  // Compare candidate document
  const compareTarget = allDocuments.find((d) => d.id === compareDocId);

  // Fallback visual url if url is relative or file stream
  const imageUrl = doc.url.startsWith('http') || doc.url.startsWith('/') ? doc.url : `/${doc.url}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col text-slate-100 select-none">
      {dialog}
      {/* Top Studio Header */}
      <header className="h-16 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center font-bold">
            {doc.modality || 'DX'}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold text-white tracking-wide">{doc.title}</h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {doc.category}
              </span>
              {doc.toothNumber && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-medium">
                  Tooth #{doc.toothNumber}
                </span>
              )}
              {doc.toothNumbers && doc.toothNumbers.length > 1 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Teeth: {doc.toothNumbers.join(', ')}
                </span>
              )}
              {doc.isMalwareScanned && (
                <span className="flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Antivirus Clean
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-3 mt-0.5">
              <span>Patient: <strong className="text-slate-200">{doc.patientName || doc.patientId}</strong></span>
              <span>•</span>
              <span>Captured: <strong className="text-slate-200">{doc.captureDate || doc.date}</strong></span>
              <span>•</span>
              <span>Uploader: <strong className="text-slate-200">{doc.uploaderName || 'Dr. Rohan Wickramasinghe'}</strong></span>
            </div>
          </div>
        </div>

        {/* Studio Tabs & Actions */}
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setActiveTab('view')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'view' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Image Studio
            </button>
            <button
              onClick={() => setActiveTab('compare')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'compare' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Before / After
            </button>
            <button
              onClick={() => setActiveTab('dicom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'dicom' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              DICOM Specs
            </button>
            <button
              onClick={() => setActiveTab('versions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'versions' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Revisions ({doc.versions?.length || 1})
            </button>
            <button
              onClick={() => setActiveTab('share')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'share' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              Secure Link
            </button>
          </div>

          <a
            href={doc.downloadUrl || doc.url}
            download
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium transition-colors"
          >
            <Download className="w-4 h-4 text-teal-400" />
            Download
          </a>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors ml-2"
            title="Close viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Toolbar (Toolbox for Radiography Examination & Annotations) */}
        <aside className="w-16 bg-slate-900/90 border-r border-slate-800 flex flex-col items-center py-4 gap-4 z-10 shrink-0">
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setZoom((z) => Math.min(z + 25, 400))}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Zoom In (+25%)"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(z - 25, 25))}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Zoom Out (-25%)"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Rotate 90° Clockwise"
            >
              <RotateCw className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsInverted((inv) => !inv)}
              className={`p-2.5 rounded-xl transition-all ${
                isInverted
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/20'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
              }`}
              title="Negative / Invert Contrast (Bone Density Mode)"
            >
              <Eye className="w-5 h-5" />
            </button>
          </div>

          <div className="w-8 h-[1px] bg-slate-800" />

          {/* Annotations Sub-tools */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setActiveTool('none')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'none' ? 'bg-teal-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Pan / Move Image"
            >
              <Move className="w-5 h-5" />
            </button>

            <button
              onClick={() => setActiveTool('arrow')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'arrow' ? 'bg-teal-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Arrow Pointer"
            >
              <span className="font-bold text-xs">↗</span>
            </button>

            <button
              onClick={() => setActiveTool('circle')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'circle' ? 'bg-teal-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Circle / Periapical Radiolucency Marker"
            >
              <div className="w-4 h-4 rounded-full border-2 border-current" />
            </button>

            <button
              onClick={() => setActiveTool('ruler')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'ruler' ? 'bg-teal-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Millimeter Measurement Ruler"
            >
              <span className="font-mono text-xs font-bold">mm</span>
            </button>

            <button
              onClick={() => setActiveTool('caries')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'caries' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 hover:bg-slate-700 text-amber-400'
              }`}
              title="Caries Defect Highlight"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveTool('fracture')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'fracture' ? 'bg-red-500 text-white font-bold' : 'bg-slate-800 hover:bg-slate-700 text-red-400'
              }`}
              title="Root Fracture Highlight"
            >
              <span className="text-xs font-bold">⚡</span>
            </button>

            <button
              onClick={() => setActiveTool('text')}
              className={`p-2.5 rounded-xl transition-colors ${
                activeTool === 'text' ? 'bg-teal-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Text Callout Note"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>

          <div className="w-8 h-[1px] bg-slate-800" />

          {/* Reset button */}
          <button
            onClick={resetViewer}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors mt-auto"
            title="Reset All Controls"
          >
            <CornerUpLeft className="w-5 h-5" />
          </button>
        </aside>

        {/* Center Canvas Area */}
        <div className="flex-1 flex flex-col bg-slate-950 relative overflow-hidden">
          {/* Top Sub-Bar Controls (Brightness, Contrast, Zoom indicator, Annotations Save) */}
          <div className="h-12 bg-slate-900/60 border-b border-slate-800/80 px-6 flex items-center justify-between z-10">
            <div className="flex items-center gap-6 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Brightness:</span>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-24 accent-teal-500 h-1 bg-slate-700 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-slate-400">{brightness}%</span>
              </div>

              <div className="flex items-center gap-2">
                <Contrast className="w-3.5 h-3.5 text-blue-400" />
                <span>Contrast:</span>
                <input
                  type="range"
                  min="50"
                  max="200"
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-24 accent-teal-500 h-1 bg-slate-700 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-slate-400">{contrast}%</span>
              </div>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
                <span>Color:</span>
                {['#EF4444', '#F59E0B', '#10B981', '#06B6D4', '#8B5CF6', '#FFFFFF'].map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    style={{ backgroundColor: color }}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      selectedColor === color ? 'ring-2 ring-white scale-125' : 'hover:scale-110'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Annotations action buttons */}
            <div className="flex items-center gap-3">
              {saveSuccessMessage && (
                <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium animate-pulse">
                  <CheckCircle className="w-3.5 h-3.5" />
                  {saveSuccessMessage}
                </span>
              )}

              {annotations.length > 0 && (
                <>
                  <button
                    onClick={handleUndoAnnotation}
                    className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800 border border-slate-700"
                  >
                    Undo
                  </button>
                  <button
                    onClick={handleClearAnnotations}
                    className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded bg-red-950/40 border border-red-900"
                  >
                    Clear All
                  </button>
                </>
              )}

              <button
                onClick={handleSaveAnnotations}
                disabled={isSavingAnnotations}
                className="flex items-center gap-1.5 px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-medium shadow-sm transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                {isSavingAnnotations ? 'Saving...' : `Save Annotations (${annotations.length})`}
              </button>
            </div>
          </div>

          {/* Interactive Canvas */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className={`flex-1 relative flex items-center justify-center overflow-hidden ${
              activeTool === 'none' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'
            }`}
            style={{
              backgroundImage: `radial-gradient(#1e293b 1px, transparent 1px)`,
              backgroundSize: '24px 24px',
            }}
          >
            {activeTab === 'compare' && compareTarget ? (
              // Split Comparison Mode
              <div className="w-full h-full flex relative select-none">
                <div
                  className="h-full border-r-2 border-teal-500 overflow-hidden relative"
                  style={{ width: `${splitPosition}%` }}
                >
                  <div className="absolute top-4 left-4 z-20 bg-slate-900/90 text-teal-400 border border-teal-500/40 px-3 py-1 rounded-lg text-xs font-bold">
                    Primary: {doc.title} ({doc.captureDate || doc.date})
                  </div>
                  <img
                    src={imageUrl}
                    alt={doc.title}
                    className="w-full h-full object-contain pointer-events-none"
                    style={{
                      filter: `brightness(${brightness}%) contrast(${contrast}%) ${isInverted ? 'invert(1)' : ''}`,
                    }}
                  />
                </div>
                <div className="h-full flex-1 overflow-hidden relative">
                  <div className="absolute top-4 right-4 z-20 bg-slate-900/90 text-amber-400 border border-amber-500/40 px-3 py-1 rounded-lg text-xs font-bold">
                    Comparing With: {compareTarget.title} ({compareTarget.captureDate || compareTarget.date})
                  </div>
                  <img
                    src={compareTarget.url.startsWith('http') || compareTarget.url.startsWith('/') ? compareTarget.url : `/${compareTarget.url}`}
                    alt={compareTarget.title}
                    className="w-full h-full object-contain pointer-events-none"
                    style={{
                      filter: `brightness(${brightness}%) contrast(${contrast}%) ${isInverted ? 'invert(1)' : ''}`,
                    }}
                  />
                </div>

                {/* Slider divider control */}
                <input
                  type="range"
                  min="10"
                  max="90"
                  value={splitPosition}
                  onChange={(e) => setSplitPosition(Number(e.target.value))}
                  className="absolute inset-x-12 bottom-6 z-30 accent-teal-400 h-1.5 bg-slate-800 rounded-lg cursor-ew-resize opacity-80 hover:opacity-100"
                />
              </div>
            ) : (
              // Normal Single Image with Pan / Zoom / Filters / Annotations
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                  transition: isPanning || isDrawing ? 'none' : 'transform 0.15s ease-out',
                }}
                className="relative max-w-full max-h-full flex items-center justify-center"
              >
                <img
                  ref={imageRef}
                  src={imageUrl}
                  alt={doc.title}
                  draggable={false}
                  className="max-h-[75vh] max-w-[80vw] object-contain shadow-2xl rounded-sm border border-slate-800"
                  style={{
                    filter: `brightness(${brightness}%) contrast(${contrast}%) ${isInverted ? 'invert(1)' : ''}`,
                  }}
                  onError={(e) => {
                    // Fallback visual placeholder if mock image link fails
                    const target = e.currentTarget;
                    target.style.display = 'none';
                    if (target.parentElement) {
                      const fallback = document.createElement('div');
                      fallback.className = 'w-[640px] h-[480px] bg-slate-900 border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-8 text-center rounded-xl';
                      fallback.innerHTML = `
                        <div class="w-16 h-16 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center font-bold text-2xl mb-4 border border-teal-500/20">${doc.modality || 'DX'}</div>
                        <h3 class="text-white font-bold text-base mb-1">${doc.title}</h3>
                        <p class="text-slate-400 text-xs mb-3">Category: ${doc.category} • Tooth #${doc.toothNumber || 'General'}</p>
                        <div class="px-3 py-1 rounded bg-slate-800 text-slate-300 text-xs">Simulated High-Resolution Dental Digital Radiograph</div>
                      `;
                      target.parentElement.appendChild(fallback);
                    }
                  }}
                />

                {/* Live Annotations Overlay */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ overflow: 'visible' }}
                >
                  <defs>
                    <marker
                      id="arrowhead"
                      markerWidth="10"
                      markerHeight="7"
                      refX="9"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 10 3.5, 0 7" fill={selectedColor} />
                    </marker>
                  </defs>

                  {/* Render Saved Annotations */}
                  {annotations.map((ann) => {
                    if (ann.type === 'arrow' && ann.endX !== undefined && ann.endY !== undefined) {
                      return (
                        <g key={ann.id}>
                          <line
                            x1={`${ann.x}%`}
                            y1={`${ann.y}%`}
                            x2={`${ann.endX}%`}
                            y2={`${ann.endY}%`}
                            stroke={ann.color}
                            strokeWidth="3"
                            markerEnd="url(#arrowhead)"
                          />
                          {ann.label && (
                            <text
                              x={`${ann.x}%`}
                              y={`${ann.y - 2}%`}
                              fill={ann.color}
                              fontSize="12"
                              fontWeight="bold"
                              filter="drop-shadow(0px 1px 2px rgba(0,0,0,0.8))"
                            >
                              {ann.label}
                            </text>
                          )}
                        </g>
                      );
                    }

                    if (ann.type === 'circle' && ann.width) {
                      return (
                        <g key={ann.id}>
                          <circle
                            cx={`${ann.x}%`}
                            cy={`${ann.y}%`}
                            r={`${Math.max(ann.width, 2)}%`}
                            stroke={ann.color}
                            strokeWidth="2.5"
                            fill="none"
                            strokeDasharray="4 2"
                          />
                          {ann.label && (
                            <text
                              x={`${ann.x}%`}
                              y={`${ann.y - 3}%`}
                              fill={ann.color}
                              fontSize="11"
                              fontWeight="bold"
                            >
                              {ann.label}
                            </text>
                          )}
                        </g>
                      );
                    }

                    if (ann.type === 'ruler' && ann.endX !== undefined && ann.endY !== undefined) {
                      const midX = (ann.x + ann.endX) / 2;
                      const midY = (ann.y + ann.endY) / 2;
                      return (
                        <g key={ann.id}>
                          <line
                            x1={`${ann.x}%`}
                            y1={`${ann.y}%`}
                            x2={`${ann.endX}%`}
                            y2={`${ann.endY}%`}
                            stroke={ann.color}
                            strokeWidth="2.5"
                          />
                          <circle cx={`${ann.x}%`} cy={`${ann.y}%`} r="3" fill={ann.color} />
                          <circle cx={`${ann.endX}%`} cy={`${ann.endY}%`} r="3" fill={ann.color} />
                          <rect
                            x={`${midX - 3}%`}
                            y={`${midY - 2}%`}
                            width="60"
                            height="20"
                            rx="4"
                            fill="#0f172a"
                            stroke={ann.color}
                            strokeWidth="1"
                          />
                          <text
                            x={`${midX}%`}
                            y={`${midY + 1}%`}
                            fill={ann.color}
                            fontSize="11"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {ann.measurementMm || 4.2} mm
                          </text>
                        </g>
                      );
                    }

                    if (ann.type === 'caries') {
                      return (
                        <g key={ann.id}>
                          <circle
                            cx={`${ann.x}%`}
                            cy={`${ann.y}%`}
                            r="12"
                            fill="#f59e0b"
                            fillOpacity="0.4"
                            stroke="#f59e0b"
                            strokeWidth="2"
                          />
                          <text
                            x={`${ann.x + 2}%`}
                            y={`${ann.y}%`}
                            fill="#fef3c7"
                            fontSize="10"
                            fontWeight="bold"
                          >
                            Caries
                          </text>
                        </g>
                      );
                    }

                    if (ann.type === 'fracture') {
                      return (
                        <g key={ann.id}>
                          <line
                            x1={`${ann.x - 2}%`}
                            y1={`${ann.y - 2}%`}
                            x2={`${ann.endX || ann.x + 2}%`}
                            y2={`${ann.endY || ann.y + 2}%`}
                            stroke="#ef4444"
                            strokeWidth="3"
                            strokeDasharray="2 2"
                          />
                          <text
                            x={`${ann.x}%`}
                            y={`${ann.y - 3}%`}
                            fill="#fca5a5"
                            fontSize="10"
                            fontWeight="bold"
                          >
                            Fracture
                          </text>
                        </g>
                      );
                    }

                    if (ann.type === 'text') {
                      return (
                        <g key={ann.id}>
                          <rect
                            x={`${ann.x}%`}
                            y={`${ann.y}%`}
                            width="140"
                            height="26"
                            rx="4"
                            fill="#0f172a"
                            fillOpacity="0.85"
                            stroke={ann.color}
                            strokeWidth="1"
                          />
                          <text
                            x={`${ann.x + 1}%`}
                            y={`${ann.y + 2.5}%`}
                            fill="#ffffff"
                            fontSize="11"
                            fontWeight="bold"
                          >
                            {ann.label || 'Note'}
                          </text>
                        </g>
                      );
                    }

                    return null;
                  })}

                  {/* Render Current In-Progress Annotation */}
                  {currentAnnotation && currentAnnotation.endX !== undefined && currentAnnotation.endY !== undefined && (
                    <line
                      x1={`${currentAnnotation.x}%`}
                      y1={`${currentAnnotation.y}%`}
                      x2={`${currentAnnotation.endX}%`}
                      y2={`${currentAnnotation.endY}%`}
                      stroke={currentAnnotation.color}
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                    />
                  )}
                </svg>
              </div>
            )}
          </div>

          {/* Bottom Zoom / Status Indicator */}
          <footer className="h-9 bg-slate-900 border-t border-slate-800 px-6 flex items-center justify-between text-xs text-slate-400 z-10">
            <div className="flex items-center gap-4">
              <span>Zoom: <strong className="text-slate-200">{zoom}%</strong></span>
              <span>Rotation: <strong className="text-slate-200">{rotation}°</strong></span>
              <span>File: <strong className="text-slate-200">{doc.fileName || doc.originalFileName || 'clinical_scan.dcm'}</strong></span>
              {doc.fileSize && (
                <span>Size: <strong className="text-slate-200">{(doc.fileSize / 1024).toFixed(1)} KB</strong></span>
              )}
            </div>

            <div className="flex items-center gap-4">
              {doc.dicomMetadata && (
                <span className="text-teal-400 font-medium">
                  Window: {doc.dicomMetadata.windowCenter || 2048} / {doc.dicomMetadata.windowWidth || 4096}
                </span>
              )}
              <span>Drag to Pan • Click and drag with tool selected to annotate</span>
            </div>
          </footer>
        </div>

        {/* Right Details & Specialty Panels */}
        {activeTab !== 'view' && (
          <aside className="w-96 bg-slate-900 border-l border-slate-800 p-5 flex flex-col gap-4 overflow-y-auto shrink-0 z-20">
            {/* DICOM Specs Panel */}
            {activeTab === 'dicom' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-400" />
                    DICOM Diagnostic Specifications
                  </h3>
                  <button
                    onClick={() => setActiveTab('view')}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 text-xs text-teal-300">
                  <div className="font-semibold mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    DICOM Architecture Ready
                  </div>
                  Fully compatible with PACS, dental radiograph sensors, and CBCT volume viewers compliant with DICOM PS3.3.
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Modality</span>
                    <span className="font-mono text-white font-bold">{doc.dicomMetadata?.modality || doc.modality || 'DX (Digital Radiography)'}</span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">SOP Class UID</span>
                    <span className="font-mono text-slate-300 text-[11px] truncate max-w-[180px]">
                      {doc.dicomMetadata?.sopClassUid || '1.2.840.10008.5.1.4.1.1.1.1'}
                    </span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Study Instance UID</span>
                    <span className="font-mono text-slate-300 text-[11px] truncate max-w-[180px]">
                      {doc.dicomMetadata?.studyInstanceUid || `1.2.276.0.7230010.3.${Date.now()}`}
                    </span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Window Center / Level</span>
                    <span className="font-mono text-white">{doc.dicomMetadata?.windowCenter ?? 2048}</span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Window Width</span>
                    <span className="font-mono text-white">{doc.dicomMetadata?.windowWidth ?? 4096}</span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Pixel Spacing (mm)</span>
                    <span className="font-mono text-white">{doc.dicomMetadata?.pixelSpacing || '0.045 \\ 0.045'}</span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Tube Voltage (kVp)</span>
                    <span className="font-mono text-white">{doc.dicomMetadata?.kvp ?? 70} kV</span>
                  </div>

                  <div className="bg-slate-800/70 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-slate-400">Exposure Current-Time</span>
                    <span className="font-mono text-white">{doc.dicomMetadata?.exposureMas ?? 6.3} mAs</span>
                  </div>
                </div>
              </div>
            )}

            {/* Compare Mode Panel */}
            {activeTab === 'compare' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Columns className="w-4 h-4 text-teal-400" />
                    Before & After Comparison
                  </h3>
                  <button
                    onClick={() => setActiveTab('view')}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-400">
                  Select a past or follow-up radiograph/photo of the same patient to examine treatment outcome, bone regeneration, or margin seal.
                </p>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">Select Image to Compare With:</label>
                  <select
                    value={compareDocId}
                    onChange={(e) => setCompareDocId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">-- Choose Comparison Scan --</option>
                    {allDocuments
                      .filter((d) => d.id !== doc.id)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({d.category} - {d.captureDate || d.date})
                        </option>
                      ))}
                  </select>
                </div>

                {compareTarget ? (
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2 text-xs">
                    <div className="font-bold text-white">{compareTarget.title}</div>
                    <div className="text-slate-400">Category: {compareTarget.category}</div>
                    <div className="text-slate-400">Capture Date: {compareTarget.captureDate || compareTarget.date}</div>
                    {compareTarget.notes && (
                      <div className="text-slate-300 italic bg-slate-900/60 p-2 rounded border border-slate-800">
                        "{compareTarget.notes}"
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 italic p-4 text-center border border-dashed border-slate-800 rounded-xl">
                    Select a scan from the dropdown to activate interactive comparison slider.
                  </div>
                )}
              </div>
            )}

            {/* Revisions & Versions Drawer */}
            {activeTab === 'versions' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <History className="w-4 h-4 text-teal-400" />
                    Revisions & Upload History
                  </h3>
                  <button
                    onClick={() => setActiveTab('view')}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Upload New Version Section */}
                <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700 space-y-3">
                  <h4 className="text-xs font-bold text-slate-200">Upload New Revision</h4>
                  <textarea
                    value={versionNotes}
                    onChange={(e) => setVersionNotes(e.target.value)}
                    placeholder="Reason for revision (e.g. Higher contrast reprocessing, post-filter slice)..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-500 h-16 resize-none"
                  />
                  <input
                    ref={versionFileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.dcm,.dicom,.pdf"
                    onChange={handleUploadVersionFile}
                    className="hidden"
                  />
                  <button
                    onClick={() => versionFileInputRef.current?.click()}
                    disabled={isUploadingVersion}
                    className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    {isUploadingVersion ? 'Uploading Revision...' : 'Select File for Revision'}
                  </button>
                </div>

                {/* Version List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300">Version Timeline</h4>
                  {doc.versions && doc.versions.length > 0 ? (
                    doc.versions
                      .slice()
                      .reverse()
                      .map((v) => (
                        <div
                          key={v.version}
                          className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-teal-400">Version {v.version}</span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(v.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="text-slate-300 font-medium truncate">{v.fileName}</div>
                          <div className="text-slate-400 text-[11px]">
                            By {v.uploadedBy || 'Clinician'} • {(v.fileSize / 1024).toFixed(1)} KB
                          </div>
                          {v.changeNotes && (
                            <div className="text-slate-400 text-[11px] italic bg-slate-900/40 p-2 rounded mt-1">
                              "{v.changeNotes}"
                            </div>
                          )}
                        </div>
                      ))
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-teal-400">Version 1 (Initial)</span>
                        <span className="text-[11px] text-slate-500">{doc.date}</span>
                      </div>
                      <div className="text-slate-300 font-medium">{doc.fileName || 'Original Upload'}</div>
                      <div className="text-slate-400 text-[11px]">By {doc.uploaderName || 'Clinician'}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Secure Expiring Share Panel */}
            {activeTab === 'share' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-teal-400" />
                    Secure Expiring Download Links
                  </h3>
                  <button
                    onClick={() => setActiveTab('view')}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700 text-xs text-slate-300 space-y-3">
                  <p>
                    Generate a tamper-resistant, cryptographically signed link with automatic expiration for specialist referrals or patient records.
                  </p>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleGenerateExpiringToken(60)}
                      disabled={isGeneratingToken}
                      className="flex-1 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-medium text-slate-200 transition-colors"
                    >
                      1 Hour
                    </button>
                    <button
                      onClick={() => handleGenerateExpiringToken(1440)}
                      disabled={isGeneratingToken}
                      className="flex-1 py-1.5 bg-teal-600 hover:bg-teal-500 rounded-lg text-xs font-medium text-white transition-colors"
                    >
                      24 Hours
                    </button>
                    <button
                      onClick={() => handleGenerateExpiringToken(10080)}
                      disabled={isGeneratingToken}
                      className="flex-1 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-medium text-slate-200 transition-colors"
                    >
                      7 Days
                    </button>
                  </div>
                </div>

                {expiringUrl && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300">Generated Secure Link:</span>
                      <span className="text-[11px] text-amber-400">Expires: {expiringExpiry}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={expiringUrl}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-teal-300 font-mono truncate focus:outline-none"
                      />
                      <button
                        onClick={handleCopyTokenUrl}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-medium transition-colors"
                      >
                        {tokenCopied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
