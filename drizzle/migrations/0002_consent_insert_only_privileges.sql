REVOKE ALL ON public.consent_events FROM anon;
REVOKE SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.consent_events FROM authenticated;
GRANT INSERT ON public.consent_events TO authenticated;
GRANT ALL ON public.consent_events TO service_role;