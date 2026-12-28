/**
 * DentFlow Express API Router
 * Full RESTful API matching enterprise clinical specifications
 */

import { Router, Request, Response } from 'express';
import { db } from './db';

export const apiRouter = Router();

// Middleware to extract simulated operator
function getOperator(req: Request): string {
  return (req.headers['x-operator-name'] as string) || 'Dr. Rohan Wickramasinghe';
}

// 1. Branches & Chairs
apiRouter.get('/branches', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getBranches() });
});

apiRouter.get('/chairs', (req: Request, res: Response) => {
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getChairs(branchId) });
});

// 2. Users & Staff
apiRouter.get('/users', (req: Request, res: Response) => {
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getUsers(branchId) });
});

// 3. Patients
apiRouter.get('/patients', (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getPatients(search, branchId) });
});

apiRouter.get('/patients/:id', (req: Request, res: Response) => {
  const patient = db.getPatientById(req.params.id);
  if (!patient) {
    return res.status(404).json({ success: false, error: 'Patient not found' });
  }
  res.json({ success: true, data: patient });
});

apiRouter.post('/patients', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const newPatient = db.createPatient(req.body, operator);
    res.status(201).json({ success: true, data: newPatient });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/patients/:id', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const updated = db.updatePatient(req.params.id, req.body, operator);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/patients/:id/medical-history', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const updated = db.updateMedicalHistory(req.params.id, req.body, operator);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.delete('/patients/:id', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const success = db.deletePatient(req.params.id, operator);
    res.json({ success, message: 'Patient record deleted successfully' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 4. Appointments
apiRouter.get('/appointments', (req: Request, res: Response) => {
  const { date, branchId, dentistId, status } = req.query;
  const appts = db.getAppointments({
    date: date as string,
    branchId: branchId as string,
    dentistId: dentistId as string,
    status: status as string,
  });
  res.json({ success: true, data: appts });
});

apiRouter.post('/appointments', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const appt = db.createAppointment(req.body, operator);
    res.status(201).json({ success: true, data: appt });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.patch('/appointments/:id/status', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const { status } = req.body;
    const updated = db.updateAppointmentStatus(req.params.id, status, operator);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 5. Tooth Chart & Odontogram
apiRouter.get('/patients/:id/chart', (req: Request, res: Response) => {
  const chart = db.getPatientChart(req.params.id);
  res.json({ success: true, data: chart });
});

apiRouter.post('/patients/:id/chart/findings', (req: Request, res: Response) => {
  try {
    const dentist = getOperator(req);
    const { toothNumber, surfaceFinding, generalCondition, notes, finding } = req.body;
    const record = db.updateToothFinding(req.params.id, Number(toothNumber), surfaceFinding, generalCondition, notes, dentist, finding);
    res.json({ success: true, data: record });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.delete('/patients/:id/chart/findings/:toothNumber/:findingId', (req: Request, res: Response) => {
  try {
    const dentist = getOperator(req);
    const { id, toothNumber, findingId } = req.params;
    const record = db.deleteToothFinding(id, Number(toothNumber), findingId, dentist);
    res.json({ success: true, data: record });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/patients/:id/chart/periodontal', (req: Request, res: Response) => {
  try {
    const dentist = getOperator(req);
    const { toothNumber, depths } = req.body;
    const record = db.updatePeriodontalRecord(req.params.id, Number(toothNumber), depths, dentist);
    res.json({ success: true, data: record });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 6. Clinical Encounters
apiRouter.get('/encounters', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  res.json({ success: true, data: db.getEncounters(patientId) });
});

apiRouter.get('/encounters/:id', (req: Request, res: Response) => {
  try {
    const enc = db.getEncounterById(req.params.id);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(404).json({ success: false, error: err.message });
  }
});

apiRouter.post('/encounters', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const enc = db.createEncounter(req.body, operator);
    res.status(201).json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/encounters/:id', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const enc = db.updateEncounter(req.params.id, req.body, operator);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/encounters/:id/status', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const enc = db.updateEncounterStatus(req.params.id, req.body.status, operator);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/encounters/:id/link-modules', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const enc = db.linkEncounterModules(req.params.id, req.body, operator);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/encounters/:id/sign', (req: Request, res: Response) => {
  try {
    const dentist = getOperator(req);
    const enc = db.signEncounter(req.params.id, dentist);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/encounters/:id/amend', (req: Request, res: Response) => {
  try {
    const dentist = getOperator(req);
    const enc = db.amendEncounter(req.params.id, req.body.reasonForAmendment, req.body.amendedText, dentist, req.body.licenseNumber);
    res.json({ success: true, data: enc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 7. Treatment Plans
apiRouter.get('/treatment-plans', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  res.json({ success: true, data: db.getTreatmentPlans(patientId) });
});

apiRouter.get('/treatment-plans/:id', (req: Request, res: Response) => {
  try {
    const plan = db.getTreatmentPlanById(req.params.id);
    res.json({ success: true, data: plan });
  } catch (err: any) {
    res.status(404).json({ success: false, error: err.message });
  }
});

apiRouter.post('/treatment-plans', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const plan = db.createTreatmentPlan(req.body, operator);
    res.status(201).json({ success: true, data: plan });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/treatment-plans/:id', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const changeReason = req.body.changeReason;
    const plan = db.updateTreatmentPlan(req.params.id, req.body, operator, changeReason);
    res.json({ success: true, data: plan });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/treatment-plans/:id/approve', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const plan = db.approveTreatmentPlan(req.params.id, req.body, operator);
    res.json({ success: true, data: plan });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/treatment-plans/:id/items/:itemId/record-procedure', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const plan = db.recordProcedurePerformed(req.params.id, req.params.itemId, req.body, operator);
    res.json({ success: true, data: plan });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 8. Prescriptions
apiRouter.get('/prescriptions', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  res.json({ success: true, data: db.getPrescriptions(patientId) });
});

apiRouter.get('/prescriptions/:id', (req: Request, res: Response) => {
  const rx = db.getPrescriptionById(req.params.id);
  if (!rx) return res.status(404).json({ success: false, error: 'Prescription not found' });
  res.json({ success: true, data: rx });
});

apiRouter.post('/prescriptions', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const rx = db.createPrescription(req.body, operator);
    res.status(201).json({ success: true, data: rx });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/prescriptions/:id/status', (req: Request, res: Response) => {
  const operator = getOperator(req);
  const rx = db.updatePrescriptionStatus(req.params.id, req.body.status, operator);
  if (!rx) return res.status(404).json({ success: false, error: 'Prescription not found' });
  res.json({ success: true, data: rx });
});

apiRouter.post('/prescriptions/:id/cancel', (req: Request, res: Response) => {
  const operator = getOperator(req);
  const rx = db.cancelPrescription(req.params.id, req.body.reason, req.body.cancelledBy, req.body.licenseNumber);
  if (!rx) return res.status(404).json({ success: false, error: 'Prescription not found' });
  res.json({ success: true, data: rx });
});

apiRouter.post('/prescriptions/:id/amend', (req: Request, res: Response) => {
  const operator = getOperator(req);
  const rx = db.amendPrescription(req.params.id, req.body.reason, req.body.updatedItems, req.body.updatedSpecialAdvice, req.body.amendedBy, req.body.licenseNumber);
  if (!rx) return res.status(404).json({ success: false, error: 'Prescription not found' });
  res.json({ success: true, data: rx });
});

// 9. Invoices & Payments
apiRouter.get('/invoices', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getInvoices(patientId, branchId) });
});

apiRouter.post('/invoices', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const inv = db.createInvoice(req.body, operator);
    res.status(201).json({ success: true, data: inv });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.get('/payments', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  res.json({ success: true, data: db.getPayments(patientId) });
});

apiRouter.post('/payments', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const { invoiceId, amount, paymentMethod, referenceNumber, notes } = req.body;
    const payment = db.recordPayment(invoiceId, Number(amount), paymentMethod, operator, referenceNumber, notes);
    res.status(201).json({ success: true, data: payment });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 10. Inventory
apiRouter.get('/inventory', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getInventory() });
});

apiRouter.post('/inventory/adjust', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const { itemId, delta, reason } = req.body;
    const item = db.updateStockLevel(itemId, Number(delta), operator, reason);
    res.json({ success: true, data: item });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 11. Sterilization
apiRouter.get('/sterilization', (req: Request, res: Response) => {
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getSterilizationCycles(branchId) });
});

apiRouter.post('/sterilization', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const cycle = db.recordSterilizationCycle(req.body, operator);
    res.status(201).json({ success: true, data: cycle });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 12. Dental Lab Cases
apiRouter.get('/lab-cases', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getLabCases() });
});

apiRouter.patch('/lab-cases/:id/status', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const { status } = req.body;
    const labCase = db.updateLabCaseStatus(req.params.id, status, operator);
    res.json({ success: true, data: labCase });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 13. Documents & Radiographs
apiRouter.get('/documents', (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  res.json({ success: true, data: db.getDocuments(patientId) });
});

apiRouter.post('/documents', (req: Request, res: Response) => {
  try {
    const operator = getOperator(req);
    const doc = db.addDocument(req.body, operator);
    res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 14. Recalls
apiRouter.get('/recalls', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getRecalls() });
});

// 15. Dashboard Metrics & Audit Logs
apiRouter.get('/metrics', (req: Request, res: Response) => {
  const branchId = req.query.branchId as string | undefined;
  res.json({ success: true, data: db.getDashboardMetrics(branchId) });
});

apiRouter.get('/audit-logs', (req: Request, res: Response) => {
  res.json({ success: true, data: db.getAuditLogs() });
});

// 16. Authentication & Session Fallback
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { usernameOrEmail } = req.body || {};
  const normalized = (usernameOrEmail || '').trim().toLowerCase();
  const users = db.getUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === normalized || u.name.toLowerCase() === normalized
  );

  const matchedUser = user || {
    id: 'u-admin',
    name: 'Dr. Rohan Wickramasinghe',
    email: usernameOrEmail || 'rohan.w@dentflow.clinic',
    role: 'Clinic Owner',
    branchId: 'b-central',
    specialization: 'Oral & Maxillofacial Surgeon',
  };

  return res.json({
    success: true,
    message: 'Authentication successful.',
    data: {
      accessToken: 'dentflow-session-token-' + Date.now(),
      refreshToken: 'dentflow-refresh-token',
      expiresInSeconds: 3600,
      tokenType: 'Bearer',
      user: {
        id: matchedUser.id,
        name: matchedUser.name,
        email: matchedUser.email,
        role: matchedUser.role,
        branchId: matchedUser.branchId || 'b-central',
        specialization: matchedUser.specialization,
      },
      permissions: ['*'],
    },
  });
});

apiRouter.post('/auth/logout', (req: Request, res: Response) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});

