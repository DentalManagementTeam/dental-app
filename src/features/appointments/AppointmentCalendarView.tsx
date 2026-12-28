import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  AlertTriangle,
  User as UserIcon,
  CheckCircle2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { Appointment, Branch, DentalChair, Patient, User } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface AppointmentCalendarProps {
  appointments: Appointment[];
  patients: Patient[];
  dentists: User[];
  chairs: DentalChair[];
  branches: Branch[];
  activeBranchId: string;
  onBookAppointment: (data: Omit<Appointment, 'id' | 'appointmentNumber'>) => Promise<void>;
  onUpdateStatus: (id: string, status: Appointment['status']) => Promise<void>;
  onSelectPatient: (patientId: string) => void;
  preselectedPatientId?: string;
}

export const AppointmentCalendarView: React.FC<AppointmentCalendarProps> = ({
  appointments,
  patients,
  dentists,
  chairs,
  branches,
  activeBranchId,
  onBookAppointment,
  onUpdateStatus,
  onSelectPatient,
  preselectedPatientId,
}) => {
  const [selectedDate, setSelectedDate] = useState('2026-10-28');
  const [dentistFilter, setDentistFilter] = useState('all');
  const [chairFilter, setChairFilter] = useState('all');
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Form State
  const [patientId, setPatientId] = useState(preselectedPatientId || patients[0]?.id || '');
  const [dentistId, setDentistId] = useState(dentists[0]?.id || '');
  const [chairId, setChairId] = useState(chairs[0]?.id || '');
  const [startTime, setStartTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [type, setType] = useState('Routine Checkup & Examination');
  const [priority, setPriority] = useState<Appointment['priority']>('Routine');
  const [notes, setNotes] = useState('');

  // Calculate End Time
  const calculateEndTime = (start: string, duration: number): string => {
    const [h, m] = start.split(':').map(Number);
    const totalM = h * 60 + m + duration;
    const endH = Math.floor(totalM / 60) % 24;
    const endM = totalM % 60;
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  };

  // Filtered appointments
  const filteredAppointments = appointments.filter(a => {
    const matchesDate = a.date === selectedDate;
    const matchesDentist = dentistFilter === 'all' || a.dentistId === dentistFilter;
    const matchesChair = chairFilter === 'all' || a.chairId === chairFilter;
    const matchesBranch = a.branchId === activeBranchId;
    return matchesDate && matchesDentist && matchesChair && matchesBranch;
  });

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    const patient = patients.find(p => p.id === patientId);
    const dentist = dentists.find(d => d.id === dentistId);

    if (!patient || !dentist) {
      setBookingError('Please select both a valid patient and treating dentist.');
      return;
    }

    const endTime = calculateEndTime(startTime, durationMinutes);

    try {
      await onBookAppointment({
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        patientPhone: patient.phone,
        dentistId: dentist.id,
        dentistName: dentist.name,
        branchId: activeBranchId,
        chairId,
        date: selectedDate,
        startTime,
        endTime,
        durationMinutes,
        type,
        status: 'Scheduled',
        priority,
        notes,
      });

      setShowBookModal(false);
      setNotes('');
    } catch (err: unknown) {
      setBookingError(getErrorMessage(err) || 'Scheduling conflict detected');
    }
  };

  const timeSlots = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  ];

  return (
    <div className="space-y-6">
      {/* Top Header & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-teal-600" />
            <span>Chairside Scheduling & Operatory Calendar</span>
          </h1>
          <p className="text-xs text-slate-500">
            Automated conflict-preventing scheduler across operatory chairs and clinician shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Date Picker & Controls */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => {
                const d = new Date(selectedDate);
                d.setDate(d.getDate() - 1);
                setSelectedDate(d.toISOString().split('T')[0]);
              }}
              className="p-1 hover:bg-white rounded text-slate-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="text-xs font-semibold px-2 py-1 bg-white rounded border-0 text-slate-800"
            />
            <button
              onClick={() => {
                const d = new Date(selectedDate);
                d.setDate(d.getDate() + 1);
                setSelectedDate(d.toISOString().split('T')[0]);
              }}
              className="p-1 hover:bg-white rounded text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Dentist Filter */}
          <select
            value={dentistFilter}
            onChange={e => setDentistFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-300 py-2 px-3 bg-white"
          >
            <option value="all">All Doctors</option>
            {dentists.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {/* Chair Filter */}
          <select
            value={chairFilter}
            onChange={e => setChairFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-300 py-2 px-3 bg-white"
          >
            <option value="all">All Operatories / Chairs</option>
            {chairs.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Book Appointment CTA */}
          <button
            onClick={() => {
              setBookingError(null);
              setShowBookModal(true);
            }}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* Operatory Chairs Grid Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <h2 className="text-sm font-bold text-slate-900">
            Day Timeline View · {selectedDate} ({filteredAppointments.length} bookings)
          </h2>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> In Chair
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Checked In
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Scheduled
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700" /> Completed
            </span>
          </div>
        </div>

        {/* Schedule List Cards */}
        {filteredAppointments.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <CalendarIcon className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-xs">No appointments found matching this date and filter.</p>
            <button
              onClick={() => setShowBookModal(true)}
              className="mt-3 px-3.5 py-1.5 bg-teal-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Book First Slot
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAppointments.map(appt => {
              const isUrgent = appt.priority === 'Urgent' || appt.priority === 'Emergency';
              return (
                <div
                  key={appt.id}
                  className={`p-4 rounded-xl border transition-all ${
                    appt.status === 'In Chair'
                      ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400'
                      : appt.status === 'Checked In'
                      ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-300'
                      : 'bg-white border-slate-200 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-bold font-mono text-slate-900">
                        {appt.startTime} - {appt.endTime} ({appt.durationMinutes}m)
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      appt.status === 'In Chair'
                        ? 'bg-emerald-600 text-white'
                        : appt.status === 'Checked In'
                        ? 'bg-amber-500 text-white'
                        : appt.status === 'Completed'
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-200 text-slate-800'
                    }`}>
                      {appt.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => onSelectPatient(appt.patientId)}
                        className="font-bold text-slate-900 hover:text-teal-700 text-sm text-left"
                      >
                        {appt.patientName}
                      </button>
                      {isUrgent && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                          {appt.priority}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-teal-900 text-xs">{appt.type}</div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>Doctor: {appt.dentistName}</span>
                      <span className="font-mono">Operatory {appt.chairId.replace('c-', '#')}</span>
                    </div>

                    {appt.notes && (
                      <p className="text-[11px] text-slate-600 bg-white/80 p-2 rounded border border-slate-200 mt-2">
                        {appt.notes}
                      </p>
                    )}
                  </div>

                  {/* Status Lifecycle Action Buttons */}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-1 text-[11px]">
                    <div className="flex items-center gap-1">
                      {appt.status === 'Scheduled' && (
                        <button
                          onClick={() => onUpdateStatus(appt.id, 'Checked In')}
                          className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold rounded"
                        >
                          Check In
                        </button>
                      )}
                      {appt.status === 'Checked In' && (
                        <button
                          onClick={() => onUpdateStatus(appt.id, 'In Chair')}
                          className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded"
                        >
                          Seat in Chair
                        </button>
                      )}
                      {appt.status === 'In Chair' && (
                        <button
                          onClick={() => onUpdateStatus(appt.id, 'Completed')}
                          className="px-2 py-1 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded"
                        >
                          Complete Visit
                        </button>
                      )}
                      {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                        <button
                          onClick={() => onUpdateStatus(appt.id, 'Cancelled')}
                          className="px-2 py-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => onSelectPatient(appt.patientId)}
                      className="text-teal-700 font-semibold hover:underline flex items-center gap-0.5"
                    >
                      <span>Patient Dossier</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Book Appointment Right-Hand Slide-Over Drawer */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setShowBookModal(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <div className="w-screen max-w-lg bg-white shadow-2xl border-l-2 border-[#1E6942] flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full">
              <div className="p-5 drawer-header-gradient flex items-center justify-between shrink-0 shadow-sm">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-emerald-200" />
                    <span>Book Dental Chair & Procedure</span>
                  </h2>
                  <p className="text-xs text-emerald-100">
                    Real-time collision validation protects against overlapping doctor or chair schedules.
                  </p>
                </div>
                <button
                  onClick={() => setShowBookModal(false)}
                  className="text-white/90 hover:text-white text-xs px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 transition-colors"
                >
                  ✕ Close
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">

            {bookingError && (
              <div className="p-3 mb-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-3 text-xs">
              {/* Patient */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Patient *</label>
                <select
                  value={patientId}
                  onChange={e => setPatientId(e.target.value)}
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.patientNumber}) · {p.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dentist */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Treating Clinician *</label>
                <select
                  value={dentistId}
                  onChange={e => setDentistId(e.target.value)}
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {dentists.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.specialization?.split(',')[0] || d.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Chair / Operatory */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Dental Chair / Operatory *</label>
                <select
                  value={chairId}
                  onChange={e => setChairId(e.target.value)}
                  required
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {chairs.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.roomNumber})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Start Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Date *</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    required
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Start Time *</label>
                  <select
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
                  >
                    {timeSlots.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Duration & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Duration</label>
                  <select
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes (1 Hour)</option>
                    <option value={90}>90 Minutes</option>
                    <option value={120}>120 Minutes (2 Hours)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Routine">Routine</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>

              {/* Procedure / Visit Type */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Procedure / Visit Reason</label>
                <input
                  type="text"
                  required
                  value={type}
                  onChange={e => setType(e.target.value)}
                  placeholder="e.g. Root Canal Stage 1, Extraction, Scaling"
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Appointment Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Special instructions, patient requests..."
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 drawer-btn-gradient text-xs font-semibold rounded-lg shadow-sm"
                >
                  Verify & Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )}
</div>
);
};
