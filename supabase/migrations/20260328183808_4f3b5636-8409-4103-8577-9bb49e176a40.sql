
ALTER TABLE public.profiles ADD COLUMN active_session_id TEXT;

CREATE OR REPLACE FUNCTION public.set_active_session(p_session_id TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.profiles
  SET active_session_id = p_session_id
  WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.get_active_session()
RETURNS TEXT
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT active_session_id FROM public.profiles WHERE id = auth.uid();
$$;
