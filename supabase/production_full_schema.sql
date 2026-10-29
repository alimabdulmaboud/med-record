-- ===============================================================
-- Migration: 20261010000000_security_foundation.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000000_security_foundation.sql
-- Description: Core tenancy, RBAC, RLS policies, audit log, and security functions
-- ==============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Clinics Table
CREATE TABLE IF NOT EXISTS public.clinics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
    settings JSONB NOT NULL DEFAULT '{
        "arrive_before_minutes": 15,
        "skip_alert_minutes": 60,
        "urgent_enabled": false,
        "urgent_fee_multiplier": 3,
        "consultation_prices": {
            "new": 300,
            "follow_up": 150,
            "quick_consult": 100
        },
        "enabled_modules": []
    }'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID
);

-- 3. Profiles Table (Extends auth.users, belongs to a clinic; NULL for platform_admin)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE RESTRICT,
    full_name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID
);

-- 4. User Roles Table (Supports multi-role in the same clinic)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE RESTRICT,
    role TEXT NOT NULL CHECK (role IN ('platform_admin', 'clinic_owner', 'doctor', 'receptionist')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ensure a user cannot have duplicate role entries within the same clinic
CREATE UNIQUE INDEX IF NOT EXISTS uq_user_clinic_role ON public.user_roles (user_id, COALESCE(clinic_id, '00000000-0000-0000-0000-000000000000'::uuid), role);

-- 5. Invitations Table (Invitation-only auth, Rule 4)
CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    roles TEXT[] NOT NULL DEFAULT '{}',
    token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc'::text, now()) + interval '7 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Audit Log Table (Append-only, Rule 6)
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID REFERENCES public.clinics(id) ON DELETE RESTRICT,
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    before_state JSONB,
    after_state JSONB,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index for fast lookup on audit queries
CREATE INDEX IF NOT EXISTS idx_audit_log_clinic ON public.audit_log(clinic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor ON public.audit_log(actor_id, created_at DESC);

-- ==============================================================================
-- 7. SQL Helper Functions (SECURITY DEFINER with strict search_path)
-- ==============================================================================

-- Helper: Get current caller's clinic_id from profile
CREATE OR REPLACE FUNCTION public.current_clinic_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT clinic_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Helper: Check if caller is platform_admin
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = auth.uid() 
          AND role = 'platform_admin'
    );
$$;

-- Helper: Check if caller has a specific role for their clinic
CREATE OR REPLACE FUNCTION public.has_role(required_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid()
          AND ur.role = required_role
          AND (ur.clinic_id IS NULL OR ur.clinic_id = (SELECT clinic_id FROM public.profiles WHERE id = auth.uid()))
    );
$$;

-- Trigger Function: Enforce Append-Only on audit_log (No UPDATE or DELETE)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RAISE EXCEPTION 'audit_log is append-only. UPDATE and DELETE operations are strictly forbidden.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.audit_log;
CREATE TRIGGER trg_prevent_audit_log_mutation
BEFORE UPDATE OR DELETE ON public.audit_log
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- ==============================================================================
-- 8. Enable Row Level Security (RLS) on all tables (Default Deny)
-- ==============================================================================

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 9. RLS Policies
-- ==============================================================================

-- ---- CLINICS POLICIES ----
-- SELECT: platform_admin can see all; clinic members see their own clinic
CREATE POLICY "clinics_select_policy" ON public.clinics
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR id = public.current_clinic_id()
);

-- INSERT: platform_admin only
CREATE POLICY "clinics_insert_policy" ON public.clinics
FOR INSERT TO authenticated
WITH CHECK (
    public.is_platform_admin()
);

-- UPDATE: platform_admin OR clinic_owner for their own clinic
CREATE POLICY "clinics_update_policy" ON public.clinics
FOR UPDATE TO authenticated
USING (
    public.is_platform_admin() 
    OR (id = public.current_clinic_id() AND public.has_role('clinic_owner'))
)
WITH CHECK (
    public.is_platform_admin() 
    OR (id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- ---- PROFILES POLICIES ----
-- SELECT: platform_admin can see all; users see profiles in their own clinic
CREATE POLICY "profiles_select_policy" ON public.profiles
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR clinic_id = public.current_clinic_id()
);

-- INSERT: platform_admin OR self (during invite acceptance)
CREATE POLICY "profiles_insert_policy" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (
    public.is_platform_admin() 
    OR id = auth.uid()
);

-- UPDATE: platform_admin, self, or clinic_owner managing staff
CREATE POLICY "profiles_update_policy" ON public.profiles
FOR UPDATE TO authenticated
USING (
    public.is_platform_admin() 
    OR id = auth.uid()
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
)
WITH CHECK (
    public.is_platform_admin() 
    OR id = auth.uid()
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- ---- USER_ROLES POLICIES ----
-- SELECT: platform_admin sees all; clinic members see roles in their own clinic
CREATE POLICY "user_roles_select_policy" ON public.user_roles
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR clinic_id = public.current_clinic_id()
);

-- INSERT: platform_admin OR clinic_owner in their own clinic
CREATE POLICY "user_roles_insert_policy" ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- UPDATE: platform_admin OR clinic_owner in their own clinic
CREATE POLICY "user_roles_update_policy" ON public.user_roles
FOR UPDATE TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
)
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- DELETE: platform_admin OR clinic_owner in their own clinic
CREATE POLICY "user_roles_delete_policy" ON public.user_roles
FOR DELETE TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- ---- INVITATIONS POLICIES ----
-- SELECT: platform_admin OR clinic staff in same clinic
CREATE POLICY "invitations_select_policy" ON public.invitations
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- INSERT: platform_admin OR clinic_owner
CREATE POLICY "invitations_insert_policy" ON public.invitations
FOR INSERT TO authenticated
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- UPDATE: platform_admin OR clinic_owner
CREATE POLICY "invitations_update_policy" ON public.invitations
FOR UPDATE TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
)
WITH CHECK (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- ---- AUDIT_LOG POLICIES ----
-- SELECT: platform_admin sees all; clinic_owner sees their clinic's audit log
CREATE POLICY "audit_log_select_policy" ON public.audit_log
FOR SELECT TO authenticated
USING (
    public.is_platform_admin() 
    OR (clinic_id = public.current_clinic_id() AND public.has_role('clinic_owner'))
);

-- INSERT: Any authenticated user can append audit entries
CREATE POLICY "audit_log_insert_policy" ON public.audit_log
FOR INSERT TO authenticated
WITH CHECK (
    actor_id = auth.uid()
);

-- UPDATE and DELETE: NO POLICIES EXIST -> Default Deny applies.
-- ===============================================================
-- Migration: 20261010000001_patients_and_guardians.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000001_patients_and_guardians.sql
-- Description: Patients, Guardians, Patient-Guardian links, and RLS policies
-- ==============================================================================

-- 1. Patients Table (Demographics; no login accounts)
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    date_of_birth DATE NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_patients_clinic ON public.patients(clinic_id);
CREATE INDEX IF NOT EXISTS idx_patients_name ON public.patients(clinic_id, name);

-- 2. Guardians Table (Phone is NOT unique, shared by siblings)
CREATE TABLE IF NOT EXISTS public.guardians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    relation_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_guardians_clinic_phone ON public.guardians(clinic_id, phone);
CREATE INDEX IF NOT EXISTS idx_guardians_clinic_name ON public.guardians(clinic_id, name);

-- 3. Patient Guardians Join Table (Links patients to one or more guardians)
CREATE TABLE IF NOT EXISTS public.patient_guardians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    guardian_id UUID NOT NULL REFERENCES public.guardians(id) ON DELETE RESTRICT,
    relationship TEXT NOT NULL DEFAULT 'parent',
    is_primary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_patient_guardian UNIQUE (patient_id, guardian_id)
);

CREATE INDEX IF NOT EXISTS idx_pg_patient ON public.patient_guardians(patient_id);
CREATE INDEX IF NOT EXISTS idx_pg_guardian ON public.patient_guardians(guardian_id);

-- ==============================================================================
-- 4. Enable Row Level Security (RLS) on all 3 tables (Default Deny)
-- ==============================================================================

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_guardians ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 5. RLS Policies (Tenant Isolation & Staff Access)
-- ==============================================================================

-- ---- PATIENTS POLICIES ----
-- SELECT: Staff of the clinic can see patients belonging to their clinic
CREATE POLICY "patients_select_policy" ON public.patients
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
);

