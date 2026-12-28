import React, { useEffect, useState } from 'react';
import { Plus, Save, Search, X } from 'lucide-react';
import { api, DepartmentDetail, VisitTypeRow } from '../../services/api';
import { Pagination } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';

const pageSize = 25;
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const card = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';

const blank = (): DepartmentDetail => ({ id: 0, name: '', abbreviation: '', recordStatusId: 1, practiceVisitTypes: [], appointmentVisitTypes: [] });

export const DepartmentCatalog: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<DepartmentDetail[]>([]);
  const [visits, setVisits] = useState<{ practice: VisitTypeRow[]; appointment: VisitTypeRow[] }>({ practice: [], appointment: [] });
  const [editor, setEditor] = useState<DepartmentDetail | null>(null);
  const [error, setError] = useState('');
  const load = async (nextPage = page, nextSearch = search) => {
    const result = await api.searchDepartments(nextSearch, nextPage, pageSize);
    setRows(result.data as DepartmentDetail[]);
    setTotal(result.totalRecords);
  };
  useEffect(() => { load().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.')); }, [page]);
  useEffect(() => { api.departmentVisitTypes().then(setVisits).catch(() => undefined); }, []);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const save = async () => {
    if (!editor) return;
    if (!editor.name.trim()) return setError('Name is required.');
    if (!editor.abbreviation.trim()) return setError('Abbreviation is required.');
    if (editor.abbreviation.trim().length > 6) return setError('Abbreviation allowed maximum 6 characters.');
    try {
      await api.saveDepartment({ ...editor, name: editor.name.trim(), abbreviation: editor.abbreviation.trim().toUpperCase() });
      setEditor(null);
      await load();
    } catch (err: unknown) { setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}><span className="flex-1">Departments</span><span className="text-xs font-normal">{page} of {pages}</span></div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={() => { setError(''); setEditor(blank()); }} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); setPage(1); load(1, search).catch(err => setError(getErrorMessage(err))); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">ID</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Abbreviation</th><th className="px-3 py-2">Status</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={4} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => (
              <tr key={row.id} onClick={() => api.getDepartment(row.id).then(setEditor).catch(err => setError(getErrorMessage(err)))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">
                <td className="px-3 py-2">{row.id}</td>
                <td className="px-3 py-2 font-medium text-slate-900">{row.name}</td>
                <td className="px-3 py-2">{row.abbreviation}</td>
                <td className="px-3 py-2"><span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${row.recordStatusId === 2 ? 'bg-slate-200 text-slate-600' : 'bg-[#05825D] text-white'}`}>{row.recordStatusId === 2 ? 'Inactive' : 'Active'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editor && <Editor row={editor} visits={visits} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
    </div>
  );
};

function Editor({ row, visits, onChange, onClose, onSave }: { row: DepartmentDetail; visits: { practice: VisitTypeRow[]; appointment: VisitTypeRow[] }; onChange: (row: DepartmentDetail) => void; onClose: () => void; onSave: () => void }) {
  const [picker, setPicker] = useState<'status' | 'practice' | 'appointment' | null>(null);
  const [tab, setTab] = useState<'practice' | 'appointment'>('practice');
  const selected = tab === 'practice' ? row.practiceVisitTypes : row.appointmentVisitTypes;
  const choices = tab === 'practice' ? visits.practice : visits.appointment;
  const toggle = (item: VisitTypeRow) => {
    const key = tab === 'practice' ? 'practiceVisitTypes' : 'appointmentVisitTypes';
    const exists = row[key].some(entry => entry.id === item.id);
    onChange({ ...row, [key]: exists ? row[key].filter(entry => entry.id !== item.id) : [...row[key], item] });
  };
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}>
      <div className={`flex h-full ${picker ? 'w-[900px]' : 'w-[700px]'} max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)] transition-[width] duration-200`} onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">Department</span>
          <button type="button" onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824]"><Save size={14} /> Save</button>
          <button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className={picker ? 'grid gap-3 lg:grid-cols-[1fr_220px]' : ''}>
            <div className="space-y-3">
              <div className="grid grid-cols-[120px_1fr] gap-2">
                <label className="block text-xs font-semibold text-slate-700">ID #
                  <input readOnly className={`${fieldClass} mt-1 bg-slate-100 font-normal`} value={row.id ? String(row.id) : 'Auto generate'} />
                </label>
                <label className="block text-xs font-semibold text-slate-700">Status <span className="text-rose-600">*</span>
                  <input className={`${fieldClass} mt-1 font-normal`} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onChange={() => undefined} onFocus={() => setPicker('status')} onBlur={() => setPicker(null)} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">Name <span className="text-rose-600">*</span>
                <input id="department-name" autoFocus={row.id === 0} maxLength={100} className={`${fieldClass} mt-1 font-normal`} value={row.name} onChange={event => onChange({ ...row, name: event.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Abbreviation <span className="text-rose-600">*</span>
                <input id="department-abbreviation" maxLength={6} className={`${fieldClass} mt-1 font-normal`} value={row.abbreviation} onChange={event => onChange({ ...row, abbreviation: event.target.value.toUpperCase() })} />
              </label>
              <div className="flex gap-1">
                <button type="button" onClick={() => setTab('practice')} className={`h-7 px-2 text-xs font-semibold ${tab === 'practice' ? 'bg-[#fff7a1] text-[#053824]' : 'bg-slate-200'}`}>Practice Visit Types</button>
                <button type="button" onClick={() => setTab('appointment')} className={`h-7 px-2 text-xs font-semibold ${tab === 'appointment' ? 'bg-[#fff7a1] text-[#053824]' : 'bg-slate-200'}`}>Appointment Visit Types</button>
              </div>
              <div className="border border-slate-300">
                <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 text-xs font-semibold">
                  <button type="button" className={bar} onClick={() => setPicker(tab)}><Plus size={12} /></button>
                  <span className="w-16">Code</span><span>Description</span>
                </div>
                {selected.length === 0 ? <p className="px-2 py-3 text-xs text-slate-500">None selected.</p> : selected.map(item => (
                  <button key={item.id} type="button" onClick={() => toggle(item)} className="flex w-full border-t px-2 py-1 text-left text-xs hover:bg-[#edf7f2]"><span className="w-16 font-semibold">{item.code}</span><span>{item.description}</span></button>
                ))}
              </div>
            </div>
            {picker === 'status' && (
              <div className={`${card} -mt-2.5`} onMouseDown={event => event.preventDefault()}>
                <div className={titleBar}>Status</div>
                {[1, 2].map(status => <button key={status} type="button" onClick={() => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('department-name')?.focus(), 0); }} className={`block w-full px-3 py-2 text-left text-xs ${(status === 2 ? row.recordStatusId === 2 : row.recordStatusId !== 2) ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'hover:bg-[#edf7f2]'}`}>{status === 2 ? 'Inactive' : 'Active'}</button>)}
              </div>
            )}
            {(picker === 'practice' || picker === 'appointment') && (
              <div className={`${card} -mt-2.5 max-h-80 overflow-y-auto`} onMouseDown={event => event.preventDefault()}>
                <div className={titleBar}>{picker === 'practice' ? 'Practice Visit Types' : 'Appointment Visit Types'}</div>
                {choices.map(item => <button key={item.id} type="button" onClick={() => toggle(item)} className={`block w-full px-3 py-2 text-left text-xs ${selected.some(entry => entry.id === item.id) ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'hover:bg-[#edf7f2]'}`}>{item.code} — {item.description}</button>)}
              </div>
            )}
          </div>
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
    </div>
  );
}
