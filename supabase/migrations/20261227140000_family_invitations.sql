-- Med: Family Invitations & Co-Manager Sharing
-- Allows a family manager (account owner) to invite a spouse/co-manager
-- (role: 'manager' or 'viewer') via a secure token without public sign-up.

CREATE TABLE IF NOT EXISTS public.family_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invited_email TEXT NOT NULL,
    invited_label TEXT,
    role TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('manager', 'viewer')),
    token TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
    accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.family_invitations ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_family_invitations_family
    ON public.family_invitations(family_id)
    WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_family_invitations_token
    ON public.family_invitations(token)
    WHERE status = 'pending' AND revoked_at IS NULL;

-- Only family managers can view, create, or revoke invitations for their family
CREATE POLICY "Managers can view family invitations"
    ON public.family_invitations
    FOR SELECT
    USING (public.is_family_manager(family_id));

CREATE POLICY "Managers can create family invitations"
    ON public.family_invitations
    FOR INSERT
    WITH CHECK (
        public.is_family_manager(family_id)
        AND invited_by = auth.uid()
    );

CREATE POLICY "Managers can update/revoke family invitations"
    ON public.family_invitations
    FOR UPDATE
    USING (public.is_family_manager(family_id))
    WITH CHECK (public.is_family_manager(family_id));

-- Atomic RPC to accept an invitation by token (verifies email match if present, adds to family_members, writes audit_log)
CREATE OR REPLACE FUNCTION public.accept_family_invitation(invite_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    inv RECORD;
    current_uid UUID := auth.uid();
    current_email TEXT;
BEGIN
    IF current_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT email INTO current_email FROM auth.users WHERE id = current_uid;

    SELECT * INTO inv
    FROM public.family_invitations
    WHERE token = invite_token
      AND status = 'pending'
      AND revoked_at IS NULL
      AND expires_at > timezone('utc'::text, now())
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid or expired invitation';
    END IF;

    IF lower(inv.invited_email) <> lower(coalesce(current_email, '')) THEN
        RAISE EXCEPTION 'Invitation email does not match authenticated user';
    END IF;

    INSERT INTO public.family_members (family_id, user_id, role)
    VALUES (inv.family_id, current_uid, inv.role)
    ON CONFLICT (family_id, user_id)
    DO UPDATE SET role = EXCLUDED.role, updated_at = timezone('utc'::text, now());

    UPDATE public.family_invitations
    SET status = 'accepted',
        accepted_by = current_uid,
        accepted_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    WHERE id = inv.id;

    INSERT INTO public.audit_log (actor_id, action, entity_type, entity_id, family_id, metadata)
    VALUES (
        current_uid,
        'invitation_accepted',
        'family_invitation',
        inv.id::text,
        inv.family_id,
        jsonb_build_object('role', inv.role)
    );

    RETURN jsonb_build_object(
        'family_id', inv.family_id,
        'role', inv.role,
        'status', 'accepted'
    );
END;
$$;