-- INSERT: Staff of the clinic (owner, doctor, receptionist)
CREATE POLICY "patients_insert_policy" ON public.patients
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

-- UPDATE: Staff of the clinic
CREATE POLICY "patients_update_policy" ON public.patients
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

-- ---- GUARDIANS POLICIES ----
CREATE POLICY "guardians_select_policy" ON public.guardians
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
);

CREATE POLICY "guardians_insert_policy" ON public.guardians
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

CREATE POLICY "guardians_update_policy" ON public.guardians
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

-- ---- PATIENT_GUARDIANS POLICIES ----
CREATE POLICY "patient_guardians_select_policy" ON public.patient_guardians
FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
);

CREATE POLICY "patient_guardians_insert_policy" ON public.patient_guardians
FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

CREATE POLICY "patient_guardians_update_policy" ON public.patient_guardians
FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
);

CREATE POLICY "patient_guardians_delete_policy" ON public.patient_guardians
FOR DELETE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
);
-- ===============================================================
-- Migration: 20261010000002_appointments_and_queue.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000002_appointments_and_queue.sql
-- Description: Appointments, Live Queue Entries, and Append-Only Queue Events
-- ==============================================================================

-- 1. Appointments Table
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    scheduled_time TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'completed', 'cancelled', 'no_show')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_clinic ON public.appointments(clinic_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled ON public.appointments(clinic_id, scheduled_time);

-- 2. Queue Entries Table
CREATE TABLE IF NOT EXISTS public.queue_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    scheduled_time TIMESTAMPTZ,
    arrival_time TIMESTAMPTZ,
    called_time TIMESTAMPTZ,
    consultation_start_time TIMESTAMPTZ,
    completed_time TIMESTAMPTZ,
    left_time TIMESTAMPTZ,
    state TEXT NOT NULL DEFAULT 'waiting' CHECK (
        state IN ('booked', 'waiting', 'in_consultation', 'completed', 'left', 'no_show', 'cancelled')
    ),
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (
        priority IN ('normal', 'urgent', 'critical')
    ),
    order_index NUMERIC NOT NULL DEFAULT 1,
    auto_closed BOOLEAN NOT NULL DEFAULT false,
    snoozed_until TIMESTAMPTZ,
    urgent_multiplier NUMERIC DEFAULT 1,
    urgent_reason TEXT,
    urgent_approver_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_queue_clinic_state ON public.queue_entries(clinic_id, state);
CREATE INDEX IF NOT EXISTS idx_queue_patient ON public.queue_entries(patient_id);
CREATE INDEX IF NOT EXISTS idx_queue_doctor ON public.queue_entries(doctor_id);
CREATE INDEX IF NOT EXISTS idx_queue_order ON public.queue_entries(clinic_id, state, order_index);

-- 3. Queue Events Table (Append-only audit trail for all transitions, reorders, and priority changes)
CREATE TABLE IF NOT EXISTS public.queue_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    queue_entry_id UUID NOT NULL REFERENCES public.queue_entries(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_role TEXT NOT NULL DEFAULT 'receptionist',
    event_type TEXT NOT NULL,
    from_state TEXT,
    to_state TEXT,
    from_order_index NUMERIC,
    to_order_index NUMERIC,
    reason TEXT,
    approver_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_queue_events_clinic ON public.queue_events(clinic_id);
CREATE INDEX IF NOT EXISTS idx_queue_events_entry ON public.queue_events(queue_entry_id);
CREATE INDEX IF NOT EXISTS idx_queue_events_created ON public.queue_events(created_at);

-- Trigger: Enforce append-only on queue_events (no updates, no deletes)
CREATE OR REPLACE FUNCTION public.enforce_queue_events_append_only()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'queue_events is append-only. Modification and deletion are prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_queue_events_append_only ON public.queue_events;
CREATE TRIGGER trg_queue_events_append_only
BEFORE UPDATE OR DELETE ON public.queue_events
FOR EACH ROW EXECUTE FUNCTION public.enforce_queue_events_append_only();

-- ==============================================================================
-- 4. Enable Row Level Security (RLS) on all 3 tables (Default Deny)
-- ==============================================================================

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue_events ENABLE ROW LEVEL SECURITY;

-- Appointments RLS
CREATE POLICY "appointments_staff_select"
ON public.appointments FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
    AND (archived_at IS NULL)
);

CREATE POLICY "appointments_staff_insert"
ON public.appointments FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);

CREATE POLICY "appointments_staff_update"
ON public.appointments FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);

-- Queue Entries RLS
CREATE POLICY "queue_entries_staff_select"
ON public.queue_entries FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
    AND (archived_at IS NULL)
);

CREATE POLICY "queue_entries_staff_insert"
ON public.queue_entries FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);

CREATE POLICY "queue_entries_staff_update"
ON public.queue_entries FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);

-- Queue Events RLS (Append-only insert, read by staff, no update/delete)
CREATE POLICY "queue_events_staff_select"
ON public.queue_events FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);

CREATE POLICY "queue_events_staff_insert"
ON public.queue_events FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND (public.has_role('clinic_owner') OR public.has_role('doctor') OR public.has_role('receptionist'))
);
-- ===============================================================
-- Migration: 20261010000003_clinical_records.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000003_clinical_records.sql
-- Description: Core Clinical Records, Measurements, Allergies, Prescriptions,
--              Labs, Clinical Templates, and Strict Medical Privacy RLS
-- ==============================================================================

-- 1. Visits Table
CREATE TABLE IF NOT EXISTS public.visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    queue_entry_id UUID REFERENCES public.queue_entries(id) ON DELETE SET NULL,
    visit_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    visit_type TEXT NOT NULL DEFAULT 'new' CHECK (visit_type IN ('new', 'follow_up', 'consultation')),
    chief_complaint TEXT NOT NULL,
    diagnosis TEXT,
    price NUMERIC NOT NULL DEFAULT 0,
    is_paid BOOLEAN NOT NULL DEFAULT false,
    follow_up_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_visits_clinic ON public.visits(clinic_id);
CREATE INDEX IF NOT EXISTS idx_visits_patient ON public.visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_visits_doctor ON public.visits(doctor_id);
CREATE INDEX IF NOT EXISTS idx_visits_date ON public.visits(clinic_id, visit_date);

-- 2. Measurements Table (Vital signs & physical metrics)
CREATE TABLE IF NOT EXISTS public.measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    weight_kg NUMERIC,
    height_cm NUMERIC,
    temperature_c NUMERIC,
    pulse_bpm NUMERIC,
    systolic_bp NUMERIC,
    diastolic_bp NUMERIC,
    oxygen_saturation NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_measurements_clinic ON public.measurements(clinic_id);
CREATE INDEX IF NOT EXISTS idx_measurements_patient ON public.measurements(patient_id);
CREATE INDEX IF NOT EXISTS idx_measurements_visit ON public.measurements(visit_id);

-- 3. Allergies Table (Prominently flagged clinical safety)
CREATE TABLE IF NOT EXISTS public.allergies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    allergen TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'moderate' CHECK (severity IN ('mild', 'moderate', 'severe')),
    reaction TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_allergies_clinic ON public.allergies(clinic_id);
CREATE INDEX IF NOT EXISTS idx_allergies_patient ON public.allergies(patient_id);

-- 4. Medical History Table (Chronic conditions, surgical history)
CREATE TABLE IF NOT EXISTS public.medical_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    condition_name TEXT NOT NULL,
    condition_type TEXT NOT NULL DEFAULT 'chronic' CHECK (condition_type IN ('chronic', 'past_illness', 'surgical', 'family')),
    diagnosed_date DATE,
    current_medication TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_med_history_clinic ON public.medical_history(clinic_id);
CREATE INDEX IF NOT EXISTS idx_med_history_patient ON public.medical_history(patient_id);

