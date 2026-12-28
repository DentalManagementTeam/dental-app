import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Maximize2, Printer, RefreshCw, Search, Share2, X } from 'lucide-react';
import { Patient } from '../../types/dental';
import { api, EdocIndexedRow } from '../../services/api';

const bar = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const whiteBtn = 'relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#05825D] disabled:opacity-50';
const closeBtn = 'relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white';
const field = 'h-8 w-full rounded-none border border-slate-400 bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#05825D] disabled:bg-slate-50';

function usDate(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}

function unique<T>(rows: T[], key: (row: T) => string) {
  const seen = new Set<string>();
  return rows.filter(row => {
    const id = key(row);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export const EdocsPatientView: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [docs, setDocs] = useState<EdocIndexedRow[]>([]);
  const [dos, setDos] = useState('');
  const [tab, setTab] = useState('');
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [selected, setSelected] = useState<EdocIndexedRow | null>(null);
  const [preview, setPreview] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [fullScreen, setFullScreen] = useState(false);
  const [notice, setNotice] = useState('');
  const previewRef = useRef('');

  useEffect(() => {
    const term = query.trim();
    if (!term || patient) {
      setHits([]);
      return;
    }
    const handle = window.setTimeout(() => {
      api.getPatientsPaged({ search: term, page: 1, pageSize: 8 }).then(page => setHits(page.items)).catch(() => setHits([]));
    }, 300);
    return () => window.clearTimeout(handle);
  }, [query, patient]);

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);

  const visits = useMemo(() => unique(docs, row => row.appointmentId || ''), [docs]);
  const tabs = useMemo(() => unique(docs, row => String(row.tabId || '')), [docs]);
  const titles = useMemo(() => unique(docs.filter(row => !tab || String(row.tabId || '') === tab), row => String(row.documentTitleId || '')), [docs, tab]);
  const providers = useMemo(() => unique(docs, row => row.dentistId || ''), [docs]);
  const doi = dos ? docs.find(row => row.appointmentId === dos)?.visitDate || '' : docs[0]?.visitDate || '';
  const visible = docs.filter(row =>
    (!dos || row.appointmentId === dos) &&
    (!tab || String(row.tabId || '') === tab) &&
    (!title || String(row.documentTitleId || '') === title) &&
    (!provider || row.dentistId === provider));
  const groups = useMemo(() => {
    const map = new Map<string, EdocIndexedRow[]>();
    visible.forEach(row => {
      const key = `${row.visitDate}|${row.visitType}`;
      map.set(key, [...(map.get(key) || []), row]);
    });
    return [...map.entries()];
  }, [visible]);

  const clearPreview = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = '';
    setPreview('');
    setPreviewType('');
  };

  const load = async (row: Patient) => {
    const list = await api.getIndexedEdocs(row.id);
    setDocs(list);
  };

  const choosePatient = async (row: Patient) => {
    setPatient(row);
    setQuery('');
    setHits([]);
    setDos('');
    setTab('');
    setTitle('');
    setProvider('');
    setSelected(null);
    clearPreview();
    try {
      await load(row);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The documents could not be loaded.');
    }
  };

  const reset = () => {
    setDos('');
    setTab('');
    setTitle('');
    setProvider('');
    setSelected(null);
    clearPreview();
  };

  const openDoc = async (row: EdocIndexedRow) => {
    setSelected(row);
    setNotice('');
    clearPreview();
    const token = localStorage.getItem('dentflow_access_token');
    const response = await fetch(`/api/v1/edocs/indexed/${row.id}/content`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) {
      setNotice('This document could not be opened.');
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    previewRef.current = url;
    setPreview(url);
    setPreviewType(row.fileName.toLowerCase().endsWith('.pdf') ? 'pdf' : blob.type);
  };

  const share = async () => {
    if (!selected || !patient) return;
    const text = `${selected.documentTitle} for ${patient.lastName}, ${patient.firstName}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Patient E-docs View', text });
        return;
      } catch { /* The share sheet was closed. */ }
    }
    await navigator.clipboard.writeText(text);
    setNotice('The document details were copied so you can share them.');
  };

  const printPreview = () => {
    if (!preview) return;
    const win = window.open(preview);
    win?.addEventListener('load', () => win.print());
  };

  const patientLine = patient
    ? `${patient.lastName.toUpperCase()}, ${patient.firstName.toUpperCase()}, ${[patient.phone, patient.secondaryPhone, patient.patientNumber, usDate(patient.dateOfBirth)].filter(Boolean).join(', ')}`
    : '';

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden border border-slate-400 bg-white">
      <div className={bar}>
        <h1 className="relative text-[15px] font-bold text-white">Patient E-docs View</h1>
        <button type="button" title="Reset" aria-label="Reset" onClick={reset} className={`${whiteBtn} ml-auto`}><RefreshCw className="h-3.5 w-3.5" /></button>
        <button type="button" title="Close" onClick={() => navigate(-1)} className={closeBtn}><X className="h-4 w-4" /></button>
      </div>
      {notice && (
        <div className="flex items-start justify-between gap-3 border-b border-[#b7e4cc] bg-[#f3fbf7] px-3 py-2 text-sm text-[#053824]">
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice('')} className="text-[#05825D]"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className={`grid min-h-0 flex-1 grid-cols-1 ${fullScreen ? '' : 'lg:grid-cols-[460px_minmax(0,1fr)]'}`}>
        <section className={`flex min-h-0 flex-col border-b border-slate-300 lg:border-b-0 lg:border-r ${fullScreen ? 'hidden' : ''}`}>
          <div className={bar}><span className="relative text-sm font-bold">Documents</span></div>
          <div className="space-y-2 border-b border-slate-200 p-3 text-xs">
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2">
              <label className="font-semibold text-slate-700">Patient</label>
              {patient ? (
                <input value={patientLine} disabled className={field} />
              ) : (
                <div className="relative">
                  <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Last name, first name, phone, account, or DOB" className={field} />
                  <Search className="pointer-events-none absolute right-2 top-2 h-3.5 w-3.5 text-slate-400" />
                  {hits.length > 0 && (
                    <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto border border-slate-300 bg-white shadow-lg">
                      {hits.map(row => (
                        <button key={row.id} type="button" onClick={() => choosePatient(row)} className="block w-full px-2 py-1.5 text-left text-sm hover:bg-[#edf7f2]">
                          <span className="font-semibold">{row.lastName}, {row.firstName}</span>
                          <span className="block text-xs text-slate-500">{row.patientNumber} · {row.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)_auto_auto] items-center gap-2">
              <label className="font-semibold text-slate-700">DOS</label>
              <select value={dos} onChange={event => setDos(event.target.value)} className={field}>
                <option value="">All</option>
                {visits.map(row => <option key={row.appointmentId} value={row.appointmentId || ''}>{usDate(row.visitDate)}</option>)}
              </select>
              <span className="font-semibold text-slate-700">DOI</span>
              <span className="min-w-20 text-slate-800">{usDate(doi)}</span>
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2">
              <label className="font-semibold text-slate-700">Tab</label>
              <select value={tab} onChange={event => { setTab(event.target.value); setTitle(''); }} className={field}>
                <option value="">All</option>
                {tabs.map(row => <option key={row.tabId} value={row.tabId || ''}>{row.tabName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2">
              <label className="font-semibold text-slate-700">Document Title</label>
              <select value={title} onChange={event => setTitle(event.target.value)} className={field}>
                <option value="">All</option>
                {titles.map(row => <option key={row.documentTitleId} value={row.documentTitleId || ''}>{row.documentTitle}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2">
              <label className="font-semibold text-slate-700">Provider <span className="text-rose-600">*</span></label>
              <select value={provider} onChange={event => setProvider(event.target.value)} className={field}>
                <option value="">All</option>
                {providers.map(row => <option key={row.dentistId} value={row.dentistId || ''}>{row.providerName}</option>)}
              </select>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full table-fixed border-collapse text-xs">
              <thead className="sticky top-0 bg-[#e4e7eb] text-left text-slate-700">
                <tr>
                  <th className="w-1/4 px-2 py-1.5 font-semibold">Location</th>
                  <th className="w-[30%] px-2 py-1.5 font-semibold">Document Title</th>
                  <th className="px-2 py-1.5 font-semibold">Provider</th>
                </tr>
              </thead>
              <tbody>
                {groups.map(([key, rows]) => (
                  <React.Fragment key={key}>
                    <tr><td colSpan={3} className="bg-[#eef2f6] px-2 py-1 font-semibold text-slate-800">{usDate(rows[0].visitDate)} {rows[0].visitType}</td></tr>
                    {rows.map(row => (
                      <tr key={row.id} onClick={() => openDoc(row).catch(() => setNotice('This document could not be opened.'))} className={`cursor-pointer ${selected?.id === row.id ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'hover:bg-[#edf7f2]'}`}>
                        <td className="truncate px-2 py-1.5">{row.location}</td>
                        <td className="truncate px-2 py-1.5">{row.documentTitle}</td>
                        <td className="truncate px-2 py-1.5">{row.providerName}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="flex min-h-[280px] flex-col">
          <div className={bar}>
            <span className="relative text-sm font-bold">Document</span>
            <span className="relative ml-auto flex items-center gap-1">
              <button type="button" title="Share" aria-label="Share" disabled={!selected} onClick={() => share().catch(() => setNotice('The document could not be shared.'))} className={whiteBtn}><Share2 className="h-3.5 w-3.5" /></button>
              <button type="button" title="Print" aria-label="Print" disabled={!preview} onClick={printPreview} className={whiteBtn}><Printer className="h-3.5 w-3.5" /></button>
              <button type="button" title="Full screen" aria-label="Full screen" onClick={() => setFullScreen(true)} className={whiteBtn}><Maximize2 className="h-3.5 w-3.5" /></button>
              <button type="button" title="Exit full screen" aria-label="Exit full screen" onClick={() => setFullScreen(false)} className={whiteBtn}><LayoutGrid className="h-3.5 w-3.5" /></button>
            </span>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center bg-white">
            {!preview && <span className="text-sm text-slate-500">No results found</span>}
            {preview && previewType === 'pdf' && <iframe title="Document preview" src={preview} className="h-full w-full" />}
            {preview && previewType.startsWith('image/') && <img src={preview} alt={selected?.documentTitle || 'Document'} className="max-h-full max-w-full object-contain" />}
            {preview && previewType !== 'pdf' && !previewType.startsWith('image/') && <a href={preview} download={selected?.fileName} className="text-sm font-semibold text-[#05825D]">Download {selected?.fileName}</a>}
          </div>
        </section>
      </div>
    </div>
  );
};
