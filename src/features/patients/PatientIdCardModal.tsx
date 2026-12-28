import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, Stethoscope, Droplet, Phone, AlertCircle, QrCode } from 'lucide-react';
import { Branch, Patient } from '../../types/dental';

interface PatientIdCardModalProps {
  patient: Patient;
  branch?: Branch;
  onClose: () => void;
}

export const PatientIdCardModal: React.FC<PatientIdCardModalProps> = ({
  patient,
  branch,
  onClose,
}) => {
  const [activeSide, setActiveSide] = useState<'both' | 'front' | 'back'>('both');

  const handlePrint = () => {
    window.print();
  };

  const initials = `${patient.firstName[0]}${patient.lastName[0]}`.toUpperCase();

  return createPortal(
    <div className="id-card-print-root fixed inset-0 z-50 overflow-hidden print:p-0 print:bg-white print:static print:overflow-visible print:z-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn print:hidden"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10 pointer-events-none print:static print:p-0 print:w-full print:block">
        <div className="id-card-print-panel w-screen max-w-2xl bg-white shadow-2xl border-l border-emerald-900/10 flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full print:shadow-none print:border-none print:w-full print:rounded-none print:animate-none print:h-auto print:overflow-visible print:block">
          
          {/* Modal Controls - Green Title Bar */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white flex items-center justify-between gap-3 shrink-0 shadow-md print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 text-white flex items-center justify-center font-bold shadow-xs">
                <QrCode className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">Patient Identification Card</h2>
                <p className="text-xs text-emerald-100">CR80 ISO Dental Health Pass with Scannable QR & Barcode · #{patient.patientNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex bg-emerald-900/60 p-0.5 rounded-lg border border-emerald-600/50 text-xs">
                <button
                  onClick={() => setActiveSide('both')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    activeSide === 'both' ? 'bg-white text-emerald-900 shadow-xs' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  Both Sides
                </button>
                <button
                  onClick={() => setActiveSide('front')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    activeSide === 'front' ? 'bg-white text-emerald-900 shadow-xs' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  Front
                </button>
                <button
                  onClick={() => setActiveSide('back')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    activeSide === 'back' ? 'bg-white text-emerald-900 shadow-xs' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  Back
                </button>
              </div>

              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 active:bg-emerald-100 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4 text-emerald-700" />
                <span>Print ID Card</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 text-emerald-100 hover:text-white hover:bg-white/20 rounded-lg transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Card Canvas */}
          <div id="patient-id-card-sheet" className="flex-1 p-6 sm:p-8 space-y-6 flex flex-col items-center justify-center bg-slate-100 overflow-y-auto print:bg-white print:p-0 print:overflow-visible">
          
          {/* FRONT OF CARD */}
          {(activeSide === 'both' || activeSide === 'front') && (
            <div className="w-[340px] h-[215px] sm:w-[380px] sm:h-[240px] bg-white rounded-2xl border border-slate-300 shadow-xl overflow-hidden flex flex-col justify-between shrink-0 relative print:shadow-none print:border-slate-400 print:page-break-after">
              
              {/* Header Gradient */}
              <div className="bg-linear-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center font-black text-white text-xs">
                    <Stethoscope className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black tracking-wider uppercase">Apex Dental Hospital</div>
                    <div className="text-[8px] text-emerald-200">Patient Identification Pass</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[8px] uppercase tracking-wider text-emerald-200 font-semibold">Hospital Code</div>
                  <div className="font-mono text-[10px] font-bold">ADH-01</div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-3.5 flex items-start gap-3.5 flex-1">
                {/* Photo or Initials Avatar */}
                <div className="w-18 h-22 sm:w-20 sm:h-24 rounded-xl bg-slate-100 border-2 border-emerald-600 flex flex-col items-center justify-center text-emerald-800 shrink-0 shadow-inner overflow-hidden relative">
                  {patient.photoUrl ? (
                    <img src={patient.photoUrl} alt={patient.firstName} className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <div className="text-xl sm:text-2xl font-black">{initials}</div>
                      <div className="text-[8px] uppercase tracking-wider text-slate-500 font-bold mt-1">Photo ID</div>
                    </>
                  )}
                </div>

                {/* Patient Details */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">Patient Name</div>
                    <div className="text-sm font-extrabold text-slate-900 truncate">
                      {patient.firstName} {patient.lastName}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div>
                      <div className="text-[8px] uppercase tracking-wider font-semibold text-slate-400">Patient No</div>
                      <div className="font-mono text-xs font-bold text-emerald-700">{patient.patientNumber}</div>
                    </div>
                    <div>
                      <div className="text-[8px] uppercase tracking-wider font-semibold text-slate-400">Blood Group</div>
                      <div className="text-xs font-bold text-rose-600 flex items-center gap-0.5">
                        <Droplet className="w-3 h-3 fill-rose-600 text-rose-600" />
                        <span>{patient.bloodGroup || 'O+'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div>
                      <div className="text-[8px] uppercase tracking-wider font-semibold text-slate-400">Date of Birth</div>
                      <div className="text-[10px] font-bold text-slate-700">{patient.dateOfBirth}</div>
                    </div>
                    <div>
                      <div className="text-[8px] uppercase tracking-wider font-semibold text-slate-400">NIC / ID</div>
                      <div className="font-mono text-[10px] font-medium text-slate-700 truncate">{patient.nationalId || 'N/A'}</div>
                    </div>
                  </div>
                </div>

                {/* QR Code */}
                <div className="shrink-0 flex flex-col items-center justify-center border border-slate-200 p-1 rounded-lg bg-slate-50">
                  <div className="w-12 h-12 bg-white flex items-center justify-center">
                    <QrCode className="w-10 h-10 text-slate-800" />
                  </div>
                  <span className="text-[7px] text-slate-500 font-mono mt-0.5">Scan to Verify</span>
                </div>
              </div>

              {/* Bottom Strip */}
              <div className="bg-slate-100 border-t border-slate-200 px-3.5 py-1.5 flex items-center justify-between text-[8px] text-slate-500 font-medium">
                <span>Facility: {branch?.name?.split('—')[0] || 'Apex Central'}</span>
                <span>Issued: {patient.registrationDate}</span>
                <span className="font-bold text-emerald-700">VALID PERMANENT</span>
              </div>
            </div>
          )}

          {/* BACK OF CARD */}
          {(activeSide === 'both' || activeSide === 'back') && (
            <div className="w-[340px] h-[215px] sm:w-[380px] sm:h-[240px] bg-white rounded-2xl border border-slate-300 shadow-xl overflow-hidden flex flex-col justify-between shrink-0 relative print:shadow-none print:border-slate-400">
              
              {/* Magnetic Strip Representation */}
              <div className="h-9 bg-slate-800 w-full shrink-0 flex items-center justify-between px-4">
                <span className="text-[8px] font-mono text-slate-400">ISO-7810 / CR80 CLINICAL MAGNETIC ENCODING</span>
                <span className="text-[8px] font-mono text-emerald-400">DENTFLOW-OS</span>
              </div>

              {/* Back Content */}
              <div className="p-3.5 space-y-2 flex-1 text-xs">
                {/* Emergency Contact */}
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div className="text-[8px] uppercase tracking-wider font-bold text-slate-500">In Case of Emergency</div>
                  <div className="text-[10px] font-bold text-slate-900 mt-0.5">
                    {patient.emergencyContact.name} ({patient.emergencyContact.relationship}) · <span className="font-mono text-emerald-700">{patient.emergencyContact.phone}</span>
                  </div>
                </div>

                {/* Medical Alerts */}
                <div className="bg-rose-50/70 p-2 rounded-lg border border-rose-200">
                  <div className="text-[8px] uppercase tracking-wider font-bold text-rose-700 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-rose-600" />
                    <span>Critical Medical Alerts</span>
                  </div>
                  <div className="text-[10px] font-bold text-rose-900 mt-0.5 truncate">
                    {patient.allergies.length > 0 ? `Allergies: ${patient.allergies.join(', ')}` : 'No drug allergies on file'}
                    {patient.medicalAlerts.length > 0 ? ` | Alerts: ${patient.medicalAlerts.join(', ')}` : ''}
                  </div>
                </div>

                {/* Hospital Emergency Contacts */}
                <div className="text-[9px] text-slate-600 space-y-0.5 pt-0.5">
                  <div className="font-semibold text-slate-800">Apex Dental Hospital & Trauma Services</div>
                  <div>24/7 Dental Emergency Hotline: <strong className="font-mono text-slate-900">+94 11 234 5678</strong></div>
                  <div>If found, please return to any Apex Dental Hospital branch.</div>
                </div>
              </div>

              {/* Barcode & Signature Strip */}
              <div className="bg-slate-50 border-t border-slate-200 px-3.5 py-1.5 flex items-center justify-between">
                <div className="h-6 flex items-center gap-0.5 bg-white px-2 border border-slate-200">
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1.5 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                  <span className="w-2 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                </div>
                <div className="text-[8px] text-right text-slate-400 font-mono">
                  {patient.patientNumber}-SEC-AUTH
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
    </div>,
    document.body,
  );
};
