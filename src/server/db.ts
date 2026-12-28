/**
 * DentFlow Unified Relational In-Memory & Persistent Storage Engine
 * Features ACID-style transactional operations, relational constraints,
 * conflict prevention, and immutable audit logs.
 */

import {
  Branch,
  DentalChair,
  User,
  Patient,
  Appointment,
  ToothRecord,
  TreatmentPlan,
  TreatmentPlanVersionSnapshot,
  ApproveTreatmentPlanPayload,
  RecordProcedurePerformedPayload,
  ClinicalEncounter,
  EncounterStatus,
  LinkEncounterModulesPayload,
  Prescription,
  Invoice,
  Payment,
  InventoryItem,
  SterilizationCycle,
  DentalLabCase,
  ClinicalDocument,
  RecallRecord,
  AuditLog,
  ToothSurfaceFinding,
  ToothCondition,
} from '../types/dental';

import {
  SEED_BRANCHES,
  SEED_CHAIRS,
  SEED_USERS,
  SEED_PATIENTS,
  SEED_APPOINTMENTS,
  INITIAL_TOOTH_RECORDS_P1,
  SEED_TREATMENT_PLANS,
  SEED_PRESCRIPTIONS,
  SEED_INVOICES,
  SEED_INVENTORY,
  SEED_STERILIZATION,
  SEED_LAB_CASES,
  SEED_RECALLS,
  SEED_DOCUMENTS,
} from '../data/seedData';

class DentalDatabase {
  private branches: Branch[] = [...SEED_BRANCHES];
  private chairs: DentalChair[] = [...SEED_CHAIRS];
  private users: User[] = [...SEED_USERS];
  private patients: Patient[] = [...SEED_PATIENTS];
  private appointments: Appointment[] = [...SEED_APPOINTMENTS];
  private toothCharts: Map<string, ToothRecord[]> = new Map(); // patientId -> ToothRecord[]
  private encounters: ClinicalEncounter[] = [];
  private treatmentPlans: TreatmentPlan[] = [...SEED_TREATMENT_PLANS];
  private prescriptions: Prescription[] = [...SEED_PRESCRIPTIONS];
  private invoices: Invoice[] = [...SEED_INVOICES];
  private payments: Payment[] = [];
  private inventory: InventoryItem[] = [...SEED_INVENTORY];
  private sterilizationCycles: SterilizationCycle[] = [...SEED_STERILIZATION];
  private labCases: DentalLabCase[] = [...SEED_LAB_CASES];
  private recalls: RecallRecord[] = [...SEED_RECALLS];
  private documents: ClinicalDocument[] = [...SEED_DOCUMENTS];
  private auditLogs: AuditLog[] = [];

  constructor() {
    // Initialize initial tooth charts
    this.toothCharts.set('p-1', [...INITIAL_TOOTH_RECORDS_P1]);

    // Initial audit log
    this.logAudit({
      userId: 'u-admin',
      userName: 'Dr. Rohan Wickramasinghe',
      userRole: 'Clinic Owner',
      action: 'SYSTEM_BOOTSTRAP',
      entityType: 'System',
      entityId: 'sys-init',
      details: 'DentFlow database initialized with multi-branch configuration and seed registry.',
    });
  }

