import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Eye, EyeOff, Pencil, Plus, RotateCcw, Save, Search, TriangleAlert, X } from 'lucide-react';
import { AccessGroupDetail, AccessPolicyDetail, AccessTreeNode, api, DepartmentRow, UserProfileDetail } from '../../services/api';
import { Pagination } from '../../components/ui';
import { Branch } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

const pageSize = 25;
const fieldClass = 'h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900 focus:bg-white focus:outline-none [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_white] [&:-webkit-autofill]:[-webkit-text-fill-color:#0f172a]';
const titleBar = 'flex h-10 shrink-0 items-center gap-2 bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
const card = 'rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const bar = 'inline-flex h-8 items-center gap-1 rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] px-3 text-xs font-semibold text-[#053824]';

function Badge({ status }: { status: number }) {
  const active = status !== 2;
  return <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${active ? 'bg-[#05825D] text-white' : 'bg-slate-200 text-slate-600'}`}>{active ? 'Active' : 'Inactive'}</span>;
}

function useList<T>(loader: (page: number, search: string) => Promise<{ data: T[]; totalRecords: number }>) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<T[]>([]);
  const [error, setError] = useState('');
  const run = async (nextPage = page, nextSearch = search) => {
    const result = await loader(nextPage, nextSearch);
    setRows(result.data);
    setTotal(result.totalRecords);
  };
  useEffect(() => { run().catch(err => setError(getErrorMessage(err) || 'The list could not be loaded.')); }, [page]);
  return { search, setSearch, page, setPage, pages: Math.max(1, Math.ceil(total / pageSize)), rows, error, setError, run };
}

function ListFrame({ title, page, pages, search, setSearch, onSearch, onPage, onAdd, columns, children, error }: {
  title: string; page: number; pages: number; search: string; setSearch: (value: string) => void; onSearch: () => void; onPage: (page: number) => void; onAdd: () => void; columns: string[]; children: React.ReactNode; error: string;
}) {
  return (
    <div className="space-y-3">
      {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}
      <div className="overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
        <div className={titleBar}><span className="flex-1">{title}</span><span className="text-xs font-normal">{page} of {pages}</span></div>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2">
          <button type="button" onClick={onAdd} className={bar}><Plus size={14} /> Add</button>
          <form className="flex min-w-48 flex-1 gap-1" onSubmit={event => { event.preventDefault(); onSearch(); }}>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={fieldClass} />
            <button className={bar}><Search size={14} /></button>
          </form>
          <Pagination page={page} pages={pages} onPageChange={onPage} />
        </div>
        <table className="w-full text-left text-[13px]"><thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500"><tr>{columns.map(column => <th key={column} className="px-3 py-2">{column}</th>)}</tr></thead><tbody>{children}</tbody></table>
      </div>
    </div>
  );
}

const samePolicy = (a: AccessPolicyDetail, b: AccessPolicyDetail) => {
  const ids = (row: AccessPolicyDetail) => [...row.permissionIds].sort((x, y) => x - y).join(',');
  return a.name.trim() === b.name.trim() && a.description.trim() === b.description.trim() && a.recordStatusId === b.recordStatusId && ids(a) === ids(b);
};
const sameNumbers = (a: number[], b: number[]) => [...a].sort((x, y) => x - y).join(',') === [...b].sort((x, y) => x - y).join(',');
const sameTexts = (a: string[], b: string[]) => [...a].sort().join(',') === [...b].sort().join(',');
const sameGroup = (a: AccessGroupDetail, b: AccessGroupDetail) => a.code.trim().toUpperCase() === b.code.trim().toUpperCase() && a.description.trim() === b.description.trim() && a.recordStatusId === b.recordStatusId && sameNumbers(a.policyIds, b.policyIds);
const sameProfile = (a: UserProfileDetail, b: UserProfileDetail) => a.firstName.trim() === b.firstName.trim() && a.lastName.trim() === b.lastName.trim() && (a.initials || '').trim() === (b.initials || '').trim() && (a.title || '').trim() === (b.title || '').trim() && a.loginId.trim() === b.loginId.trim() && a.email.trim().toLowerCase() === b.email.trim().toLowerCase() && (a.phone || '').trim() === (b.phone || '').trim() && (a.cellPhone || '').trim() === (b.cellPhone || '').trim() && a.department.trim() === b.department.trim() && a.accessGroupId === b.accessGroupId && a.defaultBranchKey === b.defaultBranchKey && a.recordStatusId === b.recordStatusId && (a.password || '') === (b.password || '') && sameTexts(a.branchKeys, b.branchKeys);
const copyGroup = (row: AccessGroupDetail): AccessGroupDetail => ({ ...row, policyIds: [...row.policyIds] });
const copyProfile = (row: UserProfileDetail): UserProfileDetail => ({ ...row, branchKeys: [...row.branchKeys] });

export const UserPoliciesView: React.FC = () => {
  const state = useList((page, search) => api.searchAccessPolicies(search, page, pageSize));
  const [editor, setEditor] = useState<AccessPolicyDetail | null>(null);
  const [original, setOriginal] = useState<AccessPolicyDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [tree, setTree] = useState<AccessTreeNode[] | null>(null);
  const [treeError, setTreeError] = useState('');
  useEffect(() => { api.getPolicyTree().then(setTree).catch(err => setTreeError(getErrorMessage(err) || 'The permission list could not be loaded.')); }, []);
  const open = (row: AccessPolicyDetail, edit: boolean) => { state.setError(''); setNotice(''); setEditor(row); setOriginal(row); setEditing(edit); };
  const save = async () => {
    if (!editor || !original || !editing) return;
    if (editor.id > 0 && samePolicy(editor, original)) return setNotice('No changes found.');
    if (!editor.name.trim()) return setNotice('Name is required.');
    if (!editor.description.trim()) return setNotice('Description is required.');
    try { await api.saveAccessPolicy(editor); setEditor(null); await state.run(); } catch (err: unknown) { setNotice(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return <>
    <ListFrame title="User policies" columns={['Name', 'Description', 'Status']} {...state} onSearch={() => { state.setPage(1); state.run(1, state.search).catch((err: any) => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => open({ id: 0, name: '', description: '', recordStatusId: 1, permissionIds: [] }, true)}>
      {state.rows.length === 0 ? <tr><td colSpan={3} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : state.rows.map(row => (
        <tr key={row.id} onClick={() => api.getAccessPolicy(row.id).then(detail => open(detail, false)).catch(err => state.setError(getErrorMessage(err) || 'The record could not be loaded.'))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]"><td className="px-3 py-2 font-medium">{row.name}</td><td className="px-3 py-2">{row.description}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></tr>
      ))}
    </ListFrame>
    {editor && original && <PolicyEditor row={editor} editing={editing} dirty={!samePolicy(editor, original)} notice={notice} tree={tree} treeError={treeError}
      onChange={next => { setNotice(''); setEditor(next); }}
      onEdit={() => { setNotice(''); setEditing(true); }}
      onReset={() => { setNotice(''); setEditor(original); }}
      onClose={() => setEditor(null)} onSave={save} />}
  </>;
};

export const UserGroupsView: React.FC = () => {
  const state = useList((page, search) => api.searchAccessGroups(search, page, pageSize));
  const [policies, setPolicies] = useState<{ id: number; name: string }[]>([]);
  const [editor, setEditor] = useState<AccessGroupDetail | null>(null);
  const [original, setOriginal] = useState<AccessGroupDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [askClose, setAskClose] = useState(false);
  useEffect(() => { api.lookupAccessPolicies().then(rows => setPolicies(rows.map(row => ({ id: row.id, name: row.name })))).catch(() => undefined); }, []);
  const open = (row: AccessGroupDetail, edit: boolean) => { const copy = copyGroup(row); state.setError(''); setNotice(''); setAskClose(false); setEditor(copy); setOriginal(copyGroup(row)); setEditing(edit); };
  const close = () => {
    if (editor && original && editing && !sameGroup(editor, original)) { setAskClose(true); return; }
    setAskClose(false); setEditor(null);
  };
  const save = async () => {
    if (!editor || !original || !editing) return;
    setAskClose(false);
    if (editor.id > 0 && sameGroup(editor, original)) return setNotice('No changes found.');
    if (!editor.code.trim()) return setNotice('Code is required.');
    if (!editor.description.trim()) return setNotice('Description is required.');
    if (editor.policyIds.length === 0) return setNotice('Select at least one user policy.');
    try { await api.saveAccessGroup(editor); setNotice(''); setEditor(null); await state.run(); } catch (err: unknown) { setNotice(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return <>
    <ListFrame title="User groups" columns={['Code', 'Description', 'Status']} {...state} onSearch={() => { state.setPage(1); state.run(1, state.search).catch((err: any) => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => open({ id: 0, code: '', description: '', roleName: '', recordStatusId: 1, policyIds: [] }, true)}>
      {state.rows.length === 0 ? <tr><td colSpan={3} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : state.rows.map(row => (
        <tr key={row.id} onClick={() => api.getAccessGroup(row.id).then(detail => open(detail, false)).catch(err => state.setError(getErrorMessage(err) || 'The record could not be loaded.'))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]"><td className="px-3 py-2 font-medium">{row.code}</td><td className="px-3 py-2">{row.description}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></tr>
      ))}
    </ListFrame>
    {editor && original && <GroupEditor row={editor} policies={policies} editing={editing} dirty={!sameGroup(editor, original)} notice={notice} askClose={askClose} onChange={next => { setNotice(''); setAskClose(false); setEditor(next); }} onEdit={() => { setNotice(''); setAskClose(false); setEditing(true); }} onReset={() => { setNotice(''); setAskClose(false); setEditor(copyGroup(original)); }} onClose={close} onDiscard={() => { setAskClose(false); setEditor(null); }} onStay={() => setAskClose(false)} onSave={save} />}
  </>;
};

export const UserProfilesView: React.FC = () => {
  const state = useList((page, search) => api.searchUserProfiles(search, page, pageSize));
  const [groups, setGroups] = useState<{ id: number; code: string; description: string }[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [editor, setEditor] = useState<UserProfileDetail | null>(null);
  const [original, setOriginal] = useState<UserProfileDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [askClose, setAskClose] = useState(false);
  const [confirm, setConfirm] = useState('');
  useEffect(() => {
    api.lookupAccessGroups().then(rows => setGroups(rows.map(row => ({ id: row.id, code: row.code, description: row.description })))).catch(() => undefined);
    api.getBranches().then(setBranches).catch(() => undefined);
    api.lookupDepartments().then(setDepartments).catch(() => undefined);
  }, []);
  const open = (row: UserProfileDetail, edit: boolean) => { state.setError(''); setNotice(''); setAskClose(false); setConfirm(''); setEditor(copyProfile(row)); setOriginal(copyProfile(row)); setEditing(edit); };
  const close = () => {
    if (editor && original && editing && (!sameProfile(editor, original) || confirm !== '')) { setAskClose(true); return; }
    setAskClose(false); setEditor(null);
  };
  const save = async () => {
    if (!editor || !original || !editing) return;
    setAskClose(false);
    if (editor.id > 0 && sameProfile(editor, original) && confirm === '') return setNotice('No changes found.');
    if (!editor.firstName.trim() || !editor.lastName.trim()) return setNotice('First name and last name are required.');
    if (!editor.loginId.trim()) return setNotice('Login ID is required.');
    if (!editor.email.trim()) return setNotice('E-mail is required.');
    if (!(editor.cellPhone || '').trim()) return setNotice('Cell phone is required.');
    if (!departments.some(item => item.name === editor.department.trim())) return setNotice('Choose a department from the list.');
    if (!editor.accessGroupId) return setNotice('User group is required.');
    if (!editor.defaultBranchKey) return setNotice('Default location is required.');
    if (editor.id === 0 && (editor.password || '').length < 8) return setNotice('Password is required and allowed minimum 8 characters.');
    if ((editor.password || '').length > 0 && (editor.password || '').length < 8) return setNotice('Password allowed minimum 8 characters.');
    if ((editor.password || '') !== confirm) return setNotice('Re-enter password does not match.');
    try { await api.saveUserProfile(editor); setNotice(''); setEditor(null); setConfirm(''); await state.run(); } catch (err: unknown) { setNotice(getErrorMessage(err) || 'The record could not be saved.'); }
  };
  return <>
    <ListFrame title="User profiles" columns={['Last Name', 'First Name', 'Login ID', 'Email', 'Department', 'Status']} {...state} onSearch={() => { state.setPage(1); state.run(1, state.search).catch((err: any) => state.setError(getErrorMessage(err))); }} onPage={state.setPage} onAdd={() => open({ id: 0, firstName: '', lastName: '', loginId: '', email: '', cellPhone: '', department: '', accessGroupId: 0, defaultBranchKey: '', branchKeys: [], isBiller: false, password: '', recordStatusId: 1 }, true)}>
      {state.rows.length === 0 ? <tr><td colSpan={6} className="px-3 py-6 text-center text-xs text-slate-500">No records.</td></tr> : state.rows.map(row => (
        <tr key={row.id} onClick={() => api.getUserProfile(row.id).then(detail => open(detail, false)).catch(err => state.setError(getErrorMessage(err) || 'The record could not be loaded.'))} className="cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2]"><td className="px-3 py-2 font-medium">{row.lastName}</td><td className="px-3 py-2">{row.firstName}</td><td className="px-3 py-2">{row.loginId}</td><td className="px-3 py-2">{row.email}</td><td className="px-3 py-2">{row.department}</td><td className="px-3 py-2"><Badge status={row.recordStatusId} /></td></tr>
      ))}
    </ListFrame>
    {editor && original && <ProfileEditor row={editor} confirm={confirm} editing={editing} dirty={!sameProfile(editor, original) || confirm !== ''} notice={notice} askClose={askClose} groups={groups} branches={branches} departments={departments} onConfirm={value => { setNotice(''); setAskClose(false); setConfirm(value); }} onChange={next => { setNotice(''); setAskClose(false); setEditor(next); }} onEdit={() => { setNotice(''); setAskClose(false); setEditing(true); }} onReset={() => { setNotice(''); setAskClose(false); setConfirm(''); setEditor(copyProfile(original)); }} onClose={close} onDiscard={() => { setAskClose(false); setEditor(null); }} onStay={() => setAskClose(false)} onSave={save} />}
  </>;
};

function PolicyEditor({ row, editing, dirty, notice, tree, treeError, onChange, onEdit, onReset, onClose, onSave }: {
  row: AccessPolicyDetail; editing: boolean; dirty: boolean; notice: string; tree: AccessTreeNode[] | null; treeError: string;
  onChange: (row: AccessPolicyDetail) => void; onEdit: () => void; onReset: () => void; onClose: () => void; onSave: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'general' | 'permissions'>('general');
  const locked = editing ? '' : 'bg-slate-50 text-slate-600';
  const tabClass = (active: boolean) => `h-8 rounded-t-md border px-4 text-xs font-semibold ${active ? 'border-[#3dae78] bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'border-slate-200 bg-white text-slate-600 hover:bg-[#edf7f2]'}`;
  return (
    <Sheet title="User Policy" wide={false} widthClass="w-[600px]" editing={editing} dirty={dirty} onEdit={onEdit} onReset={onReset} onClose={onClose} onSave={onSave}
      sideTitle={open ? 'Status' : undefined}
      side={open ? <StatusList selected={row.recordStatusId} onChoose={status => { onChange({ ...row, recordStatusId: status }); setOpen(false); window.setTimeout(() => document.getElementById('policy-name')?.focus(), 0); }} /> : undefined}>
      {notice && <div className="mb-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{notice}</div>}
      <div className="mb-3 flex gap-1 border-b border-slate-200"><button type="button" className={tabClass(tab === 'general')} onClick={() => setTab('general')}>General</button><button type="button" className={tabClass(tab === 'permissions')} onClick={() => { setOpen(false); setTab('permissions'); }}>Permissions</button></div>
      {tab === 'general' ? <fieldset disabled={!editing} className="min-w-0 space-y-3 border-0 p-0">
        <div className="grid grid-cols-[1fr_140px] gap-2">
          <label className="block text-xs font-semibold text-slate-700">Name <span className="text-rose-600">*</span><input id="policy-name" autoFocus={row.id === 0} readOnly={!editing} maxLength={50} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.name} onChange={event => onChange({ ...row, name: event.target.value })} /></label>
          <PickerField label="Status" required disabled={!editing} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => editing && setOpen(true)} onBlur={() => setOpen(false)} />
        </div>
        <label className="block text-xs font-semibold text-slate-700">Description <span className="text-rose-600">*</span><textarea readOnly={!editing} maxLength={200} className={`mt-1 h-16 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-normal ${locked}`} value={row.description} onChange={event => onChange({ ...row, description: event.target.value })} /></label>
      </fieldset> : treeError ? <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{treeError}</div>
        : !tree ? <div className="px-3 py-6 text-center text-xs text-slate-500">Loading permissions...</div>
        : <PermissionTree nodes={tree} selected={row.permissionIds} editing={editing} onChange={permissionIds => onChange({ ...row, permissionIds })} />}
    </Sheet>
  );
}

const leafIds = (node: AccessTreeNode): number[] => node.type === 'permission' ? [node.id] : node.children.flatMap(leafIds);

function filterTree(nodes: AccessTreeNode[], text: string): AccessTreeNode[] {
  if (!text) return nodes;
  return nodes.flatMap(node => {
    if (node.label.toLowerCase().includes(text)) return [node];
    const children = filterTree(node.children, text);
    return children.length ? [{ ...node, children }] : [];
  });
}

function TriCheckbox({ checked, partial, disabled, onChange }: { checked: boolean; partial: boolean; disabled: boolean; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = partial; }, [partial]);
  return <input ref={ref} type="checkbox" checked={checked} disabled={disabled} onChange={onChange} className="h-3.5 w-3.5 accent-[#05825D] disabled:cursor-default" />;
}

function PermissionTree({ nodes, selected, editing, onChange }: { nodes: AccessTreeNode[]; selected: number[]; editing: boolean; onChange: (ids: number[]) => void }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const text = search.trim().toLowerCase();
  const visible = useMemo(() => filterTree(nodes, text), [nodes, text]);
  const chosen = useMemo(() => new Set(selected), [selected]);
  const total = useMemo(() => nodes.flatMap(leafIds).length, [nodes]);
  const toggle = (ids: number[]) => {
    const next = new Set(chosen);
    const all = ids.every(id => next.has(id));
    ids.forEach(id => all ? next.delete(id) : next.add(id));
    onChange([...next]);
  };
  const flip = (key: string) => setExpanded(current => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const render = (node: AccessTreeNode, depth: number): React.ReactNode => {
    const ids = leafIds(node);
    const count = ids.filter(id => chosen.has(id)).length;
    const checked = ids.length > 0 && count === ids.length;
    const isOpen = text ? true : expanded.has(node.key);
    const branch = node.children.length > 0;
    return <li key={node.key}>
      <div className={`flex h-7 items-center gap-1.5 pr-2 text-xs ${checked ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'text-slate-700 hover:bg-[#edf7f2]'}`} style={{ paddingLeft: depth * 20 + 4 }}>
        {branch ? <button type="button" aria-label={isOpen ? 'Collapse' : 'Expand'} onClick={() => flip(node.key)} className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-white"><ChevronRight size={14} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} /></button> : <span className="w-5" />}
        <label className={`flex flex-1 items-center gap-1.5 ${editing && ids.length ? 'cursor-pointer' : ''}`}>
          <TriCheckbox checked={checked} partial={count > 0 && !checked} disabled={!editing || ids.length === 0} onChange={() => toggle(ids)} />
          <span className={node.type === 'module' ? 'font-semibold' : ''}>{node.label}</span>
        </label>
      </div>
      {branch && isOpen && <ul>{node.children.map(child => render(child, depth + 1))}</ul>}
    </li>;
  };
  return (
    <div className={card}>
      <div className="flex items-center gap-2 border-b border-slate-200 p-2">
        <div className="relative flex-1"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" className={`${fieldClass} pr-8`} /><Search size={14} className="pointer-events-none absolute right-2 top-2 text-slate-500" /></div>
        <span className="shrink-0 text-[11px] text-slate-500">{chosen.size} of {total} selected</span>
      </div>
      {visible.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div>
        : <ul className="max-h-[calc(100vh-260px)] overflow-y-auto py-1">{visible.map(node => render(node, 0))}</ul>}
    </div>
  );
}

function GroupEditor({ row, policies, editing, dirty, notice, askClose, onChange, onEdit, onReset, onClose, onDiscard, onStay, onSave }: { row: AccessGroupDetail; policies: { id: number; name: string }[]; editing: boolean; dirty: boolean; notice: string; askClose: boolean; onChange: (row: AccessGroupDetail) => void; onEdit: () => void; onReset: () => void; onClose: () => void; onDiscard: () => void; onStay: () => void; onSave: () => void }) {
  const [picker, setPicker] = useState<'status' | 'policy' | null>(null);
  const locked = editing ? '' : 'bg-slate-50 text-slate-600';
  const hideList = () => setPicker(current => current === 'policy' ? null : current);
  return (
    <Sheet title="User group" wide={false} widthClass="w-[560px]" editing={editing} dirty={dirty} confirm={askClose ? <Unsaved onSave={onSave} onDiscard={onDiscard} onStay={onStay} /> : undefined} onEdit={onEdit} onReset={onReset} onClose={onClose} onSave={onSave}
      sideWidthClass={picker === 'policy' ? 'w-[420px]' : 'w-[260px]'}
      sideTitle={picker === 'status' ? 'Status' : picker === 'policy' ? 'User Access Policies' : undefined}
      side={picker === 'status' ? <StatusList selected={row.recordStatusId} onChoose={status => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('group-code')?.focus(), 0); }} />
        : picker === 'policy' ? <PolicyMultiList policies={policies} selectedIds={row.policyIds} onChange={policyIds => editing && onChange({ ...row, policyIds })} />
        : undefined}>
      <div className="space-y-3">
        {notice && <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{notice}</div>}
        <fieldset disabled={!editing} className="min-w-0 space-y-3 border-0 p-0">
        <div className="flex items-start justify-between gap-2">
          <label className="block w-[120px] text-xs font-semibold text-slate-700">Code <span className="text-rose-600">*</span><input id="group-code" autoFocus={row.id === 0 && editing} readOnly={!editing} maxLength={3} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.code} onFocus={hideList} onChange={event => onChange({ ...row, code: event.target.value.toUpperCase() })} /></label>
          <div className="w-[140px]"><PickerField label="Status" disabled={!editing} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => editing && setPicker('status')} onBlur={() => setPicker(null)} /></div>
        </div>
        <label className="block text-xs font-semibold text-slate-700">Description <span className="text-rose-600">*</span><textarea id="group-description" readOnly={!editing} maxLength={100} className={`mt-1 h-16 w-full rounded-md border border-slate-300 px-2 py-1 text-xs ${locked || 'bg-white'}`} value={row.description} onFocus={hideList} onChange={event => onChange({ ...row, description: event.target.value })} /></label>
        <div>
          <div className="mb-1 text-xs font-bold text-slate-900">User Access Policies</div>
          <div className="rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
            <div className="grid grid-cols-[46px_1fr] items-stretch border-b border-slate-300 bg-[#f8f9fa] text-xs font-semibold text-slate-700">
              <div className="flex items-center justify-center border-r border-slate-300 py-1"><button type="button" title="Add" aria-label="Add policy" disabled={!editing} onClick={() => setPicker('policy')} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] disabled:cursor-not-allowed disabled:opacity-40"><Plus size={18} strokeWidth={2.75} /></button></div>
              <span className="flex items-center px-2">Name</span>
            </div>
            <div className="h-[calc(100vh-380px)] min-h-[160px] overflow-y-auto bg-white">
              {row.policyIds.map(id => <div key={id} className="grid grid-cols-[46px_1fr] border-b border-slate-200 text-xs text-slate-800"><span /><span className="px-2 py-1">{policies.find(policy => policy.id === id)?.name || id}</span></div>)}
            </div>
          </div>
        </div>
        </fieldset>
      </div>
    </Sheet>
  );
}

