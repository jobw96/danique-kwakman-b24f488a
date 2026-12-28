CREATE TABLE public.hq_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.hq_mb_sources (
  kind text NOT NULL CHECK (kind IN ('Tag','Lijst')),
  mb_id bigint NOT NULL,
  name text NOT NULL DEFAULT '',
  download_id uuid REFERENCES public.hq_downloads(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, mb_id)
);
CREATE TABLE public.hq_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  email text UNIQUE CHECK (email IS NULL OR (email = lower(btrim(email)) AND char_length(email) <= 254 AND email LIKE '%_@_%._%')),
  instagram text NOT NULL DEFAULT '' CHECK (char_length(instagram) <= 60),
  source text NOT NULL DEFAULT 'Handmatig' CHECK (source IN ('MailBlue','Website','Instagram-DM','Handmatig')),
  interest text CHECK (interest IN ('Hormoontraject','Mommy (to be)','Darmtraject','Bloedsuikertraject','Maandbegeleiding','Groep','Losse 1:1 call')),
  warmth text NOT NULL DEFAULT 'Koud' CHECK (warmth IN ('Koud','Lauw','Warm','Heet')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','Klant geworden','Afgesloten')),
  follow_up date,
  client_id uuid REFERENCES public.hq_clients(id) ON DELETE SET NULL,
  mb_contact_id bigint UNIQUE,
  last_activity timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_leads_status_idx ON public.hq_leads(status, follow_up, last_activity DESC, id);
CREATE INDEX hq_leads_client_idx ON public.hq_leads(client_id);
CREATE TABLE public.hq_lead_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.hq_leads(id) ON DELETE CASCADE,
  download_id uuid NOT NULL REFERENCES public.hq_downloads(id) ON DELETE CASCADE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lead_id, download_id)
);
CREATE INDEX hq_lead_downloads_download_idx ON public.hq_lead_downloads(download_id);
CREATE TABLE public.hq_lead_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.hq_leads(id) ON DELETE CASCADE,
  contact_date date NOT NULL,
  channel text NOT NULL CHECK (channel IN ('Instagram-DM','E-mail','WhatsApp','Telefoon','Kennismaking','Anders')),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_lead_contacts_lead_idx ON public.hq_lead_contacts(lead_id, contact_date DESC, id);
