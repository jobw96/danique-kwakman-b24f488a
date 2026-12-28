CREATE TABLE public.hq_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('Lancering','Actie','Klus')),
  status text NOT NULL DEFAULT 'Nog niet gestart' CHECK (status IN ('Nog niet gestart','Bezig','Klaar')),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  key_date date,
  photo_path text CHECK (photo_path IS NULL OR char_length(photo_path) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_projects_date_idx ON public.hq_projects(key_date);
CREATE TABLE public.hq_project_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.hq_projects(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  position integer NOT NULL DEFAULT 0,
  due_date date,
  done boolean NOT NULL DEFAULT false,
  task_id uuid UNIQUE REFERENCES public.hq_tasks(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_project_steps_project_idx ON public.hq_project_steps(project_id, position, id);
CREATE TABLE public.hq_year_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date NOT NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_year_dates_day_idx ON public.hq_year_dates(day);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_projects, public.hq_project_steps, public.hq_year_dates TO authenticated;
GRANT ALL ON public.hq_projects, public.hq_project_steps, public.hq_year_dates TO service_role;
ALTER TABLE public.hq_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_project_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_year_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_projects_all ON public.hq_projects FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_project_steps_all ON public.hq_project_steps FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_year_dates_all ON public.hq_year_dates FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

-- Ticking the task of a project step in Taken ticks the step too.
CREATE FUNCTION public.hq_task_ticks_step() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.hq_project_steps s SET done = (NEW.status = 'Klaar')
    WHERE s.task_id = NEW.id AND s.done IS DISTINCT FROM (NEW.status = 'Klaar');
  RETURN NEW;
END $$;
CREATE TRIGGER hq_task_ticks_step AFTER UPDATE OF status ON public.hq_tasks FOR EACH ROW EXECUTE FUNCTION public.hq_task_ticks_step();

CREATE POLICY hq_projects_photos_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'hq-projects' AND (SELECT public.hq_has_access()));
CREATE POLICY hq_projects_photos_add ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'hq-projects' AND (SELECT public.hq_has_access()));
CREATE POLICY hq_projects_photos_edit ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'hq-projects' AND (SELECT public.hq_has_access())) WITH CHECK (bucket_id = 'hq-projects' AND (SELECT public.hq_has_access()));
CREATE POLICY hq_projects_photos_remove ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'hq-projects' AND (SELECT public.hq_has_access()));