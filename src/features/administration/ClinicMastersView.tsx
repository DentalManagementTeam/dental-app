import React, { useEffect, useState } from 'react';
import { Plus, Save, Search, X } from 'lucide-react';
import { api, DocumentTabRow, DocumentTitleRow, Icd10Detail, NamedId } from '../../services/api';
import { Pagination } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';

const pageSize = 25;
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const card = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';
function Badge({ status }: { status: number }) {
  const active = status !== 2;
  return <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${active ? 'bg-[#05825D] text-white' : 'bg-slate-200 text-slate-600'}`}>{active ? 'Active' : 'Inactive'}</span>;
}

function CatalogList<T extends { id: number }>({ title, columns, rows, page, pages, search, placeholder, onSearch, setSearch, onPage, onAdd, onOpen, error }: {
  title: string; columns: string[]; rows: T[]; page: number; pages: number; search: string; placeholder: string;
  onSearch: () => void; setSearch: (value: string) => void; onPage: (page: number) => void; onAdd: () => void; onOpen: (row: T) => void; error: string;
}) {
  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}><span className="flex-1">{title}</span><span className="text-xs font-normal">{page} of {pages}</span></div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={onAdd} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); onSearch(); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder={placeholder} className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <Pagination page={page} pages={pages} onPageChange={onPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500"><tr>{columns.map(column => <th key={column} className="px-3 py-2">{column}</th>)}</tr></thead>
          <tbody>{rows.length === 0 ? <tr><td colSpan={columns.length} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => <tr key={row.id} onClick={() => onOpen(row)} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">{childrenFor(row)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function childrenFor(row: any) {
  if ('title' in row && !('code' in row)) return (<><td className="px-3 py-2 font-medium">{row.title}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></>);
  if ('code' in row && 'shortDescription' in row) return (<><td className="px-3 py-2 font-medium">{row.code}</td><td className="px-3 py-2">{row.shortDescription}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></>);
  return (<><td className="px-3 py-2">{row.id}</td><td className="px-3 py-2 font-medium">{row.description}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></>);
}

function usePaging(load: (page: number, search: string) => Promise<{ data: any[]; totalRecords: number }>) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  const run = async (nextPage = page, nextSearch = search) => {
    const result = await load(nextPage, nextSearch);
    setRows(result.data);
    setTotal(result.totalRecords);
  };
  useEffect(() => { run().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.')); }, [page]);
  return { search, setSearch, page, setPage, pages: Math.max(1, Math.ceil(total / pageSize)), rows, error, setError, run };
}

export const DocumentTabsView: React.FC = () => {
  const state = usePaging((page, search) => api.searchDocumentTabs(search, page, pageSize));
  const [editor, setEditor] = useState<DocumentTabRow | null>(null);
  const save = async () => {
    if (!editor) return;
    if (!editor.description.trim()) return state.setError('Description is required.');
    try { await api.saveDocumentTab({ ...editor, description: editor.description.trim() }); setEditor(null); await state.run(); } catch (err: unknown) { state.setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return <>
    <CatalogList title="Tab master" columns={['Id', 'Description', 'Status']} {...state} placeholder="Search" onSearch={() => { state.setPage(1); state.run(1, state.search).catch(err => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => { state.setError(''); setEditor({ id: 0, description: '', recordStatusId: 1 }); }} onOpen={row => api.getDocumentTab(row.id).then(setEditor)} error={state.error} rows={state.rows} />
    {editor && <SimpleEditor title="Tab master" label="Description" maxLength={100} value={editor.description} status={editor.recordStatusId} onStatus={recordStatusId => setEditor({ ...editor, recordStatusId })} onValue={description => setEditor({ ...editor, description })} onClose={() => setEditor(null)} onSave={save} />}
  </>;
};

export const DocumentTitlesView: React.FC = () => {
  const state = usePaging((page, search) => api.searchDocumentTitles(search, page, pageSize));
  const [tabs, setTabs] = useState<DocumentTabRow[]>([]);
  const [editor, setEditor] = useState<DocumentTitleRow | null>(null);
  useEffect(() => { api.lookupDocumentTabs().then(setTabs).catch(() => undefined); }, []);
  const save = async () => {
    if (!editor) return;
    if (!editor.title.trim()) return state.setError('Document title is required.');
    if (!editor.documentTabId) return state.setError('Tab name is required.');
    try { await api.saveDocumentTitle({ ...editor, title: editor.title.trim() }); setEditor(null); await state.run(); } catch (err: unknown) { state.setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  const blank: DocumentTitleRow = { id: 0, title: '', documentTabId: 0, attachToBill: false, attachToReferral: false, indexFromBoard: false, patientPortal: false, sensitiveDocument: false, activeDocument: false, yearsToRetain: null, recordStatusId: 1 };
  return <>
    <CatalogList title="Document title masters" columns={['Document Title', 'Status']} {...state} placeholder="Search" onSearch={() => { state.setPage(1); state.run(1, state.search).catch(err => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => { state.setError(''); setEditor(blank); }} onOpen={row => api.getDocumentTitle(row.id).then(setEditor)} error={state.error} rows={state.rows} />
    {editor && <TitleEditor row={editor} tabs={tabs} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
  </>;
};

export const Icd10View: React.FC = () => {
  const state = usePaging((page, search) => api.searchIcd10(search, page, pageSize));
  const [lookups, setLookups] = useState<{ oralSites: NamedId[]; aftercare: NamedId[] }>({ oralSites: [], aftercare: [] });
  const [editor, setEditor] = useState<Icd10Detail | null>(null);
  useEffect(() => { api.icd10Lookups().then(setLookups).catch(() => undefined); }, []);
  const save = async () => {
    if (!editor) return;
    if (!editor.code.trim()) return state.setError('Diagnosis code is required.');
    if (!editor.shortDescription.trim()) return state.setError('Short description is required.');
    if (!editor.longDescription.trim()) return state.setError('Long description is required.');
    try { await api.saveIcd10(editor); setEditor(null); await state.run(); } catch (err: unknown) { state.setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return <>
    <CatalogList title="ICD-10" columns={['Code', 'Short Description', 'Status']} {...state} placeholder="Code or description" onSearch={() => { state.setPage(1); state.run(1, state.search).catch(err => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => { state.setError(''); setEditor({ id: 0, code: '', shortDescription: '', longDescription: '', diagnosisGroupCode: '', isCommonDiagnosis: false, recordStatusId: 1, oralSites: [], aftercare: [] }); }} onOpen={row => api.getIcd10(row.id).then(setEditor)} error={state.error} rows={state.rows} />
    {editor && <IcdEditor row={editor} lookups={lookups} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
  </>;
};

function SimpleEditor({ title, label, maxLength, value, status, onStatus, onValue, onClose, onSave }: { title: string; label: string; maxLength: number; value: string; status: number; onStatus: (status: number) => void; onValue: (value: string) => void; onClose: () => void; onSave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet title={title} wide={open} onClose={onClose} onSave={onSave}>
      <div className={open ? 'grid gap-3 lg:grid-cols-[1fr_220px]' : ''}>
        <div className="space-y-3">
          <PickerField label="Status" value={status === 2 ? 'Inactive' : 'Active'} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
          <label className="block text-xs font-semibold text-slate-700">{label} <span className="text-rose-600">*</span>
            <input id="simple-value" autoFocus maxLength={maxLength} className={`${fieldClass} mt-1 font-normal`} value={value} onChange={event => onValue(event.target.value)} />
          </label>
        </div>
        {open && <StatusList selected={status} onChoose={next => { onStatus(next); setOpen(false); window.setTimeout(() => document.getElementById('simple-value')?.focus(), 0); }} />}
      </div>
    </Sheet>
  );
}

function TitleEditor({ row, tabs, onChange, onClose, onSave }: { row: DocumentTitleRow; tabs: DocumentTabRow[]; onChange: (row: DocumentTitleRow) => void; onClose: () => void; onSave: () => void }) {
  const [picker, setPicker] = useState<'status' | 'tab' | null>(null);
  const tabName = tabs.find(tab => tab.id === row.documentTabId)?.description || row.tabDescription || '';
  const flags: [keyof DocumentTitleRow, string][] = [['attachToBill', 'Attach to Bill'], ['attachToReferral', 'Attach to Referral'], ['indexFromBoard', 'Index from Board'], ['patientPortal', 'Patient portal'], ['sensitiveDocument', 'Sensitive Document'], ['activeDocument', 'Active Document']];
  return (
    <Sheet title="Document title master" wide={picker !== null} onClose={onClose} onSave={onSave}>
      <div className={picker ? 'grid gap-3 lg:grid-cols-[1fr_220px]' : ''}>
        <div className="space-y-3">
          <PickerField label="Status" value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => setPicker('status')} onBlur={() => setPicker(null)} />
          <label className="block text-xs font-semibold text-slate-700">Document Title <span className="text-rose-600">*</span>
            <input id="document-title" autoFocus={row.id === 0} maxLength={100} className={`${fieldClass} mt-1 font-normal`} value={row.title} onChange={event => onChange({ ...row, title: event.target.value })} />
          </label>
          <PickerField label="Tab Name" required empty={!row.documentTabId} value={row.documentTabId ? tabName : ''} onFocus={() => setPicker('tab')} onBlur={() => setPicker(null)} />
          {flags.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between text-xs font-semibold text-slate-700">{label}<Switch on={Boolean(row[key])} onClick={() => onChange({ ...row, [key]: !row[key] })} /></div>
          ))}
          <label className="block text-xs font-semibold text-slate-700">No. of Years to Retain Document
            <input id="retain-years" type="number" min={0} max={99} className={`${fieldClass} mt-1 font-normal`} value={row.yearsToRetain ?? ''} onChange={event => onChange({ ...row, yearsToRetain: event.target.value === '' ? null : Number(event.target.value) })} />
          </label>
        </div>
        {picker === 'status' && <StatusList selected={row.recordStatusId} onChoose={status => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('document-title')?.focus(), 0); }} />}
        {picker === 'tab' && <ChoiceList title="Tab Name" rows={tabs.map(tab => ({ id: tab.id, label: tab.description }))} selected={row.documentTabId} onChoose={id => { const tab = tabs.find(item => item.id === id); onChange({ ...row, documentTabId: id, tabDescription: tab?.description }); setPicker(null); window.setTimeout(() => document.getElementById('retain-years')?.focus(), 0); }} />}
      </div>
    </Sheet>
  );
}

function IcdEditor({ row, lookups, onChange, onClose, onSave }: { row: Icd10Detail; lookups: { oralSites: NamedId[]; aftercare: NamedId[] }; onChange: (row: Icd10Detail) => void; onClose: () => void; onSave: () => void }) {
  const [picker, setPicker] = useState<'status' | 'site' | 'care' | null>(null);
  const [tab, setTab] = useState<'site' | 'care'>('site');
  const toggle = (key: 'oralSites' | 'aftercare', item: NamedId) => {
    const exists = row[key].some(entry => entry.id === item.id);
    onChange({ ...row, [key]: exists ? row[key].filter(entry => entry.id !== item.id) : [...row[key], item] });
  };
  return (
    <Sheet title="ICD-10" wide={picker !== null} onClose={onClose} onSave={onSave}>
      <div className={picker ? 'grid gap-3 lg:grid-cols-[1fr_220px]' : ''}>
        <div className="space-y-3">
          <PickerField label="Status" value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => setPicker('status')} onBlur={() => setPicker(null)} />
          <label className="block text-xs font-semibold text-slate-700">Diagnosis Code <span className="text-rose-600">*</span>
            <input id="icd-code" autoFocus={row.id === 0} maxLength={20} className={`${fieldClass} mt-1 font-normal`} value={row.code} onChange={event => onChange({ ...row, code: event.target.value.toUpperCase() })} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Short Description <span className="text-rose-600">*</span>
            <input id="icd-short" maxLength={300} className={`${fieldClass} mt-1 font-normal`} value={row.shortDescription} onChange={event => onChange({ ...row, shortDescription: event.target.value })} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Long Description <span className="text-rose-600">*</span>
            <textarea id="icd-long" maxLength={300} className="mt-1 h-16 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs" value={row.longDescription} onChange={event => onChange({ ...row, longDescription: event.target.value })} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Diagnosis Group Code
            <input maxLength={20} className={`${fieldClass} mt-1 font-normal`} value={row.diagnosisGroupCode || ''} onChange={event => onChange({ ...row, diagnosisGroupCode: event.target.value })} />
          </label>
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">Common Diagnosis<Switch on={row.isCommonDiagnosis} onClick={() => onChange({ ...row, isCommonDiagnosis: !row.isCommonDiagnosis })} /></div>
          <div className="flex gap-1">
            <button type="button" onClick={() => setTab('site')} className={`h-7 px-2 text-xs font-semibold ${tab === 'site' ? 'bg-[#fff7a1] text-[#053824]' : 'bg-slate-200'}`}>Oral site</button>
            <button type="button" onClick={() => setTab('care')} className={`h-7 px-2 text-xs font-semibold ${tab === 'care' ? 'bg-[#fff7a1] text-[#053824]' : 'bg-slate-200'}`}>Aftercare instruction</button>
          </div>
          <div className="border border-slate-300">
            <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 text-xs font-semibold"><button type="button" className={bar} onClick={() => setPicker(tab === 'site' ? 'site' : 'care')}><Plus size={12} /></button>{tab === 'site' ? 'Oral site' : 'Aftercare instruction'}</div>
            {(tab === 'site' ? row.oralSites : row.aftercare).map(item => <div key={item.id} className="border-t px-2 py-1 text-xs">{item.name}</div>)}
          </div>
        </div>
        {picker === 'status' && <StatusList selected={row.recordStatusId} onChoose={status => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('icd-code')?.focus(), 0); }} />}
        {picker === 'site' && <ChoiceList title="Oral site" rows={lookups.oralSites.map(item => ({ id: item.id, label: item.name }))} selected={0} onChoose={id => { const item = lookups.oralSites.find(entry => entry.id === id); if (item) toggle('oralSites', item); }} />}
        {picker === 'care' && <ChoiceList title="Aftercare instruction" rows={lookups.aftercare.map(item => ({ id: item.id, label: item.name }))} selected={0} onChoose={id => { const item = lookups.aftercare.find(entry => entry.id === id); if (item) toggle('aftercare', item); }} />}
      </div>
    </Sheet>
  );
}

function PickerField({ label, value, required, onFocus, onBlur }: { label: string; value: string; required?: boolean; empty?: boolean; onFocus: () => void; onBlur: () => void }) {
  return <label className="block text-xs font-semibold text-slate-700">{label} {required && <span className="text-rose-600">*</span>}
    <input className={`${fieldClass} mt-1 font-normal`} value={value} onChange={() => undefined} onFocus={onFocus} onBlur={onBlur} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
  </label>;
}
function Switch({ on, onClick }: { on: boolean; onClick: () => void }) {
  return <button type="button" role="switch" aria-checked={on} onClick={onClick} className={`relative h-5 w-9 rounded-full ${on ? 'bg-[#05825D]' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow ${on ? 'left-4' : 'left-0.5'}`} /></button>;
}
function StatusList({ selected, onChoose }: { selected: number; onChoose: (status: number) => void }) {
  return <ChoiceList title="Status" rows={[{ id: 1, label: 'Active' }, { id: 2, label: 'Inactive' }]} selected={selected === 2 ? 2 : 1} onChoose={onChoose} />;
}
function ChoiceList({ title, rows, selected, onChoose }: { title: string; rows: { id: number; label: string }[]; selected: number; onChoose: (id: number) => void }) {
  return <div className={`${card} -mt-2.5 max-h-80 overflow-y-auto`} onMouseDown={event => event.preventDefault()}><div className={titleBar}>{title}</div>{rows.map(row => <button key={row.id} type="button" onClick={() => onChoose(row.id)} className={`block w-full px-3 py-2 text-left text-xs ${selected === row.id ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'hover:bg-[#edf7f2]'}`}>{row.label}</button>)}</div>;
}
function Sheet({ title, wide, onClose, onSave, children }: { title: string; wide: boolean; onClose: () => void; onSave: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}><div className={`flex h-full ${wide ? 'w-[960px]' : 'w-[760px]'} max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)] transition-[width] duration-200`} onMouseDown={event => event.stopPropagation()}><div className={titleBar}><span className="flex-1">{title}</span><button type="button" onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824]"><Save size={14} /> Save</button><button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button></div><div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div><div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" /></div></div>;
}
