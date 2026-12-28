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
    -- Steps on the day of the intake start on the date of the first appointment.
    UPDATE public.hq_traject_steps s SET due_date = f.due_date + s.offset_days
    FROM (SELECT due_date FROM public.hq_traject_steps WHERE purchase_id = _purchase AND kind = 'Afspraak' ORDER BY position LIMIT 1) f
    WHERE s.purchase_id = _purchase AND s.anchor = 'Intake' AND f.due_date IS NOT NULL;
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