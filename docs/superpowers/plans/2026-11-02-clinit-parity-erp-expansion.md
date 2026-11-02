# Clinit Full Parity & Clinic ERP Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand Med / Bseha (`bseha.cc`) to achieve 100% full ERP, automation, and clinical interoperability parity with Clinit (`clinit.app`) by delivering 8 specialized subsystems: Digital Payments (Paymob/Fawry/ValU), Automated WhatsApp/SMS Ladder, Medical Inventory & Purchasing, HR & Egyptian Payroll, Clinic Finance & Commissions, Public Self-Booking & Contactless QR Kiosk, Clinical AI Co-Pilot, and HL7 v2.5.x / GCC HIE Interoperability.

**Architecture:** Maintain Bseha's foundational non-negotiable principles: strict Postgres Row Level Security (RLS) on all new tables with default-deny, clinic multi-tenancy keyed by `clinic_id`, soft-deletes via `archived_at`/`archived_by`, immutable `audit_log` instrumentation, pure pure-logic calculation engines without DB side-effects, and Arabic-first RTL interfaces.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL 15+ with RLS), Vitest, Playwright.

**Spec:** Comparative analysis with Clinit (`clinit.app`) and `docs/PROJECT.md`.

## Global Constraints

- **Medical privacy first:** `platform_admin` and `receptionist` must NEVER have RLS read policies for clinical content.
- **Tenant isolation:** Every clinic-owned table must carry `clinic_id uuid references clinics(id)` and strictly enforced RLS.
- **Audit:** Any critical status change, payment transaction, stock movement, commission approval, or credential edit must log to `audit_log`.
- **Soft delete:** Strictly `archived_at` and `archived_by`. No `DELETE` statements.
- **Arabic-first:** Default language Arabic with proper RTL typography. Numerical figures in Western digits unless clinic overrides.
- **Test integrity:** All existing 72 test files (438+ unit/integration tests) must remain 100% passing.

## Subsystems & Phases Overview

```
Phase 1: Digital Payments & Regional Gateways (Paymob, Fawry, ValU, InstaPay, Split Billing)
Phase 2: Automated Patient Messaging & WhatsApp Ladder (Twilio / Webhook Automation)
Phase 3: Medical Inventory, Barcode, Expiration & WAC Valuation
Phase 4: Clinic HR, Shifts, Attendance & Egyptian Social Insurance Payroll
Phase 5: Financial Vouchers, Petty Cash, Doctor Commissions & P&L
Phase 6: Public Online Self-Booking & Contactless QR Kiosk Intake
Phase 7: Clinical AI Co-Pilot (Drug Interaction Checker, Chart Summaries, Referral Letters)
Phase 8: HL7 v2.5.x Interoperability Hub & GCC HIEs (NABIDH, Malaffi, NPHIES)
```

---

## Phase 1: Digital Payments & Regional Gateways (Paymob, Fawry, ValU, InstaPay)

### Task 1.1: Billing Schema & Payment Transactions RLS
**Files:**
- Create: `supabase/migrations/20261102140000_billing_payments.sql`
- Create: `src/lib/billing/types.ts`
- Create: `src/lib/billing/payment-service.ts`
- Test: `tests/billing/payment-service.test.ts`

**Interfaces:**
- Tables: `clinic_payment_gateways` (credentials per clinic encrypted), `invoices`, `invoice_items`, `payment_transactions`.
- Produces:
  - `createInvoice(clinicId, patientId, visitId, items, discount)`
  - `recordPayment(invoiceId, method, amount, reference, gatewayTxId)`
  - `generatePaymobCheckoutLink(invoiceId, clinicConfig)`

- [ ] **Step 1: Write migration `20261102140000_billing_payments.sql` with default-deny RLS**
- [ ] **Step 2: Write failing unit tests for invoice calculation and split payment handling**
- [ ] **Step 3: Implement pure invoice & payment service**
- [ ] **Step 4: Verify test suite passes and clean TypeScript check**

### Task 1.2: Paymob & Fawry Webhook Handler & Portal Checkout
**Files:**
- Create: `src/app/api/webhooks/paymob/route.ts`
- Create: `src/components/billing/PaymentModal.tsx`
- Modify: `src/app/(clinic)/doctor/page.tsx` & `src/app/(clinic)/reception/page.tsx`
- Test: `tests/billing/webhooks.test.ts`

- [ ] **Step 1: Implement cryptographic HMAC-SHA512 webhook signature verification for Paymob**
- [ ] **Step 2: Build PaymentModal component with cash, card, Fawry reference, and ValU installment options**
- [ ] **Step 3: Hook into reception checkout flow**
- [ ] **Step 4: Run billing test suite**

