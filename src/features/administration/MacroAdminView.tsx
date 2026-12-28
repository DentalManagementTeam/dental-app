import React, { useEffect, useState } from 'react';
import { Plus, Save, Search, X } from 'lucide-react';
import { Pagination, RecordStatusBadge } from '../../components/ui';
import { MacroDescriptionEditor } from './MacroDescriptionEditor';
import {
  api,
  MacroFieldGroupRow,
  MacroFieldGroupValueRow,
  MacroFieldRow,
  MacroGroupRow,
  MacroMasterRow,
  MacroParameterRow,
  MacroSpecialRow,
} from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const sections = ['Macro Groups', 'Macro Fields', 'Macro Field Groups', 'Macro Master', 'Special Instructions'] as const;
type Section = (typeof sections)[number];
const pageSize = 25;
const matchTypes = ['', 'Like', 'In', 'Equal'];
const statusOptions = [{ id: 1, label: 'Active' }, { id: 2, label: 'Inactive' }];
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const card = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';

type Editor =
  | { kind: 'group'; row: MacroGroupRow }
  | { kind: 'field'; row: MacroFieldRow }
  | { kind: 'fieldGroup'; row: MacroFieldGroupRow }
  | { kind: 'master'; row: MacroMasterRow }
  | { kind: 'special'; row: MacroSpecialRow }
  | null;

