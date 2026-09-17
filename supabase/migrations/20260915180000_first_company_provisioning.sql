-- First-company provisioning: authenticated administrator, own unlinked profile only.
-- Additive local candidate. Do not apply remotely without migration reconciliation.
CREATE TABLE IF NOT EXISTS public.company_provisioning_requests (
    request_id UUID PRIMARY KEY,
    actor_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
    company_name TEXT NOT NULL,
    company_slug TEXT NOT NULL,
    terms_version TEXT NOT NULL,
    privacy_version TEXT NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.company_provisioning_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.company_provisioning_requests FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.company_provisioning_requests TO authenticated;
GRANT SELECT, DELETE ON public.company_provisioning_requests TO service_role;
CREATE POLICY "Actor reads own provisioning receipt"
    ON public.company_provisioning_requests FOR SELECT TO authenticated
    USING (actor_id = (SELECT auth.uid()));

CREATE FUNCTION public.provision_first_company(
    p_request_id UUID, p_name TEXT, p_slug TEXT,
    p_accept_terms BOOLEAN, p_terms_version TEXT, p_privacy_version TEXT
)
RETURNS TABLE (client_id UUID, replayed BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_actor UUID := auth.uid();
    v_profile public.user_profiles%ROWTYPE;
    v_receipt public.company_provisioning_requests%ROWTYPE;
    v_client UUID;
    v_accepted_at TIMESTAMPTZ := now();
BEGIN
    IF v_actor IS NULL THEN
        RAISE EXCEPTION 'Provisioning forbidden' USING ERRCODE = '42501';
    END IF;
    -- This lock serializes requests for the same account, including different keys.
    SELECT * INTO v_profile FROM public.user_profiles WHERE id = v_actor FOR UPDATE;
    IF NOT FOUND OR v_profile.role <> 'admin' THEN
        RAISE EXCEPTION 'Provisioning forbidden' USING ERRCODE = '42501';
    END IF;
    IF p_request_id IS NULL OR p_name IS NULL OR p_name <> btrim(p_name)
       OR char_length(p_name) NOT BETWEEN 2 AND 120 OR p_name ~ '[[:cntrl:]]'
       OR p_slug IS NULL OR char_length(p_slug) NOT BETWEEN 3 AND 63
       OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       OR p_accept_terms IS DISTINCT FROM true
       OR p_terms_version IS DISTINCT FROM 'terms-2026-07-26-v1'
       OR p_privacy_version IS DISTINCT FROM 'privacy-2026-07-26-v1' THEN
        RAISE EXCEPTION 'Invalid provisioning request' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_receipt FROM public.company_provisioning_requests
        WHERE actor_id = v_actor;
    IF FOUND THEN
        IF v_receipt.request_id = p_request_id
           AND v_receipt.company_name = p_name AND v_receipt.company_slug = p_slug
           AND v_receipt.terms_version = p_terms_version
           AND v_receipt.privacy_version = p_privacy_version
           AND v_profile.client_id = v_receipt.client_id THEN
            RETURN QUERY SELECT v_receipt.client_id, true;
            RETURN;
        END IF;
        RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
    END IF;
    IF v_profile.client_id IS NOT NULL THEN
        RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.clients (
        name, slug, active_tier, has_lp_addon, has_traffic_addon, has_whatsapp_bot,
        weekly_report_enabled, financial_params, payment_gateway
    ) VALUES (p_name, p_slug, 'pending', false, false, false, false, '{}'::jsonb, 'none')
    RETURNING id INTO v_client;

    INSERT INTO public.company_provisioning_requests (
        request_id, actor_id, client_id, company_name, company_slug,
        terms_version, privacy_version, accepted_at
    ) VALUES (
        p_request_id, v_actor, v_client, p_name, p_slug,
        p_terms_version, p_privacy_version, v_accepted_at
    );
    UPDATE public.user_profiles
        SET client_id = v_client, accepted_terms_at = v_accepted_at,
            accepted_terms_version = p_terms_version
        WHERE id = v_actor;
    RETURN QUERY SELECT v_client, false;
EXCEPTION WHEN unique_violation THEN
    -- Roll back company, profile and receipt together; do not reveal slug/actor ownership.
    RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
END;
$$;
REVOKE ALL ON FUNCTION public.provision_first_company(UUID, TEXT, TEXT, BOOLEAN, TEXT, TEXT)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.provision_first_company(UUID, TEXT, TEXT, BOOLEAN, TEXT, TEXT)
    TO authenticated;
