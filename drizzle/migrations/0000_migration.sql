CREATE TABLE public.user_backups (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_backups TO authenticated;
GRANT ALL ON public.user_backups TO service_role;
ALTER TABLE public.user_backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own backup select" ON public.user_backups FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own backup insert" ON public.user_backups FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own backup update" ON public.user_backups FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own backup delete" ON public.user_backups FOR DELETE TO authenticated USING (auth.uid() = user_id);