import React, { useEffect, useState } from 'react';
import { Plus, Save, Search, X } from 'lucide-react';
import { MacroDescriptionEditor } from './MacroDescriptionEditor';
import { api, MacroSpecialRow } from '../../services/api';
import { Pagination } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';

const pageSize = 25;
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const card = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';

const blank = (): MacroSpecialRow => ({ id: 0, title: '', instruction: '', recordStatusId: 1 });
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').trim();

export const SpecialInstructionsView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<MacroSpecialRow[]>([]);
  const [editor, setEditor] = useState<MacroSpecialRow | null>(null);
  const [error, setError] = useState('');

  const load = async (nextPage = page, nextSearch = search) => {
    setError('');
    const result = await api.searchMacroSpecials(nextSearch, nextPage, pageSize);
    setRows(result.data);
    setTotal(result.totalRecords);
  };

  useEffect(() => {
    load().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.'));
  }, [page]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  const openRow = async (id: number) => {
    setError('');
    try {
      setEditor(await api.getMacroSpecial(id));
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'The record could not be opened.');
    }
  };

  const save = async () => {
    if (!editor) return;
    if (!editor.title.trim()) return setError('Title is required.');
    if (editor.title.trim().length > 60) return setError('Title allowed maximum 60 characters.');
    if (plain(editor.instruction).length === 0) return setError('Instruction is required.');
    setError('');
    try {
      await api.saveMacroSpecial({ id: editor.id || undefined, title: editor.title.trim(), instruction: editor.instruction, recordStatusId: editor.recordStatusId === 2 ? 2 : 1 });
      setEditor(null);
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'The record could not be saved.');
    }
  };

  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}>
          <span className="flex-1">Special instructions</span>
          <span className="text-xs font-normal">{page} of {pages}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={() => { setError(''); setEditor(blank()); }} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); setPage(1); load(1, search).catch(err => setError(getErrorMessage(err))); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Title</th><th className="px-3 py-2">Status</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={2} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => (
              <tr key={row.id} onClick={() => openRow(row.id)} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">
                <td className="px-3 py-2 font-medium text-slate-900">{row.title}</td>
                <td className="px-3 py-2"><span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${row.recordStatusId === 2 ? 'bg-slate-200 text-slate-600' : 'bg-[#05825D] text-white'}`}>{row.recordStatusId === 2 ? 'Inactive' : 'Active'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editor && <Editor row={editor} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />}
    </div>
  );
};

function Editor({ row, onChange, onClose, onSave }: {
  row: MacroSpecialRow;
  onChange: (row: MacroSpecialRow) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const [picker, setPicker] = useState(false);
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}>
      <div className={`flex h-full ${picker ? 'w-[960px]' : 'w-[760px]'} max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)] transition-[width] duration-200`} onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">Special instruction</span>
          <button type="button" onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824]"><Save size={14} /> Save</button>
          <button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className={picker ? 'grid gap-3 lg:grid-cols-[1fr_220px]' : ''}>
            <div className="space-y-3">
              <div className="grid grid-cols-[1fr_160px] gap-3">
                <label className="block text-xs font-semibold text-slate-700">Title <span className="text-rose-600">*</span>
                  <input autoFocus={row.id === 0} maxLength={60} className={`${fieldClass} mt-1 font-normal`} value={row.title} onChange={event => onChange({ ...row, title: event.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-slate-700">Status <span className="text-rose-600">*</span>
                  <input className={`${fieldClass} mt-1 font-normal`} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onChange={() => undefined} onFocus={() => setPicker(true)} onBlur={() => setPicker(false)} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">Instruction <span className="text-rose-600">*</span>
                <div className="mt-1 font-normal"><MacroDescriptionEditor id="special-instruction" label="Instruction" tokens={false} value={row.instruction} onChange={instruction => onChange({ ...row, instruction })} /></div>
              </label>
            </div>
            {picker && (
              <div className={`${card} -mt-2.5`} onMouseDown={event => event.preventDefault()}>
                <div className={titleBar}>Status</div>
                {['Active', 'Inactive'].map(label => (
                  <button key={label} type="button" onClick={() => { onChange({ ...row, recordStatusId: label === 'Inactive' ? 2 : 1 }); setPicker(false); window.setTimeout(() => document.getElementById('special-instruction')?.focus(), 0); }} className={`block w-full px-3 py-2 text-left text-xs ${(label === 'Inactive' ? row.recordStatusId === 2 : row.recordStatusId !== 2) ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'hover:bg-[#edf7f2]'}`}>{label}</button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
    </div>
  );
}
