import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Plus, RotateCcw, Save, Search, TriangleAlert, X } from 'lucide-react';
import { api, ChartTemplateRow, ScreenAdminBundle, TemplateMenuRow } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const card = 'overflow-hidden rounded-md border border-[#3dae78] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]';
const bar = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const field = 'h-8 w-full rounded-none border border-slate-400 bg-white px-2 text-sm outline-none focus:border-[#05825D] disabled:bg-slate-50';
const tool = 'inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#22c55e] text-white shadow-[0_1px_3px_rgba(21,128,61,0.4)] hover:bg-[#16a34a] disabled:cursor-not-allowed disabled:bg-white disabled:text-[#8aa898] disabled:shadow-none';
const choice = 'mx-[3px] my-[3px] block w-[calc(100%-6px)] rounded-[5px] border-b border-[#c7ead8] px-2 py-[5px] text-left text-xs text-[#053824]';

type Tab = 'General' | 'Groups' | 'EHR Menu Items' | 'PM Menu Items';
type MenuDraft = { placementId: number; menuSideId: number; sortOrder: number; groupSortOrder: number; mandatory: boolean; copyFromPrevious: boolean; ccValue: string; groupId: number; groupName: string; screenName: string };
type Draft = { id: number; name: string; description: string; templateTypeId: number; templateCategoryId: number; isDefaultTemplate: boolean; recordStatusId: number; masterTemplateId: number; visits: { code: string; name: string }[]; menus: MenuDraft[]; practiceIds: number[] };
type Picker = '' | 'status' | 'category' | 'type' | 'master' | 'visit' | 'group' | 'screen';

const empty = (): Draft => ({ id: 0, name: '', description: '', templateTypeId: 1, templateCategoryId: 1, isDefaultTemplate: false, recordStatusId: 1, masterTemplateId: 0, visits: [], menus: [], practiceIds: [] });
const same = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b);

function fromRow(row: ChartTemplateRow, bundle: ScreenAdminBundle): Draft {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    templateTypeId: row.templateTypeId || 1,
    templateCategoryId: row.templateCategoryId || 1,
    isDefaultTemplate: row.isDefaultTemplate,
    recordStatusId: row.recordStatusId === 2 ? 2 : 1,
    masterTemplateId: row.masterTemplateId || 0,
    visits: bundle.visitTypes.filter(item => item.templateId === row.id).map(item => ({ code: item.visitTypeCode || String(item.visitTypeId || ''), name: item.visitTypeName || item.visitTypeCode || '' })),
    menus: bundle.templateMenus.filter(item => item.templateId === row.id).map(toMenu),
    practiceIds: bundle.practiceLinks.filter(item => item.templateId === row.id).map(item => item.subMenuItemId),
  };
}

function toMenu(item: TemplateMenuRow): MenuDraft {
  return {
    placementId: item.ehrTemplateCategoryScreenId,
    menuSideId: item.menuSideId || 1,
    sortOrder: item.sortOrder || 0,
    groupSortOrder: item.groupSortOrder || 0,
    mandatory: item.isMandatory,
    copyFromPrevious: item.copyFromPrevious,
    ccValue: item.ccValue == null ? '' : String(item.ccValue),
    groupId: item.groupId,
    groupName: item.groupName || 'Group',
    screenName: item.screenName || 'Screen',
  };
}

