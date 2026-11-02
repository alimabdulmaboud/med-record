-- ==============================================================================
-- Med SaaS Migration: 20261102140000_billing_payments.sql
-- Description: Phase 1 Billing Schema & Regional Payment Gateways
--              Tables: clinic_payment_gateways, invoices, invoice_items,
--                      payment_transactions
--              Strict Row Level Security (RLS) with Default Deny & Tenant Isolation
-- ==============================================================================

-- 1. Clinic Payment Gateways Table
-- Configured payment providers (Paymob, Fawry, ValU, InstaPay, Stripe, Tap, Geidea)
CREATE TABLE IF NOT EXISTS public.clinic_payment_gateways (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('paymob', 'fawry', 'valu', 'instapay', 'stripe', 'tap', 'geidea')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    api_key_encrypted TEXT,
    merchant_id TEXT,
    hmac_secret TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_clinic_payment_gateways_clinic ON public.clinic_payment_gateways(clinic_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_clinic_payment_gateways_provider ON public.clinic_payment_gateways(clinic_id, provider) WHERE archived_at IS NULL;

-- 2. Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    invoice_number TEXT NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    tax NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
    total NUMERIC(12,2) NOT NULL CHECK (total >= 0),
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partially_paid', 'paid', 'refunded', 'void')),
    currency TEXT NOT NULL DEFAULT 'EGP',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_clinic ON public.invoices(clinic_id);
CREATE INDEX IF NOT EXISTS idx_invoices_patient ON public.invoices(patient_id);
CREATE INDEX IF NOT EXISTS idx_invoices_visit ON public.invoices(visit_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(clinic_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_clinic_number ON public.invoices(clinic_id, invoice_number) WHERE archived_at IS NULL;

-- 3. Invoice Items Table
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL DEFAULT 'consultation' CHECK (item_type IN ('consultation', 'procedure', 'medication', 'lab', 'service')),
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON public.invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_clinic ON public.invoice_items(clinic_id);

-- 4. Payment Transactions Table
CREATE TABLE IF NOT EXISTS public.payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    method TEXT NOT NULL CHECK (method IN ('cash', 'card', 'paymob', 'fawry', 'valu', 'instapay', 'vodafone_cash', 'other')),
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    gateway_reference TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    recorded_by UUID NOT NULL REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_invoice ON public.payment_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_clinic ON public.payment_transactions(clinic_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_patient ON public.payment_transactions(patient_id);

-- ==============================================================================
-- 5. Enable Row Level Security (RLS) on all tables (Default Deny)
-- ==============================================================================

ALTER TABLE public.clinic_payment_gateways ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 6. Row Level Security Policies
-- ==============================================================================

-- ---- CLINIC_PAYMENT_GATEWAYS POLICIES ----
-- Accessible ONLY by clinic_owner and platform_admin
CREATE POLICY "clinic_payment_gateways_select" ON public.clinic_payment_gateways
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

CREATE POLICY "clinic_payment_gateways_insert" ON public.clinic_payment_gateways
FOR INSERT TO authenticated
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

CREATE POLICY "clinic_payment_gateways_update" ON public.clinic_payment_gateways
FOR UPDATE TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
)
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- ---- INVOICES POLICIES ----
-- clinic_owner, receptionist, doctor can view invoices for their clinic
CREATE POLICY "invoices_select" ON public.invoices
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist') OR public.has_role('doctor'))
);

-- clinic_owner and receptionist can insert invoices
CREATE POLICY "invoices_insert" ON public.invoices
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- clinic_owner and receptionist can update invoices
CREATE POLICY "invoices_update" ON public.invoices
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- ---- INVOICE_ITEMS POLICIES ----
-- clinic_owner, receptionist, doctor can view invoice items for their clinic
CREATE POLICY "invoice_items_select" ON public.invoice_items
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist') OR public.has_role('doctor'))
);

-- clinic_owner and receptionist can insert invoice items
CREATE POLICY "invoice_items_insert" ON public.invoice_items
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- clinic_owner and receptionist can update invoice items
CREATE POLICY "invoice_items_update" ON public.invoice_items
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- clinic_owner and receptionist can delete invoice items
CREATE POLICY "invoice_items_delete" ON public.invoice_items
FOR DELETE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- ---- PAYMENT_TRANSACTIONS POLICIES ----
-- clinic_owner, receptionist, doctor can view payment transactions for their clinic
CREATE POLICY "payment_transactions_select" ON public.payment_transactions
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist') OR public.has_role('doctor'))
);

-- clinic_owner and receptionist can insert payment transactions
CREATE POLICY "payment_transactions_insert" ON public.payment_transactions
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);

-- clinic_owner and receptionist can update payment transactions
CREATE POLICY "payment_transactions_update" ON public.payment_transactions
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('receptionist'))
);
