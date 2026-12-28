CREATE TABLE public.hq_ig_token (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  token text NOT NULL,
  seed_hash text NOT NULL,
  expires_at timestamptz,
  refreshed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.hq_ig_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  username text NOT NULL DEFAULT '',
  followers integer,
  goal integer NOT NULL DEFAULT 5000 CHECK (goal BETWEEN 1 AND 10000000),
  token_kind text NOT NULL DEFAULT '' CHECK (token_kind IN ('', 'Instagram', 'Meta')),
  token_expires_at timestamptz,
  problem text NOT NULL DEFAULT '' CHECK (problem IN ('', 'Koppeling', 'Anders')),
  synced_at timestamptz
);
INSERT INTO public.hq_ig_state (singleton) VALUES (true);
CREATE TABLE public.hq_ig_days (
  day date PRIMARY KEY,
  followers integer NOT NULL CHECK (followers >= 0)
);
CREATE TABLE public.hq_ig_weeks (
  week_start date PRIMARY KEY,
  reach integer,
  views integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.hq_ig_posts (
  media_id text PRIMARY KEY,
  posted_at timestamptz NOT NULL,
  kind text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  permalink text NOT NULL DEFAULT '',
  likes integer, comments integer, saves integer, shares integer, reach integer, views integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_ig_posts_posted_idx ON public.hq_ig_posts(posted_at DESC, media_id);

CREATE TABLE public.hq_workdays (
  weekday smallint PRIMARY KEY CHECK (weekday BETWEEN 1 AND 7),
  kind text NOT NULL CHECK (kind IN ('Praktijk Hoorn','Online','Administratie','Vrij')),
  start_time time,
  end_time time,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 120),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_time IS NULL OR end_time IS NULL OR end_time > start_time)
);
CREATE TABLE public.hq_days_off (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('Vrij','Vakantie','Extra werkdag')),
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 80),
  from_day date NOT NULL,
  to_day date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (to_day >= from_day)
);
CREATE INDEX hq_days_off_range_idx ON public.hq_days_off(to_day, from_day);

CREATE TABLE public.hq_kb_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('Standaardtekst','Veelgestelde vraag','Aanbod en prijzen','Snelle link')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 4000),
  url text CHECK (url IS NULL OR (url LIKE 'https://%' AND char_length(url) <= 500)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_kb_items_category_idx ON public.hq_kb_items(category, title, id);

GRANT ALL ON public.hq_ig_token, public.hq_ig_state, public.hq_ig_days, public.hq_ig_weeks, public.hq_ig_posts, public.hq_workdays, public.hq_days_off, public.hq_kb_items TO service_role;
GRANT SELECT ON public.hq_ig_state, public.hq_ig_days, public.hq_ig_weeks, public.hq_ig_posts TO authenticated;
GRANT UPDATE (goal) ON public.hq_ig_state TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_workdays, public.hq_days_off, public.hq_kb_items TO authenticated;

ALTER TABLE public.hq_ig_token ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_ig_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_ig_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_ig_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_ig_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_workdays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_days_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_kb_items ENABLE ROW LEVEL SECURITY;

-- hq_ig_token has no policy on purpose: only the server-only admin client reads the access token.
CREATE POLICY hq_ig_state_read ON public.hq_ig_state FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_ig_state_edit ON public.hq_ig_state FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_ig_days_read ON public.hq_ig_days FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_ig_weeks_read ON public.hq_ig_weeks FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_ig_posts_read ON public.hq_ig_posts FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_workdays_all ON public.hq_workdays FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_days_off_all ON public.hq_days_off FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_kb_items_all ON public.hq_kb_items FOR ALL TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

INSERT INTO public.hq_kb_items (category, title, url) VALUES
  ('Snelle link', 'MijnDiAd', 'https://www.mijndiad.nl'),
  ('Snelle link', 'Plug&Pay', 'https://admin.plugandpay.com'),
  ('Snelle link', 'MailBlue', 'https://www.mailblue.nl'),
  ('Snelle link', 'Belastingdienst', 'https://mijnzakelijk.belastingdienst.nl');

CREATE OR REPLACE FUNCTION public.hq_save_week_review(_week_start date, _source text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _from timestamptz := (_week_start::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _to timestamptz := ((_week_start + 7)::timestamp AT TIME ZONE 'Europe/Amsterdam');
  _summary jsonb; _created integer; _followers integer; _before integer;
BEGIN
  SELECT followers INTO _followers FROM public.hq_ig_days WHERE day >= _week_start AND day < _week_start + 7 ORDER BY day DESC LIMIT 1;
  SELECT followers INTO _before FROM public.hq_ig_days WHERE day < _week_start ORDER BY day DESC LIMIT 1;
  IF _before IS NULL THEN
    SELECT followers INTO _before FROM public.hq_ig_days WHERE day >= _week_start AND day < _week_start + 7 ORDER BY day LIMIT 1;
  END IF;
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
    'taken_open', (SELECT count(*) FROM public.hq_tasks WHERE status <> 'Klaar' AND planned_date >= _week_start AND planned_date < _week_start + 7),
    'ig_volgers', _followers,
    'ig_groei', _followers - _before,
    'ig_bereik', (SELECT reach FROM public.hq_ig_weeks WHERE week_start = _week_start),
    'ig_weergaven', (SELECT views FROM public.hq_ig_weeks WHERE week_start = _week_start)
  ) INTO _summary;
  INSERT INTO public.hq_week_reviews (week_start, source, summary) VALUES (_week_start, _source, _summary) ON CONFLICT (week_start) DO NOTHING;
  GET DIAGNOSTICS _created = ROW_COUNT;
  RETURN jsonb_build_object('created', _created = 1);
END $$;