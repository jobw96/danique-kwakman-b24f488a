ALTER TABLE public.hq_tasks DROP CONSTRAINT hq_tasks_estimate_check;
ALTER TABLE public.hq_tasks ADD CONSTRAINT hq_tasks_estimate_check CHECK (estimate = ANY (ARRAY['5 minuten','10 minuten','15 minuten','30 minuten','45 minuten','1 uur','1,5 uur','2+ uur']));

CREATE TABLE public.hq_traject_template (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 0,
  phase text NOT NULL CHECK (phase IN ('Onboarding','Tijdens het traject','Afronden en nazorg')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  kind text NOT NULL CHECK (kind IN ('Ik','Klant','Afspraak','Automatisch')),
  estimate text CHECK (estimate = ANY (ARRAY['5 minuten','10 minuten','15 minuten','30 minuten','45 minuten','1 uur','1,5 uur','2+ uur'])),
  anchor text NOT NULL DEFAULT 'Geen' CHECK (anchor IN ('Geen','Instappen','Intake','Start','Einde')),
  offset_days integer NOT NULL DEFAULT 0 CHECK (offset_days BETWEEN -365 AND 365),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_traject_template_position_idx ON public.hq_traject_template (position, id);

CREATE TABLE public.hq_traject_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.hq_purchases(id) ON DELETE CASCADE,
  position integer NOT NULL,
  phase text NOT NULL CHECK (phase IN ('Onboarding','Tijdens het traject','Afronden en nazorg')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  kind text NOT NULL CHECK (kind IN ('Ik','Klant','Afspraak','Automatisch')),
  estimate text CHECK (estimate = ANY (ARRAY['5 minuten','10 minuten','15 minuten','30 minuten','45 minuten','1 uur','1,5 uur','2+ uur'])),
  anchor text NOT NULL DEFAULT 'Geen' CHECK (anchor IN ('Geen','Instappen','Intake','Start','Einde')),
  offset_days integer NOT NULL DEFAULT 0 CHECK (offset_days BETWEEN -365 AND 365),
  due_date date,
  done boolean NOT NULL DEFAULT false,
  done_at timestamptz,
  task_id uuid REFERENCES public.hq_tasks(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (purchase_id, position)
);
CREATE INDEX hq_traject_steps_task_idx ON public.hq_traject_steps (task_id);
CREATE INDEX hq_traject_steps_open_idx ON public.hq_traject_steps (due_date) WHERE NOT done;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_traject_template, public.hq_traject_steps TO authenticated;
GRANT ALL ON public.hq_traject_template, public.hq_traject_steps TO service_role;
ALTER TABLE public.hq_traject_template ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_traject_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_traject_template_all ON public.hq_traject_template FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_traject_steps_all ON public.hq_traject_steps FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

INSERT INTO public.hq_traject_template (position, phase, title, kind, estimate, anchor, offset_days) VALUES
  (10, 'Onboarding', 'Klant stapt in en plant intake in', 'Klant', NULL, 'Geen', 0),
  (20, 'Onboarding', 'Intake bevestigen', 'Ik', NULL, 'Instappen', 0),
  (30, 'Onboarding', 'Welkomstmail + voorbereiding op de intake', 'Automatisch', NULL, 'Instappen', 0),
  (40, 'Onboarding', 'Einddatum traject bepalen: 3 maanden na start', 'Ik', NULL, 'Geen', 0),
  (50, 'Tijdens het traject', 'Intake', 'Afspraak', '1 uur', 'Geen', 0),
  (60, 'Tijdens het traject', 'Mail na intake met online dashboard, links en info', 'Ik', '15 minuten', 'Intake', 0),
  (70, 'Tijdens het traject', 'Behandelplan schrijven', 'Ik', '1 uur', 'Geen', 0),
  (80, 'Tijdens het traject', 'Behandelplan opsturen', 'Ik', '5 minuten', 'Geen', 0),
  (90, 'Tijdens het traject', 'Maandreflectie maand 1', 'Automatisch', NULL, 'Start', 30),
  (100, 'Tijdens het traject', 'Vervolgafspraak 1', 'Afspraak', '1 uur', 'Geen', 0),
  (110, 'Tijdens het traject', 'Behandelplan 2.0 schrijven', 'Ik', '1 uur', 'Geen', 0),
  (120, 'Tijdens het traject', 'Behandelplan 2.0 opsturen', 'Ik', '5 minuten', 'Geen', 0),
  (130, 'Tijdens het traject', 'Maandreflectie maand 2', 'Automatisch', NULL, 'Start', 60),
  (140, 'Tijdens het traject', 'Vervolgafspraak 2', 'Afspraak', '1 uur', 'Geen', 0),
  (150, 'Tijdens het traject', 'Behandelplan 3.0 schrijven', 'Ik', '1 uur', 'Geen', 0),
  (160, 'Tijdens het traject', 'Behandelplan 3.0 opsturen', 'Ik', '5 minuten', 'Geen', 0),
  (170, 'Tijdens het traject', 'Maandreflectie maand 3', 'Automatisch', NULL, 'Start', 90),
  (180, 'Afronden en nazorg', 'Bedankmail na het traject', 'Ik', '10 minuten', 'Einde', 0),
  (190, 'Afronden en nazorg', '"Hoe gaat het nu?" via mail of WhatsApp', 'Ik', '10 minuten', 'Einde', 90);

CREATE FUNCTION public.hq_step_date(_anchor text, _offset integer, _created date, _start date, _end date)
RETURNS date LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE _anchor WHEN 'Instappen' THEN _created WHEN 'Start' THEN _start WHEN 'Einde' THEN _end END + _offset
$$;

CREATE FUNCTION public.hq_traject_step_before() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.title := btrim(NEW.title);
  IF NEW.done THEN
    IF TG_OP = 'INSERT' OR NOT OLD.done OR NEW.done_at IS NULL THEN NEW.done_at := now(); END IF;
  ELSE
    NEW.done_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hq_traject_step_before BEFORE INSERT OR UPDATE ON public.hq_traject_steps
  FOR EACH ROW EXECUTE FUNCTION public.hq_traject_step_before();

-- An own step or appointment with a date owns exactly one task; without a date it owns none.
CREATE FUNCTION public.hq_traject_step_sync() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE _wants boolean := NEW.kind IN ('Ik','Afspraak') AND NEW.due_date IS NOT NULL; _task uuid; _first boolean;
BEGIN
  _first := NEW.kind = 'Afspraak' AND NOT EXISTS (
    SELECT 1 FROM public.hq_traject_steps s WHERE s.purchase_id = NEW.purchase_id AND s.kind = 'Afspraak' AND s.position < NEW.position);
  IF _wants AND NEW.task_id IS NULL THEN
    INSERT INTO public.hq_tasks (title, purchase_id, planned_date, estimate, marker, status, from_checklist)
    VALUES (NEW.title, NEW.purchase_id, NEW.due_date, NEW.estimate,
      CASE WHEN NEW.kind <> 'Afspraak' THEN NULL WHEN _first THEN 'Intake' ELSE 'Afspraak' END,
      CASE WHEN NEW.done THEN 'Klaar' ELSE 'To do' END, true)
    RETURNING id INTO _task;
    UPDATE public.hq_traject_steps SET task_id = _task WHERE id = NEW.id;
  ELSIF _wants THEN
    UPDATE public.hq_tasks t SET title = NEW.title, planned_date = NEW.due_date, estimate = NEW.estimate,
      status = CASE WHEN NEW.done THEN 'Klaar' WHEN t.status = 'Klaar' THEN 'To do' ELSE t.status END
    WHERE t.id = NEW.task_id
      AND (t.title, t.planned_date, t.estimate, t.status = 'Klaar') IS DISTINCT FROM (NEW.title, NEW.due_date, NEW.estimate, NEW.done);
  ELSIF NEW.task_id IS NOT NULL THEN
    UPDATE public.hq_traject_steps SET task_id = NULL WHERE id = NEW.id;
    DELETE FROM public.hq_tasks WHERE id = NEW.task_id;
  END IF;
  -- Steps planned on the day of the intake follow the first appointment.
  IF TG_OP = 'UPDATE' AND _first AND NEW.due_date IS NOT NULL AND NEW.due_date IS DISTINCT FROM OLD.due_date THEN
    UPDATE public.hq_traject_steps s SET due_date = NEW.due_date + s.offset_days
    WHERE s.purchase_id = NEW.purchase_id AND s.anchor = 'Intake' AND NOT s.done AND s.id <> NEW.id
      AND (s.due_date IS NULL OR s.due_date = OLD.due_date + s.offset_days);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER hq_traject_step_sync AFTER INSERT OR UPDATE ON public.hq_traject_steps
  FOR EACH ROW EXECUTE FUNCTION public.hq_traject_step_sync();

CREATE FUNCTION public.hq_task_to_traject_step() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.hq_traject_steps s SET done = (NEW.status = 'Klaar'), due_date = NEW.planned_date
  WHERE s.task_id = NEW.id AND (s.done, s.due_date) IS DISTINCT FROM ((NEW.status = 'Klaar'), NEW.planned_date);
  RETURN NULL;
END $$;
CREATE TRIGGER hq_task_to_traject_step AFTER UPDATE OF status, planned_date ON public.hq_tasks
  FOR EACH ROW EXECUTE FUNCTION public.hq_task_to_traject_step();

-- Deleting the task of a step puts that step back on "still to plan".
CREATE FUNCTION public.hq_task_unplans_traject_step() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.hq_traject_steps s SET due_date = NULL, task_id = NULL WHERE s.task_id = OLD.id;
  RETURN OLD;
END $$;
CREATE TRIGGER hq_task_unplans_traject_step BEFORE DELETE ON public.hq_tasks
  FOR EACH ROW EXECUTE FUNCTION public.hq_task_unplans_traject_step();

-- Steps that follow the start or end date move with it, unless Danique moved them herself.
CREATE FUNCTION public.hq_purchase_moves_traject_steps() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.hq_traject_steps s
  SET due_date = public.hq_step_date(s.anchor, s.offset_days, NULL, NEW.start_date, NEW.end_date)
  WHERE s.purchase_id = NEW.id AND NOT s.done AND s.anchor IN ('Start','Einde')
    AND s.due_date IS NOT DISTINCT FROM public.hq_step_date(s.anchor, s.offset_days, NULL, OLD.start_date, OLD.end_date)
    AND s.due_date IS DISTINCT FROM public.hq_step_date(s.anchor, s.offset_days, NULL, NEW.start_date, NEW.end_date);
  RETURN NULL;
END $$;
CREATE TRIGGER hq_purchase_moves_traject_steps AFTER UPDATE OF start_date, end_date ON public.hq_purchases
  FOR EACH ROW EXECUTE FUNCTION public.hq_purchase_moves_traject_steps();

REVOKE EXECUTE ON FUNCTION public.hq_traject_step_before(), public.hq_traject_step_sync(), public.hq_task_to_traject_step(), public.hq_task_unplans_traject_step(), public.hq_purchase_moves_traject_steps() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.hq_create_checklist(_purchase uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE p public.hq_purchases; i public.hq_checklist_items; _today date := (now() AT TIME ZONE 'Europe/Amsterdam')::date;
  _start date; _end date; _list text; _n integer := 0; _k integer; _base date;
BEGIN
  SELECT * INTO p FROM public.hq_purchases WHERE id = _purchase;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aankoop niet gevonden'; END IF;
  -- The hormone trajectory has its own fixed checklist, made once per purchase.
  IF p.offer = 'Hormoontraject' THEN
    IF EXISTS (SELECT 1 FROM public.hq_traject_steps WHERE purchase_id = _purchase) THEN RETURN 0; END IF;
    INSERT INTO public.hq_traject_steps (purchase_id, position, phase, title, kind, estimate, anchor, offset_days, due_date)
    SELECT _purchase, row_number() OVER (ORDER BY t.position, t.id), t.phase, t.title, t.kind, t.estimate, t.anchor, t.offset_days,
      public.hq_step_date(t.anchor, t.offset_days, _today, p.start_date, p.end_date)
    FROM public.hq_traject_template t ORDER BY t.position, t.id;
    GET DIAGNOSTICS _n = ROW_COUNT;
    RETURN _n;
  END IF;
  IF EXISTS (SELECT 1 FROM public.hq_tasks WHERE purchase_id = _purchase AND from_checklist) THEN RETURN 0; END IF;
  _list := CASE WHEN p.offer = 'Losse 1:1 call' THEN 'Losse call' ELSE 'Traject' END;
  _start := COALESCE(CASE WHEN _list = 'Losse call' THEN (p.next_appointment AT TIME ZONE 'Europe/Amsterdam')::date END, p.start_date, _today);
  _end := GREATEST(COALESCE(p.end_date, _start), _start);
  FOR i IN SELECT * FROM public.hq_checklist_items WHERE list = _list AND active ORDER BY position, id LOOP
    IF i.anchor = 'Afspraken' THEN
      FOR _k IN 2..p.total_sessions LOOP
        INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date, marker, optional, from_checklist)
        VALUES (i.title || ' ' || _k || ' van ' || p.total_sessions, p.client_id, p.id,
          _start + ((_end - _start) * (_k - 1) / p.total_sessions) + i.offset_days, i.marker, i.optional, true);
        _n := _n + 1;
      END LOOP;
    ELSE
      -- A follow-up task that already exists for this purchase is not added a second time.
      IF EXISTS (SELECT 1 FROM public.hq_tasks t WHERE t.purchase_id = p.id AND t.title = i.title) THEN CONTINUE; END IF;
      _base := CASE i.anchor WHEN 'Aanmaak' THEN _today WHEN 'Start' THEN _start WHEN 'Halverwege' THEN _start + (_end - _start) / 2 ELSE _end END;
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date, marker, optional, from_checklist)
      VALUES (i.title, p.client_id, p.id, _base + i.offset_days, i.marker, i.optional, true);
      _n := _n + 1;
    END IF;
  END LOOP;
  RETURN _n;
END $function$;

CREATE OR REPLACE FUNCTION public.hq_aftercare_sync()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE p record; _today date := (now() AT TIME ZONE 'Europe/Amsterdam')::date; _n integer := 0; _new integer;
BEGIN
  FOR p IN SELECT pu.id, pu.client_id, pu.end_date FROM public.hq_purchases pu JOIN public.hq_clients c ON c.id = pu.client_id
    WHERE pu.offer <> 'Losse 1:1 call' AND pu.end_date IS NOT NULL AND c.status <> 'Gearchiveerd'
      AND NOT EXISTS (SELECT 1 FROM public.hq_aftercare a WHERE a.purchase_id = pu.id)
  LOOP
    INSERT INTO public.hq_aftercare (purchase_id) VALUES (p.id) ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS _new = ROW_COUNT;
    IF _new = 0 THEN CONTINUE; END IF;
    -- A purchase with the fixed trajectory checklist already has its own follow-up steps.
    IF EXISTS (SELECT 1 FROM public.hq_traject_steps s WHERE s.purchase_id = p.id) THEN CONTINUE; END IF;
    IF p.end_date + 30 >= _today AND NOT EXISTS (SELECT 1 FROM public.hq_tasks t WHERE t.purchase_id = p.id AND t.title ILIKE '%1 maand%') THEN
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date) VALUES ('Opvolging na 1 maand', p.client_id, p.id, p.end_date + 30);
      _n := _n + 1;
    END IF;
    IF p.end_date + 90 >= _today AND NOT EXISTS (SELECT 1 FROM public.hq_tasks t WHERE t.purchase_id = p.id AND t.title ILIKE '%3 maanden%') THEN
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date) VALUES ('Opvolging na 3 maanden', p.client_id, p.id, p.end_date + 90);
      _n := _n + 1;
    END IF;
  END LOOP;
  RETURN _n;
END $function$;