export const ChartAdminView: React.FC<{ activeBranchId?: string }> = () => {
  const navigate = useNavigate();
  const [bundle, setBundle] = useState<ScreenAdminBundle | null>(null);
  const [visitCatalog, setVisitCatalog] = useState<{ code: string; name: string }[]>([]);
  const [query, setQuery] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<Tab>('General');
  const [picker, setPicker] = useState<Picker>('');
  const [screenGroupId, setScreenGroupId] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const [gate, setGate] = useState<ChartTemplateRow | null>(null);
  const [gatePassword, setGatePassword] = useState('');
  const [gateError, setGateError] = useState('');

  const load = async () => {
    await api.getChartAdmin().catch(() => undefined);
    const [screen, appointments] = await Promise.all([
      api.getScreenAdmin(),
      api.getAppointmentsPaged({ page: 1, pageSize: 100 }).catch(() => ({ items: [] as { type: string }[] })),
    ]);
    setBundle(screen);
    const known = new Map<string, string>();
    appointments.items.forEach(item => { if (item.type) known.set(item.type, item.type); });
    screen.visitTypes.forEach(item => { const code = item.visitTypeCode || ''; if (code) known.set(code, item.visitTypeName || code); });
    setVisitCatalog([...known.entries()].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name)));
  };

  useEffect(() => { load().catch(error => setNotice(getErrorMessage(error) || 'Templates could not be loaded.')); }, []);

  const rows = useMemo(() => {
    const term = applied.trim().toLowerCase();
    return (bundle?.templates || []).filter(item => !term || item.name.toLowerCase().includes(term));
  }, [bundle, applied]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const visible = rows.slice((page - 1) * pageSize, page * pageSize);
  const dirty = !!draft && !!saved && !same(draft, saved);

  const requestOpen = (row: ChartTemplateRow) => {
    if (row.templateTypeId === 1) {
      setGate(row);
      setGatePassword('');
      setGateError('');
      return;
    }
    openRow(row);
  };

  const confirmGate = async () => {
    if (!gate) return;
    if (!gatePassword) { setGateError('Password must be filled'); return; }
    const stored = localStorage.getItem('dentflow_user');
    const email = stored ? (JSON.parse(stored) as { email?: string }).email : '';
    if (!email) { setGateError('Sign in again before opening a master template.'); return; }
    try {
      await api.login({ usernameOrEmail: email, password: gatePassword });
      const row = gate;
      setGate(null);
      setGatePassword('');
      openRow(row);
    } catch {
      setGatePassword('');
      setGateError('Invalid Password');
    }
  };

  const openRow = (row: ChartTemplateRow) => {
    if (!bundle) return;
    const next = fromRow(row, bundle);
    setDraft(next);
    setSaved(next);
    setEditing(false);
    setTab('General');
    setPicker('');
    setNotice('');
  };

  const openNew = () => {
    const next = empty();
    setDraft(next);
    setSaved(next);
    setEditing(true);
    setTab('General');
    setPicker('');
    setNotice('');
  };

  const save = async (next = draft) => {
    if (!next) return;
    if (!next.name.trim() || next.name.trim().length > 50) { setNotice('Name is required and cannot be longer than 50 characters.'); setTab('General'); return; }
    if (!next.description.trim() || next.description.trim().length > 100) { setNotice('Description is required and cannot be longer than 100 characters.'); setTab('General'); return; }
    if (next.templateTypeId === 2 && !next.masterTemplateId) { setNotice('Master template is required.'); setTab('General'); return; }
    if (next.visits.length === 0) { setNotice('Please select a visit type.'); setTab('General'); setPicker('visit'); return; }
    const left = next.menus.filter(item => item.menuSideId !== 2);
    if (left.length === 0) { setNotice('Please add menu items.'); setTab('Groups'); return; }
    setNotice('');
    try {
      const savedRow = await api.saveTemplateGraph({
        template: { id: next.id, name: next.name.trim(), description: next.description.trim(), templateTypeId: next.templateTypeId, templateCategoryId: next.templateCategoryId, isDefaultTemplate: next.isDefaultTemplate, recordStatusId: next.recordStatusId, masterTemplateId: next.templateTypeId === 2 ? next.masterTemplateId : null },
        visitTypes: next.visits.filter(item => item.code.trim()).map(item => ({ visitTypeCode: item.code.trim(), visitTypeName: item.name.trim() || item.code.trim() })),
        menus: next.menus.map(item => ({ placementId: item.placementId, menuSideId: item.menuSideId, sortOrder: item.sortOrder, groupSortOrder: item.groupSortOrder, mandatory: item.mandatory, copyFromPrevious: item.copyFromPrevious, ccValue: item.ccValue.trim() ? Number(item.ccValue) : null })),
        practiceItemIds: next.practiceIds,
      });
      await load();
      const refreshed = await api.getScreenAdmin();
      const row = refreshed.templates.find(item => item.id === savedRow.id);
      if (row) {
        const opened = fromRow(row, refreshed);
        setDraft(opened);
        setSaved(opened);
        setEditing(false);
      } else {
        setDraft(null);
      }
      setConfirm(false);
    } catch (error) {
      setNotice(getErrorMessage(error) || 'The template could not be saved.');
    }
  };

  const placements = bundle?.placementDetails || [];
  const leftGroups = [...new Map(placements.filter(item => item.menuSideId !== 2).map(item => [item.groupId, item])).values()];
  const patch = (change: Partial<Draft>) => setDraft(current => current ? { ...current, ...change } : current);

  const masters = (bundle?.templates || []).filter(item => item.templateTypeId === 1 && item.id !== draft?.id);
  const masterName = masters.find(item => item.id === draft?.masterTemplateId)?.name || '';

  return (
    <div className="relative">
      <section className={card}>
        <div className={bar}>
          <h1 className="relative text-sm font-bold">Templates</h1>
          <button type="button" title="Close" aria-label="Close templates" onClick={() => navigate(-1)} className="relative ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex h-9 items-center gap-2 border-b border-slate-200 bg-white px-2 text-xs text-slate-600">
          <div className="relative">
            <input value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { setApplied(query); setPage(1); } }} className="h-7 w-44 border border-slate-300 px-2 pr-6" />
            <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setApplied(''); setPage(1); }} className="absolute right-1 top-1.5 text-slate-400"><X className="h-3.5 w-3.5" /></button>
          </div>
          <button type="button" aria-label="Search" onClick={() => { setApplied(query); setPage(1); }} className="inline-flex h-7 w-7 items-center justify-center border border-slate-300 bg-white"><Search className="h-3.5 w-3.5" /></button>
          <div className="ml-auto flex items-center gap-1">
            <span>{page} of {pages}</span>
            <button type="button" aria-label="First page" disabled={page <= 1} onClick={() => setPage(1)}><ChevronsLeft className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))}><ChevronLeft className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(value => Math.min(pages, value + 1))}><ChevronRight className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Last page" disabled={page >= pages} onClick={() => setPage(pages)}><ChevronsRight className="h-3.5 w-3.5" /></button>
            <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }} className="h-7 border border-slate-300 bg-white px-1">{[10, 15, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}</select>
          </div>
        </div>
        {notice && !draft && <p className="px-3 py-2 text-xs font-semibold text-rose-700">{notice}</p>}
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="w-12 px-2 py-2"><button type="button" aria-label="New template" onClick={openNew} className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#05825D] text-white"><Plus className="h-4 w-4" /></button></th>
              <th className="px-2 py-2">Name</th>
              <th className="px-2 py-2">Description</th>
              <th className="px-2 py-2">Type</th>
              <th className="px-2 py-2">Default Template</th>
              <th className="px-2 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={row.id} onClick={() => requestOpen(row)} className={`cursor-pointer border-t border-slate-100 hover:bg-[#edf7f2] ${index % 2 ? 'bg-slate-50' : 'bg-white'}`}>
                <td />
                <td className="px-2 py-1.5 font-semibold text-slate-800">{row.name}</td>
                <td className="px-2 py-1.5">{row.description}</td>
                <td className="px-2 py-1.5">{row.templateTypeId === 2 ? 'Clinic Define' : 'Master'}</td>
                <td className="px-2 py-1.5"><span aria-hidden className={`relative inline-block h-4 w-7 rounded-full ${row.isDefaultTemplate ? 'bg-[#22a34a]' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white ${row.isDefaultTemplate ? 'left-3.5' : 'left-0.5'}`} /></span></td>
                <td className={`px-2 py-1.5 text-center font-bold text-white ${row.recordStatusId === 2 ? 'bg-slate-300 text-slate-700' : 'bg-[#66b266]'}`}>{row.recordStatusId === 2 ? 'Inactive' : 'Active'}</td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No templates.</td></tr>}
          </tbody>
        </table>
      </section>
      {gate && (
        <div className="absolute inset-0 z-30 flex items-start bg-slate-900/30 p-6">
          <div className="w-[420px] border border-slate-400 bg-white shadow-xl">
            <div className={bar}><span className="relative text-sm font-bold">Administrator Login</span><button type="button" aria-label="Close login" onClick={() => setGate(null)} className="relative ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button></div>
            <form className="space-y-3 p-4" onSubmit={event => { event.preventDefault(); void confirmGate(); }}>
              <label className="block text-xs font-bold">Password *<input type="password" autoComplete="off" value={gatePassword} onChange={event => setGatePassword(event.target.value)} className={`${field} mt-1 font-normal`} /></label>
              {gateError && <p className="text-xs font-semibold text-rose-700">{gateError}</p>}
              <div className="flex justify-end"><button type="submit" className="h-8 rounded-md bg-[#05825D] px-3 text-xs font-bold text-white">Sign In</button></div>
            </form>
          </div>
        </div>
      )}
      {draft && saved && (
        <div className="absolute inset-0 z-20 flex items-start bg-slate-900/25">
          <div className="flex w-max max-w-[calc(100vw-1rem)] bg-white shadow-xl">
            <div className="flex w-[720px] max-w-full flex-col">
              <div className={bar}>
                <h2 className="relative text-sm font-bold">{draft.id ? 'Edit Template' : 'Create Template'}</h2>
                <button type="button" title="Reset" aria-label="Reset" disabled={!dirty} onClick={() => { setDraft(saved); setNotice(''); }} className={`relative ml-auto ${tool}`}><RotateCcw className="h-3.5 w-3.5" /></button>
                <button type="button" title="Edit" aria-label="Edit" disabled={editing} onClick={() => setEditing(true)} className={`relative ${tool}`}><span className="text-sm font-bold">✎</span></button>
                <button type="button" title="Save" aria-label="Save" disabled={!dirty} onClick={() => void save()} className="relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#053824] disabled:opacity-60"><Save className="h-3.5 w-3.5" /></button>
                <button type="button" title="Close" aria-label="Close" onClick={() => dirty ? setConfirm(true) : setDraft(null)} className="relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X className="h-4 w-4" /></button>
              </div>
              {notice && <p className="border-b border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">{notice}</p>}
              <div className="flex gap-1 border-b border-slate-200 px-2 pt-1">
                {(['General', 'Groups', 'EHR Menu Items', 'PM Menu Items'] as Tab[]).map(item => (
                  <button key={item} type="button" onClick={() => { setTab(item); setPicker(''); }} className={`h-8 rounded-t px-3 text-xs font-bold ${tab === item ? 'bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'bg-white text-slate-700'}`}>{item}</button>
                ))}
              </div>
              <fieldset disabled={!editing} className="min-h-[420px] flex-1 overflow-auto p-3 disabled:opacity-100">
                {tab === 'General' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-[1fr_160px] gap-2">
                      <label className="text-xs font-bold">Name *<input value={draft.name} maxLength={50} onChange={event => patch({ name: event.target.value })} className={`${field} mt-1 font-normal`} /></label>
                      <label className="text-xs font-bold">Status *<input readOnly value={draft.recordStatusId === 2 ? 'Inactive' : 'Active'} onFocus={() => setPicker('status')} className={`${field} mt-1 font-normal`} /></label>
                    </div>
                    <label className="block text-xs font-bold">Description *<input value={draft.description} maxLength={100} onChange={event => patch({ description: event.target.value })} className={`${field} mt-1 font-normal`} /></label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs font-bold">Template Category *<input readOnly value={draft.templateCategoryId === 2 ? 'Form' : 'EHR'} onFocus={() => setPicker('category')} className={`${field} mt-1 font-normal`} /></label>
                      <label className="text-xs font-bold">Template Type *<input readOnly value={draft.templateTypeId === 2 ? 'Clinic Define' : 'Master'} onFocus={() => setPicker('type')} className={`${field} mt-1 font-normal`} /></label>
                    </div>
                    {draft.templateTypeId === 2 && <label className="block text-xs font-bold">Master Template *<input readOnly value={masterName} onFocus={() => setPicker('master')} className={`${field} mt-1 font-normal`} /></label>}
                    <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={draft.isDefaultTemplate} onChange={event => patch({ isDefaultTemplate: event.target.checked })} /> Default Template</label>
                    <div className="border border-slate-300">
                      <div className="grid grid-cols-[36px_140px_1fr] items-center bg-slate-100 px-2 py-1 text-xs font-bold"><button type="button" aria-label="Add visit type" disabled={!editing} onClick={() => setPicker('visit')} className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#05825D] text-white disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button><span>Code</span><span>Description</span></div>
                      {draft.visits.map(visit => (
                        <div key={visit.code} className="grid grid-cols-[36px_140px_1fr] border-t border-slate-100 px-2 py-1 text-xs"><span /><span>{visit.code}</span><span>{visit.name}</span></div>
                      ))}
                      {draft.visits.length === 0 && <p className="px-2 py-3 text-xs text-slate-500">Visit Types *</p>}
                    </div>
                  </div>
                )}
                {tab === 'Groups' && <Groups draft={draft} editing={editing} onAddGroup={() => setPicker('group')} onAddScreen={groupId => { setScreenGroupId(groupId); setPicker('screen'); }} onChange={menus => patch({ menus })} />}
                {tab === 'EHR Menu Items' && <Checks groups={placements.filter(item => item.menuSideId === 2)} selected={draft.menus.filter(item => item.menuSideId === 2).map(item => item.placementId)} onToggle={placement => patch({ menus: toggleMenu(draft.menus, placement, 2) })} />}
                {tab === 'PM Menu Items' && <PracticeTree items={bundle?.menuItems || []} selected={draft.practiceIds} onToggle={id => patch({ practiceIds: draft.practiceIds.includes(id) ? draft.practiceIds.filter(item => item !== id) : [...draft.practiceIds, id] })} />}
              </fieldset>
            </div>
            {picker && (
              <aside className="w-[260px] self-start border-l border-slate-200 pt-1">
                <div className={bar}><span className="relative text-xs font-bold">{picker === 'status' ? 'Status' : picker === 'category' ? 'Template Category' : picker === 'type' ? 'Template Type' : picker === 'master' ? 'Master Template' : picker === 'visit' ? 'Visit Types' : picker === 'group' ? 'Groups' : 'EHR Objects'}</span></div>
                <div className="max-h-[70vh] overflow-auto bg-white">
                  {picker === 'status' && ['Active', 'Inactive'].map((label, index) => <button key={label} type="button" onClick={() => { patch({ recordStatusId: label === 'Inactive' ? 2 : 1 }); setPicker(''); }} className={`${choice} ${index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{label}</button>)}
                  {picker === 'category' && ['EHR', 'Form'].map((label, index) => <button key={label} type="button" onClick={() => { patch({ templateCategoryId: label === 'Form' ? 2 : 1 }); setPicker(''); }} className={`${choice} ${index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{label}</button>)}
                  {picker === 'type' && ['Master', 'Clinic Define'].map((label, index) => <button key={label} type="button" onClick={() => { patch({ templateTypeId: label === 'Clinic Define' ? 2 : 1, masterTemplateId: label === 'Clinic Define' ? draft.masterTemplateId : 0 }); setPicker(''); }} className={`${choice} ${index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{label}</button>)}
                  {picker === 'master' && masters.map((item, index) => <button key={item.id} type="button" onClick={() => { patch({ masterTemplateId: item.id }); setPicker(''); }} className={`${choice} ${draft.masterTemplateId === item.id ? 'bg-[#d4f5e4] shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{item.name}</button>)}
                  {picker === 'visit' && visitCatalog.map((item, index) => {
                    const chosen = draft.visits.some(visit => visit.code === item.code);
                    return <button key={item.code} type="button" onClick={() => patch({ visits: chosen ? draft.visits.filter(visit => visit.code !== item.code) : [...draft.visits, item] })} className={`${choice} ${chosen ? 'bg-[#d4f5e4] shadow-[inset_0_0_0_0.15rem_#05825D]' : index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{item.code}</button>;
                  })}
                  {picker === 'visit' && visitCatalog.length === 0 && <p className="px-2 py-2 text-xs text-slate-500">No visit types.</p>}
                  {picker === 'master' && masters.length === 0 && <p className="px-2 py-2 text-xs text-slate-500">No master templates.</p>}
                  {picker === 'group' && leftGroups.map((item, index) => <button key={item.groupId} type="button" onClick={() => { const adding = placements.filter(row => row.groupId === item.groupId && row.menuSideId !== 2 && !draft.menus.some(menu => menu.placementId === row.id)); patch({ menus: [...draft.menus, ...adding.map((row, rowIndex) => ({ placementId: row.id, menuSideId: 1, sortOrder: draft.menus.length + rowIndex + 1, groupSortOrder: index + 1, mandatory: row.url === 'CC', copyFromPrevious: false, ccValue: '', groupId: row.groupId, groupName: row.groupName, screenName: row.screenName }))] }); setPicker(''); }} className={`${choice} ${index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{item.groupName}</button>)}
                  {picker === 'screen' && placements.filter(item => item.groupId === screenGroupId && !draft.menus.some(menu => menu.placementId === item.id)).map((item, index) => (
                    <button key={item.id} type="button" onClick={() => { patch({ menus: [...draft.menus, { placementId: item.id, menuSideId: 1, sortOrder: draft.menus.length + 1, groupSortOrder: 1, mandatory: false, copyFromPrevious: false, ccValue: '', groupId: item.groupId, groupName: item.groupName, screenName: item.screenName }] }); setPicker(''); }} className={`${choice} ${index % 2 ? 'bg-[#edf7f2]' : 'bg-[#f7fff9]'}`}>{item.screenName}</button>
                  ))}
                  {picker === 'group' && leftGroups.length === 0 && <p className="px-2 py-2 text-xs text-slate-500">No groups.</p>}
                  {picker === 'screen' && placements.filter(item => item.groupId === screenGroupId).length === 0 && <p className="px-2 py-2 text-xs text-slate-500">No records.</p>}
                </div>
              </aside>
            )}
          </div>
          {confirm && (
            <div className="pl-4 pt-4">
              <div className="w-[480px] border border-slate-300 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.35)]">
                <div className="flex h-10 items-center border-b border-slate-200 px-3 text-sm font-bold">Confirmation<button type="button" aria-label="Stay" onClick={() => setConfirm(false)} className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white"><X className="h-4 w-4" /></button></div>
                <div className="flex items-start gap-2 px-4 py-4 text-sm"><TriangleAlert className="mt-0.5 h-5 w-5 text-amber-500" />WARNING: You have unsaved changes. do you want to save these changes?</div>
                <div className="flex justify-center gap-3 pb-4">
                  <button type="button" onClick={() => { setConfirm(false); setDraft(null); }} className="inline-flex h-8 items-center gap-1 rounded bg-[#e11d2e] px-3 text-sm font-bold text-white"><X className="h-4 w-4" /> No</button>
                  <button type="button" onClick={() => void save()} className="inline-flex h-8 items-center gap-1 rounded bg-[#22a34a] px-3 text-sm font-bold text-white"><Check className="h-4 w-4" /> Yes</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function Groups({ draft, editing, onAddGroup, onAddScreen, onChange }: { draft: Draft; editing: boolean; onAddGroup: () => void; onAddScreen: (groupId: number) => void; onChange: (menus: MenuDraft[]) => void }) {
  const left = draft.menus.filter(item => item.menuSideId !== 2);
  const groups = [...new Map(left.map(item => [item.groupId, item.groupName])).entries()];
  return (
    <div>
      <div className="mb-2 flex items-center text-xs font-bold">Groups *<button type="button" aria-label="Add group" disabled={!editing} onClick={onAddGroup} className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded bg-[#05825D] text-white disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div>
      {groups.map(([groupId, name]) => (
        <div key={groupId} className="mb-2 border border-slate-300">
          <div className="flex items-center bg-[#edf7f2] px-2 py-1 text-xs font-bold">{name}<button type="button" aria-label={`Add ${name} screen`} disabled={!editing} onClick={() => onAddScreen(groupId)} className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded bg-[#05825D] text-white disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div>
          <div className="grid grid-cols-[1fr_90px_90px_70px] bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600"><span>Name</span><span>Copy</span><span>Mandatory</span><span>CC Value</span></div>
          {left.filter(item => item.groupId === groupId).map(item => (
            <div key={item.placementId} className="grid grid-cols-[1fr_90px_90px_70px] items-center gap-1 border-t border-slate-100 px-2 py-1 text-xs">
              <span>{item.screenName}</span>
              <input type="checkbox" checked={item.copyFromPrevious} onChange={event => onChange(draft.menus.map(menu => menu.placementId === item.placementId ? { ...menu, copyFromPrevious: event.target.checked } : menu))} />
              <input type="checkbox" checked={item.mandatory} onChange={event => onChange(draft.menus.map(menu => menu.placementId === item.placementId ? { ...menu, mandatory: event.target.checked } : menu))} />
              <input value={item.ccValue} onChange={event => onChange(draft.menus.map(menu => menu.placementId === item.placementId ? { ...menu, ccValue: event.target.value.replace(/\D/g, '').slice(0, 3) } : menu))} className="h-7 border border-slate-300 px-1" />
            </div>
          ))}
        </div>
      ))}
      {groups.length === 0 && <p className="text-xs text-slate-500">No groups on this template. Use the plus button to add one, then add its chart screens.</p>}
    </div>
  );
}

function Checks({ groups, selected, onToggle }: { groups: { id: number; groupName: string; screenName: string }[]; selected: number[]; onToggle: (row: { id: number; groupId?: number; groupName: string; screenName: string; menuSideId?: number }) => void }) {
  const names = [...new Set(groups.map(item => item.groupName))];
  return (
    <div className="space-y-2 text-sm">
      {names.map(name => (
        <div key={name}>
          <div className="font-bold text-[#053824]">{name}</div>
          {groups.filter(item => item.groupName === name).map(item => (
            <label key={item.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggle(item)} />{item.screenName}</label>
          ))}
        </div>
      ))}
      {groups.length === 0 && <p className="text-xs text-slate-500">No right-side chart screens are in the catalog.</p>}
    </div>
  );
}

function PracticeTree({ items, selected, onToggle }: { items: { id: number; displayName: string; screenLevel?: number; parentId?: number | null }[]; selected: number[]; onToggle: (id: number) => void }) {
  const columns = items.filter(item => (item.screenLevel || 0) === 0);
  return (
    <div className="space-y-2 text-sm">
      {columns.map(column => (
        <div key={column.id}>
          <div className="font-bold text-[#053824]">{column.displayName}</div>
          {items.filter(item => item.parentId === column.id).map(item => (
            <label key={item.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggle(item.id)} />{item.displayName}</label>
          ))}
        </div>
      ))}
      {columns.length === 0 && <p className="text-xs text-slate-500">No practice-board menu items.</p>}
    </div>
  );
}

function toggleMenu(menus: MenuDraft[], placement: { id: number; groupName: string; screenName: string; groupId?: number }, side: number): MenuDraft[] {
  if (menus.some(item => item.placementId === placement.id)) return menus.filter(item => item.placementId !== placement.id);
  return [...menus, { placementId: placement.id, menuSideId: side, sortOrder: menus.length + 1, groupSortOrder: 1, mandatory: false, copyFromPrevious: false, ccValue: '', groupId: placement.groupId || 0, groupName: placement.groupName, screenName: placement.screenName }];
}