CREATE TABLE public.hq_mb_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  synced_at timestamptz
);
INSERT INTO public.hq_mb_state (singleton) VALUES (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_downloads, public.hq_leads, public.hq_lead_downloads, public.hq_lead_contacts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.hq_mb_sources, public.hq_mb_state TO authenticated;
GRANT ALL ON public.hq_downloads, public.hq_mb_sources, public.hq_leads, public.hq_lead_downloads, public.hq_lead_contacts, public.hq_mb_state TO service_role;

ALTER TABLE public.hq_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_mb_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_lead_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_lead_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_mb_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY hq_downloads_all ON public.hq_downloads FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_sources_read ON public.hq_mb_sources FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_sources_create ON public.hq_mb_sources FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_sources_edit ON public.hq_mb_sources FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_leads_all ON public.hq_leads FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_lead_downloads_all ON public.hq_lead_downloads FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_lead_contacts_all ON public.hq_lead_contacts FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_state_read ON public.hq_mb_state FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_state_create ON public.hq_mb_state FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_mb_state_edit ON public.hq_mb_state FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

-- A lead whose e-mail address becomes a client counts as converted, however the client was created.
CREATE FUNCTION public.hq_lead_follows_client() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.hq_leads l SET client_id = NEW.id, status = 'Klant geworden', updated_at = now()
    WHERE l.email = NEW.email AND l.client_id IS NULL;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.hq_lead_follows_client() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER hq_client_converts_lead AFTER INSERT OR UPDATE OF email ON public.hq_clients
  FOR EACH ROW EXECUTE FUNCTION public.hq_lead_follows_client();

-- Adds download requests from MailBlue. Safe to run again: one lead per contact and e-mail, one row per download.
CREATE FUNCTION public.hq_leads_import(_rows jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE x jsonb; _lead uuid; _email text; _contact bigint; _at timestamptz; _client uuid;
  _leads integer := 0; _requests integer := 0; _n integer;
BEGIN
  FOR x IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    _email := NULLIF(lower(btrim(x->>'email')), '');
    _contact := (x->>'contact_id')::bigint;
    _at := (x->>'requested_at')::timestamptz;
    IF _email IS NULL OR _email NOT LIKE '%_@_%._%' OR char_length(_email) > 254 THEN CONTINUE; END IF;
    SELECT l.id INTO _lead FROM public.hq_leads l WHERE l.mb_contact_id = _contact OR l.email = _email
      ORDER BY (l.email = _email) DESC LIMIT 1;
    IF _lead IS NULL THEN
      SELECT c.id INTO _client FROM public.hq_clients c WHERE c.email = _email;
      INSERT INTO public.hq_leads (name, email, instagram, source, mb_contact_id, client_id, status, last_activity, created_at)
      VALUES (left(COALESCE(NULLIF(btrim(x->>'name'), ''), _email), 120), _email, left(COALESCE(x->>'instagram', ''), 60), 'MailBlue',
        _contact, _client, CASE WHEN _client IS NULL THEN 'Open' ELSE 'Klant geworden' END, _at, _at)
      RETURNING id INTO _lead;
      _leads := _leads + 1;
    ELSE
      UPDATE public.hq_leads l SET
        mb_contact_id = COALESCE(l.mb_contact_id, CASE WHEN NOT EXISTS (SELECT 1 FROM public.hq_leads o WHERE o.mb_contact_id = _contact) THEN _contact END),
        instagram = CASE WHEN l.instagram = '' THEN left(COALESCE(x->>'instagram', ''), 60) ELSE l.instagram END
      WHERE l.id = _lead;
    END IF;
    INSERT INTO public.hq_lead_downloads (lead_id, download_id, requested_at)
    VALUES (_lead, (x->>'download_id')::uuid, _at)
    ON CONFLICT (lead_id, download_id) DO UPDATE SET requested_at = LEAST(public.hq_lead_downloads.requested_at, EXCLUDED.requested_at)
      WHERE public.hq_lead_downloads.requested_at > EXCLUDED.requested_at;
    GET DIAGNOSTICS _n = ROW_COUNT;
    IF _n = 1 THEN
      _requests := _requests + 1;
      UPDATE public.hq_leads l SET last_activity = GREATEST(l.last_activity, _at) WHERE l.id = _lead;
    END IF;
  END LOOP;
  RETURN jsonb_build_object('leads', _leads, 'requests', _requests);
END $$;
REVOKE EXECUTE ON FUNCTION public.hq_leads_import(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hq_leads_import(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hq_save_week_review(_week_start date, _source text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _from timestamptz := (_week_start::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _to timestamptz := ((_week_start + 7)::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _summary jsonb; _created integer;
BEGIN
  SELECT jsonb_build_object(
    'nieuwe_klanten', (SELECT count(*) FROM public.hq_clients WHERE created_at >= _from AND created_at < _to),
    'nieuwe_leads', (SELECT count(*) FROM public.hq_leads WHERE created_at >= _from AND created_at < _to),
    'leads_open', (SELECT count(*) FROM public.hq_leads WHERE status = 'Open'),
    'klanten_nieuw', (SELECT count(*) FROM public.hq_clients WHERE status = 'Nieuw'),
    'klanten_actief', (SELECT count(*) FROM public.hq_clients WHERE status = 'Actief'),
    'klanten_nazorg', (SELECT count(*) FROM public.hq_clients WHERE status = 'Nazorg'),
    'nieuwe_aankopen', (SELECT count(*) FROM public.hq_purchases WHERE created_at >= _from AND created_at < _to),
    'betaling_openstaand', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Openstaand'),
    'betaling_deels', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Deels betaald'),
    'betaling_mislukt', (SELECT count(*) FROM public.hq_purchases WHERE payment_status = 'Mislukt'),
    'ontvangen_incl', (SELECT COALESCE(sum(amount_incl), 0) FROM public.hq_pp_orders WHERE mode = 'live' AND status = 'Betaald' AND paid_at >= _from AND paid_at < _to),
    'ontvangen_excl', (SELECT COALESCE(sum(amount_excl), 0) FROM public.hq_pp_orders WHERE mode = 'live' AND status = 'Betaald' AND paid_at >= _from AND paid_at < _to),
    'verwacht_incl', (SELECT COALESCE(sum(s.amount_incl), 0) FROM public.hq_pp_subscriptions s, unnest(s.upcoming) d WHERE s.mode = 'live' AND d >= _week_start + 7 AND d < _week_start + 14),
    'verwacht_excl', (SELECT COALESCE(sum(s.amount_excl), 0) FROM public.hq_pp_subscriptions s, unnest(s.upcoming) d WHERE s.mode = 'live' AND d >= _week_start + 7 AND d < _week_start + 14),
    'afspraken_gepland', (SELECT count(*) FROM public.hq_tasks WHERE marker IS NOT NULL AND planned_date >= _week_start AND planned_date < _week_start + 7),
    'afspraken_gedaan', (SELECT count(*) FROM public.hq_tasks WHERE marker IS NOT NULL AND status = 'Klaar' AND planned_date >= _week_start AND planned_date < _week_start + 7),
    'taken_afgerond', (SELECT count(*) FROM public.hq_tasks WHERE completed_at >= _from AND completed_at < _to),
    'taken_open', (SELECT count(*) FROM public.hq_tasks WHERE status <> 'Klaar' AND planned_date >= _week_start AND planned_date < _week_start + 7)
  ) INTO _summary;
  INSERT INTO public.hq_week_reviews (week_start, source, summary) VALUES (_week_start, _source, _summary) ON CONFLICT (week_start) DO NOTHING;
  GET DIAGNOSTICS _created = ROW_COUNT;
  RETURN jsonb_build_object('created', _created = 1);
END $$;