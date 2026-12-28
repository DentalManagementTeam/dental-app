import React, { useEffect, useRef, useState } from 'react';
import { Patient } from '../../types/dental';
import { api } from '../../services/api';

function formatDob(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${month}/${day}/${year}` : value;
}

/** Patient lookup used while making an appointment. Search by name, account, phone, national ID, or date of birth. */
export const PatientLookup: React.FC<{
  keyword: string;
  selectedId?: string;
  onSelect: (patient: Patient) => void;
}> = ({ keyword, selectedId, onSelect }) => {
  const pageSize = 10;
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('Please enter a value to search.');
  const onSelectRef = useRef(onSelect);
  const autoPicked = useRef('');
  onSelectRef.current = onSelect;

  useEffect(() => { setPage(1); }, [keyword]);

  useEffect(() => {
    const term = keyword.trim();
    if (!term) {
      setRows([]);
      setTotal(0);
      setLoading(false);
      setMessage('Please enter a value to search.');
      return;
    }
    let cancelled = false;
    const handle = window.setTimeout(() => {
      setLoading(true);
      setMessage('');
      void api.getPatientsPaged({ page, pageSize, search: term })
        .then(result => {
          if (cancelled) return;
          setRows(result.items);
          setTotal(result.totalCount);
          if (result.totalCount === 0) setMessage('Patient not found.');
          else if (result.totalCount === 1 && page === 1 && result.items[0] && autoPicked.current !== term) {
            autoPicked.current = term;
            onSelectRef.current(result.items[0]);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setRows([]);
            setTotal(0);
            setMessage('Patient search failed.');
          }
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [keyword, page]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex max-h-72 w-full min-w-0 flex-col overflow-hidden bg-white">
      <div className="min-h-0 flex-1 overflow-auto bg-white">
        <table className="w-full bg-white text-left text-[11px] text-slate-800">
          <thead className="sticky top-0 bg-[#e4e7eb] text-[11px] font-bold text-slate-800">
            <tr>
              {['Last Name', 'First Name', 'DOB', 'Cell Phone', 'Account #', 'SSN'].map(heading => (
                <th key={heading} className="border-b border-slate-300 bg-[#e4e7eb] px-2 py-1.5">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(patient => {
              const selected = selectedId === patient.id;
              return (
                <tr key={patient.id} onClick={() => onSelect(patient)} className={`cursor-pointer border-t border-slate-200 ${selected ? 'bg-[#d4f5e4] font-semibold text-[#053824]' : 'bg-white hover:bg-[#edf7f2]'}`}>
                  <td className="px-2 py-1.5">{patient.lastName}</td>
                  <td className="px-2 py-1.5">{patient.firstName}</td>
                  <td className="whitespace-nowrap px-2 py-1.5">{formatDob(patient.dateOfBirth)}</td>
                  <td className="whitespace-nowrap px-2 py-1.5">{patient.phone}</td>
                  <td className="px-2 py-1.5">{patient.patientNumber}</td>
                  <td className="px-2 py-1.5">{patient.nationalId}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && rows.length === 0 && <p className="bg-white px-3 py-4 text-sm text-slate-600">{message}</p>}
        {loading && <p className="bg-white px-3 py-2 text-xs text-slate-500">Searching…</p>}
      </div>
      {total > pageSize && (
        <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-600">
          <span>{total} patients</span>
          <div className="flex items-center gap-1">
            <button type="button" disabled={page <= 1} onClick={() => setPage(current => Math.max(1, current - 1))} className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold disabled:opacity-40">Prev</button>
            <span className="px-1">{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(current => current + 1)} className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
};
