CREATE OR REPLACE FUNCTION public.hq_pp_link() RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r public.hq_pp_orders; _prod public.hq_pp_products; _client uuid; _purchase uuid;
  _clients integer := 0; _purchases integer := 0;
BEGIN
  FOR r IN SELECT * FROM public.hq_pp_orders
    WHERE mode = 'live' AND status = 'Betaald' AND purchase_id IS NULL AND is_first
      AND email = lower(btrim(email)) AND email LIKE '%_@_%._%' AND char_length(email) <= 254
    ORDER BY ordered_at, order_id LOOP
    _purchase := NULL; _client := NULL;
    IF r.subscription_id IS NOT NULL THEN
      SELECT s.purchase_id INTO _purchase FROM public.hq_pp_subscriptions s WHERE s.subscription_id = r.subscription_id;
    END IF;
    IF _purchase IS NULL THEN
      SELECT * INTO _prod FROM public.hq_pp_products pr
        WHERE pr.product_id = ANY (r.product_ids) AND pr.confirmed AND pr.offer IS NOT NULL ORDER BY pr.product_id LIMIT 1;
      IF NOT FOUND THEN CONTINUE; END IF;
      SELECT c.id INTO _client FROM public.hq_clients c WHERE c.email = r.email;
      IF _client IS NULL THEN
        INSERT INTO public.hq_clients (name, email)
        VALUES (left(COALESCE(NULLIF(btrim(r.name), ''), r.email), 120), r.email) RETURNING id INTO _client;
        _clients := _clients + 1;
      END IF;
      INSERT INTO public.hq_purchases (client_id, offer, total_sessions, payment_status)
      VALUES (_client, _prod.offer, CASE WHEN _prod.offer = 'Losse 1:1 call' THEN 1 ELSE _prod.sessions END, 'Betaald')
      RETURNING id INTO _purchase;
      _purchases := _purchases + 1;
      IF r.ordered_at > now() - interval '14 days' THEN PERFORM public.hq_create_checklist(_purchase); END IF;
      IF r.subscription_id IS NOT NULL THEN
        UPDATE public.hq_pp_subscriptions s SET purchase_id = _purchase, client_id = _client WHERE s.subscription_id = r.subscription_id;
      END IF;
    END IF;
    UPDATE public.hq_pp_orders po SET purchase_id = _purchase,
      client_id = (SELECT pu.client_id FROM public.hq_purchases pu WHERE pu.id = _purchase) WHERE po.order_id = r.order_id;
  END LOOP;

  UPDATE public.hq_pp_orders po SET purchase_id = s.purchase_id, client_id = s.client_id
    FROM public.hq_pp_subscriptions s
    WHERE po.subscription_id = s.subscription_id AND po.purchase_id IS NULL AND s.purchase_id IS NOT NULL;
  UPDATE public.hq_pp_orders po SET client_id = c.id FROM public.hq_clients c
    WHERE po.client_id IS NULL AND po.mode = 'live' AND c.email = po.email;
  UPDATE public.hq_pp_subscriptions s SET client_id = c.id FROM public.hq_clients c
    WHERE s.client_id IS NULL AND s.mode = 'live' AND c.email = s.email;

  UPDATE public.hq_purchases p SET payment_status = x.status FROM (
    SELECT pu.id, CASE
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_orders po WHERE po.purchase_id = pu.id AND po.status = 'Mislukt')
        OR EXISTS (SELECT 1 FROM public.hq_pp_subscriptions s WHERE s.purchase_id = pu.id AND s.latest_status IN ('failed','canceled','expired','reversed','charged_back')) THEN 'Mislukt'
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_subscriptions s WHERE s.purchase_id = pu.id AND s.terms_total IS NOT NULL AND s.terms_paid < s.terms_total) THEN 'Deels betaald'
      WHEN EXISTS (SELECT 1 FROM public.hq_pp_orders po WHERE po.purchase_id = pu.id AND po.status = 'Betaald') THEN 'Betaald'
      ELSE 'Openstaand' END AS status
    FROM public.hq_purchases pu
    WHERE EXISTS (SELECT 1 FROM public.hq_pp_orders po WHERE po.purchase_id = pu.id)
  ) x WHERE p.id = x.id AND p.payment_status IS DISTINCT FROM x.status;

  RETURN jsonb_build_object('clients', _clients, 'purchases', _purchases);
END $$;