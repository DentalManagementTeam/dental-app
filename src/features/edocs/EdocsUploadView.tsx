import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, FileText, Folder, FolderPlus, Maximize2, Minimize2, Printer, RefreshCw, Search, Tag, Trash2, Upload, X } from 'lucide-react';
import { Patient } from '../../types/dental';
import { api, DocumentTitleRow, EdocFolder, EdocVisit } from '../../services/api';

const bar = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const whiteBtn = 'relative inline-flex h-7 items-center justify-center gap-1 rounded-md bg-white text-xs font-bold text-[#05825D] disabled:opacity-50';
const closeBtn = 'relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white disabled:opacity-40';

const field = 'h-8 w-full rounded-none border border-slate-400 bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#05825D]';
const label = 'mb-1 block text-xs font-semibold text-slate-700';

function usDate(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export const EdocsUploadView: React.FC = () => {
  const navigate = useNavigate();
  const [folders, setFolders] = useState<EdocFolder[]>([]);
  const [query, setQuery] = useState('');
  const [folderId, setFolderId] = useState<number | null>(null);
  const [fileId, setFileId] = useState<number | null>(null);
  const [preview, setPreview] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [naming, setNaming] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [confirm, setConfirm] = useState<'file' | 'folder' | null>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef('');

  const [patientQuery, setPatientQuery] = useState('');
  const [patientHits, setPatientHits] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [visits, setVisits] = useState<EdocVisit[]>([]);
  const [visitId, setVisitId] = useState('');
  const [dentists, setDentists] = useState<{ id: string; name: string }[]>([]);
  const [dentistId, setDentistId] = useState('');
  const [titles, setTitles] = useState<DocumentTitleRow[]>([]);
  const [titleId, setTitleId] = useState('');
  const [docDate, setDocDate] = useState(today);
  const [keywords, setKeywords] = useState('');

  const load = async () => {
    const tree = await api.getEdocTree();
    setFolders(tree.folders);
  };

  useEffect(() => {
    load().catch(error => setNotice(error instanceof Error ? error.message : 'The folders could not be loaded.'));
    api.getDentists().then(rows => setDentists(rows.map(row => ({ id: row.id, name: row.fullName })))).catch(() => setDentists([]));
    api.searchDocumentTitles('', 1, 200).then(page => setTitles(page.data.filter(row => row.activeDocument && row.recordStatusId === 1))).catch(() => setTitles([]));
  }, []);

  useEffect(() => {
    const term = patientQuery.trim();
    if (!term || patient) {
      setPatientHits([]);
      return;
    }
    const handle = window.setTimeout(() => {
      api.getPatientsPaged({ search: term, page: 1, pageSize: 8 })
        .then(page => setPatientHits(page.items))
        .catch(() => setPatientHits([]));
    }, 300);
    return () => window.clearTimeout(handle);
  }, [patientQuery, patient]);

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return folders;
    const keep = new Set<number>();
    folders.forEach(folder => {
      const hit = folder.name.toLowerCase().includes(term) || folder.files.some(file => file.name.toLowerCase().includes(term));
      if (!hit) return;
      let current: EdocFolder | undefined = folder;
      while (current) {
        keep.add(current.id);
        current = folders.find(item => item.id === current?.parentId);
      }
    });
    return folders.filter(folder => keep.has(folder.id)).map(folder => ({
      ...folder,
      files: folder.files.filter(file => folder.name.toLowerCase().includes(term) || file.name.toLowerCase().includes(term)),
    }));
  }, [folders, query]);

  const selectedFile = folders.flatMap(folder => folder.files).find(file => file.id === fileId) || null;
  const visit = visits.find(item => item.id === visitId) || null;
  const canIndex = !!selectedFile && !!patient && !!visitId && !!dentistId && !!titleId && !!docDate && !busy;

  const showFile = async (id: number, name: string) => {
    setFileId(id);
    setNotice('');
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    setPreview('');
    const token = localStorage.getItem('dentflow_access_token');
    const response = await fetch(`/api/v1/edocs/files/${id}/content`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) {
      setNotice('This file could not be opened.');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    previewRef.current = url;
    setPreview(url);
    setPreviewType(name.toLowerCase().endsWith('.pdf') ? 'pdf' : blob.type);
  };

  const choosePatient = async (row: Patient) => {
    setPatient(row);
    setPatientQuery(`${row.lastName}, ${row.firstName}`);
    setPatientHits([]);
    setVisitId('');
    const rows = await api.getEdocVisits(row.id).catch(() => [] as EdocVisit[]);
    setVisits(rows);
    if (rows[0]) {
      setVisitId(rows[0].id);
      setDocDate(rows[0].date || today());
      if (rows[0].dentistId) setDentistId(rows[0].dentistId);
    }
  };

  const clearPatient = () => {
    setPatient(null);
    setPatientQuery('');
    setVisits([]);
    setVisitId('');
  };

  const createFolder = async () => {
    const name = folderName.trim();
    if (!name) return;
    setBusy(true);
    try {
      await api.createEdocFolder(name, folderId);
      setFolderName('');
      setNaming(false);
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The folder could not be created.');
    } finally {
      setBusy(false);
    }
  };

  const upload = async (list: FileList | null) => {
    if (!folderId) {
      setNotice('Select a folder before uploading.');
      return;
    }
    if (!list || list.length === 0) return;
    setBusy(true);
    setNotice('');
    try {
      const result = await api.uploadEdocFiles(folderId, Array.from(list));
      if (result.errors.length) setNotice(result.errors.join(' '));
      await load();
      const first = result.files[0];
      if (first) await showFile(first.id, first.name);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The upload failed.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = async () => {
    setBusy(true);
    setNotice('');
    try {
      if (confirm === 'file' && fileId) {
        await api.deleteEdocFile(fileId);
        setFileId(null);
        if (previewRef.current) URL.revokeObjectURL(previewRef.current);
        previewRef.current = '';
        setPreview('');
      } else if (confirm === 'folder' && folderId) {
        await api.deleteEdocFolder(folderId);
        setFolderId(null);
      }
      setConfirm(null);
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The item could not be deleted.');
    } finally {
      setBusy(false);
    }
  };

  const index = async () => {
    if (!canIndex || !fileId || !patient) return;
    setBusy(true);
    setNotice('');
    try {
      const saved = await api.indexEdoc({
        fileId,
        patientId: patient.id,
        appointmentId: visitId,
        dentistId,
        documentTitleId: Number(titleId),
        docDate,
        keywords: keywords.trim(),
      });
      setFileId(null);
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = '';
      setPreview('');
      setKeywords('');
      setNotice(`${saved.documentTitle} is now on ${saved.patientName}'s chart.`);
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The document could not be indexed.');
    } finally {
      setBusy(false);
    }
  };

  const renderFolder = (folder: EdocFolder, depth: number) => {
    const children = visible.filter(item => item.parentId === folder.id);
    return (
      <div key={folder.id}>
        <button
          type="button"
          onClick={() => { setFolderId(folder.id); setFileId(null); setConfirm(null); }}
          className={`flex h-7 w-full items-center gap-1 pr-2 text-left text-sm ${folderId === folder.id && !fileId ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'text-slate-700 hover:bg-[#edf7f2]'}`}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <ChevronRight className="h-3.5 w-3.5 shrink-0 rotate-90" />
          <Folder className="h-3.5 w-3.5 shrink-0 text-[#05825D]" />
          <span className="truncate">{folder.name}</span>
        </button>
        {folder.files.map(file => (
          <button
            key={file.id}
            type="button"
            onClick={() => { setFolderId(folder.id); setConfirm(null); showFile(file.id, file.name).catch(() => setNotice('This file could not be opened.')); }}
            className={`flex h-7 w-full items-center gap-1 pr-2 text-left text-sm ${fileId === file.id ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'text-slate-600 hover:bg-[#edf7f2]'}`}
            style={{ paddingLeft: 28 + depth * 14 }}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">{file.name}</span>
          </button>
        ))}
        {children.map(child => renderFolder(child, depth + 1))}
      </div>
    );
  };

  const printPreview = () => {
    if (!preview) return;
    const win = window.open(preview);
    win?.addEventListener('load', () => win.print());
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden border border-slate-400 bg-white">
      <div className={bar}>
        <h1 className="relative text-[15px] font-bold text-white">E-Docs Uploading</h1>
        <button type="button" disabled={!canIndex} onClick={index} className={`${whiteBtn} ml-auto px-2`}><Tag className="h-4 w-4" />Index</button>
        <button type="button" title="Close" onClick={() => navigate(-1)} className={closeBtn}><X className="h-4 w-4" /></button>
      </div>
      {notice && (
        <div className="flex items-start justify-between gap-3 border-b border-[#b7e4cc] bg-[#f3fbf7] px-3 py-2 text-sm text-[#053824]">
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice('')} className="text-[#05825D]"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className={`grid min-h-0 flex-1 grid-cols-1 ${fullScreen ? '' : 'lg:grid-cols-[280px_minmax(0,1fr)_320px]'}`}>
        <section className={`flex min-h-0 flex-col border-b border-slate-300 lg:border-b-0 lg:border-r ${fullScreen ? 'hidden' : ''}`}>
          <div className={bar}>
            <span className="relative text-sm font-bold">Directories / Files</span>
            <span className="relative ml-auto flex items-center gap-1">
              <button type="button" title="Upload files" aria-label="Upload files" onClick={() => fileRef.current?.click()} className={`${whiteBtn} w-7`}><Upload className="h-3.5 w-3.5" /></button>
              <button type="button" title="Refresh" aria-label="Refresh" onClick={() => load().catch(error => setNotice(error instanceof Error ? error.message : 'The folders could not be loaded.'))} className={`${whiteBtn} w-7`}><RefreshCw className="h-3.5 w-3.5" /></button>
              <button type="button" title="New folder" aria-label="New folder" onClick={() => setNaming(true)} className={`${whiteBtn} w-7`}><FolderPlus className="h-3.5 w-3.5" /></button>
              <button type="button" title="Delete" aria-label="Delete" disabled={!fileId && !folderId} onClick={() => setConfirm(fileId ? 'file' : 'folder')} className={closeBtn}><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          </div>
          <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,.webp,.bmp,.dcm,.zip" className="hidden" onChange={event => upload(event.target.files)} />
          {naming && (
            <div className="flex gap-1 border-b border-slate-200 p-2">
              <input value={folderName} onChange={event => setFolderName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') createFolder(); }} placeholder="Folder name" className={field} autoFocus />
              <button type="button" onClick={createFolder} disabled={busy} className="h-8 shrink-0 bg-[#05825D] px-2 text-xs font-semibold text-white">Add</button>
            </div>
          )}
          {confirm && (
            <div className="flex items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-2 py-2 text-xs text-rose-800">
              <span>Delete this {confirm}?</span>
              <span className="flex gap-1">
                <button type="button" onClick={() => setConfirm(null)} className="h-7 bg-white px-2 font-semibold text-slate-700">No</button>
                <button type="button" onClick={remove} className="h-7 bg-rose-600 px-2 font-semibold text-white">Yes</button>
              </span>
            </div>
          )}
          <div className="relative border-b border-slate-200 p-2">
            <Search className="pointer-events-none absolute left-4 top-4 h-3.5 w-3.5 text-slate-400" />
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" className={`${field} pl-7`} />
          </div>
          <div className="min-h-0 flex-1 overflow-auto py-1">
            {visible.filter(folder => folder.parentId == null).map(folder => renderFolder(folder, 0))}
          </div>
        </section>

        <section className="flex min-h-[280px] flex-col border-b border-slate-300 lg:border-b-0 lg:border-r">
          <div className={bar}>
            <span className="relative truncate text-sm font-bold">{selectedFile ? selectedFile.name : 'Document'}</span>
            <span className="relative ml-auto flex items-center gap-1">
              <button type="button" title="Print" aria-label="Print" disabled={!preview} onClick={printPreview} className={`${whiteBtn} w-7`}><Printer className="h-3.5 w-3.5" /></button>
              <button type="button" title={fullScreen ? 'Exit full screen' : 'Full screen'} aria-label={fullScreen ? 'Exit full screen' : 'Full screen'} onClick={() => setFullScreen(value => !value)} className={`${whiteBtn} w-7`}>{fullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}</button>
            </span>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center bg-white">
            {!preview && <span className="text-sm text-slate-500">No results found</span>}
            {preview && previewType === 'pdf' && <iframe title="Document preview" src={preview} className="h-full w-full" />}
            {preview && previewType.startsWith('image/') && <img src={preview} alt={selectedFile?.name || 'Document'} className="max-h-full max-w-full object-contain" />}
            {preview && previewType !== 'pdf' && !previewType.startsWith('image/') && <a href={preview} download={selectedFile?.name} className="text-sm font-semibold text-[#05825D]">Download {selectedFile?.name}</a>}
          </div>
        </section>

        <section className={`flex min-h-0 flex-col ${fullScreen ? 'hidden' : ''}`}>
          <div className={bar}>
            <span className="relative text-sm font-bold">Patient & Visit</span>
            <button type="button" disabled={!canIndex} onClick={index} className={`${whiteBtn} ml-auto px-2`}><Tag className="h-4 w-4" />Index</button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
            <div>
              <label className={label}>Patient <span className="text-rose-600">*</span></label>
              <div className="flex gap-1">
                <div className="relative min-w-0 flex-1">
                  <input value={patientQuery} onChange={event => { setPatientQuery(event.target.value); if (patient) { setPatient(null); setVisits([]); setVisitId(''); } }} placeholder="Last name, first name, phone, account, or DOB" className={field} />
                  {patientHits.length > 0 && (
                    <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto border border-slate-300 bg-white shadow-lg">
                      {patientHits.map(row => (
                        <button key={row.id} type="button" onClick={() => choosePatient(row)} className="block w-full px-2 py-1.5 text-left text-sm hover:bg-[#edf7f2]">
                          <span className="font-semibold">{row.lastName}, {row.firstName}</span>
                          <span className="block text-xs text-slate-500">{row.patientNumber} · {row.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button type="button" title="Search" aria-label="Search" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#05825D] text-white"><Search className="h-3.5 w-3.5" /></button>
                <button type="button" title="Clear patient" aria-label="Clear patient" onClick={clearPatient} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-3.5 w-3.5" /></button>
              </div>
              {patient && (
                <div className="mt-2 bg-[#e4e7eb] px-2 py-1.5 text-xs text-slate-800">
                  <div className="font-semibold">{patient.lastName.toUpperCase()}, {patient.firstName.toUpperCase()}</div>
                  <div>{[patient.phone, patient.secondaryPhone].filter(Boolean).join(', ')}</div>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    <div><span className="font-semibold">Check-in #:</span> {visit?.checkInNumber || ''}</div>
                    <div><span className="font-semibold">Incident #:</span> {visit?.incidentNumber ?? ''}</div>
                    <div><span className="font-semibold">DOI:</span> {visit ? usDate(visit.date) : ''}</div>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className={label}>Date of Service <span className="text-rose-600">*</span></label>
              <select value={visitId} onChange={event => { const next = visits.find(item => item.id === event.target.value); setVisitId(event.target.value); if (next) { setDocDate(next.date || docDate); if (next.dentistId) setDentistId(next.dentistId); } }} className={field}>
                <option value="">Select a visit</option>
                {visits.map(item => <option key={item.id} value={item.id}>{usDate(item.date)} {item.startTime} · {item.type}</option>)}
              </select>
              <div className="mt-2 bg-[#e4e7eb] px-2 py-1.5 text-xs text-slate-800">
                <span className="font-semibold">Visit:</span> {visit?.type || ''}
              </div>
            </div>
            <div>
              <label className={label}>Provider <span className="text-rose-600">*</span></label>
              <select value={dentistId} onChange={event => setDentistId(event.target.value)} className={field}>
                <option value="">Select a provider</option>
                {dentists.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Document Title <span className="text-rose-600">*</span></label>
              <select value={titleId} onChange={event => setTitleId(event.target.value)} className={field}>
                <option value="">Select a document title</option>
                {titles.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Document Date <span className="text-rose-600">*</span></label>
              <input type="date" value={docDate} onChange={event => setDocDate(event.target.value)} className={field} />
            </div>
            <div>
              <label className={label}>Keywords</label>
              <input value={keywords} maxLength={200} onChange={event => setKeywords(event.target.value)} className={field} />
            </div>
            <p className="text-xs text-slate-500">Indexing files the document on the patient chart under Imaging & X-Rays and removes it from this landing folder.</p>
          </div>
        </section>
      </div>
    </div>
  );
};
