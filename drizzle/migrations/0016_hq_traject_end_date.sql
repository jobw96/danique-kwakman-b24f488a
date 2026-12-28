CREATE OR REPLACE FUNCTION public.hq_traject_months(_offer text)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE _offer WHEN 'Hormoontraject' THEN 3 WHEN 'Mommy (to be)' THEN 5 WHEN 'Darmtraject' THEN 6 END
$$;

CREATE OR REPLACE FUNCTION public.hq_traject_end(_offer text, _start date)
RETURNS date LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT (_start + make_interval(months => public.hq_traject_months(_offer)))::date
$$;

-- A trajectory with a fixed checklist gets its end date from HQ; a date Danique typed herself stays.
CREATE OR REPLACE FUNCTION public.hq_purchase_end_date()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF public.hq_traject_months(NEW.offer) IS NULL OR NEW.start_date IS NULL THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.hq_traject_steps WHERE purchase_id = NEW.id) THEN RETURN NEW; END IF;
  IF NEW.end_date IS NULL THEN
    NEW.end_date := public.hq_traject_end(NEW.offer, NEW.start_date);
  ELSIF NEW.end_date IS NOT DISTINCT FROM OLD.end_date
    AND OLD.start_date IS NOT NULL
    AND (NEW.start_date <> OLD.start_date OR NEW.offer <> OLD.offer)
    AND OLD.end_date = public.hq_traject_end(OLD.offer, OLD.start_date) THEN
    NEW.end_date := public.hq_traject_end(NEW.offer, NEW.start_date);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS hq_purchase_end_date ON public.hq_purchases;
CREATE TRIGGER hq_purchase_end_date BEFORE UPDATE ON public.hq_purchases
FOR EACH ROW EXECUTE FUNCTION public.hq_purchase_end_date();

DELETE FROM public.hq_traject_template WHERE title LIKE 'Einddatum traject bepalen%';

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
  -- These trajectories have their own fixed checklist, made once per purchase.
  IF p.offer IN ('Hormoontraject', 'Mommy (to be)', 'Darmtraject') THEN
    IF EXISTS (SELECT 1 FROM public.hq_traject_steps WHERE purchase_id = _purchase) THEN RETURN 0; END IF;
    -- HQ sets the end date itself: 3, 5 or 6 months after the start.
    IF p.end_date IS NULL AND p.start_date IS NOT NULL THEN
      UPDATE public.hq_purchases SET end_date = public.hq_traject_end(p.offer, p.start_date) WHERE id = _purchase;
      SELECT * INTO p FROM public.hq_purchases WHERE id = _purchase;
    END IF;
    INSERT INTO public.hq_traject_steps (purchase_id, position, phase, title, kind, estimate, anchor, offset_days, optional, due_date)
    SELECT _purchase, row_number() OVER (ORDER BY t.position, t.id), t.phase, t.title, t.kind, t.estimate, t.anchor, t.offset_days, t.optional,
      public.hq_step_date(t.anchor, t.offset_days, _today, p.start_date, p.end_date)
    FROM public.hq_traject_template t WHERE t.offer = p.offer ORDER BY t.position, t.id;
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
      IF EXISTS (SELECT 1 FROM public.hq_tasks t WHERE t.purchase_id = p.id AND t.title = i.title) THEN CONTINUE; END IF;
      _base := CASE i.anchor WHEN 'Aanmaak' THEN _today WHEN 'Start' THEN _start WHEN 'Halverwege' THEN _start + (_end - _start) / 2 ELSE _end END;
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date, marker, optional, from_checklist)
      VALUES (i.title, p.client_id, p.id, _base + i.offset_days, i.marker, i.optional, true);
      _n := _n + 1;
    END IF;
  END LOOP;
  RETURN _n;
END $function$;