-- 5. Prescriptions Table
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    visit_id UUID NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_clinic ON public.prescriptions(clinic_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_visit ON public.prescriptions(visit_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON public.prescriptions(patient_id);

-- 6. Prescription Items Table (Verbatim doctor text: no auto-editing)
CREATE TABLE IF NOT EXISTS public.prescription_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    prescription_id UUID NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
    medication_name TEXT NOT NULL,
    dose TEXT NOT NULL,
    frequency TEXT NOT NULL,
    duration TEXT NOT NULL,
    instructions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_presc_items_clinic ON public.prescription_items(clinic_id);
CREATE INDEX IF NOT EXISTS idx_presc_items_presc ON public.prescription_items(prescription_id);

-- 7. Lab Orders Table
CREATE TABLE IF NOT EXISTS public.lab_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    test_name TEXT NOT NULL,
    requested_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_lab_orders_clinic ON public.lab_orders(clinic_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_patient ON public.lab_orders(patient_id);

-- 8. Lab Results Table
CREATE TABLE IF NOT EXISTS public.lab_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    lab_order_id UUID REFERENCES public.lab_orders(id) ON DELETE SET NULL,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    test_name TEXT NOT NULL,
    result_value TEXT NOT NULL,
    unit TEXT,
    reference_range TEXT,
    result_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_lab_results_clinic ON public.lab_results(clinic_id);
CREATE INDEX IF NOT EXISTS idx_lab_results_patient ON public.lab_results(patient_id);

-- 9. Visit Notes Table
CREATE TABLE IF NOT EXISTS public.visit_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    visit_id UUID NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    note_content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_visit_notes_clinic ON public.visit_notes(clinic_id);
CREATE INDEX IF NOT EXISTS idx_visit_notes_visit ON public.visit_notes(visit_id);

-- 10. Clinical Templates Table (Saved visit and prescription templates, common diagnoses)
CREATE TABLE IF NOT EXISTS public.clinical_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    doctor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    template_type TEXT NOT NULL CHECK (template_type IN ('visit', 'prescription', 'diagnosis')),
    name TEXT NOT NULL,
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_templates_clinic ON public.clinical_templates(clinic_id);
CREATE INDEX IF NOT EXISTS idx_templates_doctor ON public.clinical_templates(doctor_id);

-- ==============================================================================
-- 11. Enable Row Level Security (RLS) on all 10 Clinical Tables (Default Deny)
-- ==============================================================================

ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_templates ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 12. Strict Clinical RLS Policies: DOCTOR ONLY within same clinic.
-- Receptionists and Platform Admins have ZERO access policies (Strict Medical Privacy).
-- ==============================================================================

-- 12.1 Visits
CREATE POLICY "visits_doctor_select"
ON public.visits FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "visits_doctor_insert"
ON public.visits FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "visits_doctor_update"
ON public.visits FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.2 Measurements
CREATE POLICY "measurements_doctor_select"
ON public.measurements FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "measurements_doctor_insert"
ON public.measurements FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "measurements_doctor_update"
ON public.measurements FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.3 Allergies
CREATE POLICY "allergies_doctor_select"
ON public.allergies FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "allergies_doctor_insert"
ON public.allergies FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "allergies_doctor_update"
ON public.allergies FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.4 Medical History
CREATE POLICY "medical_history_doctor_select"
ON public.medical_history FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "medical_history_doctor_insert"
ON public.medical_history FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "medical_history_doctor_update"
ON public.medical_history FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.5 Prescriptions
CREATE POLICY "prescriptions_doctor_select"
ON public.prescriptions FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "prescriptions_doctor_insert"
ON public.prescriptions FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "prescriptions_doctor_update"
ON public.prescriptions FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.6 Prescription Items
CREATE POLICY "prescription_items_doctor_select"
ON public.prescription_items FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "prescription_items_doctor_insert"
ON public.prescription_items FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.7 Lab Orders
CREATE POLICY "lab_orders_doctor_select"
ON public.lab_orders FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "lab_orders_doctor_insert"
ON public.lab_orders FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.8 Lab Results
CREATE POLICY "lab_results_doctor_select"
ON public.lab_results FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "lab_results_doctor_insert"
ON public.lab_results FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.9 Visit Notes
CREATE POLICY "visit_notes_doctor_select"
ON public.visit_notes FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "visit_notes_doctor_insert"
ON public.visit_notes FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- 12.10 Clinical Templates
CREATE POLICY "clinical_templates_doctor_select"
ON public.clinical_templates FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "clinical_templates_doctor_insert"
ON public.clinical_templates FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "clinical_templates_doctor_update"
ON public.clinical_templates FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);
-- ===============================================================
-- Migration: 20261010000004_pediatrics_module.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000004_pediatrics_module.sql
-- Description: Pediatrics Module Schema (Birth History, Feeding History, 
--              Vaccine Templates & Records, Milestones, Pediatric Exams)
--              Strict Medical Privacy RLS (Doctor-Only, Tenant Isolated)
-- ==============================================================================

-- 1. Birth History Table
CREATE TABLE IF NOT EXISTS public.birth_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    gestational_age_weeks NUMERIC CHECK (gestational_age_weeks >= 20 AND gestational_age_weeks <= 45),
    delivery_type TEXT CHECK (delivery_type IN ('vaginal', 'c_section', 'assisted')),
    birth_weight_kg NUMERIC CHECK (birth_weight_kg > 0 AND birth_weight_kg < 10),
    birth_length_cm NUMERIC CHECK (birth_length_cm > 0 AND birth_length_cm < 100),
    birth_head_circumference_cm NUMERIC CHECK (birth_head_circumference_cm > 0 AND birth_head_circumference_cm < 60),
    apgar_score_1min INTEGER CHECK (apgar_score_1min >= 0 AND apgar_score_1min <= 10),
    apgar_score_5min INTEGER CHECK (apgar_score_5min >= 0 AND apgar_score_5min <= 10),
    nicu_stay BOOLEAN DEFAULT false,
    nicu_days INTEGER DEFAULT 0,
    complications TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    CONSTRAINT uq_patient_birth_history UNIQUE (clinic_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_birth_history_clinic ON public.birth_history(clinic_id);
CREATE INDEX IF NOT EXISTS idx_birth_history_patient ON public.birth_history(patient_id);

-- 2. Feeding History Table
CREATE TABLE IF NOT EXISTS public.feeding_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    feeding_type TEXT CHECK (feeding_type IN ('exclusive_breastfeeding', 'formula', 'mixed', 'solids_weaned')),
    formula_name TEXT,
    solids_start_age_months NUMERIC CHECK (solids_start_age_months >= 0),
    vitamin_d_supplement BOOLEAN DEFAULT false,
    iron_supplement BOOLEAN DEFAULT false,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    CONSTRAINT uq_patient_feeding_history UNIQUE (clinic_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_feeding_history_clinic ON public.feeding_history(clinic_id);
CREATE INDEX IF NOT EXISTS idx_feeding_history_patient ON public.feeding_history(patient_id);

-- 3. Vaccine Templates Table (Clinic-editable schedule template)
CREATE TABLE IF NOT EXISTS public.vaccine_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    vaccine_name TEXT NOT NULL,
    target_age_months NUMERIC NOT NULL CHECK (target_age_months >= 0),
    dose_number INTEGER NOT NULL DEFAULT 1 CHECK (dose_number >= 1),
    is_mandatory BOOLEAN DEFAULT true,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_vaccine_templates_clinic ON public.vaccine_templates(clinic_id);

-- 4. Vaccinations Table (Patient administered records)
CREATE TABLE IF NOT EXISTS public.vaccinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    vaccine_name TEXT NOT NULL,
    dose_number INTEGER NOT NULL DEFAULT 1 CHECK (dose_number >= 1),
    administered_date DATE,
    batch_number TEXT,
    site TEXT CHECK (site IN ('right_thigh', 'left_thigh', 'right_deltoid', 'left_deltoid', 'oral', 'intradermal')),
    administered_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'administered' CHECK (status IN ('administered', 'scheduled', 'overdue', 'skipped')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_vaccinations_clinic ON public.vaccinations(clinic_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_patient ON public.vaccinations(patient_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_date ON public.vaccinations(clinic_id, administered_date);

-- 5. Milestones Table (Developmental milestones by age band)
CREATE TABLE IF NOT EXISTS public.milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    milestone_key TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('gross_motor', 'fine_motor', 'speech_language', 'cognitive_social')),
    age_band TEXT NOT NULL,
    achieved BOOLEAN NOT NULL DEFAULT false,
    achieved_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    CONSTRAINT uq_patient_milestone UNIQUE (clinic_id, patient_id, milestone_key)
);

CREATE INDEX IF NOT EXISTS idx_milestones_clinic ON public.milestones(clinic_id);
CREATE INDEX IF NOT EXISTS idx_milestones_patient ON public.milestones(patient_id);

-- 6. Pediatric Exams Table (Structured examination by body system)
CREATE TABLE IF NOT EXISTS public.pediatric_exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    general_appearance TEXT,
    head_neck TEXT,
    cardiovascular TEXT,
    respiratory TEXT,
    abdomen TEXT,
    neurological TEXT,
    musculoskeletal TEXT,
    skin TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_pediatric_exams_clinic ON public.pediatric_exams(clinic_id);
CREATE INDEX IF NOT EXISTS idx_pediatric_exams_patient ON public.pediatric_exams(patient_id);
CREATE INDEX IF NOT EXISTS idx_pediatric_exams_visit ON public.pediatric_exams(visit_id);

-- ==============================================================================
-- Row Level Security (RLS) - Universal Default Deny
-- ==============================================================================
ALTER TABLE public.birth_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feeding_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccine_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pediatric_exams ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- Doctor Policies (Tenant-isolated, Doctor-only, Medical Privacy Non-negotiable Rule #2)
-- ------------------------------------------------------------------------------

-- Birth History
CREATE POLICY "birth_history_doctor_select"
ON public.birth_history FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "birth_history_doctor_insert"
ON public.birth_history FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "birth_history_doctor_update"
ON public.birth_history FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Feeding History
CREATE POLICY "feeding_history_doctor_select"
ON public.feeding_history FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "feeding_history_doctor_insert"
ON public.feeding_history FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "feeding_history_doctor_update"
ON public.feeding_history FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Vaccine Templates
CREATE POLICY "vaccine_templates_doctor_select"
ON public.vaccine_templates FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "vaccine_templates_doctor_insert"
ON public.vaccine_templates FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "vaccine_templates_doctor_update"
ON public.vaccine_templates FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Vaccinations
CREATE POLICY "vaccinations_doctor_select"
ON public.vaccinations FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "vaccinations_doctor_insert"
ON public.vaccinations FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "vaccinations_doctor_update"
ON public.vaccinations FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Milestones
CREATE POLICY "milestones_doctor_select"
ON public.milestones FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "milestones_doctor_insert"
ON public.milestones FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "milestones_doctor_update"
ON public.milestones FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Pediatric Exams
CREATE POLICY "pediatric_exams_doctor_select"
ON public.pediatric_exams FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "pediatric_exams_doctor_insert"
ON public.pediatric_exams FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "pediatric_exams_doctor_update"
ON public.pediatric_exams FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);
-- ===============================================================
-- Migration: 20261010000005_nutrition_module.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000005_nutrition_module.sql
-- Description: Nutrition Module Schema (Initial Assessment, Anthropometry,
--              Body Composition, Energy Plans, Diet History, Meal Plans, Templates)
--              Strict Medical Privacy RLS (Doctor-Only, Tenant Isolated)
-- ==============================================================================

-- 1. Nutrition Assessments Table (Initial assessment & sensitive eating disorder flag)
CREATE TABLE IF NOT EXISTS public.nutrition_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    primary_goal TEXT NOT NULL CHECK (primary_goal IN ('weight_loss', 'weight_gain', 'muscle_building', 'diabetes_management', 'hypertension', 'pregnancy_lactation', 'gi_disorders', 'sports_nutrition', 'general_wellness')),
    weight_history TEXT,
    previous_diets TEXT,
    lifestyle_sleep_hours NUMERIC,
    lifestyle_activity_level TEXT CHECK (lifestyle_activity_level IN ('sedentary', 'light', 'moderate', 'very_active', 'extra_active')),
    lifestyle_work_nature TEXT,
    lifestyle_smoking TEXT CHECK (lifestyle_smoking IN ('non_smoker', 'smoker', 'ex_smoker')),
    sensitive_eating_disorder_flag BOOLEAN NOT NULL DEFAULT false,
    clinical_conditions_notes TEXT,
    supplements_medications TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    CONSTRAINT uq_patient_nutrition_assessment UNIQUE (clinic_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_nutrition_assessments_clinic ON public.nutrition_assessments(clinic_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_assessments_patient ON public.nutrition_assessments(patient_id);

-- 2. Anthropometry Table (Circumferences & Body Measurements)
CREATE TABLE IF NOT EXISTS public.anthropometry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    weight_kg NUMERIC NOT NULL,
    height_cm NUMERIC NOT NULL,
    bmi NUMERIC,
    waist_cm NUMERIC,
    hip_cm NUMERIC,
    waist_hip_ratio NUMERIC,
    arm_circ_cm NUMERIC,
    neck_circ_cm NUMERIC,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_anthropometry_clinic ON public.anthropometry(clinic_id);
CREATE INDEX IF NOT EXISTS idx_anthropometry_patient ON public.anthropometry(patient_id);
CREATE INDEX IF NOT EXISTS idx_anthropometry_visit ON public.anthropometry(visit_id);

-- 3. Body Composition Table (InBody / Bioimpedance manual entry)
CREATE TABLE IF NOT EXISTS public.body_composition (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    body_fat_pct NUMERIC CHECK (body_fat_pct >= 0 AND body_fat_pct <= 100),
    muscle_mass_kg NUMERIC CHECK (muscle_mass_kg >= 0),
    body_water_pct NUMERIC CHECK (body_water_pct >= 0 AND body_water_pct <= 100),
    visceral_fat_level NUMERIC CHECK (visceral_fat_level >= 0),
    bmr_device_kcal NUMERIC CHECK (bmr_device_kcal >= 0),
    device_report_attachment TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_body_comp_clinic ON public.body_composition(clinic_id);
CREATE INDEX IF NOT EXISTS idx_body_comp_patient ON public.body_composition(patient_id);
CREATE INDEX IF NOT EXISTS idx_body_comp_visit ON public.body_composition(visit_id);

-- 4. Energy Plans Table (BMR, TDEE, Calorie Target, Macro Split)
CREATE TABLE IF NOT EXISTS public.energy_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    bmr_formula TEXT NOT NULL DEFAULT 'mifflin_st_jeor' CHECK (bmr_formula IN ('mifflin_st_jeor', 'harris_benedict', 'katch_mcardle')),
    bmr_calculated NUMERIC NOT NULL,
    activity_factor NUMERIC NOT NULL DEFAULT 1.2,
    tdee_kcal NUMERIC NOT NULL,
    target_calories NUMERIC NOT NULL,
    protein_pct NUMERIC NOT NULL,
    carbs_pct NUMERIC NOT NULL,
    fats_pct NUMERIC NOT NULL,
    protein_g NUMERIC NOT NULL,
    carbs_g NUMERIC NOT NULL,
    fats_g NUMERIC NOT NULL,
    water_liters NUMERIC,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_energy_plans_clinic ON public.energy_plans(clinic_id);
CREATE INDEX IF NOT EXISTS idx_energy_plans_patient ON public.energy_plans(patient_id);

-- 5. Diet History Table (24-hour recall & eating habits)
CREATE TABLE IF NOT EXISTS public.diet_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    recall_type TEXT NOT NULL DEFAULT 'typical_day' CHECK (recall_type IN ('24_hour_recall', 'typical_day')),
    meals_per_day INTEGER DEFAULT 3,
    snacks_per_day INTEGER DEFAULT 1,
    caffeine_cups_daily NUMERIC DEFAULT 1,
    eating_out_freq TEXT,
    disliked_foods TEXT,
    food_allergies TEXT,
    recall_content JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    CONSTRAINT uq_patient_diet_history UNIQUE (clinic_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_diet_history_clinic ON public.diet_history(clinic_id);
CREATE INDEX IF NOT EXISTS idx_diet_history_patient ON public.diet_history(patient_id);

-- 6. Meal Plans Table (Active and historical meal plans)
CREATE TABLE IF NOT EXISTS public.meal_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    plan_name TEXT NOT NULL,
    target_calories NUMERIC,
    meals JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_clinic ON public.meal_plans(clinic_id);
CREATE INDEX IF NOT EXISTS idx_meal_plans_patient ON public.meal_plans(patient_id);

-- 7. Meal Plan Templates Table (Clinic-reusable meal plan templates)
CREATE TABLE IF NOT EXISTS public.meal_plan_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
    doctor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    template_name TEXT NOT NULL,
    category TEXT,
    target_calories NUMERIC NOT NULL,
    meals JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_meal_plan_templates_clinic ON public.meal_plan_templates(clinic_id);

-- ==============================================================================
-- Row Level Security (RLS) - Universal Default Deny
-- ==============================================================================
ALTER TABLE public.nutrition_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anthropometry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_composition ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diet_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_templates ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- Doctor Policies (Tenant-isolated, Doctor-only, Medical Privacy Non-negotiable Rule #2)
-- ------------------------------------------------------------------------------

-- Nutrition Assessments
CREATE POLICY "nutrition_assessments_doctor_select"
ON public.nutrition_assessments FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "nutrition_assessments_doctor_insert"
ON public.nutrition_assessments FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "nutrition_assessments_doctor_update"
ON public.nutrition_assessments FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Anthropometry
CREATE POLICY "anthropometry_doctor_select"
ON public.anthropometry FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "anthropometry_doctor_insert"
ON public.anthropometry FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "anthropometry_doctor_update"
ON public.anthropometry FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Body Composition
CREATE POLICY "body_composition_doctor_select"
ON public.body_composition FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "body_composition_doctor_insert"
ON public.body_composition FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "body_composition_doctor_update"
ON public.body_composition FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Energy Plans
CREATE POLICY "energy_plans_doctor_select"
ON public.energy_plans FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "energy_plans_doctor_insert"
ON public.energy_plans FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "energy_plans_doctor_update"
ON public.energy_plans FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Diet History
CREATE POLICY "diet_history_doctor_select"
ON public.diet_history FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "diet_history_doctor_insert"
ON public.diet_history FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "diet_history_doctor_update"
ON public.diet_history FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Meal Plans
CREATE POLICY "meal_plans_doctor_select"
ON public.meal_plans FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "meal_plans_doctor_insert"
ON public.meal_plans FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "meal_plans_doctor_update"
ON public.meal_plans FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

-- Meal Plan Templates
CREATE POLICY "meal_plan_templates_doctor_select"
ON public.meal_plan_templates FOR SELECT TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
    AND archived_at IS NULL
);

CREATE POLICY "meal_plan_templates_doctor_insert"
ON public.meal_plan_templates FOR INSERT TO authenticated
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);

CREATE POLICY "meal_plan_templates_doctor_update"
ON public.meal_plan_templates FOR UPDATE TO authenticated
USING (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
)
WITH CHECK (
    clinic_id = public.current_clinic_id()
    AND public.has_role('doctor')
);
-- ===============================================================
-- Migration: 20261010000006_owner_reports.sql
-- ===============================================================
-- ==============================================================================
-- Med SaaS Migration: 20261010000006_owner_reports.sql
-- Description: Aggregate views for clinic_owner reports (Queue KPIs, waiting time,
--              left/no-show rates, lost revenue estimates, and billing aggregates).
--              Zero clinical data exposure. Strict Tenant Isolation.
-- ==============================================================================

-- 1. Daily Queue Aggregates View
CREATE OR REPLACE VIEW public.v_daily_queue_stats AS
SELECT 
    qe.clinic_id,
    date_trunc('day', qe.arrival_time AT TIME ZONE 'UTC') AS report_date,
    qe.doctor_id,
    COUNT(*) AS total_entries,
    COUNT(*) FILTER (WHERE qe.state = 'completed') AS completed_count,
    COUNT(*) FILTER (WHERE qe.state = 'left' AND qe.auto_closed = false) AS manual_left_count,
    COUNT(*) FILTER (WHERE qe.state = 'left' AND qe.auto_closed = true) AS auto_closed_left_count,
    COUNT(*) FILTER (WHERE qe.state = 'left') AS total_left_count,
    COUNT(*) FILTER (WHERE qe.state = 'no_show') AS no_show_count,
    COUNT(*) FILTER (WHERE qe.priority = 'urgent') AS urgent_count,
    AVG(
        CASE 
            WHEN qe.consultation_start_time IS NOT NULL AND qe.arrival_time IS NOT NULL 
            THEN EXTRACT(EPOCH FROM (qe.consultation_start_time - qe.arrival_time)) / 60 
            ELSE NULL 
        END
    ) AS avg_waiting_minutes
FROM public.queue_entries qe
WHERE qe.archived_at IS NULL
GROUP BY qe.clinic_id, date_trunc('day', qe.arrival_time AT TIME ZONE 'UTC'), qe.doctor_id;

-- 2. Billing & Visit Aggregates View (Minimal Billing: Paid vs Unpaid)
CREATE OR REPLACE VIEW public.v_clinic_billing_stats AS
SELECT 
    v.clinic_id,
    date_trunc('day', v.visit_date AT TIME ZONE 'UTC') AS report_date,
    v.doctor_id,
    v.visit_type,
    COUNT(*) AS visit_count,
    SUM(v.price) AS total_revenue,
    SUM(CASE WHEN v.is_paid = true THEN v.price ELSE 0 END) AS paid_total,
    SUM(CASE WHEN v.is_paid = false THEN v.price ELSE 0 END) AS unpaid_total
FROM public.visits v
WHERE v.archived_at IS NULL
GROUP BY v.clinic_id, date_trunc('day', v.visit_date AT TIME ZONE 'UTC'), v.doctor_id, v.visit_type;
-- ===============================================================
-- Migration: 20261010000007_reminders.sql
-- ===============================================================
-- ============================================================================
-- Migration: 20261010000007_reminders.sql
-- Description: Phase 14 - Reminders and notification channel schema
-- Rules:
--   - AGENTS.md Rule #3: Tenant isolation via clinic_id and RLS (default deny).
--   - AGENTS.md Rule #5: Never hard-delete (archived_at / archived_by).
--   - AGENTS.md Rule #6: Audit logging.
-- ============================================================================

-- 1. Reminder templates table (clinic customizable)
create table if not exists public.reminder_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  reminder_type text not null check (reminder_type in ('appointment', 'follow_up')),
  title text not null,
  template_body text not null,
  is_default boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  archived_at timestamptz,
  archived_by uuid references public.profiles(id)
);

-- Index
create index if not exists idx_reminder_templates_clinic on public.reminder_templates(clinic_id);

-- 2. Reminders table (daily scheduled reminders)
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.profiles(id),
  reminder_type text not null check (reminder_type in ('appointment', 'follow_up')),
  target_date date not null,
  channel text not null default 'manual',
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'cancelled')),
  message_text text not null,
  sent_at timestamptz,
  sent_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  archived_at timestamptz,
  archived_by uuid references public.profiles(id)
);

-- Indexes for performance
create index if not exists idx_reminders_clinic_date on public.reminders(clinic_id, target_date);
create index if not exists idx_reminders_status on public.reminders(clinic_id, status);
create index if not exists idx_reminders_patient on public.reminders(patient_id);

-- Enable RLS
alter table public.reminder_templates enable row level security;
alter table public.reminders enable row level security;

-- RLS Policies for reminder_templates:
-- Clinic staff (owner, receptionist, doctor) can read templates in their clinic
create policy "Staff can view clinic reminder templates"
  on public.reminder_templates
  for select
  using (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminder_templates.clinic_id
        and role in ('clinic_owner', 'receptionist', 'doctor')
    )
    and archived_at is null
  );

-- Clinic owner & receptionist can manage templates
create policy "Owner and receptionist can insert reminder templates"
  on public.reminder_templates
  for insert
  with check (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminder_templates.clinic_id
        and role in ('clinic_owner', 'receptionist')
    )
  );

create policy "Owner and receptionist can update reminder templates"
  on public.reminder_templates
  for update
  using (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminder_templates.clinic_id
        and role in ('clinic_owner', 'receptionist')
    )
  );

-- RLS Policies for reminders:
-- Operational table: Staff (owner, receptionist, doctor) can view and update reminders in their clinic
create policy "Staff can view clinic reminders"
  on public.reminders
  for select
  using (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminders.clinic_id
        and role in ('clinic_owner', 'receptionist', 'doctor')
    )
    and archived_at is null
  );

