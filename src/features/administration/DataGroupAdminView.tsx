import React, { useEffect, useState } from 'react';
import { Plus, Save, Search, X } from 'lucide-react';
import { Pagination, RecordStatusBadge } from '../../components/ui';
import { api, GroupDataRow, GroupTypeRow } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const pageSize = 25;
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';
export const GroupTypesView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<GroupTypeRow[]>([]);
  const [editor, setEditor] = useState<GroupTypeRow | null>(null);
  const [error, setError] = useState('');
  const load = async (nextPage = page, nextSearch = search) => {
    const result = await api.searchGroupTypes(nextSearch, nextPage, pageSize);
    setRows(result.data);
    setTotal(result.totalRecords);
  };
  useEffect(() => { load().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.')); }, [page]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const save = async () => {
    if (!editor) return;
    if (!editor.description.trim()) return setError('Description is required.');
    if (editor.description.trim().length > 50) return setError('Description allowed maximum 50 characters.');
    setError('');
    try {
      await api.saveGroupType({ ...editor, description: editor.description.trim() });
      setEditor(null);
      await load();
    } catch (err: unknown) { setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}><span className="flex-1">Group types</span><span className="text-xs font-normal">{page} of {pages}</span></div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={() => { setError(''); setEditor({ id: 0, description: '', isAllowDelete: false, recordStatusId: 1 }); }} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); setPage(1); load(1, search).catch(err => setError(getErrorMessage(err))); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">ID</th><th className="px-3 py-2">Description</th><th className="px-3 py-2">Allow Delete</th><th className="px-3 py-2">Status</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={4} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => (
              <tr key={row.id} onClick={() => api.getGroupType(row.id).then(setEditor).catch(err => setError(getErrorMessage(err)))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">
                <td className="px-3 py-2">{row.id}</td>
                <td className="px-3 py-2 font-medium text-slate-900">{row.description}</td>
                <td className="px-3 py-2">{row.isAllowDelete ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2"><RecordStatusBadge status={row.recordStatusId} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editor && <TypeEditor row={editor} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
    </div>
  );
};

function TypeEditor({ row, onChange, onClose, onSave }: { row: GroupTypeRow; onChange: (row: GroupTypeRow) => void; onClose: () => void; onSave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet title="Group type" sideTitle={open ? 'Status' : undefined} onClose={onClose} onSave={onSave} side={open ? <ChoiceRows rows={[{ id: 1, label: 'Active' }, { id: 2, label: 'Inactive' }]} selected={row.recordStatusId === 2 ? 2 : 1} onChoose={status => { onChange({ ...row, recordStatusId: status }); setOpen(false); window.setTimeout(() => document.getElementById('group-type-description')?.focus(), 0); }} /> : undefined}>
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700">Status <span className="text-rose-600">*</span>
          <input className={`${fieldClass} mt-1 font-normal`} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onChange={() => undefined} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">Description <span className="text-rose-600">*</span>
          <input id="group-type-description" autoFocus={row.id === 0} maxLength={50} className={`${fieldClass} mt-1 font-normal`} value={row.description} onChange={event => onChange({ ...row, description: event.target.value })} />
        </label>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">Allow Delete
          <button type="button" role="switch" aria-checked={row.isAllowDelete} onClick={() => onChange({ ...row, isAllowDelete: !row.isAllowDelete })} className={`relative h-5 w-9 rounded-full ${row.isAllowDelete ? 'bg-[#05825D]' : 'bg-slate-300'}`}>
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow ${row.isAllowDelete ? 'left-4' : 'left-0.5'}`} />
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export const GroupDataView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [typeId, setTypeId] = useState(0);
  const [types, setTypes] = useState<GroupTypeRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<GroupDataRow[]>([]);
  const [editor, setEditor] = useState<GroupDataRow | null>(null);
  const [error, setError] = useState('');
  const load = async (nextPage = page, nextSearch = search, nextType = typeId) => {
    const result = await api.searchGroupData(nextSearch, nextPage, pageSize, nextType);
    setRows(result.data);
    setTotal(result.totalRecords);
  };
  useEffect(() => { load().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.')); api.lookupGroupTypes().then(setTypes).catch(() => undefined); }, [page, typeId]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const save = async () => {
    if (!editor) return;
    if (!editor.dataGroupTypeId) return setError('Group type is required.');
    if (!editor.description.trim()) return setError('Description is required.');
    if (editor.description.trim().length > 150) return setError('Description allowed maximum 150 characters.');
    if (editor.sequenceNumber != null && (editor.sequenceNumber < 0 || editor.sequenceNumber > 99999)) return setError('Sequence number allowed maximum 5 digits.');
    setError('');
    try {
      await api.saveGroupData({ ...editor, description: editor.description.trim() });
      setEditor(null);
      await load();
    } catch (err: unknown) { setError(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}><span className="flex-1">Group data</span><span className="text-xs font-normal">{page} of {pages}</span></div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={() => { setError(''); setEditor({ id: 0, dataGroupTypeId: 0, description: '', sequenceNumber: null, recordStatusId: 1 }); }} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); setPage(1); load(1, search, typeId).catch(err => setError(getErrorMessage(err))); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Group data" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <select value={typeId} onChange={event => { setTypeId(Number(event.target.value)); setPage(1); }} className={`${fieldClass} max-w-52`}>
            <option value={0}>All group types</option>
            {types.map(type => <option key={type.id} value={type.id}>{type.description}</option>)}
          </select>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Description</th><th className="px-3 py-2">Group Type Id</th><th className="px-3 py-2">Group Type Description</th><th className="px-3 py-2">Sequence Number</th><th className="px-3 py-2">Status</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => (
              <tr key={row.id} onClick={() => api.getGroupData(row.id).then(setEditor).catch(err => setError(getErrorMessage(err)))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">
                <td className="px-3 py-2 font-medium text-slate-900">{row.description}</td>
                <td className="px-3 py-2">{row.dataGroupTypeId}</td>
                <td className="px-3 py-2">{row.groupTypeDescription || '—'}</td>
                <td className="px-3 py-2">{row.sequenceNumber ?? '—'}</td>
                <td className="px-3 py-2"><RecordStatusBadge status={row.recordStatusId} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editor && <DataEditor row={editor} types={types} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
    </div>
  );
};

function DataEditor({ row, types, onChange, onClose, onSave }: { row: GroupDataRow; types: GroupTypeRow[]; onChange: (row: GroupDataRow) => void; onClose: () => void; onSave: () => void }) {
  const [picker, setPicker] = useState<'status' | 'type' | null>(null);
  const typeName = types.find(type => type.id === row.dataGroupTypeId)?.description || row.groupTypeDescription || '';
  return (
    <Sheet title="Group data" sideTitle={picker === 'status' ? 'Status' : picker === 'type' ? 'Group Type' : undefined} onClose={onClose} onSave={onSave} side={
      picker === 'status' ? <ChoiceRows rows={[{ id: 1, label: 'Active' }, { id: 2, label: 'Inactive' }]} selected={row.recordStatusId === 2 ? 2 : 1} onChoose={status => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('group-data-type')?.focus(), 0); }} />
      : picker === 'type' ? <ChoiceRows rows={types.map(type => ({ id: type.id, label: type.description }))} selected={row.dataGroupTypeId} onChoose={id => { const type = types.find(item => item.id === id); if (!type) return; onChange({ ...row, dataGroupTypeId: type.id, groupTypeDescription: type.description }); setPicker(null); window.setTimeout(() => document.getElementById('group-data-description')?.focus(), 0); }} />
      : undefined
    }>
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700">Record Status <span className="text-rose-600">*</span>
          <input className={`${fieldClass} mt-1 font-normal`} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onChange={() => undefined} onFocus={() => setPicker('status')} onBlur={() => setPicker(null)} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">Group Type <span className="text-rose-600">*</span>
          <input id="group-data-type" autoFocus={row.id === 0} className={`${fieldClass} mt-1 font-normal`} value={row.dataGroupTypeId ? typeName : ''} onChange={() => undefined} onFocus={() => setPicker('type')} onBlur={() => setPicker(null)} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">Description <span className="text-rose-600">*</span>
          <input id="group-data-description" maxLength={150} className={`${fieldClass} mt-1 font-normal`} value={row.description} onChange={event => onChange({ ...row, description: event.target.value })} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">Sequence Number
          <input type="number" min={0} max={99999} className={`${fieldClass} mt-1 font-normal`} value={row.sequenceNumber ?? ''} onChange={event => onChange({ ...row, sequenceNumber: event.target.value === '' ? null : Number(event.target.value) })} />
        </label>
      </div>
    </Sheet>
  );
}

function ChoiceRows({ rows, selected, onChoose }: { rows: { id: number; label: string }[]; selected: number; onChoose: (id: number) => void }) {
  return (
    <div className="max-h-[70vh] overflow-y-auto bg-white py-0.5">
      {rows.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div> : rows.map((row, index) => {
        const on = row.id === selected;
        return <button key={row.id} type="button" onClick={() => onChoose(row.id)} className={`mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824] ${on ? 'bg-[#d4f5e4] font-semibold shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 === 1 ? 'bg-[#edf7f2] hover:bg-[#d4f5e4]' : 'bg-[#f7fff9] hover:bg-[#d4f5e4]'}`}>{row.label}</button>;
      })}
    </div>
  );
}

function Sheet({ title, side, sideTitle, onClose, onSave, children }: { title: string; side?: React.ReactNode; sideTitle?: string; onClose: () => void; onSave: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}>
      <div className="flex h-full w-max max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)]" onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">{title}</span>
          <button type="button" onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824]"><Save size={14} /> Save</button>
          <button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="min-h-0 w-[600px] shrink-0 overflow-y-auto p-3">{children}</div>
          {side && <div className="flex w-[260px] shrink-0 flex-col self-start border-l border-slate-200 bg-white pt-1" onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}><div className={titleBar}>{sideTitle}</div>{side}</div>}
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
    </div>
  );
}
