CREATE TABLE public.hq_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  client_id uuid REFERENCES public.hq_clients(id) ON DELETE CASCADE,
  purchase_id uuid REFERENCES public.hq_purchases(id) ON DELETE CASCADE,
  planned_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam')::date),
  deadline date,
  estimate text CHECK (estimate IN ('5 minuten','15 minuten','30 minuten','45 minuten','1 uur','1,5 uur','2+ uur')),
  status text NOT NULL DEFAULT 'To do' CHECK (status IN ('To do','Mee bezig','Wachten','Klaar')),
  marker text CHECK (marker IN ('Intake','Afspraak','Evaluatie')),
  optional boolean NOT NULL DEFAULT false,
  from_checklist boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_tasks_client_idx ON public.hq_tasks (client_id);
CREATE INDEX hq_tasks_purchase_idx ON public.hq_tasks (purchase_id);
CREATE INDEX hq_tasks_planned_idx ON public.hq_tasks (planned_date, id);
CREATE INDEX hq_tasks_deadline_idx ON public.hq_tasks (deadline) WHERE status <> 'Klaar';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_tasks TO authenticated;
GRANT ALL ON public.hq_tasks TO service_role;
ALTER TABLE public.hq_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_tasks_read ON public.hq_tasks FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_tasks_create ON public.hq_tasks FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_tasks_edit ON public.hq_tasks FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_tasks_delete ON public.hq_tasks FOR DELETE TO authenticated USING ((SELECT public.hq_has_access()));

CREATE FUNCTION public.hq_task_before() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _client uuid;
BEGIN
  NEW.updated_at := now();
  NEW.title := btrim(NEW.title);
  IF NEW.purchase_id IS NOT NULL THEN
    SELECT client_id INTO _client FROM public.hq_purchases WHERE id = NEW.purchase_id;
    IF _client IS NULL THEN RAISE EXCEPTION 'Aankoop niet gevonden'; END IF;
    NEW.client_id := _client;
  END IF;
  IF NEW.status = 'Klaar' THEN
    IF TG_OP = 'INSERT' OR OLD.status <> 'Klaar' OR NEW.completed_at IS NULL THEN NEW.completed_at := now(); END IF;
  ELSE
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hq_task_before BEFORE INSERT OR UPDATE ON public.hq_tasks FOR EACH ROW EXECUTE FUNCTION public.hq_task_before();

CREATE TABLE public.hq_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list text NOT NULL CHECK (list IN ('Traject','Losse call')),
  position integer NOT NULL DEFAULT 0,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  anchor text NOT NULL CHECK (anchor IN ('Aanmaak','Start','Halverwege','Einde','Afspraken')),
  offset_days integer NOT NULL DEFAULT 0 CHECK (offset_days BETWEEN -365 AND 365),
  marker text CHECK (marker IN ('Intake','Afspraak','Evaluatie')),
  optional boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_checklist_items_list_idx ON public.hq_checklist_items (list, position, id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_checklist_items TO authenticated;
GRANT ALL ON public.hq_checklist_items TO service_role;
ALTER TABLE public.hq_checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_checklist_read ON public.hq_checklist_items FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_checklist_create ON public.hq_checklist_items FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_checklist_edit ON public.hq_checklist_items FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_checklist_delete ON public.hq_checklist_items FOR DELETE TO authenticated USING ((SELECT public.hq_has_access()));

INSERT INTO public.hq_checklist_items (list, position, title, anchor, offset_days, marker, optional) VALUES
  ('Traject', 10, 'Kennismaking gevoerd', 'Aanmaak', 0, NULL, false),
  ('Traject', 20, 'Opvolging na kennismaking', 'Aanmaak', 3, NULL, false),
  ('Traject', 30, 'Start traject: welkom en praktische informatie', 'Start', 0, NULL, false),
  ('Traject', 40, 'Formulieren en 5 dagen voeding binnen voor de intake', 'Start', -2, NULL, false),
  ('Traject', 50, 'Intake', 'Start', 0, 'Intake', false),
  ('Traject', 60, 'Onderzoek Salt', 'Start', 0, NULL, true),
  ('Traject', 70, 'Onderzoek ontlasting', 'Start', 0, NULL, true),
  ('Traject', 80, 'Onderzoek sensor', 'Start', 0, NULL, true),
  ('Traject', 90, 'Onderzoek Braverman', 'Start', 0, NULL, true),
  ('Traject', 100, 'Afspraak', 'Afspraken', 0, 'Afspraak', false),
  ('Traject', 110, 'Evaluatie halverwege', 'Halverwege', 0, 'Evaluatie', false),
  ('Traject', 120, 'Traject afronden', 'Einde', 0, NULL, false),
  ('Traject', 130, 'Betaling controleren', 'Einde', 0, NULL, false),
  ('Traject', 140, 'Nazorg inplannen', 'Einde', 0, NULL, false),
  ('Traject', 150, 'Review vragen', 'Einde', 7, NULL, false),
  ('Traject', 160, 'Opvolging na 1 maand', 'Einde', 30, NULL, false),
  ('Traject', 170, 'Opvolging na 3 maanden', 'Einde', 90, NULL, false),
  ('Losse call', 10, 'Betaling ontvangen', 'Aanmaak', 0, NULL, false),
  ('Losse call', 20, 'Call ingepland', 'Aanmaak', 0, NULL, false),
  ('Losse call', 30, 'Call voorbereid', 'Start', -1, NULL, false),
  ('Losse call', 40, 'Call gevoerd', 'Start', 0, 'Afspraak', false),
  ('Losse call', 50, 'Samenvatting gestuurd', 'Start', 1, NULL, false),
  ('Losse call', 60, 'Opvolging na een week', 'Start', 7, NULL, false);

CREATE FUNCTION public.hq_create_checklist(_purchase uuid) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.hq_purchases; i public.hq_checklist_items; _today date := (now() AT TIME ZONE 'Europe/Amsterdam')::date;
  _start date; _end date; _list text; _n integer := 0; _k integer; _base date;
BEGIN
  SELECT * INTO p FROM public.hq_purchases WHERE id = _purchase;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aankoop niet gevonden'; END IF;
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
      _base := CASE i.anchor WHEN 'Aanmaak' THEN _today WHEN 'Start' THEN _start WHEN 'Halverwege' THEN _start + (_end - _start) / 2 ELSE _end END;
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date, marker, optional, from_checklist)
      VALUES (i.title, p.client_id, p.id, _base + i.offset_days, i.marker, i.optional, true);
      _n := _n + 1;
    END IF;
  END LOOP;
  RETURN _n;
