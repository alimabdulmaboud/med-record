# Task 1.1 Report: Billing Schema & Payment Transactions RLS

## Executive Summary
- **Status**: DONE
- **Commit**: `d211061` (`feat(billing): add billing schema, RLS policies, and payment calculation engine`)
- **Scope**: Implemented Phase 1 Task 1.1: Billing schema, PostgreSQL Row Level Security (RLS) with tenant isolation, TypeScript types, pure calculation & split validation engine, and unit test suite.

---

## 1. Database Schema & RLS Policies
**Migration file**: `supabase/migrations/20261102140000_billing_payments.sql`

### Tables Created
1. **`public.clinic_payment_gateways`**:
   - Manages gateway credentials and configuration per clinic.
   - Supported providers: `paymob`, `fawry`, `valu`, `instapay`, `stripe`, `tap`, `geidea`.
   - Soft-delete support (`archived_at`, `archived_by`).
   - Unique partial index on `(clinic_id, provider) WHERE archived_at IS NULL`.
2. **`public.invoices`**:
   - Stores invoices per clinic with patient and optional visit references.
   - Columns: `subtotal`, `discount`, `tax`, `total`, `paid_amount`, `status`, `currency` (`EGP` default), `notes`.
   - Status checks: `unpaid`, `partially_paid`, `paid`, `refunded`, `void`.
   - Check constraints: non-negative values for subtotal, discount, tax, total, paid_amount.
   - Unique partial index on `(clinic_id, invoice_number) WHERE archived_at IS NULL`.
3. **`public.invoice_items`**:
   - Breakdown of line items associated with an invoice.
   - Item types: `consultation`, `procedure`, `medication`, `lab`, `service`.
   - Foreign key cascade on `invoice_id` and `clinic_id`.
   - Check constraints: `quantity > 0`, `unit_price >= 0`, `total_price >= 0`.
4. **`public.payment_transactions`**:
   - Records each payment transaction linked to an invoice.
   - Methods: `cash`, `card`, `paymob`, `fawry`, `valu`, `instapay`, `vodafone_cash`, `other`.
   - Statuses: `pending`, `completed`, `failed`, `refunded`.
   - Audit tracking: `recorded_by` referencing `auth.users(id)`.

### Row Level Security (RLS) & Tenant Isolation
- Default Deny enabled on all 4 tables (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
- **`clinic_payment_gateways`**:
  - Accessible ONLY by `clinic_owner` (for their own clinic via `current_clinic_id()`) and `platform_admin`.
  - Receptionists and doctors are strictly denied access.
- **`invoices` & `invoice_items`**:
  - SELECT: `clinic_owner`, `receptionist`, and `doctor` within their clinic (`clinic_id = current_clinic_id()`).
  - INSERT / UPDATE: Restricted to `clinic_owner` and `receptionist`.
  - DELETE: Allowed on draft `invoice_items` for `clinic_owner` and `receptionist`.
- **`payment_transactions`**:
  - SELECT: `clinic_owner`, `receptionist`, and `doctor` within their clinic.
  - INSERT / UPDATE: Restricted to `clinic_owner` and `receptionist`.

---

## 2. Types & Calculation Engine

### TypeScript Types (`src/lib/billing/types.ts`)
- Defined strict union types: `PaymentGatewayProvider`, `InvoiceStatus`, `InvoiceItemType`, `PaymentMethod`, `PaymentTransactionStatus`.
- Defined entity models: `ClinicPaymentGateway`, `Invoice`, `InvoiceItem`, `PaymentTransaction`.
- Defined functional interfaces: `InvoiceItemInput`, `CalculatedInvoiceItem`, `InvoiceCalculationResult`, `PaymentSplitValidation`.

### Pure Calculation Service (`src/lib/billing/payment-service.ts`)
- `calculateInvoiceTotal(items, discount, taxRate)`:
  - Validates item inputs (non-empty description, quantity > 0, unit_price >= 0).
  - Validates discount: rejects negative discounts and discounts exceeding subtotal.
  - Validates and normalizes tax rate (handles decimal e.g. 0.14 or percentage e.g. 14).
  - Calculates subtotal, taxable amount, tax, and total with 2-decimal financial rounding.
- `calculatePaymentStatus(total, paidAmount)`:
  - Returns `'unpaid'` (paid <= 0), `'partially_paid'` (0 < paid < total), or `'paid'` (paid >= total or total == 0).
  - Rejects negative total or negative paid amounts.
- `validatePaymentSplit(invoiceTotal, currentPaid, newPaymentAmount)`:
  - Calculates current remaining balance (`invoiceTotal - currentPaid`).
  - Guards against zero or negative payment amounts.
  - Guards against overpayment (`newPaymentAmount > remaining`).
  - Returns `{ isValid: true, remaining: newRemaining }` or `{ isValid: false, remaining: currentRemaining, error }`.
- `roundToTwo(value)`: Financial rounding utility.

---

## 3. Test & Verification Results

### Unit Tests (`tests/billing/payment-service.test.ts`)
- **24 tests passed (100%) in 21ms**:
  - ✓ Consultation (500 EGP) + procedure (300 EGP) - 50 EGP discount = 750 EGP total.
  - ✓ Multi-quantity items with tax rate (14%) calculation.
  - ✓ Percentage tax rate input normalization.
  - ✓ Defaulting omitted item types to `consultation`.
  - ✓ Empty items handling.
  - ✓ Negative discount rejection.
  - ✓ Discount exceeding subtotal rejection.
  - ✓ Invalid unit price and quantity rejection.
  - ✓ Empty description and negative tax rate rejection.
  - ✓ Payment status transitions: `unpaid` -> `partially_paid` -> `paid`.
  - ✓ Payment split scenario: 800 EGP invoice with 300 EGP cash payment -> `partially_paid`, remaining 500 EGP.
  - ✓ Subsequent payment: 500 EGP via Paymob -> `paid`, remaining 0.
  - ✓ Overpayment guard: attempting to pay 600 EGP on 500 EGP balance rejected (`isValid: false`, remaining 500 EGP).
  - ✓ Zero/negative payment rejection.
  - ✓ Floating-point currency arithmetic precision.

### Full Test Suite & Type Check
- **`npx vitest run`**: 77 test files passed (501 tests total, 0 failures).
- **`npx tsc --noEmit`**: Clean compile with 0 errors.

---

## 4. Commits Created
- `d211061`: `feat(billing): add billing schema, RLS policies, and payment calculation engine`
  - Modified: `vitest.config.ts` (included `tests/` in test pattern)
  - Created: `supabase/migrations/20261102140000_billing_payments.sql`
  - Created: `src/lib/billing/types.ts`
  - Created: `src/lib/billing/payment-service.ts`
  - Created: `src/lib/billing/index.ts`
  - Created: `tests/billing/payment-service.test.ts`

---

## 5. Concerns / Notes
- None. All requirements and constraints met verbatim. Ready for Task 1.2 (Paymob & Fawry webhook integration).