create policy "Staff can insert reminders"
  on public.reminders
  for insert
  with check (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminders.clinic_id
        and role in ('clinic_owner', 'receptionist', 'doctor')
    )
  );

create policy "Staff can update reminders"
  on public.reminders
  for update
  using (
    auth.uid() in (
      select user_id from public.user_roles
      where clinic_id = reminders.clinic_id
        and role in ('clinic_owner', 'receptionist', 'doctor')
    )
  );
-- ===============================================================
-- Migration: 20261027_med_record_schema.sql
-- ===============================================================
-- Med Record (سجلي الطبي) Schema & Row Level Security Policies
-- Version 1.0 (2026-10-27)

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Family Members (Parent / Children)
CREATE TABLE IF NOT EXISTS public.family_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    relationship TEXT NOT NULL CHECK (relationship IN ('self', 'child', 'spouse', 'parent')),
    birth_date DATE NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
    blood_type TEXT NOT NULL DEFAULT 'unknown' CHECK (blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown')),
    is_primary BOOLEAN DEFAULT FALSE,
    avatar_color TEXT DEFAULT 'blue',
    allergies TEXT[] DEFAULT ARRAY[]::TEXT[],
    chronic_conditions TEXT[] DEFAULT ARRAY[]::TEXT[],
    emergency_contacts JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    archived_at TIMESTAMPTZ
);

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own family members"
    ON public.family_members
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 2. Vital Measurements
CREATE TABLE IF NOT EXISTS public.measurements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    measurement_type TEXT NOT NULL,
    values JSONB NOT NULL,
    unit TEXT NOT NULL,
    loinc_code TEXT,
    is_abnormal BOOLEAN DEFAULT FALSE,
    notes TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.measurements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their family measurements"
    ON public.measurements
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = measurements.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = measurements.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 3. Pediatric Growth Measurements
CREATE TABLE IF NOT EXISTS public.growth_measurements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    age_in_months NUMERIC(6, 2) NOT NULL,
    weight_kg NUMERIC(5, 2),
    height_cm NUMERIC(5, 2),
    head_circumference_cm NUMERIC(5, 2),
    weight_for_age_percentile NUMERIC(5, 2),
    height_for_age_percentile NUMERIC(5, 2),
    head_circumference_percentile NUMERIC(5, 2),
    bmi_for_age_percentile NUMERIC(5, 2),
    weight_for_age_zscore NUMERIC(5, 2),
    height_for_age_zscore NUMERIC(5, 2),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.growth_measurements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage pediatric growth measurements"
    ON public.growth_measurements
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = growth_measurements.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = growth_measurements.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 4. Medications
CREATE TABLE IF NOT EXISTS public.medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    dose TEXT NOT NULL,
    frequency TEXT NOT NULL,
    timing_notes TEXT,
    start_date DATE NOT NULL,
    end_date DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
    reminder_enabled BOOLEAN DEFAULT FALSE,
    reminder_time TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage family medications"
    ON public.medications
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = medications.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = medications.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 5. Medical Documents Vault
CREATE TABLE IF NOT EXISTS public.medical_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    document_type TEXT NOT NULL CHECK (document_type IN ('lab_result', 'radiology', 'prescription', 'hospital_report', 'vaccination_card')),
    storage_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    document_date DATE NOT NULL,
    doctor_name TEXT,
    facility_name TEXT,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    extracted_summary TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.medical_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage family documents"
    ON public.medical_documents
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = medical_documents.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = medical_documents.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 6. Encounters / Doctor Visits
CREATE TABLE IF NOT EXISTS public.encounters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    visit_date DATE NOT NULL,
    doctor_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    facility_name TEXT,
    chief_complaint TEXT,
    diagnosis TEXT,
    notes TEXT,
    follow_up_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.encounters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage family encounters"
    ON public.encounters
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = encounters.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = encounters.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 7. Vaccinations
CREATE TABLE IF NOT EXISTS public.vaccinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    vaccine_name TEXT NOT NULL,
    target_disease TEXT NOT NULL,
    dose_number INTEGER NOT NULL DEFAULT 1,
    scheduled_date DATE NOT NULL,
    administered_date DATE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('completed', 'pending', 'overdue')),
    batch_number TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage vaccinations"
    ON public.vaccinations
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = vaccinations.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = vaccinations.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 8. Doctor Reports
CREATE TABLE IF NOT EXISTS public.doctor_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    date_from DATE NOT NULL,
    date_to DATE NOT NULL,
    included_sections JSONB NOT NULL DEFAULT '["vitals", "medications", "allergies", "labs", "visits"]'::JSONB,
    snapshot_data JSONB NOT NULL,
    summary_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.doctor_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage doctor reports"
    ON public.doctor_reports
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = doctor_reports.member_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members
            WHERE family_members.id = doctor_reports.member_id
            AND family_members.user_id = auth.uid()
        )
    );

