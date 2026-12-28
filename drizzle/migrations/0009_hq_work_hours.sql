CREATE TABLE public.hq_work_hours (
  day date PRIMARY KEY,
  hours numeric(4,2) NOT NULL CHECK (hours > 0 AND hours <= 24 AND hours * 4 = floor(hours * 4)),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 120),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_work_hours TO authenticated;
GRANT ALL ON public.hq_work_hours TO service_role;
ALTER TABLE public.hq_work_hours ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_work_hours_all ON public.hq_work_hours FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
COMMENT ON TABLE public.hq_workdays IS 'DEPRECATED: replaced by hq_work_hours; never used.';
COMMENT ON TABLE public.hq_days_off IS 'DEPRECATED: replaced by hq_work_hours; never used.';