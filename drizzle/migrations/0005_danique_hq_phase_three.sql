CREATE TABLE public.hq_pp_products (
  product_id bigint PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  pp_type text NOT NULL DEFAULT '',
  offer text CHECK (offer IN ('Hormoontraject','Mommy (to be)','Darmtraject','Bloedsuikertraject','Maandbegeleiding','Groep','Losse 1:1 call')),
  terms integer NOT NULL DEFAULT 1 CHECK (terms BETWEEN 1 AND 60),
  sessions integer NOT NULL DEFAULT 1 CHECK (sessions BETWEEN 1 AND 100),
  confirmed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.hq_pp_subscriptions (
  subscription_id bigint PRIMARY KEY,
  mode text NOT NULL DEFAULT 'live' CHECK (mode IN ('live','test')),
  product_id bigint,
  email text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  label text NOT NULL DEFAULT '',
  amount_excl numeric(12,2) NOT NULL DEFAULT 0,
  amount_incl numeric(12,2) NOT NULL DEFAULT 0,
  terms_total integer,
  terms_paid integer NOT NULL DEFAULT 0,
  next_at date,
  upcoming date[] NOT NULL DEFAULT '{}',
  latest_status text,
  client_id uuid REFERENCES public.hq_clients(id) ON DELETE SET NULL,
  purchase_id uuid REFERENCES public.hq_purchases(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_pp_subscriptions_purchase_idx ON public.hq_pp_subscriptions(purchase_id);
CREATE INDEX hq_pp_subscriptions_client_idx ON public.hq_pp_subscriptions(client_id);

CREATE TABLE public.hq_pp_orders (
  order_id bigint PRIMARY KEY,
  mode text NOT NULL DEFAULT 'live' CHECK (mode IN ('live','test')),
  email text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  product_ids bigint[] NOT NULL DEFAULT '{}',
  subscription_id bigint,
  is_first boolean NOT NULL DEFAULT true,
  amount_excl numeric(12,2) NOT NULL DEFAULT 0,
  amount_incl numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('Betaald','Openstaand','Mislukt','Niet afgerond','Gecrediteerd')),
  ordered_at timestamptz NOT NULL,
  paid_at timestamptz,
  invoice_number text,
  client_id uuid REFERENCES public.hq_clients(id) ON DELETE SET NULL,
  purchase_id uuid REFERENCES public.hq_purchases(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_pp_orders_ordered_idx ON public.hq_pp_orders(ordered_at DESC, order_id);
CREATE INDEX hq_pp_orders_purchase_idx ON public.hq_pp_orders(purchase_id);
CREATE INDEX hq_pp_orders_client_idx ON public.hq_pp_orders(client_id);
CREATE INDEX hq_pp_orders_email_idx ON public.hq_pp_orders(email);

CREATE TABLE public.hq_pp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id bigint NOT NULL DEFAULT 0,
  trigger_type text NOT NULL,
  triggerable_type text NOT NULL,
  triggerable_id bigint NOT NULL,
  sent_at text NOT NULL DEFAULT '',
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (rule_id, trigger_type, triggerable_id, sent_at)
);
CREATE INDEX hq_pp_events_received_idx ON public.hq_pp_events(received_at DESC);

CREATE TABLE public.hq_pp_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  synced_at timestamptz,
  orders integer NOT NULL DEFAULT 0,
  subscriptions integer NOT NULL DEFAULT 0,
  products integer NOT NULL DEFAULT 0
);
INSERT INTO public.hq_pp_state (singleton) VALUES (true);

CREATE TABLE public.hq_pots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  target numeric(12,2) NOT NULL DEFAULT 0 CHECK (target >= 0),
  balance numeric(12,2) NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.hq_pots (name, position) VALUES
  ('Btw', 10), ('Inkomstenbelasting', 20), ('Kosten', 30), ('Buffer', 40),
  ('Arbeidsongeschiktheid', 50), ('Opleiding', 60), ('Pensioen', 70);

CREATE TABLE public.hq_fixed_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  period text NOT NULL CHECK (period IN ('Maand','Jaar')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.hq_pp_products, public.hq_pp_subscriptions, public.hq_pp_orders, public.hq_pp_state TO authenticated;
GRANT SELECT ON public.hq_pp_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hq_pots, public.hq_fixed_costs TO authenticated;
GRANT ALL ON public.hq_pp_products, public.hq_pp_subscriptions, public.hq_pp_orders, public.hq_pp_events, public.hq_pp_state, public.hq_pots, public.hq_fixed_costs TO service_role;

ALTER TABLE public.hq_pp_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_pp_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_pp_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_pp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_pp_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_pots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_fixed_costs ENABLE ROW LEVEL SECURITY;

CREATE POLICY hq_pp_products_read ON public.hq_pp_products FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_products_create ON public.hq_pp_products FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_products_edit ON public.hq_pp_products FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_subscriptions_read ON public.hq_pp_subscriptions FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_subscriptions_create ON public.hq_pp_subscriptions FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_subscriptions_edit ON public.hq_pp_subscriptions FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_orders_read ON public.hq_pp_orders FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_orders_create ON public.hq_pp_orders FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_orders_edit ON public.hq_pp_orders FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_events_read ON public.hq_pp_events FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_state_read ON public.hq_pp_state FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_state_create ON public.hq_pp_state FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pp_state_edit ON public.hq_pp_state FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pots_read ON public.hq_pots FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_pots_create ON public.hq_pots FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pots_edit ON public.hq_pots FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_pots_delete ON public.hq_pots FOR DELETE TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_fixed_costs_read ON public.hq_fixed_costs FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_fixed_costs_create ON public.hq_fixed_costs FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_fixed_costs_edit ON public.hq_fixed_costs FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_fixed_costs_delete ON public.hq_fixed_costs FOR DELETE TO authenticated USING ((SELECT public.hq_has_access()));

-- Links paid Plug&Pay orders to clients and purchases. Safe to run again: an order is linked once.
CREATE FUNCTION public.hq_pp_link() RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE o public.hq_pp_orders; _prod public.hq_pp_products; _client uuid; _purchase uuid;
  _clients integer := 0; _purchases integer := 0;
BEGIN
  FOR o IN SELECT * FROM public.hq_pp_orders
    WHERE mode = 'live' AND status = 'Betaald' AND purchase_id IS NULL AND is_first
      AND email = lower(btrim(email)) AND email LIKE '%_@_%._%' AND char_length(email) <= 254
    ORDER BY ordered_at, order_id LOOP
    _purchase := NULL; _client := NULL;
    IF o.subscription_id IS NOT NULL THEN
      SELECT purchase_id INTO _purchase FROM public.hq_pp_subscriptions WHERE subscription_id = o.subscription_id;
    END IF;
    IF _purchase IS NULL THEN
      SELECT * INTO _prod FROM public.hq_pp_products
        WHERE product_id = ANY (o.product_ids) AND confirmed AND offer IS NOT NULL ORDER BY product_id LIMIT 1;
      IF NOT FOUND THEN CONTINUE; END IF;
      SELECT id INTO _client FROM public.hq_clients WHERE email = o.email;
      IF _client IS NULL THEN
        INSERT INTO public.hq_clients (name, email)
        VALUES (left(COALESCE(NULLIF(btrim(o.name), ''), o.email), 120), o.email) RETURNING id INTO _client;
        _clients := _clients + 1;
      END IF;
      INSERT INTO public.hq_purchases (client_id, offer, total_sessions, payment_status)
      VALUES (_client, _prod.offer, CASE WHEN _prod.offer = 'Losse 1:1 call' THEN 1 ELSE _prod.sessions END, 'Betaald')
      RETURNING id INTO _purchase;
      _purchases := _purchases + 1;
      IF o.ordered_at > now() - interval '14 days' THEN PERFORM public.hq_create_checklist(_purchase); END IF;
      IF o.subscription_id IS NOT NULL THEN
        UPDATE public.hq_pp_subscriptions SET purchase_id = _purchase, client_id = _client WHERE subscription_id = o.subscription_id;
      END IF;
    END IF;
    UPDATE public.hq_pp_orders SET purchase_id = _purchase,
      client_id = (SELECT client_id FROM public.hq_purchases WHERE id = _purchase) WHERE order_id = o.order_id;
  END LOOP;

  UPDATE public.hq_pp_orders o SET purchase_id = s.purchase_id, client_id = s.client_id
    FROM public.hq_pp_subscriptions s
    WHERE o.subscription_id = s.subscription_id AND o.purchase_id IS NULL AND s.purchase_id IS NOT NULL;
  UPDATE public.hq_pp_orders o SET client_id = c.id FROM public.hq_clients c
    WHERE o.client_id IS NULL AND o.mode = 'live' AND c.email = o.email;
  UPDATE public.hq_pp_subscriptions s SET client_id = c.id FROM public.hq_clients c
    WHERE s.client_id IS NULL AND s.mode = 'live' AND c.email = s.email;

  UPDATE public.hq_purchases p SET payment_status = x.status FROM (
    SELECT pu.id, CASE
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_orders o WHERE o.purchase_id = pu.id AND o.status = 'Mislukt')
        OR EXISTS (SELECT 1 FROM public.hq_pp_subscriptions s WHERE s.purchase_id = pu.id AND s.latest_status IN ('failed','canceled','expired','reversed','charged_back')) THEN 'Mislukt'
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_subscriptions s WHERE s.purchase_id = pu.id AND s.terms_total IS NOT NULL AND s.terms_paid < s.terms_total) THEN 'Deels betaald'
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_orders o WHERE o.purchase_id = pu.id AND o.status = 'Betaald') THEN 'Betaald'
      ELSE 'Openstaand' END AS status
    FROM public.hq_purchases pu
    WHERE EXISTS (SELECT 1 FROM public.hq_pp_orders o WHERE o.purchase_id = pu.id)
  ) x WHERE p.id = x.id AND p.payment_status IS DISTINCT FROM x.status;

  RETURN jsonb_build_object('clients', _clients, 'purchases', _purchases);
END $$;
REVOKE EXECUTE ON FUNCTION public.hq_pp_link() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hq_pp_link() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hq_save_week_review(_week_start date, _source text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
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