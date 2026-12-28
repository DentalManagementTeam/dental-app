import React, { useState, useEffect, useMemo } from 'react';
import { X, Save, ShieldAlert, ShieldCheck, CheckCircle2, Clock, Thermometer } from 'lucide-react';
import { getErrorMessage } from '../../lib/errors';

const sheetTitle = 'relative flex h-10 shrink-0 items-center gap-2 overflow-hidden border-b border-[#024832] bg-gradient-to-b from-[#3dae78] via-[#05825D] to-[#03553c] px-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-gradient-to-b before:from-white/35 before:to-transparent';
const sheetFooter = 'h-8 shrink-0 border-t border-[#8fd4ae] bg-gradient-to-b from-[#f7fff9] via-[#e7f8ef] to-[#d4f5e4] shadow-[inset_0_1px_0_#fff,0_-1px_0_rgba(5,130,93,0.15)]';
const sheetFields = '[&_input:not([type=checkbox])]:mt-0.5 [&_input:not([type=checkbox])]:h-8 [&_input:not([type=checkbox])]:rounded-md [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:border-slate-300 [&_input:not([type=checkbox])]:bg-white [&_input:not([type=checkbox])]:px-2.5 [&_input:not([type=checkbox])]:py-0 [&_input:not([type=checkbox])]:text-xs [&_input:not([type=checkbox])]:font-normal [&_select]:mt-0.5 [&_select]:h-8 [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-2 [&_select]:py-0 [&_select]:text-xs [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-2.5 [&_textarea]:py-1.5 [&_textarea]:text-xs [&_label]:text-[11px] [&_label]:font-medium [&_label]:text-slate-600';
const cycleCard = 'rounded-none border border-slate-400 bg-white p-3 shadow-[2px_3px_0_rgba(5,40,28,0.18),0_6px_14px_rgba(15,23,42,0.12)]';
const sectionBadge = 'flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#edf7f2] text-[#05825D] ring-1 ring-[#8fd4ae]';
import { SterilizationCycle, SterilizationEquipment, InstrumentSet } from '../../types/dental';

interface LogSterilizationCycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (cycleData: Partial<SterilizationCycle>) => Promise<void>;
  equipment: SterilizationEquipment[];
  instrumentSets: InstrumentSet[];
  activeBranchId: string;
  defaultOperator?: string;
}

