CREATE OR REPLACE FUNCTION public.hq_assign_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF lower(NEW.email)='info@daniquekwakman.nl' AND NEW.email_confirmed_at IS NOT NULL THEN
    DELETE FROM public.hq_owner o WHERE NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=o.user_id);
    INSERT INTO public.hq_owner(singleton,user_id) VALUES(true,NEW.id) ON CONFLICT(singleton) DO NOTHING;
    IF EXISTS(SELECT 1 FROM public.hq_owner WHERE user_id=NEW.id) THEN
      INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.hq_assign_owner() FROM public,anon,authenticated;