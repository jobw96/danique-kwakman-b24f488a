ALTER TABLE public.hq_clients ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.hq_clients DROP CONSTRAINT hq_clients_email_check;
ALTER TABLE public.hq_clients ADD CONSTRAINT hq_clients_email_check CHECK (email IS NULL OR ((email = lower(btrim(email))) AND (length(email) <= 254) AND (email ~~ '%_@_%._%')));

ALTER TABLE public.hq_lead_downloads ALTER COLUMN requested_at DROP NOT NULL;

ALTER TABLE public.hq_purchases DROP CONSTRAINT hq_purchases_offer_check;
ALTER TABLE public.hq_purchases ADD CONSTRAINT hq_purchases_offer_check CHECK (offer = ANY (ARRAY['Hormoontraject','Mommy (to be)','Darmtraject','Bloedsuikertraject','Maandbegeleiding','Groep','Losse 1:1 call','Onbekend']));
ALTER TABLE public.hq_purchases DROP CONSTRAINT hq_purchases_payment_status_check;
ALTER TABLE public.hq_purchases ADD CONSTRAINT hq_purchases_payment_status_check CHECK (payment_status = ANY (ARRAY['Openstaand','Deels betaald','Betaald','Mislukt','Onbekend']));

ALTER TABLE public.hq_leads
  ADD COLUMN kind text CHECK (kind IS NULL OR char_length(kind) BETWEEN 1 AND 40),
  ADD COLUMN bought text[] NOT NULL DEFAULT '{}',
  ADD COLUMN last_bought date;

CREATE TABLE public.hq_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('klanten','leads','taken')),
  counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  undone_at timestamptz
);
CREATE TABLE public.hq_import_changes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  import_id uuid NOT NULL REFERENCES public.hq_imports(id) ON DELETE CASCADE,
  seq integer NOT NULL,
  table_name text NOT NULL,
  row_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('insert','update')),
  before jsonb
);
CREATE INDEX hq_import_changes_import_idx ON public.hq_import_changes (import_id, seq);
CREATE INDEX hq_imports_created_idx ON public.hq_imports (created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.hq_imports TO authenticated;
GRANT SELECT, INSERT ON public.hq_import_changes TO authenticated;
GRANT ALL ON public.hq_imports, public.hq_import_changes TO service_role;
ALTER TABLE public.hq_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hq_import_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_imports_read ON public.hq_imports FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_imports_insert ON public.hq_imports FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_imports_update ON public.hq_imports FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_import_changes_read ON public.hq_import_changes FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_import_changes_insert ON public.hq_import_changes FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
GRANT INSERT ON public.hq_aftercare TO authenticated;
CREATE POLICY hq_aftercare_insert ON public.hq_aftercare FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));

CREATE OR REPLACE FUNCTION public.hq_import_apply(_kind text, _counts jsonb, _ops jsonb)
RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
DECLARE _id uuid; _op jsonb; _t text; _a text; _row uuid; _v jsonb; _cols text; _src text; _before jsonb; _seq integer := 0;
BEGIN
  IF NOT public.hq_has_access() THEN RAISE EXCEPTION 'Geen toegang'; END IF;
  IF jsonb_typeof(_ops) <> 'array' OR jsonb_array_length(_ops) > 5000 THEN RAISE EXCEPTION 'De import is te groot'; END IF;
  INSERT INTO public.hq_imports (kind, counts) VALUES (_kind, COALESCE(_counts, '{}'::jsonb)) RETURNING id INTO _id;
  FOR _op IN SELECT value FROM jsonb_array_elements(_ops) LOOP
    _t := _op->>'t'; _a := _op->>'a'; _row := (_op->>'id')::uuid;
    _v := (_op->'v') - 'id' - 'created_at' - 'updated_at';
    IF _t NOT IN ('hq_clients','hq_purchases','hq_leads','hq_tasks','hq_downloads','hq_lead_downloads') THEN RAISE EXCEPTION 'Onbekende tabel'; END IF;
    SELECT string_agg(quote_ident(k), ','), string_agg('r.' || quote_ident(k), ',') INTO _cols, _src FROM jsonb_object_keys(_v) k;
    IF _cols IS NULL OR _row IS NULL THEN RAISE EXCEPTION 'Lege wijziging'; END IF;
    _seq := _seq + 1;
    IF _a = 'insert' THEN
      EXECUTE format('INSERT INTO public.%I (id,%s) SELECT $1,%s FROM jsonb_populate_record(NULL::public.%I, $2) r', _t, _cols, _src, _t) USING _row, _v;
      INSERT INTO public.hq_import_changes (import_id, seq, table_name, row_id, action) VALUES (_id, _seq, _t, _row, 'insert');
      IF _t = 'hq_purchases' THEN INSERT INTO public.hq_aftercare (purchase_id) VALUES (_row) ON CONFLICT DO NOTHING; END IF;
    ELSIF _a = 'update' THEN
      EXECUTE format('SELECT to_jsonb(x) FROM public.%I x WHERE x.id = $1 FOR UPDATE', _t) INTO _before USING _row;
      IF _before IS NULL THEN RAISE EXCEPTION 'Een rij uit het voorbeeld bestaat niet meer'; END IF;
      SELECT jsonb_object_agg(k, _before->k) INTO _before FROM jsonb_object_keys(_v) k;
      EXECUTE format('UPDATE public.%I SET (%s) = (SELECT %s FROM jsonb_populate_record(NULL::public.%I, $2) r) WHERE id = $1', _t, _cols, _src, _t) USING _row, _v;
      INSERT INTO public.hq_import_changes (import_id, seq, table_name, row_id, action, before) VALUES (_id, _seq, _t, _row, 'update', _before);
    ELSE RAISE EXCEPTION 'Onbekende actie'; END IF;
  END LOOP;
  RETURN _id;
END $fn$;

CREATE OR REPLACE FUNCTION public.hq_import_undo()
RETURNS text LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
DECLARE _id uuid; _kind text; c record; _cols text; _src text;
BEGIN
  IF NOT public.hq_has_access() THEN RAISE EXCEPTION 'Geen toegang'; END IF;
  SELECT id, kind INTO _id, _kind FROM public.hq_imports WHERE undone_at IS NULL ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF _id IS NULL THEN RETURN NULL; END IF;
  FOR c IN SELECT * FROM public.hq_import_changes WHERE import_id = _id ORDER BY seq DESC LOOP
    IF c.table_name NOT IN ('hq_clients','hq_purchases','hq_leads','hq_tasks','hq_downloads','hq_lead_downloads') THEN RAISE EXCEPTION 'Onbekende tabel'; END IF;
    IF c.action = 'insert' THEN
      EXECUTE format('DELETE FROM public.%I WHERE id = $1', c.table_name) USING c.row_id;
    ELSE
      SELECT string_agg(quote_ident(k), ','), string_agg('r.' || quote_ident(k), ',') INTO _cols, _src FROM jsonb_object_keys(c.before) k;
      EXECUTE format('UPDATE public.%I SET (%s) = (SELECT %s FROM jsonb_populate_record(NULL::public.%I, $2) r) WHERE id = $1', c.table_name, _cols, _src, c.table_name) USING c.row_id, c.before;
    END IF;
  END LOOP;
  UPDATE public.hq_imports SET undone_at = now() WHERE id = _id;
  RETURN _kind;
END $fn$;
REVOKE ALL ON FUNCTION public.hq_import_apply(text, jsonb, jsonb), public.hq_import_undo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hq_import_apply(text, jsonb, jsonb), public.hq_import_undo() TO authenticated;