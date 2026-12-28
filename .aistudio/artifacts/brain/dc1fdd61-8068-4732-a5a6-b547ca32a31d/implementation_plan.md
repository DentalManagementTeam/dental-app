# DentFlow — Advanced Dental Clinic Management System (DCMS)
## Architecture Blueprint & Implementation Specification

DentFlow is an enterprise-grade, multi-branch Dental Clinic Management System engineered for modern solo clinics and multi-location dental organizations. It provides a seamless, clinical-grade workflow spanning patient registration, appointment scheduling, interactive odontogram charting, periodontal scoring, clinical encounters, treatment planning, digital prescriptions, lab orders, inventory management, sterilization tracking, and billing.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The foundational architectural choices have been established based on your selections:
> 
> - **Runtime & Data Architecture**: Full-stack TypeScript & Express REST API with unified transactional persistence, running in the live AI Studio sandbox on port 3000, adhering to the enterprise-grade REST API and DTO architecture.
> - **Primary Tooth Numbering**: FDI World Dental Federation notation (`11–48` permanent, `51–85` primary) as the primary standard, with instant one-click switching to Universal Numbering (`1–32`, `A–T`) and Palmer notation.
> - **Operational Model**: Multi-branch clinic network enabled by default (Central Dental Hospital + Suburban Satellite Clinics), supporting chair/operatory allocation, branch filtering, and role-based cross-branch access controls.

---

## 1. Overview & Core Concept

### What It Does
DentFlow unifies the entire lifecycle of dental patient care and practice management:
1. **Front-Desk & Reception**: Instant patient intake, duplicate detection, chair-side appointment scheduling, waiting room triage, and automated recall workflows.
2. **Chairside Clinical Workspace**: High-fidelity interactive adult and pediatric odontogram with surface-level findings (Mesial, Distal, Occlusal, Buccal, Lingual, Incisal), periodontal pocket depth tracking, clinical examination notes, and diagnosis mapping.
3. **Treatment Planning & Execution**: Phased treatment plans with patient acceptance workflows, procedure progress tracking, tooth-linked clinical encounters, and digital signing.
4. **Pharmacy & Diagnostics**: Medication catalog with allergy alerts, printable prescriptions, digital dental X-ray/radiograph vault, and dental lab order tracking.
5. **Practice Operations & Finance**: Procedure catalog with standardized dental billing codes, tiered insurance estimations, partial payments, receipts, supplier purchase orders, and infection-control sterilization cycle logs.

### Target Audience & Personas
- **Treating Dentists & Oral Specialists**: Rapid charting, structured clinical encounters, diagnosis records, treatment proposals, and treatment histories.
- **Dental Assistants & Nurses**: Operatory prep, sterilization cycle logs, instrument tracking, and vitals recording.
- **Receptionists & Front Office**: Scheduling, patient registration, insurance verification, check-in queue management, and recall reminders.
- **Practice Owners & Branch Managers**: Revenue analytics, chair utilization, staff productivity, and supply inventory levels.
- **Cashiers & Billing Officers**: Invoice generation, copay calculations, and multi-channel payment reconciliation.

---

## 2. User Experience & Visual Design

### Visual Identity & Theme
- **Color Palette**: Deep Clinical Navy (`#0F2942`), Crisp Teal Accent (`#0D9488`), Soft Cyan (`#E0F2FE`), Neutral Background (`#F8FAFC`), and Pure White (`#FFFFFF`) cards.
- **Semantic Status Signals**:
  - Scheduled / Confirmed: Soft Blue (`#0284C7`)
  - Checked-In / In Waiting: Amber (`#D97706`)
  - In Chair / In Progress: Emerald (`#059669`)
  - Completed: Teal (`#0D9488`)
  - Cancelled / No-Show: Rose (`#E11D48`)
- **Typography**: Clean display sans (`Plus Jakarta Sans` / `Outfit`) for structured headers and navigation, paired with `Public Sans` for dense clinical tables. Monospace tabular numerals (`tabular-nums`) for teeth numbers, prices, timestamps, and inventory quantities.
- **Design Constitution Compliance**:
  - No decorative pulsing dots, candy pills, or pseudo-code comment headers.
  - Interactive tabs and filter segments feature functional click handlers.
  - Odontogram displays clear visual states for healthy, caries, composite restoration, root canal, porcelain crown, implant, extraction, and fracture.

---

## 3. Key Product Decisions & Trade-Offs