-- 9. Shareable Read-Only Links
CREATE TABLE IF NOT EXISTS public.report_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id UUID NOT NULL REFERENCES public.doctor_reports(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL UNIQUE,
    pin_hash TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    last_viewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.report_shares ENABLE ROW LEVEL SECURITY;

-- Owner can manage share links
CREATE POLICY "Users can manage their report shares"
    ON public.report_shares
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.doctor_reports
            JOIN public.family_members ON family_members.id = doctor_reports.member_id
            WHERE doctor_reports.id = report_shares.report_id
            AND family_members.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.doctor_reports
            JOIN public.family_members ON family_members.id = doctor_reports.member_id
            WHERE doctor_reports.id = report_shares.report_id
            AND family_members.user_id = auth.uid()
        )
    );

-- Public read access for valid, non-expired, non-revoked tokens
CREATE POLICY "Public can view valid active shares"
    ON public.report_shares
    FOR SELECT
    USING (
        is_revoked = FALSE
        AND expires_at > NOW()
    );

-- 10. Audit Log for Security & Report Views
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own audit logs"
    ON public.audit_logs
    FOR SELECT
    USING (auth.uid() = user_id);
-- ===============================================================
-- Migration: 20261027100000_phase1_family_space.sql
-- ===============================================================
-- Med: Phase 1 (Family Space) Database Migration
-- Version 1.0 (2026-10-27)
-- Sets up Family Space tables, RLS policies, helper functions, and private storage bucket.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Tables Creation
-- ==============================================================================

