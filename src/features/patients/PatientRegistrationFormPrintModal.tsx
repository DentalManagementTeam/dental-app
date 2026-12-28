import React from 'react';
import { X, Printer, Shield, CheckSquare, Square, Stethoscope } from 'lucide-react';
import { Branch, Patient, User } from '../../types/dental';

interface PatientRegistrationFormPrintModalProps {
  patient: Patient;
  branch?: Branch;
  dentist?: User;
  onClose: () => void;
}

export const PatientRegistrationFormPrintModal: React.FC<PatientRegistrationFormPrintModalProps> = ({
  patient,
  branch,
  dentist,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const isMinor = patient.age < 18;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden print:p-0 print:bg-white print:static print:overflow-visible print:z-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fadeIn print:hidden"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10 pointer-events-none print:static print:p-0 print:w-full print:block">
        <div className="w-screen max-w-4xl bg-white shadow-2xl border-l border-emerald-900/10 flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden h-full print:shadow-none print:border-none print:w-full print:rounded-none print:animate-none print:h-auto print:overflow-visible print:block">
          
          {/* Modal Controls (Hidden in Print) - Green Title Bar */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white flex items-center justify-between gap-3 shrink-0 shadow-md print:hidden">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 text-white flex items-center justify-center font-bold shadow-xs">
                <Printer className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">Official Patient Registration Form</h2>
                <p className="text-xs text-emerald-100">Printable A4 Clinical Medical Record & Patient Consent · #{patient.patientNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 active:bg-emerald-100 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4 text-emerald-700" />
                <span>Print Form (A4)</span>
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

          {/* Printable Document Body */}
          <div className="flex-1 p-6 sm:p-8 overflow-y-auto print:p-0 print:overflow-visible space-y-6 text-slate-900 font-sans text-xs leading-relaxed">
          
          {/* 1. Hospital Letterhead Header */}
          <div className="border-b-2 border-emerald-700 pb-4 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-sm print:border print:border-emerald-800">
                <Stethoscope className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                  Apex Dental Hospital & Specialized Oral Care
                </h1>
                <p className="text-xs text-slate-600 font-medium">
                  {branch?.name || 'Central Flagship Hospital'} · {branch?.address || 'No. 45, Union Place, Colombo 02'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Tel: {branch?.phone || '+94 11 234 5678'} · Email: {branch?.email || 'reception@dentflow.clinic'} · Reg No: PHSRC/DEN/2026/088
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="inline-block border border-slate-300 rounded-md p-2 bg-slate-50 text-center">
                <div className="text-[10px] uppercase font-bold text-slate-500">Patient Number</div>
                <div className="font-mono text-sm font-black text-emerald-800">{patient.patientNumber}</div>
                {/* Visual Barcode */}
                <div className="flex items-center justify-center gap-0.5 mt-1 h-5 px-1 bg-white border border-slate-200">
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1.5 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                  <span className="w-2 h-full bg-slate-900"></span>
                  <span className="w-0.5 h-full bg-slate-900"></span>
                  <span className="w-1 h-full bg-slate-900"></span>
                  <span className="w-1.5 h-full bg-slate-900"></span>
                </div>
              </div>
            </div>
          </div>

          {/* Form Title Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-center justify-between">
            <span className="font-bold text-emerald-950 uppercase tracking-wide text-xs">
              CONFIDENTIAL PATIENT REGISTRATION & CLINICAL ADMISSION RECORD
            </span>
            <span className="text-[11px] text-emerald-800 font-medium">
              Registration Date: <strong>{patient.registrationDate}</strong>
            </span>
          </div>

          {/* 2. Patient Demographics Section */}
          <div>
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider border-b border-emerald-200 pb-1 mb-2.5">
              1. Patient Demographics & Identification
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
              <div className="sm:col-span-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Full Legal Name</div>
                <div className="text-xs font-bold text-slate-900">{patient.firstName} {patient.middleName ? `${patient.middleName} ` : ''}{patient.lastName}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Preferred Name</div>
                <div className="text-xs font-medium text-slate-800">{patient.preferredName || patient.firstName}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Date of Birth & Age</div>
                <div className="text-xs font-bold text-slate-900">{patient.dateOfBirth} ({patient.age} years)</div>
              </div>

              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Gender / Sex</div>
                <div className="text-xs font-medium text-slate-800">{patient.gender}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Nationality</div>
                <div className="text-xs font-medium text-slate-800">{patient.nationality || 'Sri Lankan'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">NIC / Passport Number</div>
                <div className="text-xs font-bold font-mono text-slate-900">{patient.nationalId || 'Not Recorded'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Blood Group</div>
                <div className="text-xs font-bold text-rose-700">{patient.bloodGroup || 'O+'}</div>
              </div>

              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Patient Category</div>
                <div className="text-xs font-medium text-slate-800">{patient.patientCategory || 'Regular Patient'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Preferred Language</div>
                <div className="text-xs font-medium text-slate-800">{patient.preferredLanguage || 'English'}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Referral Source</div>
                <div className="text-xs font-medium text-slate-800">{patient.referralSource || 'Walk-in / Direct Visit'}</div>
              </div>
            </div>
          </div>

          {/* 3. Contact & Residence */}
          <div>
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider border-b border-emerald-200 pb-1 mb-2.5">
              2. Contact Information & Residential Address
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Primary Phone</div>
                <div className="text-xs font-bold font-mono text-slate-900">{patient.phone}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Alternative Contact No.</div>
                <div className="text-xs font-mono text-slate-800">{patient.secondaryPhone || 'None Provided'}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Email Address</div>
                <div className="text-xs font-medium text-slate-800">{patient.email || 'None Provided'}</div>
              </div>

              <div className="sm:col-span-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Residential Address</div>
                <div className="text-xs text-slate-800">{patient.address}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">City & District</div>
                <div className="text-xs text-slate-800">{patient.city || 'Colombo'}{patient.district ? `, ${patient.district}` : ''}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Postal Code</div>
                <div className="text-xs font-mono text-slate-800">{patient.postalCode || '00200'}</div>
              </div>
            </div>
          </div>

          {/* 4. Emergency Contact & Guardian for Minors */}
          <div>
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider border-b border-emerald-200 pb-1 mb-2.5">
              3. Emergency Contact & Guardian Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200 space-y-1.5">
                <div className="text-[10px] font-bold text-slate-600 uppercase">Emergency Contact Person</div>
                <div className="text-xs font-bold text-slate-900">{patient.emergencyContact.name} ({patient.emergencyContact.relationship})</div>
                <div className="text-xs font-mono text-slate-700">Telephone: {patient.emergencyContact.phone}</div>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200 space-y-1.5">
                <div className="text-[10px] font-bold text-slate-600 uppercase">
                  Guardian Information {isMinor ? '(Minor Patient Under 18)' : '(Optional)'}
                </div>
                {patient.guardian ? (
                  <>
                    <div className="text-xs font-bold text-slate-900">{patient.guardian.name} ({patient.guardian.relationship})</div>
                    <div className="text-xs font-mono text-slate-700">
                      Phone: {patient.guardian.phone} · NIC: {patient.guardian.nationalId || 'N/A'}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-500 italic">No legal guardian required (Adult patient).</div>
                )}
              </div>
            </div>
          </div>

          {/* 5. Medical History & Critical Alerts Checklist */}
          <div>
            <div className="text-[11px] font-bold text-rose-800 uppercase tracking-wider border-b border-rose-200 pb-1 mb-2.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-rose-600" />
              <span>4. Medical History & Critical Clinical Alerts</span>
            </div>
            
            {/* Allergies & Alerts Highlights */}
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-2 mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-rose-900 uppercase">Known Drug / Material Allergies:</span>
                {patient.allergies.length > 0 ? (
                  patient.allergies.map((a, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-rose-200 text-rose-900 font-bold text-[10px]">
                      {a.toUpperCase()}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-600 italic">No known drug allergies reported (NKDA).</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-amber-900 uppercase">Medical Conditions / Alerts:</span>
                {patient.medicalAlerts.length > 0 ? (
                  patient.medicalAlerts.map((m, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[10px]">
                      {m}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-600 italic">None reported.</span>
                )}
              </div>
            </div>

            {/* Systemic Disease Checklist */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] p-3 bg-slate-50/70 border border-slate-200 rounded-lg">
              {[
                { label: 'Hypertension', checked: patient.medicalHistory?.hypertension || patient.medicalAlerts.some(m => m.toLowerCase().includes('hypertension')) },
                { label: 'Diabetes Mellitus', checked: patient.medicalHistory?.diabetes || patient.medicalAlerts.some(m => m.toLowerCase().includes('diabetes')) },
                { label: 'Cardiac Disease', checked: patient.medicalHistory?.cardiacDisease || false },
                { label: 'Bleeding Disorders', checked: patient.medicalHistory?.bleedingDisorders || false },
                { label: 'Asthma / Respiratory', checked: patient.medicalHistory?.asthmaOrRespiratory || false },
                { label: 'Hepatitis / Jaundice', checked: patient.medicalHistory?.hepatitisOrHIV || false },
                { label: 'Epilepsy / Seizures', checked: patient.medicalHistory?.epilepsy || false },
                { label: 'Currently Pregnant / Nursing', checked: patient.medicalHistory?.pregnantOrNursing || false },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  {item.checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className={item.checked ? 'font-bold text-slate-900' : 'text-slate-600'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Insurance & Provider Allocation */}
          <div>
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider border-b border-emerald-200 pb-1 mb-2.5">
              5. Provider Assignment & Insurance Coverage
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Assigned Dental Surgeon</div>
                <div className="text-xs font-bold text-slate-900">{dentist?.name || 'Dr. Rohan Wickramasinghe'}</div>
                <div className="text-[10px] text-slate-500">{dentist?.specialization || 'Oral Surgeon'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Insurance Provider</div>
                <div className="text-xs font-bold text-slate-900">{patient.insuranceProvider || 'Self-Paying / Private'}</div>
                <div className="text-[10px] text-slate-500">Policy: {patient.insurancePolicyNumber || 'N/A'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Communication Preferences</div>
                <div className="text-xs font-medium text-slate-800">
                  Channel: {patient.communicationPreferences?.preferredChannel || 'SMS & WhatsApp'}
                </div>
                <div className="text-[10px] text-slate-500">Appointment Reminders: Active</div>
              </div>
            </div>
          </div>

          {/* 7. Patient Consent & Legal Declaration */}
          <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 text-[10px] text-slate-600 space-y-2">
            <div className="font-bold text-slate-900 uppercase text-[10px]">Patient Informed Consent & Data Privacy Agreement:</div>
            <p>
              I certify that all medical and dental history answers given above are correct and complete to the best of my knowledge. I authorize the clinical staff and dentists of Apex Dental Hospital to perform diagnostic examinations, digital radiographs, study models, and necessary therapeutic dental procedures including the administration of local anesthesia.
            </p>
            <p>
              I consent to the collection and confidential retention of personal health data under the applicable health privacy guidelines and clinic records retention policies.
            </p>
          </div>

          {/* 8. Signature Blocks */}
          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-slate-300">
            <div>
              <div className="h-10 border-b border-slate-900 border-dashed flex items-end">
                <span className="font-serif italic text-slate-700 text-xs">{patient.firstName} {patient.lastName}</span>
              </div>
              <div className="text-[10px] font-bold text-slate-700 uppercase mt-1">Signature of Patient / Legal Guardian</div>
              <div className="text-[10px] text-slate-500">Date: {patient.registrationDate}</div>
            </div>

            <div>
              <div className="h-10 border-b border-slate-900 border-dashed flex items-end">
                <span className="font-serif italic text-slate-700 text-xs">C. Perera (Registration Desk)</span>
              </div>
              <div className="text-[10px] font-bold text-slate-700 uppercase mt-1">Authorized Dental Hospital Registrar</div>
              <div className="text-[10px] text-slate-500">Apex Dental Hospital Registrar's Seal & Date</div>
            </div>
          </div>

        </div>
      </div>
    </div>
    </div>
  );
};