export const MacroCatalogScreen: React.FC<{ section: Section; activeBranchId: string }> = ({ section, activeBranchId }) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<any[]>([]);
  const [groups, setGroups] = useState<MacroGroupRow[]>([]);
  const [groupFilter, setGroupFilter] = useState(0);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<Editor>(null);

  const load = async (nextPage = page, nextSearch = search, nextSection = section, nextGroup = groupFilter) => {
    setError('');
    if (nextSection === 'Macro Groups') {
      const result = await api.searchMacroGroups(nextSearch, nextPage, pageSize);
      setRows(result.data);
      setTotal(result.totalRecords);
      setGroups(result.data);
    } else if (nextSection === 'Macro Fields') {
      const result = await api.searchMacroFields(nextSearch, nextPage, pageSize);
      setRows(result.data);
      setTotal(result.totalRecords);
    } else if (nextSection === 'Macro Field Groups') {
      const result = await api.searchMacroFieldGroups(nextSearch, nextPage, pageSize);
      setRows(result.data);
      setTotal(result.totalRecords);
    } else if (nextSection === 'Macro Master') {
      const [result, groupPage] = await Promise.all([
        api.searchMacroMasters(nextSearch, nextPage, pageSize, nextGroup || undefined),
        api.searchMacroGroups('', 1, 100),
      ]);
      setRows(result.data);
      setTotal(result.totalRecords);
      setGroups(groupPage.data);
    } else {
      const result = await api.searchMacroSpecials(nextSearch, nextPage, pageSize);
      setRows(result.data);
      setTotal(result.totalRecords);
    }
  };

  useEffect(() => {
    load().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.'));
  }, [section, page, groupFilter]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  const openNew = () => {
    if (section === 'Macro Groups') setEditor({ kind: 'group', row: { id: 0, name: '', recordStatusId: 1 } });
    if (section === 'Macro Fields') setEditor({ kind: 'field', row: { id: 0, name: '', description: '', query: '', recordStatusId: 1, parameters: [] } });
    if (section === 'Macro Field Groups') setEditor({ kind: 'fieldGroup', row: { id: 0, name: '', recordStatusId: 1, values: [] } });
    if (section === 'Macro Master') setEditor({ kind: 'master', row: { id: 0, macroGroupId: 0, macroName: '', description: '', groupName: '', recordStatusId: 1 } });
    if (section === 'Special Instructions') setEditor({ kind: 'special', row: { id: 0, title: '', instruction: '', recordStatusId: 1 } });
  };

  const openRow = async (row: any) => {
    setError('');
    try {
      if (section === 'Macro Groups') setEditor({ kind: 'group', row });
      if (section === 'Macro Fields') setEditor({ kind: 'field', row: await api.getMacroField(row.id) });
      if (section === 'Macro Field Groups') setEditor({ kind: 'fieldGroup', row: await api.getMacroFieldGroup(row.id) });
      if (section === 'Macro Master') {
        if (groups.length === 0) {
          const groupPage = await api.searchMacroGroups('', 1, 100);
          setGroups(groupPage.data);
        }
        setEditor({ kind: 'master', row: await api.getMacroMaster(row.id) });
      }
      if (section === 'Special Instructions') setEditor({ kind: 'special', row: await api.getMacroSpecial(row.id) });
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'The record could not be opened.');
    }
  };

  const save = async () => {
    if (!editor) return;
    setError('');
    try {
      if (editor.kind === 'group') {
        if (!editor.row.name.trim()) throw new Error('Field name is required.');
        await api.saveMacroGroup({ id: editor.row.id || undefined, name: editor.row.name, recordStatusId: editor.row.recordStatusId, branchId: activeBranchId });
      }
      if (editor.kind === 'field') {
        if (!editor.row.name.trim() || !editor.row.description.trim() || !editor.row.query.trim()) throw new Error('Field name, description, and query are required.');
        await api.saveMacroField({ id: editor.row.id || undefined, name: editor.row.name, description: editor.row.description, query: editor.row.query, recordStatusId: editor.row.recordStatusId, branchId: activeBranchId, parameters: (editor.row.parameters || []).map(item => ({ id: item.id || undefined, parameter: item.parameter, type: item.type })) });
      }
      if (editor.kind === 'fieldGroup') {
        if (!editor.row.name.trim() || !(editor.row.values || []).some(item => item.groupValue.trim())) throw new Error('Field name and at least one group value are required.');
        await api.saveMacroFieldGroup({ id: editor.row.id || undefined, name: editor.row.name, recordStatusId: editor.row.recordStatusId, branchId: activeBranchId, values: (editor.row.values || []).map(item => ({ id: item.id || undefined, groupValue: item.groupValue, qty: Number(item.qty) || 1 })) });
      }
      if (editor.kind === 'master') {
        if (!editor.row.macroGroupId || !editor.row.macroName.trim() || !editor.row.description.trim()) throw new Error('Macro type, macro name, and description are required.');
        await api.saveMacroMaster({ id: editor.row.id || undefined, macroGroupId: editor.row.macroGroupId, macroName: editor.row.macroName, description: editor.row.description, recordStatusId: editor.row.recordStatusId, branchId: activeBranchId });
      }
      if (editor.kind === 'special') {
        if (!editor.row.title.trim() || !editor.row.instruction.trim()) throw new Error('Title and instruction are required.');
        await api.saveMacroSpecial({ id: editor.row.id || undefined, title: editor.row.title, instruction: editor.row.instruction, recordStatusId: editor.row.recordStatusId });
      }
      setEditor(null);
      await load();
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'The record could not be saved.');
    }
  };

  const columns = section === 'Macro Master'
    ? ['Macro Group', 'Name', 'Status']
    : section === 'Macro Fields'
      ? ['Field Name', 'Query', 'Status']
      : section === 'Special Instructions'
        ? ['Title', 'Status']
        : ['Field Name', 'Status'];

  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}>
          <span className="flex-1">{section}</span>
          <span className="text-xs font-normal">{page} of {pages}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={openNew} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); setPage(1); load(1, search).catch(err => setError(getErrorMessage(err))); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          {section === 'Macro Master' && (
            <select value={groupFilter} onChange={event => { setGroupFilter(Number(event.target.value)); setPage(1); }} className={`${fieldClass} max-w-52`}>
              <option value={0}>All macro groups</option>
              {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          )}
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{columns.map(column => <th key={column} className="px-3 py-2">{column}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={columns.length} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : rows.map(row => (
              <tr key={row.id} onClick={() => openRow(row)} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]">
                {section === 'Macro Master' && <td className="px-3 py-2">{row.groupName || '—'}</td>}
                <td className="px-3 py-2 font-medium text-slate-900">{section === 'Special Instructions' ? row.title : section === 'Macro Master' ? row.macroName : row.name}</td>
                {section === 'Macro Fields' && <td className="max-w-xs truncate px-3 py-2 text-slate-600">{row.query || '—'}</td>}
                <td className="px-3 py-2"><RecordStatusBadge status={row.recordStatusId} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editor && (
        <EditorSheet editor={editor} groups={groups} onChange={setEditor} onClose={() => setEditor(null)} onSave={save} />
      )}
    </div>
  );
};

type Picker = { kind: 'macroType' } | { kind: 'status' } | { kind: 'parameter'; index: number } | null;

function EditorSheet({ editor, groups, onChange, onClose, onSave }: {
  editor: Exclude<Editor, null>;
  groups: MacroGroupRow[];
  onChange: (editor: Editor) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const [picker, setPicker] = useState<Picker>(null);
  const title = editor.kind === 'group' ? 'Macro Group' : editor.kind === 'field' ? 'Macro Field' : editor.kind === 'fieldGroup' ? 'Macro Field Group' : editor.kind === 'master' ? 'Macro Master' : 'Special Instruction';
  const statusLabel = editor.row.recordStatusId === 2 ? 'Inactive' : 'Active';
  const closePicker = () => setPicker(null);
  const finishPick = (nextId?: string) => {
    setPicker(null);
    window.setTimeout(() => {
      if (nextId) document.getElementById(nextId)?.focus();
      else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    }, 0);
  };
  const chooseStatus = (recordStatusId: number) => {
    onChange(withStatus(editor, recordStatusId));
    const next = editor.kind === 'field' ? 'field-description' : editor.kind === 'fieldGroup' && (editor.row.values || []).length > 0 ? 'group-value-0' : editor.kind === 'master' ? 'macro-name' : editor.kind === 'special' ? 'special-instruction' : undefined;
    finishPick(next);
  };
  const sideTitle = picker?.kind === 'macroType' ? 'Macro Type' : picker?.kind === 'status' ? 'Status' : picker?.kind === 'parameter' ? 'Type' : '';
  const sideRows = picker?.kind === 'macroType'
    ? groups.map(group => ({ id: group.id, label: group.name, selected: editor.kind === 'master' && editor.row.macroGroupId === group.id, onChoose: () => { if (editor.kind !== 'master') return; onChange({ kind: 'master', row: { ...editor.row, macroGroupId: group.id, groupName: group.name } }); finishPick('macro-name'); } }))
    : picker?.kind === 'status'
      ? statusOptions.map(option => ({ id: option.id, label: option.label, selected: (editor.row.recordStatusId === 2 ? 2 : 1) === option.id, onChoose: () => chooseStatus(option.id) }))
      : picker?.kind === 'parameter' && editor.kind === 'field'
        ? matchTypes.slice(1).map((label, typeIndex) => ({ id: typeIndex + 1, label, selected: (editor.row.parameters || [])[picker.index]?.type === typeIndex + 1, onChoose: () => { const parameters = (editor.row.parameters || []).map((item, itemIndex) => itemIndex === picker.index ? { ...item, type: typeIndex + 1 } : item); onChange({ kind: 'field', row: { ...editor.row, parameters } }); finishPick(parameters[picker.index + 1] ? `parameter-name-${picker.index + 1}` : undefined); } }))
        : [];
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}>
      <div className="flex h-full w-max max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)]" onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">{title}</span>
          <button type="button" onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824]"><Save size={14} /> Save</button>
          <button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="min-h-0 w-[600px] shrink-0 overflow-y-auto p-3">
            <div>
          {editor.kind === 'group' && (
            <div className="grid grid-cols-[1fr_160px] gap-3">
              <Label text="Field Name" required><input className={fieldClass} value={editor.row.name} onChange={event => onChange({ kind: 'group', row: { ...editor.row, name: event.target.value } })} /></Label>
              <StatusField label={statusLabel} onOpen={() => setPicker({ kind: 'status' })} onClose={closePicker} />
            </div>
          )}
          {editor.kind === 'field' && (
            <div className="space-y-3">
              <div className="grid grid-cols-[1fr_160px] gap-3">
                <Label text="Field Name" required><input className={fieldClass} value={editor.row.name} onChange={event => onChange({ kind: 'field', row: { ...editor.row, name: event.target.value } })} /></Label>
                <StatusField label={statusLabel} onOpen={() => setPicker({ kind: 'status' })} onClose={closePicker} />
              </div>
              <Label text="Description" required><input id="field-description" className={fieldClass} maxLength={100} value={editor.row.description} onChange={event => onChange({ kind: 'field', row: { ...editor.row, description: event.target.value } })} /></Label>
              <Label text="Query" required>
                <textarea className="min-h-24 w-full rounded-md border border-slate-300 px-2 py-1 text-xs" value={editor.row.query} onChange={event => onChange({ kind: 'field', row: { ...editor.row, query: event.target.value } })} />
                <span className="text-[11px] text-slate-500">Stored with the field. This screen does not run the query.</span>
              </Label>
              <ParameterTable rows={editor.row.parameters || []} onChange={parameters => onChange({ kind: 'field', row: { ...editor.row, parameters } })} onOpenType={index => setPicker({ kind: 'parameter', index })} onCloseType={closePicker} />
            </div>
          )}
          {editor.kind === 'fieldGroup' && (
            <div className="space-y-3">
              <div className="grid grid-cols-[1fr_160px] gap-3">
                <Label text="Field Name" required><input className={fieldClass} value={editor.row.name} onChange={event => onChange({ kind: 'fieldGroup', row: { ...editor.row, name: event.target.value } })} /></Label>
                <StatusField label={statusLabel} onOpen={() => setPicker({ kind: 'status' })} onClose={closePicker} />
              </div>
              <ValueTable rows={editor.row.values || []} onChange={values => onChange({ kind: 'fieldGroup', row: { ...editor.row, values } })} />
            </div>
          )}
          {editor.kind === 'master' && (
            <div className="space-y-3">
              <div className="grid grid-cols-[1fr_160px] gap-3">
                <Label text="Macro Type" required>
                  <PickerInput autoFocus={editor.row.id === 0} value={editor.row.macroGroupId ? (groups.find(group => group.id === editor.row.macroGroupId)?.name || editor.row.groupName || '') : ''} onOpen={() => setPicker({ kind: 'macroType' })} onClose={closePicker} />
                </Label>
                <StatusField label={statusLabel} onOpen={() => setPicker({ kind: 'status' })} onClose={closePicker} />
              </div>
              <Label text="Macro Name" required><input id="macro-name" className={fieldClass} value={editor.row.macroName} onChange={event => onChange({ kind: 'master', row: { ...editor.row, macroName: event.target.value } })} /></Label>
              <Label text="Description" required><MacroDescriptionEditor value={editor.row.description} onChange={description => onChange({ kind: 'master', row: { ...editor.row, description } })} /></Label>
            </div>
          )}
          {editor.kind === 'special' && (
            <div className="space-y-3">
              <div className="grid grid-cols-[1fr_160px] gap-3">
                <Label text="Title" required><input className={fieldClass} maxLength={60} value={editor.row.title} onChange={event => onChange({ kind: 'special', row: { ...editor.row, title: event.target.value } })} /></Label>
                <StatusField label={statusLabel} onOpen={() => setPicker({ kind: 'status' })} onClose={closePicker} />
              </div>
              <Label text="Instruction" required><MacroDescriptionEditor id="special-instruction" label="Instruction" tokens={false} value={editor.row.instruction} onChange={instruction => onChange({ kind: 'special', row: { ...editor.row, instruction } })} /></Label>
            </div>
          )}
            </div>
          </div>
          {picker && (
            <div className="flex w-[260px] shrink-0 flex-col self-start border-l border-slate-200 bg-white pt-1" onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}>
              <div className={titleBar}>{sideTitle}</div>
              <div className="max-h-[70vh] overflow-y-auto bg-white py-0.5">
                {sideRows.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div> : sideRows.map((row, index) => (
                  <button key={row.id} type="button" onClick={row.onChoose} className={`mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824] ${row.selected ? 'bg-[#d4f5e4] font-semibold shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 === 1 ? 'bg-[#edf7f2] hover:bg-[#d4f5e4]' : 'bg-[#f7fff9] hover:bg-[#d4f5e4]'}`}>{row.label}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
    </div>
  );
}

function Label({ text, required, children }: { text: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {text}{required && <span className="text-rose-600"> *</span>}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  );
}

function withStatus(editor: Exclude<Editor, null>, recordStatusId: number): Editor {
  if (editor.kind === 'group') return { kind: 'group', row: { ...editor.row, recordStatusId } };
  if (editor.kind === 'field') return { kind: 'field', row: { ...editor.row, recordStatusId } };
  if (editor.kind === 'fieldGroup') return { kind: 'fieldGroup', row: { ...editor.row, recordStatusId } };
  if (editor.kind === 'master') return { kind: 'master', row: { ...editor.row, recordStatusId } };
  return { kind: 'special', row: { ...editor.row, recordStatusId } };
}

function PickerInput({ value, autoFocus, onOpen, onClose }: { value: string; autoFocus?: boolean; onOpen: () => void; onClose: () => void }) {
  return <input autoFocus={autoFocus} className={fieldClass} value={value} onChange={() => undefined} onFocus={onOpen} onBlur={onClose} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} />;
}

function StatusField({ label, onOpen, onClose }: { label: string; onOpen: () => void; onClose: () => void }) {
  return <Label text="Status" required><PickerInput value={label} onOpen={onOpen} onClose={onClose} /></Label>;
}

function ParameterTable({ rows, onChange, onOpenType, onCloseType }: { rows: MacroParameterRow[]; onChange: (rows: MacroParameterRow[]) => void; onOpenType: (index: number) => void; onCloseType: () => void }) {
  return (
    <div className={card}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-2 py-1 text-xs font-semibold">Parameters <span className="text-rose-600">*</span>
        <button type="button" onClick={() => onChange([...rows, { id: 0, macroFieldId: 0, parameter: '', type: 3 }])} className={bar}><Plus size={12} /></button>
      </div>
      <table className="w-full text-xs">
        <thead><tr className="text-left text-slate-500"><th className="px-2 py-1">Parameter</th><th className="px-2 py-1">Type</th><th /></tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-slate-100">
              <td className="p-1"><input id={`parameter-name-${index}`} className={fieldClass} value={row.parameter} onChange={event => onChange(rows.map((item, itemIndex) => itemIndex === index ? { ...item, parameter: event.target.value } : item))} /></td>
              <td className="p-1"><PickerInput value={matchTypes[row.type] || ''} onOpen={() => onOpenType(index)} onClose={onCloseType} /></td>
              <td className="p-1"><button type="button" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))} className="text-rose-700">Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ValueTable({ rows, onChange }: { rows: MacroFieldGroupValueRow[]; onChange: (rows: MacroFieldGroupValueRow[]) => void }) {
  return (
    <div className={card}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-2 py-1 text-xs font-semibold">Group Data <span className="text-rose-600">*</span>
        <button type="button" onClick={() => onChange([...rows, { id: 0, macroFieldGroupId: 0, groupValue: '', qty: 1 }])} className={bar}><Plus size={12} /></button>
      </div>
      <table className="w-full text-xs">
        <thead><tr className="text-left text-slate-500"><th className="px-2 py-1">Group Value</th><th className="px-2 py-1">Qty</th><th /></tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-slate-100">
              <td className="p-1"><input id={`group-value-${index}`} className={fieldClass} value={row.groupValue} onChange={event => onChange(rows.map((item, itemIndex) => itemIndex === index ? { ...item, groupValue: event.target.value } : item))} /></td>
              <td className="p-1"><input type="number" min="0" step="0.01" className={fieldClass} value={row.qty} onChange={event => onChange(rows.map((item, itemIndex) => itemIndex === index ? { ...item, qty: Number(event.target.value) } : item))} /></td>
              <td className="p-1"><button type="button" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))} className="text-rose-700">Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
