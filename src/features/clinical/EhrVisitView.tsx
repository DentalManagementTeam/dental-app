import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Paperclip, Save, X } from 'lucide-react';
import { ClinicalEncounter, Patient } from '../../types/dental';
import { EhrOpenResult, EhrScreenLayout, api } from '../../services/api';
import { getErrorMessage } from '../../lib/errors';

const bar = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const note = 'min-h-16 w-full rounded-none border border-slate-300 bg-white px-2 py-1 text-sm outline-none focus:border-[#05825D] disabled:bg-slate-50';
const sectionBtn = 'flex min-h-8 w-full items-center rounded-md bg-[#05825D] px-2 py-1 text-left text-xs font-semibold text-white';

function usDate(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}

export const EhrVisitView: React.FC = () => {
  const { checkInKey } = useParams();
  const navigate = useNavigate();
  const [chart, setChart] = useState<EhrOpenResult | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [visit, setVisit] = useState<ClinicalEncounter | null>(null);
  const [groupId, setGroupId] = useState(0);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!checkInKey) return;
    let cancelled = false;
    api.openEhr(checkInKey).then(async opened => {
      if (cancelled) return;
      setChart(opened);
      setGroupId(opened.groups[0]?.groupId || 0);
      const [person, encounters] = await Promise.all([
        api.getPatientById(opened.patientId),
        api.getEncounters(opened.patientId),
      ]);
      if (cancelled) return;
      setPatient(person);
      const match = encounters.find(item => item.appointmentId === opened.checkInKey) || encounters.find(item => item.date === opened.date);
      setVisit(match || blankEncounter(opened));
    }).catch(error => { if (!cancelled) setNotice(getErrorMessage(error) || 'The chart could not be opened.'); });
    return () => { cancelled = true; };
  }, [checkInKey]);

  const group = chart?.groups.find(item => item.groupId === groupId) || chart?.groups[0];
  const locked = !!visit?.isSigned || !!chart?.visit?.isPublish;
  const filled = chart ? chart.groups.flatMap(item => item.screens).filter(screen => filledScreen(screen, visit)).length : 0;
  const total = chart ? chart.groups.reduce((sum, item) => sum + item.screens.length, 0) : 0;
  const progress = total === 0 ? 0 : Math.round((filled / total) * 100);

  const save = async () => {
    if (!chart || !visit) return;
    if (chart.groups.some(item => item.screens.some(screen => screen.url === 'CC' && screen.mandatory)) && !visit.chiefComplaint.trim()) {
      setNotice('Today\'s chief complaint is required.');
      return;
    }
    setSaving(true);
    setNotice('');
    try {
      const saved = visit.id ? await api.updateEncounter(visit.id, visit) : await api.createEncounter({ ...visit, isDraft: true, isSigned: false });
      setVisit(saved);
      if (chart.visit) {
        await api.saveChartVisit({ ...chart.visit, isReadyToCheckout: chart.visit.isReadyToCheckout, isPublish: chart.visit.isPublish });
      }
    } catch (error) {
      setNotice(getErrorMessage(error) || 'The chart could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  if (!checkInKey) {
    return (
      <div className="border border-slate-300 bg-white p-6 text-sm text-slate-700">
        <h1 className="text-base font-bold text-[#053824]">EHR</h1>
        <p className="mt-2">The chart opens from a checked-in visit. On the practice board, click the EHR button on that visit.</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[560px] flex-col overflow-hidden border border-slate-400 bg-[#f4f7f6]">
      <div className={bar}>
        <h1 className="relative text-[15px] font-bold">EHR{chart?.templateName ? ` · ${chart.templateName}` : ''}</h1>
        <button type="button" onClick={() => void save()} disabled={saving || locked || !visit} className="relative ml-auto inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50"><Save className="h-3.5 w-3.5" /> Save</button>
        <button type="button" title="Attachments" aria-label="Attachments" onClick={() => navigate('/edocs-patient')} className="relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#05825D]"><Paperclip className="h-3.5 w-3.5" /></button>
        <button type="button" title="Close" aria-label="Close" onClick={() => navigate('/practice')} className="relative inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white"><X className="h-4 w-4" /></button>
      </div>
      {notice && <div className="border-b border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{notice}</div>}
      {!chart && !notice && <p className="p-4 text-sm text-slate-500">Opening the checked-in chart…</p>}
      {chart && (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px]">
          <section className="flex min-h-0 flex-col">
            <div className="flex flex-wrap gap-2 bg-[#053824] p-2 text-xs text-white">
              <div className="min-w-52 flex-1 rounded-md bg-[#03553c] px-2 py-1.5"><div className="font-bold">{chart.patientName}</div><div>Account #: {patient?.patientNumber || '—'}</div><div>DOB: {usDate(patient?.dateOfBirth)}{patient ? `, Age: ${patient.age}` : ''}</div></div>
              <div className="min-w-52 flex-1 rounded-md bg-[#03553c] px-2 py-1.5"><div className="font-bold">{chart.visitType || 'Visit'}</div><div>Visit date: {usDate(chart.date)}</div><div>Check-in #: {chart.checkInNumber || '—'}</div></div>
              <div className="min-w-52 flex-1 rounded-md bg-[#03553c] px-2 py-1.5"><div className="font-bold">{patient?.insuranceProvider || 'No insurance'}</div><div>Incident #: {chart.incidentNumber ?? '—'}</div><div>Room: {chart.room || '—'}</div></div>
            </div>
            <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-2 py-1">
              <div className="relative h-5 flex-1 overflow-hidden bg-slate-200 text-center text-xs font-bold text-[#053824]"><div className="absolute inset-y-0 left-0 bg-[#05825D]" style={{ width: `${progress}%` }} /><span className="relative">{progress}%</span></div>
            </div>
            {chart.message && <p className="bg-amber-50 px-3 py-2 text-xs text-amber-900">{chart.message} Set the groups on Control Center → Masters → Templates.</p>}
            <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 pt-1">
              {chart.groups.map(item => (
                <button key={item.groupId} type="button" onClick={() => setGroupId(item.groupId)} className={`h-8 shrink-0 rounded-t-md px-3 text-xs font-bold ${group?.groupId === item.groupId ? 'bg-gradient-to-b from-[#d4f5e4] via-[#8fd4ae] to-[#3dae78] text-[#053824]' : 'bg-white text-slate-700'}`}>{item.name}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-auto bg-white p-2">
              {group && visit && group.screens.map(screen => (
                <div key={screen.screenId} className="grid items-start gap-2">
                  <div className={sectionBtn}>{screen.name}{screen.mandatory && <span className="ml-1 text-rose-200">*</span>}</div>
                  <ScreenField screen={screen} visit={visit} patient={patient} locked={locked} onChange={setVisit} />
                </div>
              ))}
            </div>
          </section>
          <aside className="flex min-h-0 flex-col border-l border-[#b7e4cc] bg-[#f3fbf7]">
            <div className="flex h-8 items-center border-b border-[#b7e4cc] px-2 text-xs font-bold text-[#053824]"><span className="border-b-2 border-[#05825D]">Overview</span></div>
            <div className="min-h-0 flex-1 space-y-2 overflow-auto p-2 text-xs">
              <div className="bg-[#8fd4ae] px-2 py-2 text-center text-sm font-bold text-[#053824]">{chart.visitType}</div>
              <div><span className="font-bold">Provider</span><div className="mt-1 border border-slate-300 bg-white px-2 py-1">{chart.providerName || '—'}</div></div>
              <div>{visit?.isSigned ? `Signed${visit.signedBy ? ` by ${visit.signedBy}` : ''}` : 'Not signed'}</div>
              <label className="flex items-center gap-2 font-bold"><input type="checkbox" disabled={locked} checked={!!chart.visit?.isReadyToCheckout} onChange={event => setChart(current => current?.visit ? { ...current, visit: { ...current.visit, isReadyToCheckout: event.target.checked } } : current)} /> Checkout</label>
              <label className="flex items-center gap-2 font-bold"><input type="checkbox" disabled={locked} checked={!!chart.visit?.isPublish} onChange={event => setChart(current => current?.visit ? { ...current, visit: { ...current.visit, isPublish: event.target.checked } } : current)} /> Publish</label>
              <div>
                <div className="mb-1 font-bold">Problem List</div>
                {(visit?.diagnoses || []).length === 0 ? <p className="text-slate-500">No results found</p> : visit?.diagnoses.map((item, index) => <div key={item} className="border border-slate-300 bg-white px-2 py-1">{index + 1}. {item}</div>)}
              </div>
              <div>
                <div className="mb-1 font-bold">Allergies</div>
                {(patient?.allergies || []).length === 0 ? <p className="text-slate-500">No results found</p> : patient?.allergies.map(item => <div key={item} className="border border-slate-300 bg-white px-2 py-1">{item}</div>)}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

function ScreenField({ screen, visit, patient, locked, onChange }: { screen: EhrScreenLayout; visit: ClinicalEncounter; patient: Patient | null; locked: boolean; onChange: (next: ClinicalEncounter) => void }) {
  const patch = (change: Partial<ClinicalEncounter>) => onChange({ ...visit, ...change });
  const lines = (value: string[]) => value.filter(Boolean).join('\n');
  if (screen.url === 'CC') return <textarea disabled={locked} value={visit.chiefComplaint} onChange={event => patch({ chiefComplaint: event.target.value })} className={note} />;
  if (screen.url === 'HPI') return <textarea disabled={locked} value={visit.historyOfPresentIllness || ''} onChange={event => patch({ historyOfPresentIllness: event.target.value })} className={note} />;
  if (screen.url === 'PMH') return <textarea disabled={locked} value={visit.medicalHistoryReviewNotes || ''} onChange={event => patch({ medicalHistoryReviewNotes: event.target.value })} className={note} />;
  if (screen.url === 'EXAM') return <textarea disabled={locked} value={visit.examinationNotes} onChange={event => patch({ examinationNotes: event.target.value })} className={note} />;
  if (screen.url === 'ASSESS') return <textarea disabled={locked} value={visit.dentistAssessment || ''} onChange={event => patch({ dentistAssessment: event.target.value })} className={note} />;
  if (screen.url === 'POSTOP') return <textarea disabled={locked} value={visit.postOpInstructions} onChange={event => patch({ postOpInstructions: event.target.value })} className={note} />;
  if (screen.url === 'FOLLOW') return <textarea disabled={locked} value={visit.followUpRecommendations || ''} onChange={event => patch({ followUpRecommendations: event.target.value })} className={note} />;
  if (screen.url === 'CHECKOUT') return <textarea disabled={locked} value={visit.procedureNotes || ''} onChange={event => patch({ procedureNotes: event.target.value })} className={note} />;
  if (screen.url === 'PROBLEMS') return <textarea disabled={locked} value={lines(visit.diagnoses || [])} onChange={event => patch({ diagnoses: event.target.value.split('\n').map(item => item.trim()).filter(Boolean) })} className={note} placeholder="One problem per line" />;
  if (screen.url === 'PLAN') return <textarea disabled={locked} value={lines(visit.proceduresPerformed || [])} onChange={event => patch({ proceduresPerformed: event.target.value.split('\n').map(item => item.trim()).filter(Boolean) })} className={note} placeholder="One procedure per line" />;
  if (screen.url === 'OH') return <select disabled={locked} value={visit.oralHygieneStatus || ''} onChange={event => patch({ oralHygieneStatus: (event.target.value || undefined) as ClinicalEncounter['oralHygieneStatus'] })} className="h-8 w-full border border-slate-300 px-2 text-sm"><option value="">Not recorded</option>{['Excellent', 'Good', 'Fair', 'Poor'].map(item => <option key={item}>{item}</option>)}</select>;
  if (screen.url === 'RECALL') return <input disabled={locked} type="number" min={0} max={36} value={visit.recallIntervalMonths ?? ''} onChange={event => patch({ recallIntervalMonths: event.target.value === '' ? undefined : Number(event.target.value) })} className="h-8 w-32 border border-slate-300 px-2 text-sm" placeholder="Months" />;
  if (screen.url === 'ALL') return <ReadList rows={patient?.allergies || []} empty="No allergies recorded." />;
  if (screen.url === 'MED') return <ReadList rows={patient?.medications || []} empty="No current medications." />;
  return <p className="px-2 py-1 text-xs text-slate-500">{screen.done ? 'Completed on this visit.' : 'This template screen has no dental entry yet.'}</p>;
}

function ReadList({ rows, empty }: { rows: string[]; empty: string }) {
  return rows.length === 0 ? <p className="px-2 py-1 text-xs text-slate-500">{empty}</p> : <div className="space-y-1">{rows.map(row => <div key={row} className="border border-slate-200 px-2 py-1 text-sm">{row}</div>)}</div>;
}

function filledScreen(screen: EhrScreenLayout, visit: ClinicalEncounter | null) {
  if (!visit) return false;
  const text: Record<string, string | undefined> = {
    CC: visit.chiefComplaint, HPI: visit.historyOfPresentIllness, PMH: visit.medicalHistoryReviewNotes,
    EXAM: visit.examinationNotes, ASSESS: visit.dentistAssessment, POSTOP: visit.postOpInstructions,
    FOLLOW: visit.followUpRecommendations, CHECKOUT: visit.procedureNotes, OH: visit.oralHygieneStatus,
    PROBLEMS: visit.diagnoses.join(' '), PLAN: visit.proceduresPerformed.join(' '),
  };
  return Boolean(text[screen.url || '']?.trim()) || screen.done;
}

function blankEncounter(chart: EhrOpenResult): ClinicalEncounter {
  return {
    id: '', encounterNumber: '', patientId: chart.patientId, appointmentId: chart.checkInKey, dentistId: chart.dentistId,
    dentistName: chart.providerName, branchId: chart.branchId, date: chart.date, startTime: chart.startTime,
    visitType: chart.visitType || 'Routine Dental Care', status: 'In consultation', medicalHistoryReviewed: true,
    chiefComplaint: '', examinationNotes: '', diagnoses: [], proceduresPerformed: [], materialsUsed: [],
    prescriptionsIssued: [], postOpInstructions: '', vitals: {}, isDraft: true, isSigned: false,
  };
}