function ProfileEditor({ row, confirm, editing, dirty, notice, askClose, groups, branches, departments, onConfirm, onChange, onEdit, onReset, onClose, onDiscard, onStay, onSave }: {
  row: UserProfileDetail; confirm: string; editing: boolean; dirty: boolean; notice: string; askClose: boolean; groups: { id: number; code: string; description: string }[]; branches: Branch[]; departments: DepartmentRow[];
  onConfirm: (value: string) => void; onChange: (row: UserProfileDetail) => void; onEdit: () => void; onReset: () => void; onClose: () => void; onDiscard: () => void; onStay: () => void; onSave: () => void;
}) {
  const [picker, setPicker] = useState<'status' | 'group' | 'branch' | 'allowed' | 'department' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const locked = editing ? '' : 'bg-slate-50 text-slate-600';
  const groupName = groups.find(group => group.id === row.accessGroupId);
  const branchName = branches.find(branch => branch.id === row.defaultBranchKey)?.name || row.defaultBranchName || '';
  return (
    <Sheet title="User profile" wide={false} widthClass="w-[600px]" editing={editing} dirty={dirty} confirm={askClose ? <Unsaved onSave={onSave} onDiscard={onDiscard} onStay={onStay} /> : undefined} onEdit={onEdit} onReset={onReset} onClose={onClose} onSave={onSave}
      sideWidthClass={picker === 'allowed' ? 'w-[420px]' : picker === 'branch' ? 'w-[400px]' : 'w-[260px]'}
      sideTitle={picker === 'status' ? 'Status' : picker === 'group' ? 'User Group' : picker === 'branch' ? 'Default Location' : picker === 'allowed' ? 'Locations' : picker === 'department' ? 'Department' : undefined}
      side={picker === 'status' ? <StatusList selected={row.recordStatusId} onChoose={status => { onChange({ ...row, recordStatusId: status }); setPicker(null); window.setTimeout(() => document.getElementById('profile-first')?.focus(), 0); }} />
        : picker === 'department' ? <ChoiceList title="Department" rows={departments.map(item => ({ id: item.id, label: item.name }))} selected={departments.find(item => item.name === row.department)?.id ?? 0} onChoose={id => { const item = departments.find(department => department.id === id); if (!item) return; onChange({ ...row, department: item.name }); setPicker(null); window.setTimeout(() => document.getElementById('profile-department')?.blur(), 0); }} />
        : picker === 'group' ? <ChoiceList title="User Group" rows={groups.map(group => ({ id: group.id, label: `${group.code} ${group.description}` }))} selected={row.accessGroupId} onChoose={id => { onChange({ ...row, accessGroupId: id }); setPicker(null); }} />
        : picker === 'branch' ? <ChoiceList title="Default Location" rows={branches.map((branch, index) => ({ id: index + 1, label: branch.code ? `${branch.name} (${branch.code})` : branch.name }))} selected={branches.findIndex(branch => branch.id === row.defaultBranchKey) + 1} onChoose={id => { const branch = branches[id - 1]; if (!branch) return; onChange({ ...row, defaultBranchKey: branch.id, defaultBranchName: branch.name }); setPicker(null); window.setTimeout(() => document.getElementById('profile-location')?.blur(), 0); }} />
        : picker === 'allowed' ? <AllowedLocationList branches={branches} selectedKeys={row.branchKeys} onChange={branchKeys => onChange({ ...row, branchKeys })} />
        : undefined}>
      <div>
        {notice && <div className="mb-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{notice}</div>}
        <fieldset disabled={!editing} className="grid min-w-0 grid-cols-2 gap-2 border-0 p-0">
          <label className="block text-xs font-semibold text-slate-700">First Name <span className="text-rose-600">*</span><input id="profile-first" autoFocus={row.id === 0 && editing} readOnly={!editing} maxLength={50} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.firstName} onChange={event => onChange({ ...row, firstName: event.target.value })} /></label>
          <PickerField label="Status" disabled={!editing} value={row.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => editing && setPicker('status')} onBlur={() => setPicker(null)} />
          <label className="block text-xs font-semibold text-slate-700">Last Name <span className="text-rose-600">*</span><input readOnly={!editing} maxLength={50} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.lastName} onChange={event => onChange({ ...row, lastName: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-700">Initial<input readOnly={!editing} maxLength={10} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.initials || ''} onChange={event => onChange({ ...row, initials: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-700">Title<input readOnly={!editing} maxLength={100} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.title || ''} onChange={event => onChange({ ...row, title: event.target.value })} /></label>
          <div className="col-span-2"><PickerField inputId="profile-location" label="Default Location" required disabled={!editing} empty={!row.defaultBranchKey} value={row.defaultBranchKey ? branchName : ''} onFocus={() => editing && setPicker('branch')} onBlur={() => setPicker(null)} /></div>
          <div className="col-span-2">
            <div className="mb-1 text-xs font-bold text-slate-900">Allowed Locations</div>
            <div className="rounded-none border border-slate-400 bg-white shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]">
              <div className="grid grid-cols-[46px_110px_1fr] items-stretch border-b border-slate-300 bg-[#f8f9fa] text-xs font-semibold text-slate-700">
                <div className="flex items-center justify-center border-r border-slate-300 py-1"><button type="button" title="Add" aria-label="Add location" disabled={!editing} onClick={() => setPicker('allowed')} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/80 bg-gradient-to-b from-[#d4f5e4] via-[#5fbf8c] to-[#05825D] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] disabled:cursor-not-allowed disabled:opacity-40"><Plus size={18} strokeWidth={2.75} /></button></div>
                <span className="flex items-center border-r border-slate-300 px-2">Code</span>
                <span className="flex items-center px-2">Name</span>
              </div>
              <div className="h-[120px] overflow-y-auto bg-white">
                {row.branchKeys.map(key => { const branch = branches.find(item => item.id === key); return <div key={key} className="grid grid-cols-[46px_110px_1fr] border-b border-slate-200 text-xs text-slate-800"><span /><span className="px-2 py-1">{branch?.code || '—'}</span><span className="px-2 py-1">{branch?.name || key}</span></div>; })}
              </div>
            </div>
          </div>
          <PickerField inputId="profile-department" label="Department" required disabled={!editing} empty={!row.department} value={row.department} onFocus={() => editing && setPicker('department')} onBlur={() => setPicker(null)} />
          <PickerField label="User Group" required disabled={!editing} empty={!row.accessGroupId} value={groupName ? `${groupName.code} ${groupName.description}` : ''} onFocus={() => editing && setPicker('group')} onBlur={() => setPicker(null)} />
          <label className="block text-xs font-semibold text-slate-700">Login ID <span className="text-rose-600">*</span><input readOnly={!editing} maxLength={100} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.loginId} onChange={event => onChange({ ...row, loginId: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-700">E-Mail <span className="text-rose-600">*</span><input readOnly={!editing} maxLength={100} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.email} onChange={event => onChange({ ...row, email: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-700">Password <span className="text-rose-600">*</span><span className="relative mt-1 block"><input type={showPassword ? 'text' : 'password'} readOnly={!editing} maxLength={100} autoComplete="new-password" className={`${fieldClass} pr-8 font-normal ${locked}`} value={row.password || ''} onChange={event => onChange({ ...row, password: event.target.value })} /><button type="button" tabIndex={-1} title={showPassword ? 'Hide password' : 'Show password'} aria-label={showPassword ? 'Hide password' : 'Show password'} onMouseDown={event => event.preventDefault()} onClick={() => setShowPassword(shown => !shown)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500">{showPassword ? <EyeOff size={14} /> : <Eye size={14} />}</button></span></label>
          <label className="block text-xs font-semibold text-slate-700">Re Enter Password <span className="text-rose-600">*</span><input type="password" readOnly={!editing} maxLength={100} autoComplete="new-password" className={`${fieldClass} mt-1 font-normal ${locked}`} value={confirm} onChange={event => onConfirm(event.target.value)} /></label>
          <label className="block text-xs font-semibold text-slate-700">Phone<input readOnly={!editing} maxLength={20} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.phone || ''} onChange={event => onChange({ ...row, phone: event.target.value })} /></label>
          <label className="block text-xs font-semibold text-slate-700">Cell Phone <span className="text-rose-600">*</span><input readOnly={!editing} maxLength={20} className={`${fieldClass} mt-1 font-normal ${locked}`} value={row.cellPhone || ''} onChange={event => onChange({ ...row, cellPhone: event.target.value })} /></label>
          <p className="col-span-2 text-[11px] text-slate-500">Sign-in uses the e-mail. Leave the password blank when editing to keep the current one.</p>
        </fieldset>
      </div>
    </Sheet>
  );
}

function Unsaved({ onSave, onDiscard, onStay }: { onSave: () => void; onDiscard: () => void; onStay: () => void }) {
  return (
    <div className="w-[480px] overflow-hidden rounded-sm border border-slate-300 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.35)]" onMouseDown={event => event.stopPropagation()}>
      <div className="flex h-10 items-center border-b border-slate-200 px-3">
        <span className="flex-1 text-sm font-semibold text-slate-900">Confirmation</span>
        <button type="button" aria-label="Close" onClick={onStay} className="inline-flex h-6 w-6 items-center justify-center text-rose-600 hover:bg-rose-50"><X size={16} /></button>
      </div>
      <div className="px-4 py-4">
        <p className="flex items-start gap-2 text-sm text-slate-900">
          <TriangleAlert className="mt-0.5 shrink-0 text-amber-500" size={18} />
          <span>WARNING: You have unsaved changes. do you want to save these changes?</span>
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" onClick={onDiscard} className="inline-flex h-8 min-w-[76px] items-center justify-center gap-1 bg-[#e11d2e] px-3 text-sm font-semibold text-white hover:bg-[#c81e2e]"><X size={16} /> No</button>
          <button type="button" onClick={onSave} className="inline-flex h-8 min-w-[76px] items-center justify-center gap-1 bg-[#22a34a] px-3 text-sm font-semibold text-white hover:bg-[#1b8a3e]"><Check size={16} /> Yes</button>
        </div>
      </div>
    </div>
  );
}
function PickerField({ label, value, required, disabled, inputId, onFocus, onBlur }: { label: string; value: string; required?: boolean; empty?: boolean; disabled?: boolean; inputId?: string; onFocus: () => void; onBlur: () => void }) {
  return <label className="block text-xs font-semibold text-slate-700">{label} {required && <span className="text-rose-600">*</span>}<input id={inputId} readOnly disabled={disabled} autoComplete="off" className={`${fieldClass} mt-1 bg-white font-normal focus:bg-white disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-600 ${disabled ? 'text-slate-600' : ''}`} value={value} onChange={() => undefined} onMouseDown={event => { if (!disabled) onFocus(); }} onFocus={() => { if (!disabled) onFocus(); }} onBlur={onBlur} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} /></label>;
}
function StatusList({ selected, onChoose }: { selected: number; onChoose: (status: number) => void }) {
  return <ChoiceList title="Status" rows={[{ id: 1, label: 'Active' }, { id: 2, label: 'Inactive' }]} selected={selected === 2 ? 2 : 1} onChoose={onChoose} />;
}
function PolicyMultiList({ policies, selectedIds, onChange }: { policies: { id: number; name: string }[]; selectedIds: number[]; onChange: (ids: number[]) => void }) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const ordered = [...policies].sort((a, b) => a.id - b.id);
  const visible = ordered.filter(policy => !text || String(policy.id).includes(text) || policy.name.toLowerCase().includes(text));
  const chosen = new Set(selectedIds);
  const split = 'h-8 w-full rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]';
  return (
    <div className="flex flex-col gap-1 bg-white p-1" onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" className={split} onClick={() => onChange(ordered.map(policy => policy.id))}>Select All</button>
        <button type="button" className={split} onClick={() => onChange([])}>Remove All</button>
      </div>
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-2 top-2 text-slate-500" />
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search policy" className={`${fieldClass} pl-7`} />
      </div>
      <div className="max-h-72 overflow-y-auto border border-slate-300">
        <div className="sticky top-0 z-10 grid grid-cols-[64px_1fr] border-b border-slate-300 bg-[#e4e7eb] text-xs font-bold text-slate-800">
          <span className="border-r border-slate-300 px-2 py-1.5">Id</span>
          <span className="px-2 py-1.5">Name</span>
        </div>
        {visible.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div> : visible.map((policy, index) => {
          const on = chosen.has(policy.id);
          return (
            <button key={policy.id} type="button" onClick={() => onChange(on ? selectedIds.filter(id => id !== policy.id) : [...selectedIds, policy.id])} className={`grid w-full grid-cols-[64px_1fr] border-b border-slate-300 text-left text-xs ${on ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : index % 2 === 1 ? 'bg-[#f8f9fa] hover:bg-[#edf7f2]' : 'bg-white hover:bg-[#edf7f2]'}`}>
              <span className="border-r border-slate-300 px-2 py-1.5">{policy.id}</span>
              <span className="px-2 py-1.5">{policy.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
function AllowedLocationList({ branches, selectedKeys, onChange }: { branches: Branch[]; selectedKeys: string[]; onChange: (keys: string[]) => void }) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const visible = branches.filter(branch => !text || branch.code.toLowerCase().includes(text) || branch.name.toLowerCase().includes(text));
  const chosen = new Set(selectedKeys);
  const split = 'h-8 w-full rounded-md border border-[#024832] bg-gradient-to-b from-[#7ddea8] via-[#3dae78] to-[#05825D] text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]';
  return (
    <div className="flex flex-col gap-1 bg-white p-1" onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" className={split} onClick={() => onChange(branches.map(branch => branch.id))}>Select All</button>
        <button type="button" className={split} onClick={() => onChange([])}>Remove All</button>
      </div>
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-2 top-2 text-slate-500" />
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search location" className={`${fieldClass} pl-7`} />
      </div>
      <div className="max-h-72 overflow-y-auto border border-slate-300">
        <div className="sticky top-0 z-10 grid grid-cols-[120px_1fr] border-b border-slate-300 bg-[#e4e7eb] text-xs font-bold text-slate-800">
          <span className="border-r border-slate-300 px-2 py-1.5">Code</span>
          <span className="px-2 py-1.5">Name</span>
        </div>
        {visible.length === 0 ? <div className="px-3 py-6 text-center text-xs text-slate-500">No records.</div> : visible.map((branch, index) => {
          const on = chosen.has(branch.id);
          return (
            <button key={branch.id} type="button" onClick={() => onChange(on ? selectedKeys.filter(key => key !== branch.id) : [...selectedKeys, branch.id])} className={`grid w-full grid-cols-[120px_1fr] border-b border-slate-300 text-left text-xs ${on ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : index % 2 === 1 ? 'bg-[#f8f9fa] hover:bg-[#edf7f2]' : 'bg-white hover:bg-[#edf7f2]'}`}>
              <span className="border-r border-slate-300 px-2 py-1.5">{branch.code || '—'}</span>
              <span className="px-2 py-1.5">{branch.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
function ChoiceList({ rows, selected, selectedIds, onChoose }: { title?: string; rows: { id: number; label: string }[]; selected?: number; selectedIds?: number[]; onChoose: (id: number) => void }) {
  const chosen = new Set(selectedIds ?? (selected == null ? [] : [selected]));
  return (
    <div className="overflow-y-auto bg-white py-0.5">
      {rows.map((row, index) => {
        const on = chosen.has(row.id);
        return <button key={row.id} type="button" onClick={() => onChoose(row.id)} className={`mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824] ${on ? 'bg-[#d4f5e4] font-semibold shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 === 1 ? 'bg-[#edf7f2] hover:bg-[#d4f5e4]' : 'bg-[#f7fff9] hover:bg-[#d4f5e4]'}`}>{row.label}</button>;
      })}
    </div>
  );
}
function Sheet({ title, wide, widthClass, editing = true, dirty = false, confirm, side, sideTitle, sideWidthClass = 'w-[260px]', onEdit, onReset, onClose, onSave, children }: { title: string; wide: boolean; widthClass?: string; editing?: boolean; dirty?: boolean; confirm?: React.ReactNode; side?: React.ReactNode; sideTitle?: string; sideWidthClass?: string; onEdit?: () => void; onReset?: () => void; onClose: () => void; onSave: () => void; children: React.ReactNode }) {
  const tool = 'inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#22c55e] text-white shadow-[0_1px_3px_rgba(21,128,61,0.4)] hover:bg-[#16a34a] disabled:cursor-not-allowed disabled:bg-white disabled:text-[#8aa898] disabled:shadow-none';
  const panelWidth = widthClass ?? (wide ? 'w-[960px]' : 'w-[760px]');
  return (
    <div className="fixed inset-0 z-[80] flex bg-slate-900/20 md:left-16 md:top-12" onMouseDown={onClose}>
      <div className="flex h-full w-max max-w-full flex-col bg-white shadow-[8px_0_0_rgba(5,40,28,0.18)]" onMouseDown={event => event.stopPropagation()}>
        <div className={titleBar}>
          <span className="flex-1">{title}</span>
          {onReset && <button type="button" title="Reset" aria-label="Reset" disabled={!dirty} onClick={onReset} className={tool}><RotateCcw size={14} /></button>}
          {onEdit && <button type="button" title="Edit" aria-label="Edit" disabled={editing} onClick={onEdit} className={tool}><Pencil size={14} /></button>}
          <button type="button" disabled={!dirty} onClick={onSave} className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-[#053824] disabled:cursor-not-allowed disabled:opacity-60"><Save size={14} /> Save</button>
          <button type="button" onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X size={14} /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className={`min-h-0 overflow-y-auto p-3 ${panelWidth}`}>{children}</div>
          {side && <div className={`flex ${sideWidthClass} shrink-0 flex-col self-start border-l border-slate-200 bg-white pt-1`} onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}><div className={titleBar}>{sideTitle}</div>{side}</div>}
        </div>
        <div className="h-8 shrink-0 bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4]" />
      </div>
      {confirm && <div className="flex flex-1 items-start justify-start pl-4 pt-4">{confirm}</div>}
    </div>
  );
}