1. **Normalized Clinical Odontogram Model**:
   - *Decision*: A tooth is never modeled as having a single flat status string. Each tooth entity maintains separate layers: Surface Conditions (Mesial, Distal, Occlusal, Buccal, Lingual), Historical Restorations, Active Diagnoses, and Proposed Treatment Plan Procedures.
   - *Rationale*: Real dental practice requires recording that tooth #16 has an existing occlusal amalgam restoration, a new mesial caries lesion, and a planned ceramic crown.
2. **Deterministic Transactional Financial Processing**:
   - *Decision*: All monetary amounts use integer or decimal fixed-point arithmetic (`Math.round(cents)`) with explicit payment allocations, invoice snapshotting, and immutable audit logs.
   - *Rationale*: Clinical software must prevent rounding drifts and maintain legal compliance for patient billing and insurance reimbursement.
3. **Multi-Branch Context Switching**:
   - *Decision*: Central header contains a branch context switcher with role validation. System administrators can view consolidated multi-branch analytics, while branch staff view localized appointments and chair allocations.

---

## 4. System Architecture & Technical Specifications

### 4.1 System Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            DentFlow Frontend (React SPA)                     │
│  ┌─────────────────┬──────────────────┬─────────────────┬─────────────────┐  │
│  │   Navigation    │   Interactive    │    Clinical     │   Billing &     │  │
│  │  & Branch Bar   │   Odontogram     │   Workspaces    │   Inventory     │  │
│  └────────┬────────┴────────┬─────────┴────────┬────────┴────────┬────────┘  │
│           │                 │                  │                 │           │
│  ┌────────▼─────────────────▼──────────────────▼─────────────────▼────────┐  │
│  │                     TanStack Query & State Store                       │  │
│  │             (Cache, optimistic updates, active encounter)              │  │
│  └────────────────────────────────────┬───────────────────────────────────┘  │
└───────────────────────────────────────┼──────────────────────────────────────┘
                                        │ HTTPS / JSON REST API
┌───────────────────────────────────────▼──────────────────────────────────────┐
│                    DentFlow Express API Gateway (Node.js)                    │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │      JWT Authentication, RBAC Guard & Tenant/Branch Context Interceptor│  │
│  └────────────────────────────────────┬───────────────────────────────────┘  │
│                                       │                                      │
│  ┌──────────────────┬─────────────────┼──────────────────┬────────────────┐  │
│  │ Patients &       │ Odontogram &    │ Treatment Plans  │ Billing &      │  │
│  │ Appointments     │ Clinical Notes  │ & Prescriptions  │ Lab Management │  │
│  │ Controller       │ Controller      │ Controller       │ Controller     │  │
│  └────────┬─────────┴────────┬────────┴────────┬─────────┴────────┬───────┘  │
│           │                  │                 │                  │          │
│  ┌────────▼──────────────────▼─────────────────▼──────────────────▼────────┐  │
│  │                    Dental Domain & Business Services                   │  │
│  │    - Odontogram Validator      - Conflict Detector    - Pricing Engine │  │
│  │    - Drug Allergy Interceptor  - Recall Generator     - Stock Auditor  │  │
│  └────────────────────────────────────┬───────────────────────────────────┘  │
│                                       │                                      │
│  ┌────────────────────────────────────▼───────────────────────────────────┐  │
│  │                       Data Persistence Layer                           │  │
│  │         (Normalized Relational Entities & Audit Trail Journal)         │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

### 4.2 Module Breakdown & Dependency Map

| Module | Core Responsibilities | Dependencies |
| :--- | :--- | :--- |
| **M1: Auth & RBAC** | Identity, password hash, JWT session tokens, 17 granular roles & permissions | None |
| **M2: Organization & Branches** | Clinic profile, branches, operatories, dental chairs, operating hours | M1 |
| **M3: Patient Registry** | Demographics, medical alerts, emergency contacts, duplicate check | M1, M2 |
| **M4: Appointment Scheduling**| Chair schedule, dentist availability, conflict prevention, status workflow | M1, M2, M3 |
| **M5: Odontogram & Charting** | FDI / Universal teeth arches, surface findings, periodontal pocket depths | M1, M3, M4 |
| **M6: Clinical Encounters** | Chief complaint, intraoral exam, diagnoses, clinical notes, signing | M1, M3, M4, M5 |
| **M7: Treatment Planning** | Proposed procedures, costing, phased stages, patient consent signature | M1, M3, M5, M6 |
| **M8: E-Prescriptions** | Drug catalog, dosage, allergy alerts, printing, dispensing status | M1, M3, M6 |
| **M9: Billing & Invoicing** | Billable procedure lines, copay, insurance claims, receipts, credit notes | M1, M3, M6, M7 |
| **M10: Inventory & Supplies** | Dental consumables, lot tracking, expiration dates, procedure consumption | M1, M2, M6 |
| **M11: Sterilization Tracking**| Autoclave cycles, biological indicators, tray/cassette clearance | M1, M2 |
| **M12: Dental Lab Cases** | Crown/bridge/denture work orders, shades, due dates, lab status tracking | M1, M3, M6, M7 |
| **M13: Recalls & Follow-ups** | Automated 6-month cleaning recalls, post-op checkups, recall notifications | M1, M3, M4 |
| **M14: Analytics & Reports** | Financial summaries, chair utilization, dentist production, revenue graphs | M1, M2, M4, M9 |

