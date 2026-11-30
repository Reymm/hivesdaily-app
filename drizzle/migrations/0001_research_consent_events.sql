CREATE TABLE public.consent_events (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 event_type text NOT NULL,
 occurred_at timestamptz NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(),
 app text NOT NULL,
 app_version text NOT NULL,
 wording_version text NOT NULL,
 country text NOT NULL,
 language text NOT NULL,
 share_after boolean NOT NULL,
 invite_after boolean NOT NULL,
 surface text NOT NULL
);
GRANT INSERT ON public.consent_events TO authenticated;
GRANT ALL ON public.consent_events TO service_role;
ALTER TABLE public.consent_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Insert own consent events" ON public.consent_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);