-- 1. Families
CREATE TABLE IF NOT EXISTS public.families (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL DEFAULT 'عائلتي',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;

-- 2. Family Members (Manager vs Viewer)
CREATE TABLE IF NOT EXISTS public.family_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('manager', 'viewer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_family_user UNIQUE(family_id, user_id)
);

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- 3. People (Adults & Children in a Family)
CREATE TABLE IF NOT EXISTS public.people (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    birth_date DATE NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('male', 'female')),
    blood_type TEXT NOT NULL DEFAULT 'unknown' CHECK (blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown')),
    allergies TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    chronic_conditions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    notes TEXT,
    phone_number TEXT,
    linked_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;

-- 4. Emergency Contacts (Per Person)
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

-- 5. Viewer Grants (Granular Read-Only Access)
CREATE TABLE IF NOT EXISTS public.viewer_grants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.viewer_grants ENABLE ROW LEVEL SECURITY;

-- 6. Consents (User Legal & Medical Disclaimer Acceptance)
CREATE TABLE IF NOT EXISTS public.consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'terms_and_disclaimer',
    version TEXT NOT NULL DEFAULT '1.0',
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    user_agent TEXT,
    ip_hash TEXT,
    CONSTRAINT uq_user_consent_type UNIQUE(user_id, type)
);

ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;

-- 7. Audit Log (Append-Only, NO health data in metadata)
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL DEFAULT 'person',
    entity_id TEXT,
    family_id UUID REFERENCES public.families(id) ON DELETE SET NULL,
    person_id UUID REFERENCES public.people(id) ON DELETE SET NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Add family_id and person_id columns if audit_log was pre-created in previous migration
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='audit_log' AND column_name='family_id') THEN
        ALTER TABLE public.audit_log ADD COLUMN family_id UUID REFERENCES public.families(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='audit_log' AND column_name='person_id') THEN
        ALTER TABLE public.audit_log ADD COLUMN person_id UUID REFERENCES public.people(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_people_family ON public.people(family_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_family_members_user ON public.family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_viewer_grants_active ON public.viewer_grants(family_member_id, person_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_audit_log_family ON public.audit_log(family_id, created_at DESC);

-- ==============================================================================
-- 2. Helper Functions (SECURITY DEFINER with strict search_path)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_family_manager(f_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.family_members
        WHERE family_id = f_id
          AND user_id = auth.uid()
          AND role = 'manager'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_family_member(f_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.family_members
        WHERE family_id = f_id
          AND user_id = auth.uid()
    );
$$;

CREATE OR REPLACE FUNCTION public.has_active_viewer_grant(p_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.viewer_grants vg
        JOIN public.family_members fm ON fm.id = vg.family_member_id
        WHERE vg.person_id = p_id
          AND fm.user_id = auth.uid()
          AND fm.role = 'viewer'
          AND vg.expires_at > timezone('utc'::text, now())
          AND vg.revoked_at IS NULL
    );
$$;

-- ==============================================================================
-- 3. Row Level Security Policies
-- ==============================================================================

-- Families
CREATE POLICY "Family members can view their family"
    ON public.families FOR SELECT
    USING (public.is_family_member(id));

CREATE POLICY "Authenticated users can create a family"
    ON public.families FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Family managers can update their family"
    ON public.families FOR UPDATE
    USING (public.is_family_manager(id))
    WITH CHECK (public.is_family_manager(id));

CREATE POLICY "Family managers can delete their family"
    ON public.families FOR DELETE
    USING (public.is_family_manager(id));

-- Family Members
CREATE POLICY "Members can view family member list"
    ON public.family_members FOR SELECT
    USING (public.is_family_member(family_id));

CREATE POLICY "Managers or creating user can insert family member"
    ON public.family_members FOR INSERT
    WITH CHECK (
        public.is_family_manager(family_id) 
        OR (user_id = auth.uid() AND NOT EXISTS (SELECT 1 FROM public.family_members WHERE family_id = family_members.family_id))
    );

CREATE POLICY "Managers can update family members"
    ON public.family_members FOR UPDATE
    USING (public.is_family_manager(family_id))
    WITH CHECK (public.is_family_manager(family_id));

CREATE POLICY "Managers can remove family members"
    ON public.family_members FOR DELETE
    USING (public.is_family_manager(family_id));

-- People
CREATE POLICY "Managers and granted viewers can select people"
    ON public.people FOR SELECT
    USING (
        public.is_family_manager(family_id)
        OR public.has_active_viewer_grant(id)
    );

CREATE POLICY "Family managers can insert people"
    ON public.people FOR INSERT
    WITH CHECK (public.is_family_manager(family_id));

CREATE POLICY "Family managers can update people"
    ON public.people FOR UPDATE
    USING (public.is_family_manager(family_id))
    WITH CHECK (public.is_family_manager(family_id));

CREATE POLICY "Family managers can delete people"
    ON public.people FOR DELETE
    USING (public.is_family_manager(family_id));

-- Emergency Contacts
CREATE POLICY "People viewable contacts are selectable"
    ON public.emergency_contacts FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.people p
            WHERE p.id = emergency_contacts.person_id
              AND (public.is_family_manager(p.family_id) OR public.has_active_viewer_grant(p.id))
        )
    );

CREATE POLICY "Managers can insert emergency contacts"
    ON public.emergency_contacts FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.people p
            WHERE p.id = emergency_contacts.person_id
              AND public.is_family_manager(p.family_id)
        )
    );