---

## Phase 2: Automated WhatsApp & SMS Messaging Ladder

### Task 2.1: Notification Channel Abstraction & Twilio/WhatsApp Engine
**Files:**
- Create: `supabase/migrations/20261102141000_notification_automation.sql`
- Create: `src/lib/reminders/whatsapp-channel.ts`
- Modify: `src/lib/reminders/channel.ts`
- Test: `tests/reminders/whatsapp-channel.test.ts`

**Interfaces:**
- Produces:
  - `WhatsAppNotificationChannel implements NotificationChannel`
  - `calculateReminderSchedule(appointmentTime, clinicSettings): ReminderJob[]`
  - Reminder Ladder: 48 hours prior, 24 hours prior, 2 hours prior.

- [ ] **Step 1: Write migration for automated reminder queues with retry count and delivery status**
- [ ] **Step 2: Implement WhatsApp template interpolator with patient name, doctor, clinic address, and cancellation link**
- [ ] **Step 3: Write tests for schedule generation and template substitution**
- [ ] **Step 4: Run tests and verify**

---

## Phase 3: Medical Inventory, Barcode, Expiration & WAC Valuation

### Task 3.1: Inventory Schema, Batches & Weighted Average Cost Engine
**Files:**
- Create: `supabase/migrations/20261102142000_inventory_management.sql`
- Create: `src/modules/inventory/types.ts`
- Create: `src/modules/inventory/service.ts`
- Test: `src/modules/inventory/inventory.test.ts`

**Interfaces:**
- Tables: `inventory_items`, `inventory_batches` (lot number, expiry date, barcode), `purchase_orders`, `goods_received_notes`, `inventory_transactions`.
- Produces:
  - `calculateWAC(currentQty, currentWAC, newQty, purchaseUnitCost): number`
  - `checkExpirationAlerts(clinicId, warningThresholdDays): ExpiringBatch[]`
  - `deductStockOnPrescription(prescriptionItems): StockDeductionResult`

- [ ] **Step 1: Write migration with RLS (owner and stock manager access; doctors see stock availability)**
- [ ] **Step 2: Write tests for WAC re-calculation upon receiving shipments**
- [ ] **Step 3: Implement inventory service with FEFO (First-Expired, First-Out) picking logic**
- [ ] **Step 4: Verify test suite passes**

### Task 3.2: Barcode Scanner & Inventory UI
**Files:**
- Create: `src/app/(clinic)/inventory/page.tsx`
- Create: `src/components/inventory/BarcodeScannerModal.tsx`
- Create: `src/components/inventory/StockTransferDialog.tsx`

- [ ] **Step 1: Build inventory management dashboard with low-stock and near-expiry pills**
- [ ] **Step 2: Integrate HTML5 camera barcode scanner and manual barcode input**
- [ ] **Step 3: Connect to clinic navigation**

---

## Phase 4: Clinic HR, Shifts & Egyptian Payroll

### Task 4.1: HR Schema, Shifts & Payroll Engine
**Files:**
- Create: `supabase/migrations/20261102143000_hr_payroll.sql`
- Create: `src/modules/hr/types.ts`
- Create: `src/modules/hr/payroll-service.ts`
- Test: `src/modules/hr/payroll.test.ts`

**Interfaces:**
- Tables: `staff_contracts`, `staff_shifts`, `attendance_logs`, `payroll_runs`, `license_records`.
- Produces:
  - `calculateEgyptianPayroll(grossSalary, insuranceDeduction, taxBrackets, penalties, bonuses): PayrollBreakdown`
  - `checkLicenseValidity(staffId): { isExpired: boolean; daysRemaining: number }`

- [ ] **Step 1: Write migration with strict RLS (clinic owner only; staff can only view own payslip)**
- [ ] **Step 2: Implement Egyptian Social Insurance (Law 148/2019) max insurable wage cap and employee/employer contributions**
- [ ] **Step 3: Write comprehensive Vitest tests for Egyptian tax brackets and shift penalties**
- [ ] **Step 4: Implement license expiry guard preventing scheduling expired doctors**

---

## Phase 5: Financial Vouchers, Petty Cash, Doctor Commissions & P&L

### Task 5.1: Accounting Ledger & Commission Engine
**Files:**
- Create: `supabase/migrations/20261102144000_finance_ledger.sql`
- Create: `src/modules/finance/types.ts`
- Create: `src/modules/finance/service.ts`
- Test: `src/modules/finance/finance.test.ts`

