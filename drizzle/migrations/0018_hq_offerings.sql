CREATE TABLE public.hq_offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  section text NOT NULL CHECK (section IN ('1:1 trajecten','Groepsprogramma','Online verkoop','Gratis weggevers')),
  kind text NOT NULL CHECK (char_length(btrim(kind)) BETWEEN 1 AND 80),
  price text NOT NULL CHECK (char_length(btrim(price)) BETWEEN 1 AND 120),
  duration text CHECK (duration IS NULL OR char_length(duration) <= 160),
  link text CHECK (link IS NULL OR (char_length(link) <= 500 AND link ~ '^https://')),
  archived boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hq_offerings_section_position_idx ON public.hq_offerings(section, archived, position, id);
GRANT SELECT, INSERT, UPDATE ON public.hq_offerings TO authenticated;
GRANT ALL ON public.hq_offerings TO service_role;
ALTER TABLE public.hq_offerings ENABLE ROW LEVEL SECURITY;
CREATE POLICY hq_offerings_read ON public.hq_offerings FOR SELECT TO authenticated USING ((SELECT public.hq_has_access()));
CREATE POLICY hq_offerings_insert ON public.hq_offerings FOR INSERT TO authenticated WITH CHECK ((SELECT public.hq_has_access()));
CREATE POLICY hq_offerings_update ON public.hq_offerings FOR UPDATE TO authenticated USING ((SELECT public.hq_has_access())) WITH CHECK ((SELECT public.hq_has_access()));

INSERT INTO public.hq_offerings (name, section, kind, price, duration, link, position) VALUES
  ('Hormoontraject', '1:1 trajecten', '1:1 traject', '€ 249 p/m · totaal € 1.245', '5 maanden · 5 afspraken incl. intake', NULL, 10),
  ('Darmtraject', '1:1 trajecten', '1:1 traject', '€ 249 p/m · totaal € 1.494', '6 maanden · 6 afspraken incl. intake', NULL, 20),
  ('Mommy (to be)', '1:1 trajecten', '1:1 traject', '€ 249 p/m · totaal € 1.245', '5 maanden · 5 afspraken', NULL, 30),
  ('Bloedsuikertraject', '1:1 trajecten', '1:1 traject', '€ 299 eenmalig', '14 dagen · incl. FreeStyle Libre-sensor', NULL, 40),
  ('Glucosetraject (groep)', 'Groepsprogramma', 'Groep', '€ 299', NULL, NULL, 10),
  ('Nourish Your Body (e-book)', 'Online verkoop', 'E-book', '€ 19,99', NULL, 'https://daniquekwakman.plugandpay.com/checkout/nourish-your-body', 10),
  ('AH-boodschappenlijstje', 'Online verkoop', 'Boodschappenlijstje', '€ 3,50', NULL, NULL, 20),
  ('Checklist hormonen', 'Gratis weggevers', 'Checklist', 'Gratis', NULL, NULL, 10),
  ('E-book: 5 ontbijtrecepten voor de meest energieke start van de dag', 'Gratis weggevers', 'E-book', 'Gratis', NULL, NULL, 20),
  ('E-book: 5 zoete snacks voor zoete cravings', 'Gratis weggevers', 'E-book', 'Gratis', NULL, NULL, 30),
  ('E-book: 6 hormoonproof snacks', 'Gratis weggevers', 'E-book', 'Gratis', NULL, NULL, 40),
  ('E-book: weekmenu', 'Gratis weggevers', 'E-book', 'Gratis', NULL, NULL, 50),
  ('E-book: boodschappenlijst', 'Gratis weggevers', 'E-book', 'Gratis', NULL, NULL, 60);