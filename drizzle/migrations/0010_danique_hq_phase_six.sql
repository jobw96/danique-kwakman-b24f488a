ALTER TABLE public.hq_leads
  ADD COLUMN channel text CHECK (channel IN ('Website','Instagram','Doorverwijzing','Gratis download','Anders')),
  ADD COLUMN intro_date date,
  ADD COLUMN lost_reason text NOT NULL DEFAULT '' CHECK (char_length(lost_reason) <= 120);
UPDATE public.hq_leads SET channel = CASE source WHEN 'MailBlue' THEN 'Gratis download' WHEN 'Website' THEN 'Website' WHEN 'Instagram-DM' THEN 'Instagram' ELSE 'Anders' END WHERE channel IS NULL;
CREATE FUNCTION public.hq_lead_channel() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.channel := COALESCE(NEW.channel, CASE NEW.source WHEN 'MailBlue' THEN 'Gratis download' WHEN 'Website' THEN 'Website' WHEN 'Instagram-DM' THEN 'Instagram' ELSE 'Anders' END);
  RETURN NEW;
END $$;
CREATE TRIGGER hq_lead_channel BEFORE INSERT ON public.hq_leads FOR EACH ROW EXECUTE FUNCTION public.hq_lead_channel();

ALTER TABLE public.hq_clients
  ADD COLUMN channel text CHECK (channel IN ('Website','Instagram','Doorverwijzing','Gratis download','Anders')),
  ADD COLUMN review_asked_on date,
  ADD COLUMN review_received boolean NOT NULL DEFAULT false;

ALTER TABLE public.hq_pots ADD COLUMN monthly numeric(10,2) NOT NULL DEFAULT 0 CHECK (monthly >= 0);

CREATE TABLE public.hq_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  capacity integer NOT NULL DEFAULT 0 CHECK (capacity BETWEEN 0 AND 500),
  tax_percent numeric(5,2) NOT NULL DEFAULT 0 CHECK (tax_percent BETWEEN 0 AND 100),
  mail_enabled boolean NOT NULL DEFAULT true,
  mail_days smallint[] NOT NULL DEFAULT '{1,2,3,4,5}' CHECK (mail_days <@ ARRAY[1,2,3,4,5,6,7]::smallint[]),
  mail_hour smallint NOT NULL DEFAULT 7 CHECK (mail_hour BETWEEN 0 AND 23),
  mail_sent_on date
);
INSERT INTO public.hq_settings (singleton) VALUES (true);

CREATE TABLE public.hq_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.hq_clients(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('Bloedonderzoek','Ontlastingsonderzoek','Glucosesensor','Braverman','Anders')),
  requested_on date NOT NULL,
  kit_sent_on date,
  returned_on date,
  result_in_on date,
  discussed_on date,
  invoice_received_on date,
  invoice_paid_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_tests_client_idx ON public.hq_tests(client_id, requested_on DESC);
CREATE INDEX hq_tests_open_idx ON public.hq_tests(discussed_on, requested_on);

CREATE TABLE public.hq_aftercare (
  purchase_id uuid PRIMARY KEY REFERENCES public.hq_purchases(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.hq_vat_returns (
  quarter text PRIMARY KEY CHECK (quarter ~ '^\d{4}-Q[1-4]$'),
  filed_on date NOT NULL
);

GRANT SELECT, UPDATE ON public.hq_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_tests, public.hq_vat_returns TO authenticated;
GRANT SELECT, INSERT ON public.hq_aftercare TO authenticated;
GRANT ALL ON public.hq_settings, public.hq_tests, public.hq_aftercare, public.hq_vat_returns TO service_role;
ALTER TABLE public.hq_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_aftercare ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_vat_returns ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_settings_read ON public.hq_settings FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_settings_edit ON public.hq_settings FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_tests_all ON public.hq_tests FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_vat_returns_all ON public.hq_vat_returns FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_aftercare_read ON public.hq_aftercare FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_aftercare_create ON public.hq_aftercare FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));

-- Follow-up tasks once per traject, and only where no such task exists yet.
CREATE FUNCTION public.hq_aftercare_sync() RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p record; _today date := (now() AT TIME ZONE 'Europe/Amsterdam')::date; _n integer := 0; _new integer;
BEGIN
  FOR p IN SELECT pu.id, pu.client_id, pu.end_date FROM public.hq_purchases pu JOIN public.hq_clients c ON c.id = pu.client_id
    WHERE pu.offer <> 'Losse 1:1 call' AND pu.end_date IS NOT NULL AND c.status <> 'Gearchiveerd'
      AND NOT EXISTS (SELECT 1 FROM public.hq_aftercare a WHERE a.purchase_id = pu.id)
  LOOP
    INSERT INTO public.hq_aftercare (purchase_id) VALUES (p.id) ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS _new = ROW_COUNT;
    IF _new = 0 THEN CONTINUE; END IF;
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
END $$;

CREATE OR REPLACE FUNCTION public.hq_create_checklist(_purchase uuid) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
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
      -- A follow-up task that already exists for this purchase is not added a second time.
      IF EXISTS (SELECT 1 FROM public.hq_tasks t WHERE t.purchase_id = p.id AND t.title = i.title) THEN CONTINUE; END IF;
      _base := CASE i.anchor WHEN 'Aanmaak' THEN _today WHEN 'Start' THEN _start WHEN 'Halverwege' THEN _start + (_end - _start) / 2 ELSE _end END;
      INSERT INTO public.hq_tasks (title, client_id, purchase_id, planned_date, marker, optional, from_checklist)
      VALUES (i.title, p.client_id, p.id, _base + i.offset_days, i.marker, i.optional, true);
      _n := _n + 1;
    END IF;
  END LOOP;
  RETURN _n;
END $$;