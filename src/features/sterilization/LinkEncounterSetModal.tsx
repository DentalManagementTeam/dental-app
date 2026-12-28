import React, { useState } from 'react';
import { X, Link2, ShieldCheck, AlertTriangle, Calendar, User, CheckCircle2 } from 'lucide-react';
import { InstrumentSet, ClinicalEncounter } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface LinkEncounterSetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLink: (data: {
    encounterId: string;
    setCode: string;
    nurseOrAssistantName?: string;
    notes?: string;
  }) => Promise<void>;
  availableSets: InstrumentSet[];
  encounters?: ClinicalEncounter[];
  preselectedEncounterId?: string;
  defaultNurse?: string;
}

export const LinkEncounterSetModal: React.FC<LinkEncounterSetModalProps> = ({
  isOpen,
  onClose,
  onLink,
  availableSets,
  encounters = [],
  preselectedEncounterId,
  defaultNurse = 'Anoma Perera (RDA)',
}) => {
  const [selectedEncounterId, setSelectedEncounterId] = useState(preselectedEncounterId || encounters[0]?.id || '');
  const [selectedSetCode, setSelectedSetCode] = useState(
    availableSets.find(s => s.status === 'Sterilized (Ready)')?.setCode || availableSets[0]?.setCode || ''
  );
  const [nurseName, setNurseName] = useState(defaultNurse);
  const [notes, setNotes] = useState('Pouch integrity inspected intact prior to chairside opening; chemical indicator strip confirmed complete color change.');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const currentSet = availableSets.find(s => s.setCode === selectedSetCode);
  const isSterilized = currentSet?.status === 'Sterilized (Ready)';
  const isExpired = currentSet?.expirationDate && new Date(currentSet.expirationDate) < new Date();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEncounterId) {
      alert('Please select or provide a valid clinical encounter.');
      return;
    }
    if (!selectedSetCode) {
      alert('Please select an instrument set.');
      return;
    }
    if (!isSterilized) {
      alert(`Safety rule violation: Set ${selectedSetCode} is currently in '${currentSet?.status}' status. Only sets marked 'Sterilized (Ready)' can be linked to patient care.`);
      return;
    }
    if (isExpired) {
      alert(`Safety rule violation: Set ${selectedSetCode} has exceeded its sterile packaging shelf life. Must be re-sterilized before clinical use.`);
      return;
    }

    try {
      setSaving(true);
      await onLink({
        encounterId: selectedEncounterId,
        setCode: selectedSetCode,
        nurseOrAssistantName: nurseName,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Failed to link instrument set: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Chairside Instrument Traceability</h3>
              <p className="text-xs text-slate-500">Link verified sterile instrument tray to patient encounter</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Patient Clinical Encounter *
            </label>
            {encounters.length > 0 ? (
              <select
                value={selectedEncounterId}
                onChange={(e) => setSelectedEncounterId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-white"
                required
              >
                {encounters.map((enc) => (
                  <option key={enc.id} value={enc.id}>
                    Encounter #{enc.id.substring(0, 8)} &bull; {enc.chiefComplaint || 'Dental Treatment'} &bull; {enc.serviceDate ? new Date(enc.serviceDate).toLocaleDateString() : 'Active'}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={selectedEncounterId}
                onChange={(e) => setSelectedEncounterId(e.target.value)}
                placeholder="Enter Encounter ID..."
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                required
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instrument Set / Cassette *
            </label>
            <select
              value={selectedSetCode}
              onChange={(e) => setSelectedSetCode(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 bg-white"
              required
            >
              {availableSets.map((s) => (
                <option key={s.id} value={s.setCode}>
                  {s.setCode} - {s.name} ({s.status})
                </option>
              ))}
            </select>
          </div>

          {currentSet && (
            <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${
              isSterilized && !isExpired 
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' 
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}>
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  {isSterilized && !isExpired ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  )}
                  {currentSet.name}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  isSterilized ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {currentSet.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div>
                  <span className="text-slate-500">Packaging:</span> {currentSet.packagingType || 'Pouch'}
                </div>
                <div>
                  <span className="text-slate-500">Sterilization Cycle:</span> {currentSet.sterilizationCycleNumber || 'N/A'}
                </div>
                <div>
                  <span className="text-slate-500">Sterilized On:</span> {currentSet.lastSterilizedDate ? new Date(currentSet.lastSterilizedDate).toLocaleDateString() : 'N/A'}
                </div>
                <div>
                  <span className="text-slate-500">Expires:</span> {currentSet.expirationDate ? new Date(currentSet.expirationDate).toLocaleDateString() : 'N/A'}
                  {isExpired && <span className="ml-1 text-rose-600 font-bold">(EXPIRED)</span>}
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chairside Assistant / Nurse
            </label>
            <input
              type="text"
              value={nurseName}
              onChange={(e) => setNurseName(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Verification & Chairside Inspection Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !isSterilized || isExpired}
              className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5 ${
                !isSterilized || isExpired 
                  ? 'bg-slate-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {saving ? 'Linking Set...' : 'Confirm Set Usage at Chairside'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
