-- Local-only migration. Do not apply remotely without explicit approval.

ALTER TABLE public.landing_pages
  ADD COLUMN IF NOT EXISTS claim_review_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (claim_review_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS claim_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS claim_reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS claim_reviewed_at TIMESTAMPTZ;

-- Existing public copy has no evidence record in the current schema. Fail closed
-- by returning it to draft before adding the publication constraint.
UPDATE public.landing_pages
SET is_published = false,
    claim_review_status = 'pending',
    claim_reviewed_by = NULL,
    claim_reviewed_at = NULL
WHERE is_published = true AND claim_review_status <> 'approved';

ALTER TABLE public.landing_pages
  ADD CONSTRAINT landing_page_publication_requires_approval
    CHECK (NOT is_published OR claim_review_status = 'approved'),
  ADD CONSTRAINT landing_page_approval_requires_evidence
    CHECK (
      claim_review_status <> 'approved'
      OR (
        claim_reviewed_by IS NOT NULL
        AND claim_reviewed_at IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'source'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'period'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'sample'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'method'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'authorization'), '') IS NOT NULL
      )
    );

DROP POLICY IF EXISTS "Allow owners all access to landing_pages" ON public.landing_pages;
CREATE POLICY "Owners read their landing page" ON public.landing_pages
  FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Owners create pending landing page drafts" ON public.landing_pages
  FOR INSERT TO authenticated WITH CHECK (
    client_id = private.get_user_client_id(auth.uid())
    AND is_published = false
    AND claim_review_status = 'pending'
  );
CREATE POLICY "Owners update pending landing page drafts" ON public.landing_pages
  FOR UPDATE TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (
    client_id = private.get_user_client_id(auth.uid())
    AND is_published = false
    AND claim_review_status = 'pending'
  );
CREATE POLICY "Owners delete their landing page draft" ON public.landing_pages
  FOR DELETE TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