---

### 4.3 Database Entity-Relationship Model

```
 ┌────────────────┐       ┌───────────────┐       ┌─────────────────┐
 │ Organization   │◄─────┤ Branch        │◄─────┤ DentalChair     │
 └────────────────┘       └───────┬───────┘       └────────┬────────┘
                                  │                        │
                                  ▼                        ▼
 ┌────────────────┐       ┌───────────────┐       ┌─────────────────┐
 │ User / Staff   │◄──────┤ Appointment   ├──────►│ Patient         │
 └───────┬────────┘       └───────┬───────┘       └────────┬────────┘
         │                        │                        │
         ▼                        ▼                        ▼
 ┌───────────────┐        ┌───────────────┐       ┌─────────────────┐
 │ ClinicalRole  │        │ Encounter     ├──────►│ MedicalHistory  │
 └───────────────┘        └───────┬───────┘       └─────────────────┘
                                  │
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
 ┌───────────────┐        ┌───────────────┐       ┌─────────────────┐
 │ ToothChart    │        │ TreatmentPlan │       │ Prescription    │
 ├───────────────┤        ├───────────────┤       ├─────────────────┤
 │ ToothRecord   │        │ PlanItem      │       │ PrescriptionItem│
 │ SurfaceFinding│        │ ConsentRecord │       └─────────────────┘
 └───────────────┘        └───────┬───────┘
                                  │
                                  ▼
                          ┌───────────────┐       ┌─────────────────┐
                          │ Invoice       ├──────►│ Payment         │
                          ├───────────────┤       ├─────────────────┤
                          │ InvoiceLine   │       │ PaymentReceipt  │
                          └───────────────┘       └─────────────────┘
```

---

### 4.4 Role-Permission Matrix

| Functional Capability | Super Admin | Clinic Owner | Dentist | Receptionist | Cashier | Dental Nurse | Lab Tech |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **System Settings & Branches** | Read/Write | Read/Write | View Only | No Access | No Access | No Access | No Access |
| **Patient Registration** | Full | Full | View/Edit | Full | View Only | View Only | No Access |
| **Appointment Scheduling** | Full | Full | View/Edit | Full | View Only | View Only | No Access |
| **Odontogram & Charting** | View | Full | Full | No Access | No Access | View Only | No Access |
| **Clinical Notes & Signing** | View | Full | Full (Sign) | No Access | No Access | View Only | No Access |
| **Treatment Planning** | View | Full | Full | View Only | View Only | No Access | View Only |
| **Prescription Issuance** | View | Full | Full (Sign) | No Access | No Access | View Only | No Access |
| **Invoicing & Payments** | Full | Full | View Only | View Only | Full | No Access | No Access |
| **Inventory & Sterilization** | Full | Full | View Only | View Only | No Access | Full | No Access |
| **Dental Lab Work Orders** | Full | Full | Full | View Only | No Access | View/Edit | Full |
| **Financial & BI Reports** | Full | Full | Personal | No Access | Daily Cash | No Access | No Access |

---

### 4.5 Core API Endpoint Specification

- **Auth & Session**:
  - `POST /api/v1/auth/login` — Authenticate user and issue JWT token with role claims.
  - `GET /api/v1/auth/me` — Return current user profile, active branch, and granted permissions.
- **Patients & Medical Alerts**:
  - `GET /api/v1/patients?search={q}&branchId={id}` — Search with pagination and filtering.
  - `POST /api/v1/patients` — Register new patient with duplicate verification.
  - `GET /api/v1/patients/{id}/profile` — Full patient dossier (demographics, alerts, history).
  - `PUT /api/v1/patients/{id}/medical-history` — Update medical conditions, allergies, and medications.