CREATE POLICY "Managers can update emergency contacts"
    ON public.emergency_contacts FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.people p
            WHERE p.id = emergency_contacts.person_id
              AND public.is_family_manager(p.family_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.people p
            WHERE p.id = emergency_contacts.person_id
              AND public.is_family_manager(p.family_id)
        )
    );

CREATE POLICY "Managers can delete emergency contacts"
    ON public.emergency_contacts FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.people p
            WHERE p.id = emergency_contacts.person_id
              AND public.is_family_manager(p.family_id)
        )
    );

-- Viewer Grants
CREATE POLICY "Viewable grants for own member or manager"
    ON public.viewer_grants FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.id = viewer_grants.family_member_id
              AND (fm.user_id = auth.uid() OR public.is_family_manager(fm.family_id))
        )
    );

CREATE POLICY "Managers can manage viewer grants"
    ON public.viewer_grants FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.id = viewer_grants.family_member_id
              AND public.is_family_manager(fm.family_id)
        )
    );

CREATE POLICY "Managers can update viewer grants"
    ON public.viewer_grants FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.id = viewer_grants.family_member_id
              AND public.is_family_manager(fm.family_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.id = viewer_grants.family_member_id
              AND public.is_family_manager(fm.family_id)
        )
    );

CREATE POLICY "Managers can delete viewer grants"
    ON public.viewer_grants FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.id = viewer_grants.family_member_id
              AND public.is_family_manager(fm.family_id)
        )
    );

-- Consents
CREATE POLICY "Users can view own consents"
    ON public.consents FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can create own consents"
    ON public.consents FOR INSERT
    WITH CHECK (user_id = auth.uid());

-- Audit Log (Strictly Append-Only)
CREATE POLICY "Actors and managers can view audit log"
    ON public.audit_log FOR SELECT
    USING (
        actor_id = auth.uid()
        OR (family_id IS NOT NULL AND public.is_family_manager(family_id))
    );

CREATE POLICY "Users can insert audit logs for own actions"
    ON public.audit_log FOR INSERT
    WITH CHECK (actor_id = auth.uid());

-- Trigger to forbid UPDATE and DELETE on audit_log
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Audit log entries are immutable and cannot be updated or deleted';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_family_audit_log_mutation ON public.audit_log;
CREATE TRIGGER trg_prevent_family_audit_log_mutation
BEFORE UPDATE OR DELETE ON public.audit_log
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- ==============================================================================
-- 4. Private Storage Bucket Setup (Signed URLs Only)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'family_documents_private',
    'family_documents_private',
    FALSE,
    10485760, -- 10MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET public = FALSE;
-- ===============================================================
-- Migration: 20261028110000_phase2_measurements.sql
-- ===============================================================
-- Med: Phase 2 (Rapid Measurements & Interactive WHO Growth Engine) Database Migration
-- Version 1.0 (2026-10-28)
-- Sets up person_measurements table, indexes, and strict Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Table: Person Measurements
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.person_measurements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    measurement_type TEXT NOT NULL CHECK (
        measurement_type IN (
            'blood_pressure',
            'blood_glucose',
            'heart_rate',
            'spo2',
            'temperature',
            'weight',
            'height',
            'head_circumference',
            'growth_entry'
        )
    ),
    values JSONB NOT NULL,
    unit TEXT NOT NULL,
    is_abnormal BOOLEAN NOT NULL DEFAULT FALSE,
    severity TEXT CHECK (severity IN ('normal', 'low', 'high', 'critical')),
    label_ar TEXT,
    label_en TEXT,
    normal_range TEXT,
    advice_ar TEXT,
    percentiles JSONB,
    notes TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for high-speed timeline retrieval and person/family queries
