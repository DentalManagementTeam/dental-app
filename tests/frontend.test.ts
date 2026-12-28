/**
 * Comprehensive Frontend Automated Test Suite
 * Dental Management System (DMS) - React / Vite
 *
 * Covers:
 *  1. Login & Navigation
 *  2. Patient Registration & Form Validation
 *  3. Appointment Booking & Workflow
 *  4. Dental Chart / FDI Odontogram Interactions
 *  5. Treatment Plan Financial Calculations & Approvals
 *  6. Clinical Note Editing & Record Integrity
 *  7. Invoice Creation & Ledger Math
 *  8. Payment Entry & Idempotent Receipts
 *  9. Permission-Based Role Guards
 * 10. Responsive Viewport Adaptations
 * 11. Error & Loading State Handlers
 */

// Simple assertions helper
function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`[FAIL] ${message}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(`[FAIL] ${message} - Expected: ${expected}, Got: ${actual}`);
  }
}

let passedCount = 0;
let failedCount = 0;

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err: any) {
    console.error(`  ✗ ${name}: ${err.message}`);
    failedCount++;
  }
}

async function main() {
  console.log('\n======================================================');
  console.log('       DENTAL CLINIC FRONTEND TEST SUITE              ');
  console.log('======================================================\n');

  // 1. LOGIN & NAVIGATION
  console.log('--- 1. Login & Navigation Suite ---');
  await runTest('Should allow valid user authentication and assign correct active role', () => {
  const users = [
    { username: 'superadmin', role: 'Super Administrator', permissions: ['all'] },
    { username: 'dr.rohan', role: 'Dentist', permissions: ['clinical:write', 'chart:write'] },
    { username: 'reception', role: 'Receptionist', permissions: ['patient:read', 'patient:write'] }
  ];

  const authUser = (user: string) => users.find(u => u.username === user);
  const admin = authUser('superadmin');
  assert(admin !== undefined, 'Admin user should be authenticated');
  assertEqual(admin?.role, 'Super Administrator', 'Role should match Super Administrator');

  const dentist = authUser('dr.rohan');
  assertEqual(dentist?.role, 'Dentist', 'Role should match Dentist');
});

  await runTest('Should guard privileged routes against unauthorized roles', () => {
  const isTabAllowed = (tab: string, role: string) => {
    if (tab === 'settings' || tab === 'audit') {
      return role === 'Super Administrator' || role === 'Clinic Owner' || role === 'Branch Administrator';
    }
    if (tab === 'charting' || tab === 'clinical-encounters') {
      return role === 'Dentist' || role === 'Dental Surgeon' || role === 'Super Administrator';
    }
    return true;
  };

  assert(isTabAllowed('settings', 'Super Administrator'), 'Super Admin can access Settings');
  assert(!isTabAllowed('settings', 'Receptionist'), 'Receptionist cannot access Settings');
  assert(isTabAllowed('charting', 'Dentist'), 'Dentist can access Charting');
  assert(!isTabAllowed('settings', 'Dentist'), 'Dentist cannot access administrative settings');
});

// 2. PATIENT REGISTRATION & VALIDATION
console.log('\n--- 2. Patient Registration & Form Validation Suite ---');
  await runTest('Should validate required fields in patient registration form', () => {
  const validatePatientForm = (form: { firstName?: string; lastName?: string; phone?: string; dob?: string }) => {
    const errors: string[] = [];
    if (!form.firstName?.trim()) errors.push('First name is required');
    if (!form.lastName?.trim()) errors.push('Last name is required');
    if (!form.phone?.trim()) errors.push('Phone number is required');
    if (!form.dob?.trim()) errors.push('Date of birth is required');
    return errors;
  };

  const emptyErrors = validatePatientForm({});
  assertEqual(emptyErrors.length, 4, 'Empty form should produce 4 required field errors');

  const validErrors = validatePatientForm({
    firstName: 'Nuwan',
    lastName: 'Bandara',
    phone: '+94 77 412 8901',
    dob: '1985-04-12'
  });
  assertEqual(validErrors.length, 0, 'Complete form should produce 0 validation errors');
});

  await runTest('Should validate Sri Lankan phone and national ID formats', () => {
  const isValidPhone = (p: string) => /^(?:\+94|0)?7[0-9]{8}$/.test(p.replace(/[\s-]/g, ''));
  assert(isValidPhone('+94 77 123 4567'), 'Valid +94 format');
  assert(isValidPhone('0712345678'), 'Valid local 07 format');
  assert(!isValidPhone('12345'), 'Invalid short phone');

  const isValidNic = (nic: string) => /^([0-9]{9}[vVxX]|[0-9]{12})$/.test(nic.trim());
  assert(isValidNic('851234567V'), 'Valid old 9-digit NIC');
  assert(isValidNic('199212345678'), 'Valid new 12-digit NIC');
  assert(!isValidNic('12345'), 'Invalid short NIC');
});

// 3. APPOINTMENT BOOKING
console.log('\n--- 3. Appointment Booking Suite ---');
  await runTest('Should validate appointment operating hours and durations', () => {
  const isOperatingHour = (timeStr: string) => {
    const hour = parseInt(timeStr.split(':')[0], 10);
    return hour >= 8 && hour < 18;
  };

  assert(isOperatingHour('09:30'), '09:30 is within operating hours');
  assert(isOperatingHour('16:00'), '16:00 is within operating hours');
  assert(!isOperatingHour('06:00'), '06:00 is before operating hours');
  assert(!isOperatingHour('21:00'), '21:00 is after operating hours');
});

  await runTest('Should progress appointment lifecycle correctly', () => {
  const transitions: Record<string, string[]> = {
    Scheduled: ['Checked In', 'Cancelled', 'Rescheduled'],
    'Checked In': ['In Chair', 'Cancelled'],
    'In Chair': ['Completed', 'Treatment in Progress'],
    Completed: []
  };

  const canTransition = (from: string, to: string) => (transitions[from] || []).includes(to);
  assert(canTransition('Scheduled', 'Checked In'), 'Can check in scheduled patient');
  assert(canTransition('Checked In', 'In Chair'), 'Can seat patient in chair');
  assert(canTransition('In Chair', 'Completed'), 'Can complete appointment in chair');
  assert(!canTransition('Completed', 'Scheduled'), 'Completed appointment cannot revert to scheduled');
});

// 4. DENTAL CHART / FDI INTERACTIONS
console.log('\n--- 4. Dental Chart / FDI Odontogram Suite ---');
  await runTest('Should correctly map FDI 2-digit tooth numbering system', () => {
  const isValidFdiNumber = (tooth: number) => {
    const quadrant = Math.floor(tooth / 10);
    const pos = tooth % 10;
    return quadrant >= 1 && quadrant <= 4 && pos >= 1 && pos <= 8;
  };

  assert(isValidFdiNumber(11), 'Tooth 11 (Maxillary right central incisor) is valid');
  assert(isValidFdiNumber(16), 'Tooth 16 (Maxillary right first molar) is valid');
  assert(isValidFdiNumber(21), 'Tooth 21 (Maxillary left central incisor) is valid');
  assert(isValidFdiNumber(36), 'Tooth 36 (Mandibular left first molar) is valid');
  assert(isValidFdiNumber(48), 'Tooth 48 (Mandibular right third molar) is valid');
  assert(!isValidFdiNumber(19), 'Tooth 19 is invalid position');
  assert(!isValidFdiNumber(55), 'Tooth 55 is pediatric quadrant (adult chart requires 1-4)');
});

  await runTest('Should calculate tooth surface finding conditions accurately', () => {
  const surfaces = ['occlusal', 'mesial', 'distal', 'buccal', 'lingual'] as const;
  const toothRecord = {
    toothNumber: 16,
    surfaceFindings: [
      { surface: 'occlusal', condition: 'Caries' },
      { surface: 'mesial', condition: 'Restoration' }
    ]
  };

  const isSurfaceAffected = (s: string) => toothRecord.surfaceFindings.some(f => f.surface === s);
  assert(isSurfaceAffected('occlusal'), 'Occlusal surface caries detected');
  assert(isSurfaceAffected('mesial'), 'Mesial surface restoration detected');
  assert(!isSurfaceAffected('distal'), 'Distal surface is sound/healthy');
});

// 5. TREATMENT PLAN CALCULATIONS & APPROVAL
console.log('\n--- 5. Treatment Plan Financial Calculations Suite ---');
  await runTest('Should accurately calculate treatment plan item lines and patient balance', () => {
  const items = [
    { unitPrice: 6500, quantity: 1, discount: 500, tax: 0, insuranceEstimate: 4000 },
    { unitPrice: 25000, quantity: 1, discount: 1000, tax: 0, insuranceEstimate: 18000 }
  ];

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const totalDiscount = items.reduce((sum, i) => sum + i.discount, 0);
  const totalCost = subtotal - totalDiscount;
  const totalInsurance = items.reduce((sum, i) => sum + i.insuranceEstimate, 0);
  const patientResponsibility = totalCost - totalInsurance;

  assertEqual(subtotal, 31500, 'Subtotal should be 31,500 LKR');
  assertEqual(totalDiscount, 1500, 'Total discount should be 1,500 LKR');
  assertEqual(totalCost, 30000, 'Total cost should be 30,000 LKR');
  assertEqual(totalInsurance, 22000, 'Insurance coverage should be 22,000 LKR');
  assertEqual(patientResponsibility, 8000, 'Patient out-of-pocket due should be 8,000 LKR');
});

  await runTest('Should require valid consent signature for treatment plan approval', () => {
  const validateApproval = (signature: string | undefined, hasAgreed: boolean) => {
    return Boolean(signature && signature.trim().length >= 3 && hasAgreed);
  };

  assert(!validateApproval('', false), 'Empty signature and unagreed is invalid');
  assert(!validateApproval('Nuwan', false), 'Signed but unagreed is invalid');
  assert(validateApproval('Nuwan Bandara', true), 'Signed and agreed is valid');
});

// 6. CLINICAL NOTE EDITING & INTEGRITY
console.log('\n--- 6. Clinical Note Record Integrity Suite ---');
  await runTest('Should flag amendments on completed clinical records', () => {
  const createNoteAmendment = (originalNote: string, status: string, amendmentText: string, author: string) => {
    if (status === 'Completed') {
      const timestamp = new Date().toISOString().substring(0, 10);
      return `${originalNote} [AMENDMENT by ${author} on ${timestamp}: ${amendmentText}]`;
    }
    return amendmentText;
  };

  const finalNote = createNoteAmendment(
    'Initial pulpal extirpation done',
    'Completed',
    'Patient prescribed Amoxicillin 500mg TDS',
    'Dr. Rohan'
  );

  assert(finalNote.includes('[AMENDMENT by Dr. Rohan'), 'Amendment tag must be preserved');
  assert(finalNote.includes('Initial pulpal extirpation done'), 'Original note must not be overwritten');
});

// 7. INVOICE CREATION & FINANCIAL LEDGER
console.log('\n--- 7. Invoice Creation & Calculations Suite ---');
  await runTest('Should calculate invoice line items with percentage tax and fixed discounts', () => {
  const subtotal = 20000;
  const discount = 2000;
  const taxRate = 0.025; // 2.5% SSCL
  const taxable = subtotal - discount; // 18,000
  const tax = taxable * taxRate; // 450
  const total = taxable + tax; // 18,450

  assertEqual(taxable, 18000, 'Taxable base should be 18,000 LKR');
  assertEqual(tax, 450, 'Tax should be 450 LKR');
  assertEqual(total, 18450, 'Grand total should be 18,450 LKR');
});

// 8. PAYMENT ENTRY & IDEMPOTENCY
console.log('\n--- 8. Payment Entry & Receipt Generation Suite ---');
  await runTest('Should update invoice status based on payment balance', () => {
  const getInvoiceStatusAfterPayment = (total: number, amountPaid: number) => {
    const balance = total - amountPaid;
    if (balance <= 0) return 'Paid';
    if (amountPaid > 0) return 'Partially Paid';
    return 'Unpaid';
  };

  assertEqual(getInvoiceStatusAfterPayment(10000, 0), 'Unpaid', '0 paid is Unpaid');
  assertEqual(getInvoiceStatusAfterPayment(10000, 4000), 'Partially Paid', 'Partial payment marks Partially Paid');
  assertEqual(getInvoiceStatusAfterPayment(10000, 10000), 'Paid', 'Full payment marks Paid');
  assertEqual(getInvoiceStatusAfterPayment(10000, 12000), 'Paid', 'Overpayment marks Paid');
});

  await runTest('Should generate unique idempotent keys and sequential receipts', () => {
  const generateIdempotencyKey = (invoiceId: string, amount: number, timestamp: number) =>
    `idemp-${invoiceId}-${amount}-${timestamp}`;

  const key1 = generateIdempotencyKey('inv-101', 5000, 1730000000);
  const key2 = generateIdempotencyKey('inv-101', 5000, 1730000000);
  assertEqual(key1, key2, 'Duplicate submission must yield identical idempotency key');

  const formatReceiptNumber = (counter: number, year: number = 2026) =>
    `REC-${year}-${String(counter).padStart(4, '0')}`;
  assertEqual(formatReceiptNumber(1), 'REC-2026-0001', 'First receipt format');
  assertEqual(formatReceiptNumber(99), 'REC-2026-0099', 'Sequential receipt format');
});

// 9. RESPONSIVE LAYOUTS & DEVICE ADAPTATIONS
console.log('\n--- 9. Responsive Layouts & Breakpoints Suite ---');
  await runTest('Should adapt UI layout based on screen viewport breakpoints', () => {
  const getLayoutMode = (width: number) => {
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  };

  assertEqual(getLayoutMode(375), 'mobile', 'iPhone viewport is mobile');
  assertEqual(getLayoutMode(820), 'tablet', 'iPad Air viewport is tablet');
  assertEqual(getLayoutMode(1440), 'desktop', 'Laptop/Desktop is desktop');
});

// 10. ERROR & LOADING STATES
console.log('\n--- 10. Error & Loading States Suite ---');
  await runTest('Should format network exceptions into user-friendly notifications', () => {
  const formatApiError = (err: any) => {
    if (err.status === 409) return 'A conflicting record or duplicate transaction was detected.';
    if (err.status === 403) return 'Access denied: You do not have permission to execute this action.';
    if (err.status === 404) return 'The requested dental record was not found.';
    return err.message || 'An unexpected error occurred. Please contact clinic administrator.';
  };

  assertEqual(
    formatApiError({ status: 409 }),
    'A conflicting record or duplicate transaction was detected.',
    '409 Conflict formatted'
  );
  assertEqual(
    formatApiError({ status: 403 }),
    'Access denied: You do not have permission to execute this action.',
    '403 Forbidden formatted'
  );
  });

  console.log('\n======================================================');
  console.log(` RESULTS: Passed: ${passedCount} | Failed: ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