- **Appointments & Chair Scheduling**:
  - `GET /api/v1/appointments?date={d}&branchId={id}&dentistId={id}` — Multi-view appointment schedule.
  - `POST /api/v1/appointments` — Book new appointment with server-side collision validation.
  - `PATCH /api/v1/appointments/{id}/status` — Status transition (`Checked-In`, `In Chair`, `Completed`, `Cancelled`).
- **Odontogram & Dental Charting**:
  - `GET /api/v1/patients/{id}/chart` — Current tooth-by-tooth status and surface findings.
  - `POST /api/v1/patients/{id}/chart/findings` — Record tooth condition (e.g. Caries on #16 Occlusal/Distal).
  - `PUT /api/v1/patients/{id}/chart/periodontal` — Update periodontal pocket depths and bleeding on probing.
- **Clinical Encounters & Treatment Plans**:
  - `POST /api/v1/encounters` — Start clinical encounter linked to appointment.
  - `POST /api/v1/encounters/{id}/sign` — Finalize and digitally sign clinical note.
  - `GET /api/v1/patients/{id}/treatment-plans` — Retrieve treatment plans and phased stages.
  - `POST /api/v1/treatment-plans` — Create treatment plan with procedures, tooth numbers, and estimates.
  - `POST /api/v1/treatment-plans/{id}/approve` — Record patient consent and approval.
- **Prescriptions & Lab Orders**:
  - `POST /api/v1/prescriptions` — Issue prescription with dosage, route, and auto-allergy check.
  - `GET /api/v1/lab-cases` — List active dental lab orders with dispatch dates and fabrication status.
- **Billing, Invoices & Payments**:
  - `POST /api/v1/invoices` — Generate invoice from completed treatments.
  - `POST /api/v1/payments` — Process payment (Cash, Card, Transfer, Insurance) and issue receipt.
- **Inventory & Sterilization**:
  - `GET /api/v1/inventory/items` — Real-time stock counts, low-stock warnings, and expiring batches.
  - `POST /api/v1/sterilization/cycles` — Record autoclave run parameters, test indicators, and load release.

---

### 4.6 Development Roadmap (Phased Execution)

1. **Phase 1: Foundation & Architectural Core**
   - Express backend server setup with TypeScript, seed data, and structured REST routes.
   - Design system tokens: Tailwind navy/teal clinical palette, typography, and responsive app shell.
   - Authentication mock/JWT provider with instantaneous role switching for testing all 17 roles.
2. **Phase 2: Practice Management & Front Desk**
   - Branch & operatory selector.
   - Comprehensive patient registry with search, duplicate alerts, and medical history.
   - Interactive scheduling calendar (Day / Week / Chair view) with drag-and-drop and collision checks.
3. **Phase 3: Clinical Workspace & Interactive Odontogram**
   - High-fidelity interactive adult (32 teeth) and pediatric (20 teeth) odontogram.
   - Multi-surface selector (M, D, O, B, L, I) with condition overlays and clinical notation switcher.
   - Clinical encounter workspace, diagnosis catalog, and digitally signed clinical notes.
4. **Phase 4: Treatment Plans, Prescriptions & Diagnostics**
   - Phased treatment planning engine with cost estimates and patient approval modal.
   - Medication prescribing module with allergy contraindication alerts.
   - Dental radiograph/X-ray viewer and Dental Lab order tracking board.
5. **Phase 5: Financials, Inventory & Sterilization**
   - Complete billing engine, invoice generator, receipt printouts, and insurance claim tracker.
   - Supply inventory management with batch tracking and stock alerts.
   - Infection control autoclave sterilization log.
6. **Phase 6: Practice Analytics & Verification**
   - Executive dashboard with real calculated KPIs (revenue trends, chair utilization, patient retention).
   - End-to-end integration verification and build compilation test.

---

## 5. Security, Privacy & Record Integrity Plan

- **Healthcare Record Immutability**: Signed clinical encounters and finalized invoices cannot be modified in-place; corrections use an auditable amendment workflow.
- **Sensitive Allergy & Medical Flags**: Prominently displayed in red alert banners across every patient screen and verified before approving prescriptions or surgical procedures.
- **Tenant & Branch Isolation**: Every transaction and appointment is strictly scoped to the active clinic and branch context.