CREATE INDEX IF NOT EXISTS idx_person_measurements_person ON public.person_measurements(person_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_person_measurements_family ON public.person_measurements(family_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_person_measurements_type ON public.person_measurements(person_id, measurement_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_person_measurements_active ON public.person_measurements(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.person_measurements ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Row Level Security Policies
-- ==============================================================================

-- Policy 1: SELECT
-- A user can select measurements if they are a manager in the family OR have a valid, unexpired, unrevoked viewer grant on that person
CREATE POLICY "Users can read measurements with manager role or active viewer grant"
    ON public.person_measurements
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
-- Only family managers can insert measurements into their family
CREATE POLICY "Family managers can insert measurements"
    ON public.person_measurements
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
-- Only family managers can update/soft-delete measurements in their family
CREATE POLICY "Family managers can update measurements"
    ON public.person_measurements
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE (Reserved for complete account erasure)
CREATE POLICY "Family managers can delete measurements"
    ON public.person_measurements
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );
-- ===============================================================
-- Migration: 20261028120000_phase3_documents.sql
-- ===============================================================
-- Med: Phase 3 (Secure Medical Document Vault) Database Migration
-- Version 1.0 (2026-10-28)
-- Sets up person_documents table, indexes, and strict Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Table: Person Documents
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.person_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    document_type TEXT NOT NULL CHECK (
        document_type IN (
            'lab_result',
            'radiology',
            'prescription',
            'hospital_report',
            'vaccination_card'
        )
    ),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    doctor_name TEXT,
    facility_name TEXT,
    document_date DATE NOT NULL DEFAULT CURRENT_DATE,
    tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    notes TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for fast document filtering and retrieval
CREATE INDEX IF NOT EXISTS idx_person_documents_person ON public.person_documents(person_id, document_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_documents_family ON public.person_documents(family_id, document_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_documents_type ON public.person_documents(person_id, document_type, document_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_documents_active ON public.person_documents(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.person_documents ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Row Level Security Policies
-- ==============================================================================

-- Policy 1: SELECT
-- A user can select documents if they are a manager in the family OR have a valid, unexpired, unrevoked viewer grant on that person
CREATE POLICY "Users can read documents with manager role or active viewer grant"
    ON public.person_documents
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
-- Only family managers can insert documents into their family
CREATE POLICY "Family managers can insert documents"
    ON public.person_documents
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
-- Only family managers can update or soft-delete documents in their family
CREATE POLICY "Family managers can update documents"
    ON public.person_documents
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE (Reserved for complete account erasure)
CREATE POLICY "Family managers can delete documents"
    ON public.person_documents
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );
-- ===============================================================
-- Migration: 20261028130000_phase4_medications_encounters.sql
-- ===============================================================
-- Med: Phase 4 (Medications Regimen & Doctor Visits Journal) Database Migration
-- Version 1.0 (2026-10-28)
-- Sets up person_medications and person_encounters tables, indexes, and strict Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Table: Person Medications
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.person_medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    dose TEXT NOT NULL,
    frequency TEXT NOT NULL,
    timing_notes TEXT,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
    reminder_enabled BOOLEAN NOT NULL DEFAULT false,
    reminder_time TEXT, -- HH:MM (24-hour)
    prescribed_by TEXT,
    notes TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for fast medication lookups
CREATE INDEX IF NOT EXISTS idx_person_medications_person ON public.person_medications(person_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_medications_family ON public.person_medications(family_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_medications_status ON public.person_medications(person_id, status);
CREATE INDEX IF NOT EXISTS idx_person_medications_active ON public.person_medications(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.person_medications ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Table: Person Encounters (Doctor Visits Journal)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.person_encounters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    doctor_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    facility_name TEXT,
    chief_complaint TEXT,
    diagnosis TEXT,
    notes TEXT,
    follow_up_date DATE,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for encounters lookups
CREATE INDEX IF NOT EXISTS idx_person_encounters_person ON public.person_encounters(person_id, visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_encounters_family ON public.person_encounters(family_id, visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_encounters_followup ON public.person_encounters(person_id, follow_up_date DESC);
CREATE INDEX IF NOT EXISTS idx_person_encounters_active ON public.person_encounters(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.person_encounters ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 3. Row Level Security Policies for Person Medications
-- ==============================================================================

-- Policy 1: SELECT
CREATE POLICY "Users can read medications with manager role or active viewer grant"
    ON public.person_medications
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
CREATE POLICY "Managers can insert medications"
    ON public.person_medications
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
CREATE POLICY "Managers can update medications"
    ON public.person_medications
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE (hard delete restricted, preference is soft-delete via archived_at)
CREATE POLICY "Managers can delete medications"
    ON public.person_medications
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );

-- ==============================================================================
-- 4. Row Level Security Policies for Person Encounters
-- ==============================================================================

-- Policy 1: SELECT
CREATE POLICY "Users can read encounters with manager role or active viewer grant"
    ON public.person_encounters
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
CREATE POLICY "Managers can insert encounters"
    ON public.person_encounters
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
CREATE POLICY "Managers can update encounters"
    ON public.person_encounters
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE
CREATE POLICY "Managers can delete encounters"
    ON public.person_encounters
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );
-- ===============================================================
-- Migration: 20261028140000_phase5_vaccinations.sql
-- ===============================================================
-- Med: Phase 5 (Childhood Vaccination Tracker - Egyptian MOH Schedule) Database Migration
-- Version 1.0 (2026-10-28)
-- Sets up person_vaccinations table, indexes, and strict Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Table: Person Vaccinations
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.person_vaccinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    vaccine_code TEXT NOT NULL,
    vaccine_name TEXT NOT NULL,
    target_disease TEXT NOT NULL,
    dose_number INTEGER NOT NULL DEFAULT 1,
    age_milestone_months INTEGER NOT NULL DEFAULT 0,
    scheduled_date DATE NOT NULL,
    administered_date DATE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('completed', 'pending', 'overdue')),
    batch_number TEXT,
    administered_by TEXT,
    notes TEXT,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for fast vaccination lookups and tracking
CREATE INDEX IF NOT EXISTS idx_person_vaccinations_person ON public.person_vaccinations(person_id, scheduled_date ASC);
CREATE INDEX IF NOT EXISTS idx_person_vaccinations_family ON public.person_vaccinations(family_id, scheduled_date ASC);
CREATE INDEX IF NOT EXISTS idx_person_vaccinations_status ON public.person_vaccinations(person_id, status);
CREATE INDEX IF NOT EXISTS idx_person_vaccinations_code ON public.person_vaccinations(person_id, vaccine_code);
CREATE INDEX IF NOT EXISTS idx_person_vaccinations_active ON public.person_vaccinations(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.person_vaccinations ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Row Level Security Policies
-- ==============================================================================

-- Policy 1: SELECT
-- A user can read vaccinations if they are a manager in the family OR have a valid, unexpired, unrevoked viewer grant on that person
CREATE POLICY "Users can read vaccinations with manager role or active viewer grant"
    ON public.person_vaccinations
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
-- Strictly restricted to family managers
CREATE POLICY "Managers can insert vaccinations"
    ON public.person_vaccinations
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
-- Strictly restricted to family managers
CREATE POLICY "Managers can update vaccinations"
    ON public.person_vaccinations
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE (hard delete restricted, soft-delete via archived_at is preferred)
CREATE POLICY "Managers can delete vaccinations"
    ON public.person_vaccinations
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );
-- ===============================================================
-- Migration: 20261028150000_phase6_reports.sql
-- ===============================================================
-- Med: Phase 6 (Bilingual Doctor Report Generator & Expiring Share Links) Database Migration
-- Version 1.0 (2026-10-28)
-- Sets up doctor_reports and report_shares tables, indexes, and strict Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. Table: Doctor Reports (Compiled IPS Bundles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.doctor_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    summary_notes TEXT,
    date_range_from DATE NOT NULL,
    date_range_to DATE NOT NULL,
    included_sections TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    report_data JSONB NOT NULL,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for doctor reports
CREATE INDEX IF NOT EXISTS idx_doctor_reports_person ON public.doctor_reports(person_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_reports_family ON public.doctor_reports(family_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_reports_active ON public.doctor_reports(person_id) WHERE archived_at IS NULL;

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.doctor_reports ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. Table: Report Shares (72-Hour Expiring Access Tokens)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.report_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    person_id UUID NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
    report_id UUID NOT NULL REFERENCES public.doctor_reports(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    pin_hash TEXT,
    access_count INTEGER NOT NULL DEFAULT 0,
    last_accessed_at TIMESTAMPTZ,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Targeted indexes for share lookups
CREATE INDEX IF NOT EXISTS idx_report_shares_token ON public.report_shares(access_token);
CREATE INDEX IF NOT EXISTS idx_report_shares_report ON public.report_shares(report_id);
CREATE INDEX IF NOT EXISTS idx_report_shares_family ON public.report_shares(family_id);

-- Enable Row Level Security (Default Deny)
ALTER TABLE public.report_shares ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 3. Row Level Security Policies for Doctor Reports
-- ==============================================================================

-- Policy 1: SELECT
CREATE POLICY "Users can read doctor reports with manager role or active viewer grant"
    ON public.doctor_reports
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR public.has_person_viewer_access(person_id)
    );

-- Policy 2: INSERT
CREATE POLICY "Managers can insert doctor reports"
    ON public.doctor_reports
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE
CREATE POLICY "Managers can update doctor reports"
    ON public.doctor_reports
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE
CREATE POLICY "Managers can delete doctor reports"
    ON public.doctor_reports
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );

-- ==============================================================================
-- 4. Row Level Security Policies for Report Shares
-- ==============================================================================

-- Policy 1: SELECT (Manager can inspect their shares, or token bearer if unrevoked and not expired)
CREATE POLICY "Users can read report shares with manager role or active token"
    ON public.report_shares
    FOR SELECT
    USING (
        public.has_family_manager_role(family_id)
        OR (is_revoked = false AND expires_at > timezone('utc'::text, now()))
    );

-- Policy 2: INSERT
CREATE POLICY "Managers can insert report shares"
    ON public.report_shares
    FOR INSERT
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 3: UPDATE (Revocation or access count)
CREATE POLICY "Managers can update report shares"
    ON public.report_shares
    FOR UPDATE
    USING (
        public.has_family_manager_role(family_id)
    )
    WITH CHECK (
        public.has_family_manager_role(family_id)
    );

-- Policy 4: DELETE
CREATE POLICY "Managers can delete report shares"
    ON public.report_shares
    FOR DELETE
    USING (
        public.has_family_manager_role(family_id)
    );