**Interfaces:**
- Tables: `chart_of_accounts`, `financial_vouchers` (receipt, payment, journal), `doctor_commission_rules`, `commission_settlements`.
- Produces:
  - `calculateDoctorCommission(visit, rule): number`
  - `generateIncomeStatement(clinicId, startDate, endDate): IncomeStatementReport`

- [ ] **Step 1: Write migration for double-entry financial vouchers and petty cash accounts**
- [ ] **Step 2: Write tests for tiered doctor commission calculation (percentage vs flat rate per procedure)**
- [ ] **Step 3: Build financial reporting dashboard in `/owner/finance`**

---

## Phase 6: Public Online Self-Booking & Contactless QR Kiosk Intake

### Task 6.1: Public Clinic Booking Portal
**Files:**
- Create: `src/app/(public)/book/[slug]/page.tsx`
- Create: `src/components/booking/PublicAppointmentStepper.tsx`
- Test: `tests/booking/public-booking.test.ts`

- [ ] **Step 1: Public route fetching clinic schedule and available slots without auth**
- [ ] **Step 2: OTP verification via SMS/WhatsApp for patient phone confirmation**
- [ ] **Step 3: Atomic appointment creation with queue state `booked`**

### Task 6.2: Contactless QR Kiosk Check-In
**Files:**
- Create: `src/app/(public)/kiosk/[slug]/page.tsx`
- Create: `src/components/kiosk/SelfCheckInForm.tsx`

- [ ] **Step 1: Generate dynamic clinic kiosk QR code for entrance display**
- [ ] **Step 2: Mobile web intake for patient arrival: phone lookup or new registration**
- [ ] **Step 3: Transition state to `waiting` with arrival timestamp and print/display ticket number**

---

## Phase 7: Clinical AI Co-Pilot (Drug Interactions, Summaries & Referrals)

### Task 7.1: Clinical AI Engine & Safety Prompts
**Files:**
- Create: `src/lib/ai/clinical-copilot.ts`
- Create: `src/lib/ai/drug-interactions.ts`
- Create: `src/components/doctor/AICopilotDrawer.tsx`
- Test: `tests/ai/clinical-copilot.test.ts`

**Interfaces:**
- Produces:
  - `checkDrugInteractions(newMedications, currentMedications, allergies): InteractionWarning[]`
  - `generateConsultationSummary(soapNotes, vitals, labs): string`
  - `generateReferralLetter(patientId, targetSpecialty, urgency): string`

- [ ] **Step 1: Build local drug-drug interaction rule engine for top 100 critical interactions**
- [ ] **Step 2: Create structured prompt wrappers with strict clinical safety guardrails**
- [ ] **Step 3: Integrate floating AI Co-pilot assistant drawer into doctor consultation workspace (`/doctor`)**
- [ ] **Step 4: Write tests and verify zero hallucination for empty data**

---

## Phase 8: HL7 v2.5.x Interoperability Hub & GCC HIEs (NABIDH, Malaffi, NPHIES)

### Task 8.1: HL7 Message Parser & Serializer
**Files:**
- Create: `src/lib/hl7/types.ts`
- Create: `src/lib/hl7/serializer.ts`
- Create: `src/lib/hl7/parser.ts`
- Test: `tests/hl7/hl7.test.ts`

**Interfaces:**
- Produces:
  - `buildADT_A04(patient, encounter): string` (Registration)
  - `buildADT_A08(patient, encounter): string` (Patient Update)
  - `buildORM_O01(order): string` (Lab/Radiology Order)
  - `parseORU_R01(rawHL7): ParsedLabResult` (Lab Results Inbound)
  - `generateACK(messageControlId, status): string`

- [ ] **Step 1: Write pure TypeScript HL7 v2.5.x pipe-and-hat segment builder and parser**
- [ ] **Step 2: Write tests for segment generation (MSH, PID, PV1, ORC, OBR, OBX)**
- [ ] **Step 3: Implement MLLP and HTTP dispatch worker with dead-letter queue**

### Task 8.2: GCC HIE Adapters (NABIDH, Malaffi, NPHIES)
**Files:**
- Create: `src/lib/hl7/adapters/nabidh.ts`
- Create: `src/lib/hl7/adapters/malaffi.ts`
- Create: `src/lib/hl7/adapters/nphies.ts`
- Test: `tests/hl7/hie-adapters.test.ts`

- [ ] **Step 1: Implement Dubai NABIDH schema validation and Emirates ID mappings**
- [ ] **Step 2: Implement Abu Dhabi Malaffi mandatory metadata profiles**
- [ ] **Step 3: Implement Saudi NPHIES insurance eligibility and pre-authorization payload builder**
- [ ] **Step 4: Verify all HL7 and adapter unit tests pass**