END $$;

CREATE TABLE public.hq_weeks (
  week_start date PRIMARY KEY CHECK (extract(isodow FROM week_start) = 1),
  source text NOT NULL CHECK (source IN ('Automatisch','Handmatig')),
  moved_tasks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.hq_weeks TO authenticated;
GRANT ALL ON public.hq_weeks TO service_role;
ALTER TABLE public.hq_weeks ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_weeks_read ON public.hq_weeks FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_weeks_create ON public.hq_weeks FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_weeks_edit ON public.hq_weeks FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

CREATE FUNCTION public.hq_plan_week(_week_start date, _source text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _created integer; _moved integer;
BEGIN
  INSERT INTO public.hq_weeks (week_start, source) VALUES (_week_start, _source) ON CONFLICT (week_start) DO NOTHING;
  GET DIAGNOSTICS _created = ROW_COUNT;
  IF _created = 0 THEN RETURN jsonb_build_object('created', false, 'moved', 0); END IF;
  UPDATE public.hq_tasks SET planned_date = _week_start
    WHERE status <> 'Klaar' AND planned_date >= _week_start - 7 AND planned_date < _week_start;
  GET DIAGNOSTICS _moved = ROW_COUNT;
  UPDATE public.hq_weeks SET moved_tasks = _moved WHERE week_start = _week_start;
  RETURN jsonb_build_object('created', true, 'moved', _moved);
END $$;

CREATE TABLE public.hq_week_reviews (
  week_start date PRIMARY KEY CHECK (extract(isodow FROM week_start) = 1),
  source text NOT NULL CHECK (source IN ('Automatisch','Handmatig')),
  summary jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.hq_week_reviews TO authenticated;
GRANT ALL ON public.hq_week_reviews TO service_role;
ALTER TABLE public.hq_week_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_week_reviews_read ON public.hq_week_reviews FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_week_reviews_create ON public.hq_week_reviews FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));

CREATE FUNCTION public.hq_save_week_review(_week_start date, _source text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _from timestamptz := (_week_start::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _to timestamptz := ((_week_start + 7)::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _summary jsonb; _created integer;
BEGIN
  SELECT jsonb_build_object(
    'nieuwe_klanten', (SELECT count(*) FROM public.hq_clients WHERE created_at >= _from AND created_at < _to),
    'klanten_nieuw', (SELECT count(*) FROM public.hq_clients WHERE status = 'Nieuw'),
    'klanten_actief', (SELECT count(*) FROM public.hq_clients WHERE status = 'Actief'),
    'klanten_nazorg', (SELECT count(*) FROM public.hq_clients WHERE status = 'Nazorg'),
    'nieuwe_aankopen', (SELECT count(*) FROM public.hq_purchases WHERE created_at >= _from AND created_at < _to),
    'betaling_openstaand', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Openstaand'),
    'betaling_deels', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Deels betaald'),
    'betaling_mislukt', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Mislukt'),
    'afspraken_gepland', (SELECT count(*) FROM public.hq_tasks WHERE marker IS NOT NULL AND planned_date >= _week_start AND planned_date < _week_start + 7),
    'afspraken_gedaan', (SELECT count(*) FROM public.hq_tasks WHERE marker IS NOT NULL AND status = 'Klaar' AND planned_date >= _week_start AND planned_date < _week_start + 7),
    'taken_afgerond', (SELECT count(*) FROM public.hq_tasks WHERE completed_at >= _from AND completed_at < _to),
    'taken_open', (SELECT count(*) FROM public.hq_tasks WHERE status <> 'Klaar' AND planned_date >= _week_start AND planned_date < _week_start + 7)
  ) INTO _summary;
  INSERT INTO public.hq_week_reviews (week_start, source, summary) VALUES (_week_start, _source, _summary) ON CONFLICT (week_start) DO NOTHING;
  GET DIAGNOSTICS _created = ROW_COUNT;
  RETURN jsonb_build_object('created', _created = 1);
END $$;

REVOKE EXECUTE ON FUNCTION public.hq_create_checklist(uuid), public.hq_plan_week(date, text), public.hq_save_week_review(date, text), public.hq_task_before() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hq_create_checklist(uuid), public.hq_plan_week(date, text), public.hq_save_week_review(date, text) TO authenticated, service_role;