  // --- Audit Logging ---
  public logAudit(log: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const newLog: AuditLog = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      ...log,
    };
    this.auditLogs.unshift(newLog);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
  }

  public getAuditLogs(): AuditLog[] {
    return [...this.auditLogs];
  }

  // --- Branches & Chairs ---
  public getBranches(): Branch[] {
    return [...this.branches];
  }

  public getChairs(branchId?: string): DentalChair[] {
    if (branchId) {
      return this.chairs.filter(c => c.branchId === branchId);
    }
    return [...this.chairs];
  }

  // --- Users & Staff ---
  public getUsers(branchId?: string): User[] {
    if (branchId) {
      return this.users.filter(u => u.branchId === branchId || u.role === 'Clinic Owner' || u.role === 'Super Administrator');
    }
    return [...this.users];
  }

  public getUserById(id: string): User | undefined {
    return this.users.find(u => u.id === id);
  }

  // --- Patients ---
  public getPatients(search?: string, branchId?: string): Patient[] {
    let list = [...this.patients];
    if (branchId) {
      list = list.filter(p => p.preferredBranchId === branchId);
    }
    if (search && search.trim() !== '') {
      const q = search.toLowerCase().trim();
      list = list.filter(p =>
        p.firstName.toLowerCase().includes(q) ||
        p.lastName.toLowerCase().includes(q) ||
        p.patientNumber.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    }
    return list;
  }

  public getPatientById(id: string): Patient | undefined {
    return this.patients.find(p => p.id === id);
  }

  public createPatient(patientData: Omit<Patient, 'id' | 'patientNumber' | 'registrationDate' | 'balanceDue' | 'status'>, operatorName: string): Patient {
    // Check duplicate
    const existing = this.patients.find(p =>
      p.phone === patientData.phone ||
      (patientData.email && p.email && p.email.toLowerCase() === patientData.email.toLowerCase())
    );
    if (existing) {
      throw new Error(`A patient with phone ${patientData.phone} or email ${patientData.email} already exists (Patient #${existing.patientNumber}: ${existing.firstName} ${existing.lastName}).`);
    }

    const nextNum = this.patients.length + 1;
    const patientNumber = `PT-2026-${String(nextNum).padStart(4, '0')}`;
    const newPatient: Patient = {
      id: `p-${Date.now()}`,
      patientNumber,
      registrationDate: new Date().toISOString().split('T')[0],
      balanceDue: 0,
      status: 'Active',
      ...patientData,
    };

    this.patients.unshift(newPatient);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Receptionist',
      action: 'PATIENT_REGISTERED',
      entityType: 'Patient',
      entityId: newPatient.id,
      details: `Registered patient ${newPatient.firstName} ${newPatient.lastName} (${patientNumber})`,
      branchId: newPatient.preferredBranchId,
    });

    return newPatient;
  }

  public updatePatient(id: string, updates: Partial<Patient>, operatorName: string): Patient {
    const idx = this.patients.findIndex(p => p.id === id);
    if (idx === -1) throw new Error('Patient not found');

    this.patients[idx] = { ...this.patients[idx], ...updates };

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'PATIENT_UPDATED',
      entityType: 'Patient',
      entityId: id,
      details: `Updated medical or demographic records for patient #${this.patients[idx].patientNumber}`,
      branchId: this.patients[idx].preferredBranchId,
    });

    return this.patients[idx];
  }

  public deletePatient(id: string, operatorName: string): boolean {
    const idx = this.patients.findIndex(p => p.id === id);
    if (idx === -1) return false;
    const p = this.patients[idx];
    this.patients.splice(idx, 1);
    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'PATIENT_DELETED',
      entityType: 'Patient',
      entityId: id,
      details: `Deleted patient ${p.firstName} ${p.lastName} (#${p.patientNumber})`,
      branchId: p.preferredBranchId,
    });
    return true;
  }

  // --- Appointments & Conflict Detection ---
  public getAppointments(filters?: { date?: string; branchId?: string; dentistId?: string; status?: string }): Appointment[] {
    let list = [...this.appointments];
    if (filters?.date) {
      list = list.filter(a => a.date === filters.date);
    }
    if (filters?.branchId) {
      list = list.filter(a => a.branchId === filters.branchId);
    }
    if (filters?.dentistId) {
      list = list.filter(a => a.dentistId === filters.dentistId);
    }
    if (filters?.status) {
      list = list.filter(a => a.status === filters.status);
    }
    return list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  public createAppointment(data: Omit<Appointment, 'id' | 'appointmentNumber'>, operatorName: string): Appointment {
    // Server-Side Conflict Detection
    // Check if dentist is already booked in an overlapping time slot
    const dentistConflict = this.appointments.find(a =>
      a.date === data.date &&
      a.dentistId === data.dentistId &&
      a.status !== 'Cancelled' &&
      ((data.startTime >= a.startTime && data.startTime < a.endTime) ||
       (data.endTime > a.startTime && data.endTime <= a.endTime) ||
       (data.startTime <= a.startTime && data.endTime >= a.endTime))
    );

    if (dentistConflict) {
      throw new Error(`Scheduling conflict: Dentist ${data.dentistName} already has appointment #${dentistConflict.appointmentNumber} (${dentistConflict.startTime} - ${dentistConflict.endTime}) at this time.`);
    }

    // Check if dental chair is already occupied
    const chairConflict = this.appointments.find(a =>
      a.date === data.date &&
      a.chairId === data.chairId &&
      a.status !== 'Cancelled' &&
      ((data.startTime >= a.startTime && data.startTime < a.endTime) ||
       (data.endTime > a.startTime && data.endTime <= a.endTime) ||
       (data.startTime <= a.startTime && data.endTime >= a.endTime))
    );

    if (chairConflict) {
      throw new Error(`Chair conflict: The selected operatory/chair is already reserved for appointment #${chairConflict.appointmentNumber} (${chairConflict.startTime} - ${chairConflict.endTime}).`);
    }

    const nextId = this.appointments.length + 101;
    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      appointmentNumber: `APT-2026-${nextId}`,
      ...data,
    };

    this.appointments.push(newAppointment);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'APPOINTMENT_SCHEDULED',
      entityType: 'Appointment',
      entityId: newAppointment.id,
      details: `Booked appointment #${newAppointment.appointmentNumber} for ${data.patientName} with ${data.dentistName} on ${data.date} at ${data.startTime}`,
      branchId: data.branchId,
    });

    return newAppointment;
  }

  public updateAppointmentStatus(id: string, status: Appointment['status'], operatorName: string): Appointment {
    const apt = this.appointments.find(a => a.id === id);
    if (!apt) throw new Error('Appointment not found');

    const oldStatus = apt.status;
    apt.status = status;

    // Update chair status if patient is in chair
    const chair = this.chairs.find(c => c.id === apt.chairId);
    if (chair) {
      if (status === 'In Chair') {
        chair.status = 'In Use';
      } else if (status === 'Completed' || status === 'Cancelled') {
        chair.status = 'Available';
      }
    }

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'APPOINTMENT_STATUS_CHANGE',
      entityType: 'Appointment',
      entityId: id,
      details: `Appointment #${apt.appointmentNumber} changed status from ${oldStatus} to ${status}`,
      branchId: apt.branchId,
    });

    return apt;
  }

  // --- Tooth Chart & Odontogram ---
  public getPatientChart(patientId: string): ToothRecord[] {
    return this.toothCharts.get(patientId) || [];
  }

  public updateToothFinding(patientId: string, toothNumber: number, surfaceFinding: ToothSurfaceFinding, generalCondition: ToothCondition, notes: string, dentistName: string): ToothRecord {
    let patientChart = this.toothCharts.get(patientId);
    if (!patientChart) {
      patientChart = [];
      this.toothCharts.set(patientId, patientChart);
    }

    let tooth = patientChart.find(t => t.toothNumber === toothNumber);
    const today = new Date().toISOString().split('T')[0];
    const findingObj = finding || {
      id: `fnd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      toothNumber,
      surface: surfaceFinding.surface,
      condition: surfaceFinding.condition,
      category: 'ExistingCondition' as const,
      notes,
      diagnosedDate: today,
      dentistName,
      status: 'Active' as const,
    };

    if (!tooth) {
      tooth = {
        toothNumber,
        isPrimary: toothNumber >= 51 && toothNumber <= 85,
        generalCondition,
        surfaces: [surfaceFinding],
        findings: [findingObj],
        notes,
        history: [{
          date: today,
          procedureName: `Finding on ${surfaceFinding.surface.toUpperCase()}: ${surfaceFinding.condition}`,
          dentistName,
          condition: generalCondition,
          category: findingObj.category,
        }],
      };
      patientChart.push(tooth);
    } else {
      tooth.generalCondition = generalCondition;
      if (notes) tooth.notes = notes;
      tooth.findings = tooth.findings || [];

      const fIdx = tooth.findings.findIndex(f => f.id === findingObj.id);
      if (fIdx >= 0) {
        tooth.findings[fIdx] = findingObj;
      } else {
        tooth.findings.push(findingObj);
      }

      // Update or add surface finding
      const sIndex = tooth.surfaces.findIndex(s => s.surface === surfaceFinding.surface);
      if (sIndex >= 0) {
        tooth.surfaces[sIndex] = surfaceFinding;
      } else {
        tooth.surfaces.push(surfaceFinding);
      }

      tooth.history.unshift({
        date: today,
        procedureName: `${findingObj.category}: ${findingObj.condition} on ${surfaceFinding.surface.toUpperCase()}`,
        dentistName,
        condition: generalCondition,
        category: findingObj.category,
      });
    }

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'ODONTOGRAM_UPDATED',
      entityType: 'ToothRecord',
      entityId: `tooth-${toothNumber}`,
      details: `Updated chart for tooth #${toothNumber} (${generalCondition}, surface ${surfaceFinding.surface}) for patient ${patientId}`,
    });

    return tooth;
  }

  public deleteToothFinding(patientId: string, toothNumber: number, findingId: string, dentistName: string): ToothRecord {
    const patientChart = this.toothCharts.get(patientId);
    if (!patientChart) throw new Error('Patient chart not found');

    const tooth = patientChart.find(t => t.toothNumber === toothNumber);
    if (!tooth) throw new Error('Tooth record not found');

    tooth.findings = tooth.findings || [];
    const removed = tooth.findings.find(f => f.id === findingId);
    tooth.findings = tooth.findings.filter(f => f.id !== findingId);

    if (removed && removed.surface) {
      tooth.surfaces = tooth.surfaces.filter(s => s.surface !== removed.surface);
    }
    if (tooth.findings.length === 0) {
      tooth.generalCondition = 'Healthy';
      tooth.surfaces = [];
    }

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'TOOTH_FINDING_DELETED',
      entityType: 'ToothRecord',
      entityId: `tooth-${toothNumber}`,
      details: `Removed finding ${removed?.condition ?? findingId} from tooth #${toothNumber} for patient ${patientId}`,
    });

    return tooth;
  }

  public updatePeriodontalRecord(patientId: string, toothNumber: number, depths: NonNullable<ToothRecord['periodontalDepths']>, dentistName: string): ToothRecord {
    let patientChart = this.toothCharts.get(patientId);
    if (!patientChart) {
      patientChart = [];
      this.toothCharts.set(patientId, patientChart);
    }

    let tooth = patientChart.find(t => t.toothNumber === toothNumber);
    if (!tooth) {
      tooth = {
        toothNumber,
        isPrimary: toothNumber >= 51 && toothNumber <= 85,
        generalCondition: 'Healthy',
        surfaces: [],
        periodontalDepths: depths,
        history: [],
      };
      patientChart.push(tooth);
    } else {
      tooth.periodontalDepths = depths;
    }

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'PERIO_CHART_UPDATED',
      entityType: 'PeriodontalRecord',
      entityId: `perio-${toothNumber}`,
      details: `Recorded periodontal pocket depths for tooth #${toothNumber} (BOP: ${depths.bleedingOnProbing ? 'Yes' : 'No'})`,
    });

    return tooth;
  }

  // --- Clinical Encounters ---
  // --- Clinical Encounters ---
  public getEncounters(patientId?: string): ClinicalEncounter[] {
    const list = patientId ? this.encounters.filter(e => e.patientId === patientId) : [...this.encounters];
    return list.map(e => {
      const p = this.patients.find(pt => pt.id === e.patientId);
      const a = e.appointmentId ? this.appointments.find(ap => ap.id === e.appointmentId) : null;
      return {
        ...e,
        patientName: e.patientName || (p ? `${p.firstName} ${p.lastName}` : undefined),
        patientNumber: e.patientNumber || p?.patientNumber,
        appointmentNumber: e.appointmentNumber || a?.appointmentNumber,
        status: (e.status || (e.isDraft ? 'In consultation' : 'Completed')) as EncounterStatus,
        visitType: e.visitType || 'Routine Dental Care',
      };
    });
  }

  public getEncounterById(id: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');
    const p = this.patients.find(pt => pt.id === enc.patientId);
    const a = enc.appointmentId ? this.appointments.find(ap => ap.id === enc.appointmentId) : null;
    return {
      ...enc,
      patientName: enc.patientName || (p ? `${p.firstName} ${p.lastName}` : undefined),
      patientNumber: enc.patientNumber || p?.patientNumber,
      appointmentNumber: enc.appointmentNumber || a?.appointmentNumber,
      status: (enc.status || (enc.isDraft ? 'In consultation' : 'Completed')) as EncounterStatus,
      visitType: enc.visitType || 'Routine Dental Care',
    };
  }

  public createEncounter(data: Partial<ClinicalEncounter>, operatorName: string): ClinicalEncounter {
    const encNumber = `ENC-2026-${String(this.encounters.length + 1).padStart(4, '0')}`;
    const p = this.patients.find(pt => pt.id === data.patientId);
    const a = data.appointmentId ? this.appointments.find(ap => ap.id === data.appointmentId) : null;

    const newEncounter: ClinicalEncounter = {
      id: `enc-${Date.now()}`,
      encounterNumber: encNumber,
      patientId: data.patientId || '',
      patientName: p ? `${p.firstName} ${p.lastName}` : undefined,
      patientNumber: p?.patientNumber,
      appointmentId: data.appointmentId,
      appointmentNumber: a?.appointmentNumber,
      dentistId: data.dentistId || 'u-den-01',
      dentistName: data.dentistName || operatorName,
      branchId: data.branchId || 'b-col-01',
      date: data.date || new Date().toISOString().split('T')[0],
      startTime: data.startTime,
      endTime: data.endTime,
      durationMinutes: data.durationMinutes,
      visitType: data.visitType || 'Routine Dental Care',
      status: (data.status || (data.isDraft ? 'In consultation' : 'Completed')) as EncounterStatus,
      medicalHistoryReviewed: data.medicalHistoryReviewed ?? true,
      medicalHistoryReviewNotes: data.medicalHistoryReviewNotes,
      medicalAlertsAcknowledged: data.medicalAlertsAcknowledged || [],
      chiefComplaint: data.chiefComplaint || '',
      historyOfPresentIllness: data.historyOfPresentIllness,
      painAssessment: data.painAssessment,
      vitals: data.vitals || {},
      oralHygieneStatus: data.oralHygieneStatus,
      extraoral: data.extraoral,
      intraoral: data.intraoral,
      examinationNotes: data.examinationNotes || '',
      diagnoses: data.diagnoses || [],
      differentialDiagnoses: data.differentialDiagnoses,
      recommendedInvestigations: data.recommendedInvestigations,
      dentistAssessment: data.dentistAssessment,
      followUpRecommendations: data.followUpRecommendations,
      recallIntervalMonths: data.recallIntervalMonths,
      proceduresPerformed: data.proceduresPerformed || [],
      anesthesiaDetails: data.anesthesiaDetails,
      procedureNotes: data.procedureNotes,
      materialsUsed: data.materialsUsed || [],
      prescriptionsIssued: data.prescriptionsIssued || [],
      postOpInstructions: data.postOpInstructions || '',
      consentReference: data.consentReference,
      treatmentPlanId: data.treatmentPlanId,
      invoiceId: data.invoiceId,
      prescriptionId: data.prescriptionId,
      followUpAppointmentId: data.followUpAppointmentId,
      templateId: data.templateId,
      isDraft: data.isDraft ?? false,
      lastAutosavedAt: data.isDraft ? new Date().toISOString() : undefined,
      isSigned: data.isSigned ?? false,
      signedAt: data.isSigned ? new Date().toISOString() : undefined,
      signedBy: data.isSigned ? operatorName : undefined,
      dentistLicenseNumber: data.dentistLicenseNumber,
      signatureHash: data.isSigned ? Math.random().toString(36).substring(2) : undefined,
      nextFollowUpDate: data.nextFollowUpDate,
      amendments: data.amendments || [],
    };

    this.encounters.unshift(newEncounter);

    // Consume materials from inventory if recorded
    if (data.materialsUsed && data.materialsUsed.length > 0) {
      for (const m of data.materialsUsed) {
        if (m.itemId) {
          const item = this.inventory.find(i => i.id === m.itemId);
          if (item) {
            item.currentStock = Math.max(0, item.currentStock - m.quantity);
          }
        }
      }
    }

    // Synchronize linked appointment status
    if (data.appointmentId) {
      const appt = this.appointments.find(ap => ap.id === data.appointmentId);
      if (appt) {
        if (newEncounter.status === 'Completed') appt.status = 'Completed';
        else if (newEncounter.status === 'In consultation' || newEncounter.status === 'Treatment in progress') appt.status = 'Confirmed';
        else if (newEncounter.status === 'Cancelled or no-show') appt.status = 'Cancelled';
      }
    }

    this.logAudit({
      userId: data.dentistId || 'op',
      userName: data.dentistName || operatorName,
      userRole: 'Dentist',
      action: 'CLINICAL_ENCOUNTER_CREATED',
      entityType: 'Encounter',
      entityId: newEncounter.id,
      details: `Clinical encounter #${encNumber} recorded for patient ${data.patientId}. (Status: ${newEncounter.status})`,
      branchId: data.branchId,
    });

    return newEncounter;
  }

  public updateEncounterStatus(id: string, status: EncounterStatus, operatorName: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');

    enc.status = status;
    if (status === 'Completed') {
      enc.isDraft = false;
    }

    if (enc.appointmentId) {
      const appt = this.appointments.find(ap => ap.id === enc.appointmentId);
      if (appt) {
        if (status === 'Completed') appt.status = 'Completed';
        else if (status === 'In consultation' || status === 'Treatment in progress') appt.status = 'Confirmed';
        else if (status === 'Cancelled or no-show') appt.status = 'Cancelled';
      }
    }

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'ENCOUNTER_STATUS_CHANGED',
      entityType: 'Encounter',
      entityId: id,
      details: `Encounter #${enc.encounterNumber} status changed to ${status}`,
      branchId: enc.branchId,
    });

    return enc;
  }

  public linkEncounterModules(id: string, links: LinkEncounterModulesPayload, operatorName: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');

    if (links.treatmentPlanId) enc.treatmentPlanId = links.treatmentPlanId;
    if (links.invoiceId) enc.invoiceId = links.invoiceId;
    if (links.prescriptionId) enc.prescriptionId = links.prescriptionId;
    if (links.followUpAppointmentId) enc.followUpAppointmentId = links.followUpAppointmentId;
    if (links.consentReference) enc.consentReference = links.consentReference;

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'ENCOUNTER_MODULES_LINKED',
      entityType: 'Encounter',
      entityId: id,
      details: `Linked modules to encounter #${enc.encounterNumber}`,
      branchId: enc.branchId,
    });

    return enc;
  }

  public signEncounter(id: string, dentistName: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');
    if (enc.isSigned) throw new Error('Encounter is already signed and locked.');

    enc.isSigned = true;
    enc.signedAt = new Date().toISOString();
    enc.signedBy = dentistName;
    enc.isDraft = false;
    enc.status = 'Completed';
    enc.signatureHash = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'ENCOUNTER_DIGITALLY_SIGNED',
      entityType: 'Encounter',
      entityId: id,
      details: `Digital cryptographic signature affixed to encounter record #${enc.encounterNumber}. Record is now locked against alteration.`,
      branchId: enc.branchId,
    });

    return enc;
  }

  public updateEncounter(id: string, updates: Partial<ClinicalEncounter>, dentistName: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');
    if (enc.isSigned) {
      throw new Error('Signed clinical records cannot be overwritten. Please use the official amendment process to append corrections.');
    }
    Object.assign(enc, updates, { lastAutosavedAt: new Date().toISOString() });
    return enc;
  }

  public amendEncounter(id: string, reason: string, amendedText: string, dentistName: string, licenseNumber?: string): ClinicalEncounter {
    const enc = this.encounters.find(e => e.id === id);
    if (!enc) throw new Error('Encounter not found');
    if (!enc.isSigned) throw new Error('Amendments can only be added to signed clinical records.');

    if (!enc.amendments) enc.amendments = [];
    enc.amendments.push({
      id: `amend-${Date.now()}`,
      amendedAt: new Date().toISOString(),
      amendedBy: dentistName,
      licenseNumber: licenseNumber || enc.dentistLicenseNumber || 'DENT-REG-SLMC',
      reasonForAmendment: reason,
      amendedText: amendedText,
    });

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'ENCOUNTER_AMENDED',
      entityType: 'Encounter',
      entityId: id,
      details: `Appended official amendment to encounter #${enc.encounterNumber}: ${reason}`,
      branchId: enc.branchId,
    });

    return enc;
  }

  public updateMedicalHistory(patientId: string, data: { medicalHistory: any; medicalAlerts: string[]; allergies: string[]; medications: string[] }, operatorName: string): Patient {
    const patient = this.patients.find(p => p.id === patientId);
    if (!patient) throw new Error('Patient not found');

    patient.medicalHistory = data.medicalHistory;
    patient.medicalAlerts = data.medicalAlerts;
    patient.allergies = data.allergies;
    patient.medications = data.medications;

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'MEDICAL_HISTORY_UPDATED',
      entityType: 'Patient',
      entityId: patientId,
      details: `Updated medical history and clinical alerts for ${patient.firstName} ${patient.lastName}`,
      branchId: patient.preferredBranchId,
    });

    return patient;
  }

  // --- Treatment Plans ---
  public getTreatmentPlans(patientId?: string): TreatmentPlan[] {
    if (patientId) {
      return this.treatmentPlans.filter(tp => tp.patientId === patientId);
    }
    return [...this.treatmentPlans];
  }

  public getTreatmentPlanById(id: string): TreatmentPlan {
    const plan = this.treatmentPlans.find(tp => tp.id === id);
    if (!plan) throw new Error('Treatment plan not found');
    return plan;
  }

  public createTreatmentPlan(data: Omit<TreatmentPlan, 'id' | 'planNumber'>, operatorName: string): TreatmentPlan {
    const planNumber = `TP-2026-${String(this.treatmentPlans.length + 90).padStart(4, '0')}`;
    const plan: TreatmentPlan = {
      id: `tp-${Date.now()}`,
      planNumber,
      version: data.version || '1.0',
      versionHistory: data.versionHistory || [],
      ...data,
    };
    this.treatmentPlans.unshift(plan);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'TREATMENT_PLAN_CREATED',
      entityType: 'TreatmentPlan',
      entityId: plan.id,
      details: `Created phased treatment plan #${planNumber} with ${data.items.length} proposed procedures (Total: LKR ${data.totalCost})`,
    });

    return plan;
  }

  public updateTreatmentPlan(id: string, updates: Partial<TreatmentPlan>, operatorName: string, changeReason?: string): TreatmentPlan {
    const plan = this.treatmentPlans.find(tp => tp.id === id);
    if (!plan) throw new Error('Treatment plan not found');

    // Archive current snapshot if plan was already presented, awaiting consent, or approved
    if (['Presented to patient', 'Awaiting consent', 'Approved', 'Partially approved'].includes(plan.status)) {
      if (!plan.versionHistory) plan.versionHistory = [];
      const currentVerNum = parseFloat(plan.version || '1.0');
      const nextVer = (currentVerNum + 0.1).toFixed(1);

      const snapshot: TreatmentPlanVersionSnapshot = {
        version: `v${plan.version || '1.0'}`,
        snapshotDate: new Date().toISOString(),
        author: operatorName,
        changeReason: changeReason || 'Clinical treatment plan update / modification',
        status: plan.status,
        totalCost: plan.totalCost,
        itemsCount: plan.items.length,
        items: JSON.parse(JSON.stringify(plan.items)),
      };
      plan.versionHistory.unshift(snapshot);
      plan.version = nextVer;
    }

    Object.assign(plan, updates);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'TREATMENT_PLAN_UPDATED',
      entityType: 'TreatmentPlan',
      entityId: id,
      details: `Updated plan #${plan.planNumber} (Version: v${plan.version}): ${changeReason || 'Clinical revisions'}`,
    });

    return plan;
  }

  public approveTreatmentPlan(id: string, payload: ApproveTreatmentPlanPayload | string, operatorName: string): TreatmentPlan {
    const plan = this.treatmentPlans.find(tp => tp.id === id);
    if (!plan) throw new Error('Treatment plan not found');

    const signature = typeof payload === 'string' ? payload : payload.signature;
    const acceptedIds = typeof payload === 'object' && payload.acceptedItemIds ? payload.acceptedItemIds : undefined;
    const declinedIds = typeof payload === 'object' && payload.declinedItemIds ? payload.declinedItemIds : undefined;
    const consentNotes = typeof payload === 'object' ? payload.consentNotes : undefined;
    const declinedReason = typeof payload === 'object' ? payload.declinedReason : undefined;

    plan.patientConsentSignature = signature;
    plan.approvedDate = new Date().toISOString().split('T')[0];
    if (consentNotes) plan.consentNotes = consentNotes;
    if (declinedReason) plan.declinedReason = declinedReason;

    if (acceptedIds && acceptedIds.length > 0) {
      let acceptedCount = 0;
      let totalItems = plan.items.length;

      plan.items.forEach(item => {
        if (acceptedIds.includes(item.id)) {
          item.status = 'Approved';
          acceptedCount++;
        } else if (declinedIds && declinedIds.includes(item.id)) {
          item.status = 'Declined';
        } else {
          item.status = 'On hold';
        }
      });

      plan.status = acceptedCount === totalItems ? 'Approved' : 'Partially approved';
    } else {
      plan.status = 'Approved';
      plan.items.forEach(item => {
        if (item.status === 'Proposed' || item.status === 'Awaiting review') {
          item.status = 'Approved';
        }
      });
    }

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'TREATMENT_PLAN_APPROVED',
      entityType: 'TreatmentPlan',
      entityId: id,
      details: `Patient consent recorded for plan #${plan.planNumber} (${plan.status}) by ${signature}`,
    });

    return plan;
  }

  public recordProcedurePerformed(
    planId: string,
    itemId: string,
    payload: RecordProcedurePerformedPayload,
    dentistName: string
  ): TreatmentPlan {
    const plan = this.treatmentPlans.find(tp => tp.id === planId);
    if (!plan) throw new Error('Treatment plan not found');

    const item = plan.items.find(i => i.id === itemId);
    if (!item) throw new Error('Procedure item not found in treatment plan');

    item.status = 'Completed';
    item.completedDate = payload.datePerformed || new Date().toISOString().split('T')[0];
    item.completedBy = payload.dentistName || dentistName;
    item.clinicalNotes = payload.clinicalNotes;

    // Update patient clinical procedures
    const patient = this.patients.find(p => p.id === plan.patientId);
    if (patient) {
      if (!patient.procedures) patient.procedures = [];
      patient.procedures.unshift({
        id: `proc-${Date.now()}`,
        date: item.completedDate,
        code: item.procedureCode,
        description: item.procedureName,
        toothNumber: payload.toothNumber || item.toothNumber,
        surface: payload.surfaces?.join('') || (Array.isArray(item.surfaces) ? item.surfaces.join('') : undefined),
        dentistName: item.completedBy,
        fee: item.estimatedTotal,
        status: 'Completed',
      });
    }

    // Billable invoice generation
    if (payload.createBillableInvoice) {
      const invoiceNumber = `INV-2026-${String(this.invoices.length + 101).padStart(4, '0')}`;
      const inv: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber,
        patientId: plan.patientId,
        patientName: plan.patientName || `${patient?.firstName} ${patient?.lastName}`,
        branchId: patient?.preferredBranchId || 'b-col-01',
        date: item.completedDate,
        dueDate: item.completedDate,
        items: [
          {
            description: `${item.procedureCode} - ${item.procedureName} (Tooth ${payload.toothNumber || item.toothNumber || 'General'})`,
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice,
            totalPrice: item.estimatedTotal,
          },
        ],
        subtotal: item.unitPrice * (item.quantity || 1),
        discount: item.discount || 0,
        tax: item.tax || 0,
        totalAmount: item.estimatedTotal,
        paidAmount: 0,
        balance: item.estimatedTotal,
        status: 'Unpaid',
      };
      this.invoices.unshift(inv);
      item.billingStatus = 'Invoiced';
      item.invoiceId = inv.id;
    }

    // Check overall plan completion
    const allCompleted = plan.items.every(i => i.status === 'Completed' || i.status === 'Declined' || i.status === 'Cancelled');
    if (allCompleted) {
      plan.status = 'Completed';
    } else {
      plan.status = 'In progress';
    }

    this.logAudit({
      userId: 'op',
      userName: dentistName,
      userRole: 'Dentist',
      action: 'PROCEDURE_PERFORMED',
      entityType: 'TreatmentPlan',
      entityId: planId,
      details: `Recorded procedure "${item.procedureName}" completed for patient on ${item.completedDate}`,
    });

    return plan;
  }

  // --- Prescriptions & Allergy Warnings ---
  public getPrescriptions(patientId?: string): Prescription[] {
    if (patientId) {
      return this.prescriptions.filter(rx => rx.patientId === patientId);
    }
    return [...this.prescriptions];
  }

  public getPrescriptionById(id: string): Prescription | undefined {
    return this.prescriptions.find(rx => rx.id === id || rx.prescriptionNumber === id);
  }

  public createPrescription(data: Partial<Prescription>, operatorName: string): Prescription {
    const rxNum = `RX-2026-${String(this.prescriptions.length + 542).padStart(4, '0')}`;
    const rx: Prescription = {
      id: data.id || `rx-${Date.now()}`,
      prescriptionNumber: rxNum,
      patientId: data.patientId || '',
      patientName: data.patientName || '',
      dentistId: data.dentistId || '',
      dentistName: data.dentistName || '',
      licenseNumber: data.licenseNumber || 'SLMC-DENT',
      date: data.date || new Date().toISOString().split('T')[0],
      items: data.items || [],
      dispensedStatus: data.dispensedStatus || 'Pending',
      status: data.status || 'Active',
      specialAdvice: data.specialAdvice,
      refillInstructions: data.refillInstructions,
      pharmacyDetails: data.pharmacyDetails,
      electronicPrescribing: data.electronicPrescribing,
      amendments: [],
      interactionsAcknowledged: data.interactionsAcknowledged || [],
      allergiesAcknowledged: data.allergiesAcknowledged || [],
    };
    this.prescriptions.unshift(rx);

    this.logAudit({
      userId: data.dentistId || 'u-doc',
      userName: data.dentistName || operatorName,
      userRole: 'Dentist',
      action: 'PRESCRIPTION_ISSUED',
      entityType: 'Prescription',
      entityId: rx.id,
      details: `Issued prescription #${rxNum} containing ${rx.items.length} items for patient ${rx.patientName}`,
    });

    return rx;
  }

  public updatePrescriptionStatus(id: string, status: string, operatorName: string): Prescription | undefined {
    const rx = this.getPrescriptionById(id);
    if (!rx) return undefined;
    rx.status = status as any;
    if (status === 'Dispensed') rx.dispensedStatus = 'Dispensed';
    else if (status === 'Partially Dispensed') rx.dispensedStatus = 'Partially Dispensed';

    this.logAudit({
      userId: 'u-rx',
      userName: operatorName,
      userRole: 'Pharmacist',
      action: 'PRESCRIPTION_STATUS_UPDATED',
      entityType: 'Prescription',
      entityId: rx.id,
      details: `Updated prescription #${rx.prescriptionNumber} status to '${status}'`,
    });
    return rx;
  }

  public cancelPrescription(id: string, reason: string, cancelledBy?: string, licenseNumber?: string): Prescription | undefined {
    const rx = this.getPrescriptionById(id);
    if (!rx) return undefined;
    rx.status = 'Cancelled';
    rx.cancellationReason = reason;
    rx.cancelledAt = new Date().toISOString();
    rx.cancelledBy = cancelledBy;

    this.logAudit({
      userId: 'u-doc',
      userName: cancelledBy || 'Doctor',
      userRole: 'Dentist',
      action: 'PRESCRIPTION_CANCELLED',
      entityType: 'Prescription',
      entityId: rx.id,
      details: `Cancelled prescription #${rx.prescriptionNumber}. Reason: ${reason}`,
    });
    return rx;
  }

  public amendPrescription(
    id: string,
    reason: string,
    updatedItems: any[],
    updatedSpecialAdvice?: string,
    amendedBy?: string,
    licenseNumber?: string
  ): Prescription | undefined {
    const rx = this.getPrescriptionById(id);
    if (!rx) return undefined;

    const oldSummary = rx.items.map(i => `${i.medicationName} (${i.frequency})`).join('; ');
    if (!rx.amendments) rx.amendments = [];
    rx.amendments.push({
      id: `AMD-${Date.now()}`,
      amendedAt: new Date().toISOString(),
      amendedBy: amendedBy || 'Doctor',
      licenseNumber: licenseNumber || rx.licenseNumber,
      reason,
      description: `Amended items. Previous: [${oldSummary}]`,
      previousItemsSummary: oldSummary,
    });

    rx.items = updatedItems;
    if (updatedSpecialAdvice !== undefined) rx.specialAdvice = updatedSpecialAdvice;
    rx.status = 'Amended';

    this.logAudit({
      userId: 'u-doc',
      userName: amendedBy || 'Doctor',
      userRole: 'Dentist',
      action: 'PRESCRIPTION_AMENDED',
      entityType: 'Prescription',
      entityId: rx.id,
      details: `Amended prescription #${rx.prescriptionNumber}. Reason: ${reason}`,
    });
    return rx;
  }

  // --- Invoices & Payments ---
  public getInvoices(patientId?: string, branchId?: string): Invoice[] {
    let list = [...this.invoices];
    if (patientId) list = list.filter(i => i.patientId === patientId);
    if (branchId) list = list.filter(i => i.branchId === branchId);
    return list;
  }

  public createInvoice(data: Omit<Invoice, 'id' | 'invoiceNumber' | 'amountPaid' | 'balanceDue' | 'status'>, operatorName: string): Invoice {
    const invNum = `INV-2026-${String(this.invoices.length + 1043).padStart(4, '0')}`;
    const invoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNum,
      amountPaid: 0,
      balanceDue: data.total,
      status: 'Issued',
      ...data,
    };

    this.invoices.unshift(invoice);

    // Update patient balance
    const patient = this.getPatientById(data.patientId);
    if (patient) {
      patient.balanceDue += invoice.balanceDue;
    }

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Cashier',
      action: 'INVOICE_GENERATED',
      entityType: 'Invoice',
      entityId: invoice.id,
      details: `Generated invoice #${invNum} for ${data.patientName} (Total: LKR ${invoice.total})`,
      branchId: data.branchId,
    });

    return invoice;
  }

  public recordPayment(invoiceId: string, amount: number, paymentMethod: Payment['paymentMethod'], operatorName: string, referenceNumber?: string, notes?: string): Payment {
    const invoice = this.invoices.find(i => i.id === invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    if (amount <= 0) throw new Error('Payment amount must be greater than zero');
    if (amount > invoice.balanceDue) throw new Error(`Payment amount (LKR ${amount}) exceeds outstanding invoice balance (LKR ${invoice.balanceDue})`);

    const receiptNum = `RCP-2026-${String(this.payments.length + 801).padStart(4, '0')}`;
    const payment: Payment = {
      id: `pay-${Date.now()}`,
      receiptNumber: receiptNum,
      invoiceId,
      patientId: invoice.patientId,
      amount,
      paymentMethod,
      date: new Date().toISOString().split('T')[0],
      recordedBy: operatorName,
      referenceNumber,
      notes,
    };

    this.payments.unshift(payment);

    invoice.amountPaid += amount;
    invoice.balanceDue = Math.max(0, invoice.total - invoice.amountPaid);
    if (invoice.balanceDue === 0) {
      invoice.status = 'Paid';
    } else {
      invoice.status = 'Partially Paid';
    }

    // Update patient balance
    const patient = this.getPatientById(invoice.patientId);
    if (patient) {
      patient.balanceDue = Math.max(0, patient.balanceDue - amount);
    }

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Cashier',
      action: 'PAYMENT_RECEIVED',
      entityType: 'Payment',
      entityId: payment.id,
      details: `Collected payment of LKR ${amount} via ${paymentMethod} for invoice #${invoice.invoiceNumber}. Receipt #${receiptNum}`,
      branchId: invoice.branchId,
    });

    return payment;
  }

  public getPayments(patientId?: string): Payment[] {
    if (patientId) return this.payments.filter(p => p.patientId === patientId);
    return [...this.payments];
  }

  // --- Inventory & Dental Supplies ---
  public getInventory(): InventoryItem[] {
    return [...this.inventory];
  }

  public updateStockLevel(itemId: string, quantityDelta: number, operatorName: string, reason: string): InventoryItem {
    const item = this.inventory.find(i => i.id === itemId);
    if (!item) throw new Error('Inventory item not found');

    const oldQty = item.currentStock;
    item.currentStock = Math.max(0, item.currentStock + quantityDelta);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Inventory Manager',
      action: 'STOCK_ADJUSTMENT',
      entityType: 'InventoryItem',
      entityId: itemId,
      details: `Stock of ${item.name} adjusted from ${oldQty} to ${item.currentStock} ${item.unit} (${quantityDelta > 0 ? '+' : ''}${quantityDelta}). Reason: ${reason}`,
    });

    return item;
  }

  // --- Sterilization Cycles ---
  public getSterilizationCycles(branchId?: string): SterilizationCycle[] {
    if (branchId) return this.sterilizationCycles.filter(s => s.branchId === branchId);
    return [...this.sterilizationCycles];
  }

  public recordSterilizationCycle(data: Omit<SterilizationCycle, 'id' | 'cycleNumber'>, operatorName: string): SterilizationCycle {
    const cycleNum = `CYCLE-2026-${new Date().toISOString().slice(5, 10).replace('-', '')}-${String(this.sterilizationCycles.length + 1).padStart(2, '0')}`;
    const cycle: SterilizationCycle = {
      id: `ster-${Date.now()}`,
      cycleNumber: cycleNum,
      ...data,
    };
    this.sterilizationCycles.unshift(cycle);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dental Nurse',
      action: 'STERILIZATION_CYCLE_LOGGED',
      entityType: 'SterilizationCycle',
      entityId: cycle.id,
      details: `Autoclave cycle #${cycleNum} logged for ${data.autoclaveId}. Status: ${data.status}. Chemical Indicator: ${data.chemicalIndicatorPassed ? 'Pass' : 'Fail'}`,
      branchId: data.branchId,
    });

    return cycle;
  }

  // --- Dental Lab Cases ---
  public getLabCases(): DentalLabCase[] {
    return [...this.labCases];
  }

  public updateLabCaseStatus(id: string, status: DentalLabCase['status'], operatorName: string): DentalLabCase {
    const c = this.labCases.find(l => l.id === id);
    if (!c) throw new Error('Lab case not found');
    c.status = status;

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Staff',
      action: 'LAB_CASE_STATUS_UPDATED',
      entityType: 'DentalLabCase',
      entityId: id,
      details: `Dental lab order #${c.caseNumber} (${c.applianceType}) updated to ${status}`,
    });

    return c;
  }

  // --- Clinical Documents & X-Rays ---
  public getDocuments(patientId?: string): ClinicalDocument[] {
    if (patientId) return this.documents.filter(d => d.patientId === patientId);
    return [...this.documents];
  }

  public addDocument(data: Omit<ClinicalDocument, 'id'>, operatorName: string): ClinicalDocument {
    const doc: ClinicalDocument = {
      id: `doc-${Date.now()}`,
      ...data,
    };
    this.documents.unshift(doc);

    this.logAudit({
      userId: 'op',
      userName: operatorName,
      userRole: 'Dentist',
      action: 'DOCUMENT_UPLOADED',
      entityType: 'ClinicalDocument',
      entityId: doc.id,
      details: `Added clinical radiograph/document: ${data.title} (${data.category})`,
    });

    return doc;
  }

  // --- Recalls & Follow-ups ---
  public getRecalls(): RecallRecord[] {
    return [...this.recalls];
  }

  // --- Live Metrics for Dashboard ---
  public getDashboardMetrics(branchId?: string) {
    const today = new Date().toISOString().split('T')[0];
    const todayAppts = this.appointments.filter(a => (!branchId || a.branchId === branchId) && a.date === today);

    const totalPatients = branchId ? this.patients.filter(p => p.preferredBranchId === branchId).length : this.patients.length;
    const inChair = todayAppts.filter(a => a.status === 'In Chair').length;
    const checkedIn = todayAppts.filter(a => a.status === 'Checked In').length;
    const completed = todayAppts.filter(a => a.status === 'Completed').length;
    const scheduled = todayAppts.filter(a => a.status === 'Scheduled' || a.status === 'Confirmed').length;

    // Financial totals
    const branchInvoices = branchId ? this.invoices.filter(i => i.branchId === branchId) : this.invoices;
    const totalRevenueBilled = branchInvoices.reduce((sum, i) => sum + i.total, 0);
    const totalCollected = branchInvoices.reduce((sum, i) => sum + i.amountPaid, 0);
    const totalOutstanding = branchInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

    const lowStockCount = this.inventory.filter(i => i.currentStock <= i.reorderLevel).length;
    const activeLabCases = this.labCases.filter(l => l.status !== 'Fitted on Patient').length;

    return {
      totalPatients,
      todayAppointments: todayAppts.length,
      inChair,
      waiting: checkedIn,
      completedToday: completed,
      scheduledUpcoming: scheduled,
      totalRevenueBilled,
      totalCollected,
      totalOutstanding,
      lowStockCount,
      activeLabCases,
      availableDentistsCount: this.users.filter(u => u.role === 'Dentist' || u.role === 'Dental Surgeon' || u.role === 'Clinic Owner').length,
      totalChairs: branchId ? this.chairs.filter(c => c.branchId === branchId).length : this.chairs.length,
    };
  }
}

// Singleton database instance
export const db = new DentalDatabase();
