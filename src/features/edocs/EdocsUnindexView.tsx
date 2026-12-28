import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Tag, X } from 'lucide-react';
import { Patient } from '../../types/dental';
import { api, EdocIndexedRow } from '../../services/api';

const bar = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const whiteBtn = 'relative inline-flex h-7 items-center justify-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50';
const closeBtn = 'relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white';
const field = 'h-8 w-full rounded-none border border-slate-400 bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#05825D]';

function usDate(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}

export const EdocsUnindexView: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [docs, setDocs] = useState<EdocIndexedRow[]>([]);
  const [selected, setSelected] = useState<EdocIndexedRow | null>(null);
  const [preview, setPreview] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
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

  const groups = useMemo(() => {
    const map = new Map<string, EdocIndexedRow[]>();
    docs.forEach(row => {
      const key = `${row.visitDate}|${row.visitType}`;
      map.set(key, [...(map.get(key) || []), row]);
    });
    return [...map.entries()];
  }, [docs]);

  const loadDocs = async (row: Patient) => {
    const list = await api.getIndexedEdocs(row.id);
    setDocs(list);
  };

  const choosePatient = async (row: Patient) => {
    setPatient(row);
    setQuery(`${row.lastName}, ${row.firstName}`);
    setHits([]);
    setSelected(null);
    clearPreview();
    try {
      await loadDocs(row);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The documents could not be loaded.');
    }
  };

  const clearPreview = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = '';
    setPreview('');
    setPreviewType('');
  };

  const clearPatient = () => {
    setPatient(null);
    setQuery('');
    setDocs([]);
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

  const unindex = async () => {
    if (!selected || !patient || busy) return;
    setBusy(true);
    setNotice('');
    try {
      await api.unindexEdoc(selected.id);
      setNotice(`${selected.documentTitle} is back in the Un Index folder.`);
      setSelected(null);
      clearPreview();
      await loadDocs(patient);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The document could not be un-indexed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden border border-slate-400 bg-white">
      <div className={bar}>
        <h1 className="relative text-[15px] font-bold text-white">E-Docs Unindexing</h1>
        <button type="button" disabled={!selected || busy} onClick={unindex} className={`${whiteBtn} ml-auto`}><Tag className="h-4 w-4" />Un-Index</button>
        <button type="button" title="Close" onClick={() => navigate(-1)} className={closeBtn}><X className="h-4 w-4" /></button>
      </div>
      {notice && (
        <div className="flex items-start justify-between gap-3 border-b border-[#b7e4cc] bg-[#f3fbf7] px-3 py-2 text-sm text-[#053824]">
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice('')} className="text-[#05825D]"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[420px_minmax(0,1fr)]">
        <section className="flex min-h-0 flex-col border-b border-slate-300 lg:border-b-0 lg:border-r">
          <div className={bar}>
            <span className="relative text-sm font-bold">Documents</span>
          </div>
          <div className="border-b border-slate-200 p-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Patient</label>
            {patient ? (
              <div className="flex items-start gap-2 text-xs text-slate-800">
                <p className="min-w-0 flex-1">
                  <span className="font-semibold">{patient.lastName.toUpperCase()}, {patient.firstName.toUpperCase()}</span>
                  {', '}{[patient.phone, patient.secondaryPhone, patient.patientNumber, usDate(patient.dateOfBirth)].filter(Boolean).join(', ')}
                </p>
                <button type="button" title="Clear patient" aria-label="Clear patient" onClick={clearPatient} className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-rose-500 text-white"><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <div className="flex gap-1">
                <div className="relative min-w-0 flex-1">
                  <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Last name, first name, phone, account, or DOB" className={field} />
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
                <button type="button" title="Search" aria-label="Search" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#05825D] text-white"><Search className="h-3.5 w-3.5" /></button>
              </div>
            )}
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
                    <tr>
                      <td colSpan={3} className="bg-[#eef2f6] px-2 py-1 font-semibold text-slate-800">{usDate(rows[0].visitDate)} {rows[0].visitType}</td>
                    </tr>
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
            <span className="relative truncate text-sm font-bold">{selected ? selected.documentTitle : 'Document'}</span>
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