export const LogSterilizationCycleModal: React.FC<LogSterilizationCycleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  equipment,
  instrumentSets,
  activeBranchId,
  defaultOperator = 'Kasun Silva (Dental Nurse)',
}) => {
  const autoclaves = equipment.filter(e => e.equipmentType.includes('Autoclave') || e.equipmentType.includes('Sterilizer'));
  const activeAutoclaveName = autoclaves[0]?.name || 'Tuttnauer Elara 11 Class-B Pre-Vacuum Autoclave';

  // Form State
  const [autoclaveId, setAutoclaveId] = useState(activeAutoclaveName);
  const [cycleProgram, setCycleProgram] = useState('134°C Class-B Pre-Vacuum (Porous/Hollow)');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [endTime, setEndTime] = useState(
    new Date(Date.now() + 45 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [operatorName, setOperatorName] = useState(defaultOperator);
  const [operatorRole, setOperatorRole] = useState('Dental Nurse');

  // Physical Parameters
  const [temperatureCelsius, setTemperatureCelsius] = useState<number>(134.5);
  const [pressurePsi, setPressurePsi] = useState<number>(30.5);
  const [chamberPressureBar, setChamberPressureBar] = useState<number>(2.15);
  const [holdTimeMinutes, setHoldTimeMinutes] = useState<number>(4.0);
  const [vacuumPulsesCount, setVacuumPulsesCount] = useState<number>(3);
  const [dryingTimeMinutes, setDryingTimeMinutes] = useState<number>(15.0);

  // Indicators
  const [chemicalIndicatorType, setChemicalIndicatorType] = useState('Class 5 Chemical Integrator (3M Comply)');
  const [chemicalIndicatorPassed, setChemicalIndicatorPassed] = useState<boolean>(true);
  const [chemicalIndicatorLotNumber, setChemicalIndicatorLotNumber] = useState(`LOT-CH-${new Date().toISOString().slice(5, 10).replace('-', '')}`);

  const [biologicalIndicatorType, setBiologicalIndicatorType] = useState('Geobacillus stearothermophilus 10^6 (3M Attest)');
  const [biologicalIndicatorPassed, setBiologicalIndicatorPassed] = useState<boolean>(true);
  const [biologicalIndicatorLotNumber, setBiologicalIndicatorLotNumber] = useState(`LOT-BIO-${new Date().toISOString().slice(5, 10).replace('-', '')}`);
  const [biologicalIncubationHours, setBiologicalIncubationHours] = useState<number>(24.0);
  const [biologicalIndicatorStatus, setBiologicalIndicatorStatus] = useState<string>('Passed (Negative)');

  const [bowieDickPassed, setBowieDickPassed] = useState<boolean>(true);

  // Load details
  const [loadDescription, setLoadDescription] = useState('2x Surgical Extraction Cassettes, 3x Examination Kits, 2x Composite Trays');
  const [cassettesCount, setCassettesCount] = useState<number>(7);
  const [selectedSetCodes, setSelectedSetCodes] = useState<string[]>([]);
  const [failureReason, setFailureReason] = useState<string>('');
  const [correctiveActionNotes, setCorrectiveActionNotes] = useState<string>('');

  const [saving, setSaving] = useState(false);

  // Auto-fill parameters when cycle program changes
  useEffect(() => {
    if (cycleProgram.includes('134°C Prion')) {
      setTemperatureCelsius(134.8);
      setHoldTimeMinutes(18.0);
      setChamberPressureBar(2.18);
      setPressurePsi(31.2);
    } else if (cycleProgram.includes('134°C')) {
      setTemperatureCelsius(134.5);
      setHoldTimeMinutes(4.0);
      setChamberPressureBar(2.15);
      setPressurePsi(30.5);
    } else if (cycleProgram.includes('121°C')) {
      setTemperatureCelsius(121.5);
      setHoldTimeMinutes(20.0);
      setChamberPressureBar(1.15);
      setPressurePsi(16.5);
    } else if (cycleProgram.includes('Bowie-Dick')) {
      setTemperatureCelsius(134.0);
      setHoldTimeMinutes(3.5);
      setLoadDescription('Daily Bowie-Dick Chemical Air-Removal Test Pack (No instruments)');
      setCassettesCount(1);
    }
  }, [cycleProgram]);

  // Safety rule evaluation
  const safetyEvaluation = useMemo(() => {
    const is134 = cycleProgram.includes('134');
    const is121 = cycleProgram.includes('121');

    const tempFailed = (is134 && temperatureCelsius < 134.0) || (is121 && temperatureCelsius < 121.0);
    const holdFailed = (is134 && holdTimeMinutes < 3.5) || (is121 && holdTimeMinutes < 15.0);
    const chemFailed = !chemicalIndicatorPassed;
    const bioFailed = biologicalIndicatorStatus.includes('Failed') || !biologicalIndicatorPassed;
    const isIncubating = biologicalIndicatorStatus.includes('Incubating');

    const isFailed = tempFailed || holdFailed || chemFailed || bioFailed;

    let message = '';
    if (tempFailed) message += `Temperature (${temperatureCelsius}°C) is below minimum sterilizer threshold. `;
    if (holdFailed) message += `Hold time (${holdTimeMinutes} min) does not satisfy required sterilization duration. `;
    if (chemFailed) message += 'Class 5/6 chemical integrator did not reach safe clearance end-point. ';
    if (bioFailed) message += 'Biological spore test exhibited positive microbial growth. ';

    return {
      isFailed,
      isIncubating,
      tempFailed,
      holdFailed,
      chemFailed,
      bioFailed,
      reasons: message.trim(),
    };
  }, [cycleProgram, temperatureCelsius, holdTimeMinutes, chemicalIndicatorPassed, biologicalIndicatorPassed, biologicalIndicatorStatus]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (safetyEvaluation.isFailed && !failureReason) {
      setFailureReason(safetyEvaluation.reasons);
    }

    try {
      setSaving(true);
      await onSave({
        branchId: activeBranchId,
        autoclaveId,
        cycleProgram,
        date,
        startTime,
        endTime,
        holdTimeMinutes,
        operatorName,
        operatorRole,
        temperatureCelsius,
        pressurePsi,
        chamberPressureBar,
        vacuumPulsesCount,
        dryingTimeMinutes,
        chemicalIndicatorType,
        chemicalIndicatorPassed,
        chemicalIndicatorLotNumber,
        biologicalIndicatorType,
        biologicalIndicatorPassed,
        biologicalIndicatorLotNumber,
        biologicalIncubationHours,
        biologicalIndicatorStatus,
        bowieDickPassed,
        loadDescription,
        cassettesProcessedCount: Number(cassettesCount),
        processedSetCodes: selectedSetCodes,
        status: safetyEvaluation.isFailed
          ? 'Quarantined (Failed)'
          : safetyEvaluation.isIncubating
          ? 'Pending Biological Verification'
          : 'Released (Passed)',
        failureReason: safetyEvaluation.isFailed ? (failureReason || safetyEvaluation.reasons) : undefined,
        correctiveActionNotes: correctiveActionNotes || undefined,
      });
      onClose();
    } catch (err: unknown) {
      alert(`Safety Validation: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-900/20" onClick={onClose}>
      <div className="flex h-full w-[960px] max-w-full flex-col bg-white shadow-xl" onClick={event => event.stopPropagation()}>
        <div className={sheetTitle}>
          <h3 className="relative truncate text-[15px] font-bold text-white">Log Autoclave Cycle</h3>
          <button type="submit" form="sterilization-cycle-form" disabled={saving} className="relative ml-auto flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-bold text-[#05825D] disabled:opacity-50">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Record...' : safetyEvaluation.isFailed ? 'Save as Quarantined (Failed)' : 'Verify & Release Cycle (Passed)'}
          </button>
          <button type="button" onClick={onClose} title="Close" className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-md bg-rose-500 text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form id="sterilization-cycle-form" onSubmit={handleSubmit} className={`min-h-0 flex-1 space-y-3 overflow-y-auto p-3 ${sheetFields}`}>
        {safetyEvaluation.isFailed ? (
          <div className="flex items-start gap-2 border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs text-rose-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              <strong>Failed cycle. </strong>
              {safetyEvaluation.reasons} Save will lock this cycle as Quarantined and quarantine the included sets.
            </span>
          </div>
        ) : safetyEvaluation.isIncubating ? (
          <div className="flex items-start gap-2 border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Biological spore test is incubating ({biologicalIncubationHours}h). Save will mark this cycle Pending Biological Verification.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 border border-[#8fd4ae] bg-[#edf7f2] px-2.5 py-2 text-xs text-[#053824]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#05825D]" />
            <span>Temperature, hold time, chemical indicator, and biological result meet the sterilization rule. Save will release this cycle.</span>
          </div>
        )}

          <div className={`${cycleCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><ShieldCheck className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Equipment and program</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sterilizer / Autoclave Unit</label>
                <select
                  value={autoclaveId}
                  onChange={e => setAutoclaveId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                >
                  {autoclaves.map(a => (
                    <option key={a.id} value={a.name}>
                      {a.equipmentCode} - {a.name} ({a.chamberCapacityLiters}L)
                    </option>
                  ))}
                  {autoclaves.length === 0 && (
                    <option value="Tuttnauer Elara 11 Class-B Pre-Vacuum Autoclave">
                      Tuttnauer Elara 11 Class-B Pre-Vacuum Autoclave
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cycle Program Protocol</label>
                <select
                  value={cycleProgram}
                  onChange={e => setCycleProgram(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white font-medium text-slate-900"
                >
                  <option value="134°C Class-B Pre-Vacuum (Porous/Hollow)">134°C Class-B Pre-Vacuum (Porous/Hollow - 4 min)</option>
                  <option value="134°C Prion Cycle (Extended Hold - 18 min)">134°C Prion Cycle (Extended Hold - 18 min)</option>
                  <option value="121°C Gravity (Heat Sensitive - 20 min)">121°C Gravity (Heat Sensitive - 20 min)</option>
                  <option value="Daily Bowie-Dick Air-Removal Test">Daily Bowie-Dick Air-Removal Test</option>
                  <option value="Daily Vacuum Leak Test">Daily Vacuum Leak Test</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Operator & Role</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={operatorName}
                    onChange={e => setOperatorName(e.target.value)}
                    placeholder="Operator Name"
                    className="w-2/3 border border-slate-300 rounded-lg p-2"
                    required
                  />
                  <input
                    type="text"
                    value={operatorRole}
                    onChange={e => setOperatorRole(e.target.value)}
                    placeholder="Role"
                    className="w-1/3 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cycle Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Time</label>
                <input
                  type="text"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Time</label>
                <input
                  type="text"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 2: Physical Parameters */}
          <div className={`${cycleCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><Thermometer className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Physical parameters</h4>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <div>
                <label className="mb-1 block">Chamber Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={temperatureCelsius}
                  onChange={e => setTemperatureCelsius(parseFloat(e.target.value) || 0)}
                  className={`w-full font-mono ${safetyEvaluation.tempFailed ? 'border-rose-400 bg-rose-50 text-rose-900' : ''}`}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block">Hold Time (Min)</label>
                <input
                  type="number"
                  step="0.5"
                  value={holdTimeMinutes}
                  onChange={e => setHoldTimeMinutes(parseFloat(e.target.value) || 0)}
                  className={`w-full font-mono ${safetyEvaluation.holdFailed ? 'border-rose-400 bg-rose-50 text-rose-900' : ''}`}
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pressure (Bar)</label>
                <input
                  type="number"
                  step="0.01"
                  value={chamberPressureBar}
                  onChange={e => setChamberPressureBar(parseFloat(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pre-Vacuum Pulses</label>
                <input
                  type="number"
                  value={vacuumPulsesCount}
                  onChange={e => setVacuumPulsesCount(parseInt(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Drying Time (Min)</label>
                <input
                  type="number"
                  step="1"
                  value={dryingTimeMinutes}
                  onChange={e => setDryingTimeMinutes(parseFloat(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 3: Chemical & Biological Monitoring */}
          <div className={`${cycleCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><ShieldAlert className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Chemical and biological indicators</h4>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-2 border border-slate-300 bg-[#f7fff9] p-2.5">
                <span className="block text-xs font-semibold text-slate-800">Chemical Indicator (Pouch / Cassette)</span>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Indicator Type</label>
                  <select
                    value={chemicalIndicatorType}
                    onChange={e => setChemicalIndicatorType(e.target.value)}
                    className="w-full border border-slate-300 rounded p-1.5 bg-white text-xs"
                  >
                    <option value="Class 5 Chemical Integrator (3M Comply)">Class 5 Chemical Integrator (3M Comply)</option>
                    <option value="Class 6 Emulating Indicator (Prowash/SteriClin)">Class 6 Emulating Indicator (Prowash/SteriClin)</option>
                    <option value="Class 4 Multi-Variable Strip">Class 4 Multi-Variable Strip</option>
                    <option value="Class 1 Process Indicator Tape">Class 1 Process Indicator Tape</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Lot Number</label>
                    <input
                      type="text"
                      value={chemicalIndicatorLotNumber}
                      onChange={e => setChemicalIndicatorLotNumber(e.target.value)}
                      className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                    />
                  </div>
                  <div className="w-36 flex flex-col justify-end">
                    <label className="flex items-center gap-2 p-1.5 rounded border cursor-pointer select-none text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={chemicalIndicatorPassed}
                        onChange={e => setChemicalIndicatorPassed(e.target.checked)}
                        className="accent-[#05825D]"
                      />
                      <span className={chemicalIndicatorPassed ? 'text-emerald-700' : 'text-rose-700'}>
                        {chemicalIndicatorPassed ? 'Passed (Color OK)' : 'FAILED'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Biological Indicator */}
              <div className="space-y-2 border border-slate-300 bg-[#f7fff9] p-2.5">
                <span className="block text-xs font-semibold text-slate-800">Biological Spore Monitoring (Attest)</span>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Spore Test Result Status</label>
                  <select
                    value={biologicalIndicatorStatus}
                    onChange={e => {
                      const val = e.target.value;
                      setBiologicalIndicatorStatus(val);
                      setBiologicalIndicatorPassed(val.includes('Passed'));
                    }}
                    className={`w-full border rounded p-1.5 font-bold text-xs ${
                      biologicalIndicatorStatus.includes('Passed')
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : biologicalIndicatorStatus.includes('Failed')
                        ? 'bg-rose-50 text-rose-900 border-rose-300'
                        : 'bg-amber-50 text-amber-900 border-amber-300'
                    }`}
                  >
                    <option value="Passed (Negative)">Passed (Negative - No Spore Growth)</option>
                    <option value="Incubating (24h)">Incubating (In Auto-Reader)</option>
                    <option value="Failed (Positive Spore Growth)">FAILED (Positive Spore Growth)</option>
                    <option value="Not Performed (Daily Schedule)">Not Performed (Daily Schedule)</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Spore Lot #</label>
                    <input
                      type="text"
                      value={biologicalIndicatorLotNumber}
                      onChange={e => setBiologicalIndicatorLotNumber(e.target.value)}
                      className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Incubation (h)</label>
                    <input
                      type="number"
                      value={biologicalIncubationHours}
                      onChange={e => setBiologicalIncubationHours(parseFloat(e.target.value) || 0)}
                      className="w-full border border-slate-300 rounded p-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Load Contents & Instrument Sets */}
          <div className={`${cycleCard} space-y-3`}>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
              <span className={sectionBadge}><CheckCircle2 className="h-3.5 w-3.5" /></span>
              <h4 className="text-[13px] font-semibold text-slate-800">Processed load and sets</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">Load Description</label>
                <input
                  type="text"
                  value={loadDescription}
                  onChange={e => setLoadDescription(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Total Packages/Cassettes</label>
                <input
                  type="number"
                  value={cassettesCount}
                  onChange={e => setCassettesCount(parseInt(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2 font-mono font-bold"
                  required
                />
              </div>
            </div>

            {/* Select Instrument Sets Included */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Select Instrument Sets Included In This Load (Automatically Updates Status Upon Release/Fail)
              </label>
              <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto border border-slate-300 bg-white p-2 sm:grid-cols-3">
                {instrumentSets.map(set => {
                  const isChecked = selectedSetCodes.includes(set.setCode);
                  return (
                    <label
                      key={set.id}
                      className={`flex cursor-pointer items-center gap-2 border p-1.5 text-[11px] ${
                        isChecked ? 'border-[#8fd4ae] bg-[#d4f5e4] font-semibold text-[#053824]' : 'border-slate-300 bg-white hover:bg-[#edf7f2]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedSetCodes(selectedSetCodes.filter(c => c !== set.setCode));
                          } else {
                            setSelectedSetCodes([...selectedSetCodes, set.setCode]);
                          }
                        }}
                        className="accent-[#05825D]"
                      />
                      <span className="truncate">{set.setCode} - {set.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Failure & Corrective Actions (Shown if failed) */}
          {safetyEvaluation.isFailed && (
            <div className="space-y-3 border border-rose-300 bg-rose-50 p-3">
              <h4 className="text-[13px] font-semibold text-rose-900">Failed cycle and quarantine</h4>
              <div>
                <label className="block font-semibold text-rose-800 mb-1">Documented Failure Cause</label>
                <input
                  type="text"
                  value={failureReason || safetyEvaluation.reasons}
                  onChange={e => setFailureReason(e.target.value)}
                  className="w-full border border-rose-300 rounded-lg p-2 bg-white text-rose-900 font-medium"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-rose-800 mb-1">Corrective Action Plan & Reprocessing Notes</label>
                <textarea
                  rows={2}
                  value={correctiveActionNotes}
                  onChange={e => setCorrectiveActionNotes(e.target.value)}
                  placeholder="e.g. Load quarantined. Items marked for ultrasonic wash, drying, repackaging and re-sterilization under new cycle. Autoclave gasket checked."
                  className="w-full border border-rose-300 rounded-lg p-2 bg-white"
                />
              </div>
            </div>
          )}

        </form>
        <div className={sheetFooter} />
      </div>
    </div>
  );
};
