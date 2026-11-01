-- Med: Add relationship column to public.people
-- Version 1.0 (2026-11-01)
-- Stores the relationship of a family member to the family account owner / head of family
-- (e.g. صاحب الحساب، الزوج/الزوجة، الابن، الابنة، الأب، الأم، الأخ/الأخت، الجد/الجدة، إلخ)

ALTER TABLE public.people ADD COLUMN IF NOT EXISTS relationship TEXT;

COMMENT ON COLUMN public.people.relationship IS 'Relationship of this person to the family account owner (e.g. spouse, child, parent, self)';
