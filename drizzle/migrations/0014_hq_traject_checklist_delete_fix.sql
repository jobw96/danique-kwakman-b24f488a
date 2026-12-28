CREATE OR REPLACE FUNCTION public.hq_task_unplans_traject_step() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  -- When the whole purchase is being removed, its steps go with it and need no change.
  UPDATE public.hq_traject_steps s SET due_date = NULL, task_id = NULL
  WHERE s.task_id = OLD.id AND EXISTS (SELECT 1 FROM public.hq_purchases pu WHERE pu.id = s.purchase_id);
  RETURN OLD;
END $$;