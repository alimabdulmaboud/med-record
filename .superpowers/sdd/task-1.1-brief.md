# Task 1.1 Brief: Billing Schema & Payment Transactions RLS

## Context
Med / Bseha (`bseha.cc`) is a multi-clinic SaaS with strict Postgres RLS and tenant isolation. This task builds Phase 1 Task 1.1: Digital Payments & Regional Gateways schema and pure calculation & payment recording service.

## Requirements
1. **Migration `supabase/migrations/20261102140000_billing_payments.sql`**:
   - `clinic_payment_gateways`:
     - `id uuid primary key default gen_random_uuid()`
     - `clinic_id uuid not null references clinics(id) on delete cascade`
     - `provider text not null check (provider in ('paymob', 'fawry', 'valu', 'instapay', 'stripe', 'tap', 'geidea'))`
     - `is_active boolean not null default true`
     - `api_key_encrypted text`
     - `merchant_id text`
     - `hmac_secret text`
     - `created_at timestamptz not null default now()`
     - `updated_at timestamptz not null default now()`
     - `archived_at timestamptz`
     - `archived_by uuid`
   - `invoices`:
     - `id uuid primary key default gen_random_uuid()`
     - `clinic_id uuid not null references clinics(id) on delete cascade`
     - `patient_id uuid not null references patients(id) on delete cascade`
     - `visit_id uuid references visits(id) on delete set null`
     - `invoice_number text not null`
     - `subtotal numeric(12,2) not null check (subtotal >= 0)`
     - `discount numeric(12,2) not null default 0 check (discount >= 0)`
     - `tax numeric(12,2) not null default 0 check (tax >= 0)`
     - `total numeric(12,2) not null check (total >= 0)`
     - `paid_amount numeric(12,2) not null default 0 check (paid_amount >= 0)`
     - `status text not null default 'unpaid' check (status in ('unpaid', 'partially_paid', 'paid', 'refunded', 'void'))`
     - `currency text not null default 'EGP'`
     - `notes text`
     - `created_at timestamptz not null default now()`
     - `updated_at timestamptz not null default now()`
     - `archived_at timestamptz`
     - `archived_by uuid`
   - `invoice_items`:
     - `id uuid primary key default gen_random_uuid()`
     - `invoice_id uuid not null references invoices(id) on delete cascade`
     - `clinic_id uuid not null references clinics(id) on delete cascade`
     - `item_type text not null default 'consultation' check (item_type in ('consultation', 'procedure', 'medication', 'lab', 'service'))`
     - `description text not null`
     - `quantity integer not null default 1 check (quantity > 0)`
     - `unit_price numeric(12,2) not null check (unit_price >= 0)`
     - `total_price numeric(12,2) not null check (total_price >= 0)`
     - `created_at timestamptz not null default now()`
   - `payment_transactions`:
     - `id uuid primary key default gen_random_uuid()`
     - `invoice_id uuid not null references invoices(id) on delete cascade`
     - `clinic_id uuid not null references clinics(id) on delete cascade`
     - `patient_id uuid not null references patients(id) on delete cascade`
     - `amount numeric(12,2) not null check (amount > 0)`
     - `method text not null check (method in ('cash', 'card', 'paymob', 'fawry', 'valu', 'instapay', 'vodafone_cash', 'other'))`
     - `status text not null default 'completed' check (status in ('pending', 'completed', 'failed', 'refunded'))`
     - `gateway_reference text`
     - `notes text`
     - `created_at timestamptz not null default now()`
     - `recorded_by uuid not null references auth.users(id)`
   - Enable Row Level Security (RLS) on all tables with default deny.
   - Policies:
     - `clinic_owner`, `receptionist`, `doctor` can view invoices and transactions for their clinic (`clinic_id = current_clinic_id()`).
     - `clinic_owner` and `receptionist` can insert/update invoices and payment transactions.
     - `clinic_payment_gateways` is accessible ONLY by `clinic_owner` and `platform_admin`.

2. **Types & Pure Calculation Service `src/lib/billing/types.ts` & `src/lib/billing/payment-service.ts`**:
   - `calculateInvoiceTotal(items: InvoiceItemInput[], discount: number, taxRate: number): InvoiceCalculationResult`
   - `calculatePaymentStatus(total: number, paidAmount: number): 'unpaid' | 'partially_paid' | 'paid'`
   - `validatePaymentSplit(invoiceTotal: number, currentPaid: number, newPaymentAmount: number): { isValid: boolean; remaining: number; error?: string }`
   - Pure logic functions with zero database side effects.

3. **Unit Tests in `tests/billing/payment-service.test.ts`**:
   - Test invoice totals with consultation (e.g. 500 EGP) + procedure (e.g. 300 EGP) - 50 EGP discount.
   - Test payment split: 800 EGP invoice paid 300 EGP cash -> `partially_paid`, remaining 500 EGP.
   - Test second payment of 500 EGP via Paymob -> `paid`, remaining 0.
   - Test overpayment guard: attempting to pay 600 EGP on 500 EGP remaining returns `isValid: false`.
   - Test negative amounts or invalid discount rejection.

4. **Verification**:
   - Run `npx vitest run tests/billing/payment-service.test.ts` (must PASS 100%).
   - Run full test suite `npx vitest run` to ensure all 76+ test files pass.
   - Run `npx tsc --noEmit` to verify TypeScript clean compile.
