CREATE TABLE IF NOT EXISTS public.jarvis_daily_usage (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  usage_date date NOT NULL,
  message_count integer NOT NULL DEFAULT 0 CHECK (message_count BETWEEN 0 AND 20),
  PRIMARY KEY (user_id, usage_date)
);

CREATE TABLE IF NOT EXISTS public.jarvis_global_daily_usage (
  usage_date date PRIMARY KEY,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count BETWEEN 0 AND 100)
);

ALTER TABLE public.jarvis_daily_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jarvis_global_daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.jarvis_daily_usage, public.jarvis_global_daily_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.jarvis_daily_usage, public.jarvis_global_daily_usage TO service_role;

CREATE OR REPLACE FUNCTION public.consume_jarvis_daily_quota(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  user_quota_allowed boolean;
  global_quota_allowed boolean;
BEGIN
  INSERT INTO public.jarvis_daily_usage (user_id, usage_date, message_count)
  VALUES (p_user_id, (pg_catalog.now() AT TIME ZONE 'UTC')::date, 1)
  ON CONFLICT (user_id, usage_date)
  DO UPDATE SET message_count = public.jarvis_daily_usage.message_count + 1
  WHERE public.jarvis_daily_usage.message_count < 20
  RETURNING true INTO user_quota_allowed;

  IF NOT COALESCE(user_quota_allowed, false) THEN
    RETURN 'user_limit';
  END IF;

  INSERT INTO public.jarvis_global_daily_usage (usage_date, request_count)
  VALUES ((pg_catalog.now() AT TIME ZONE 'UTC')::date, 1)
  ON CONFLICT (usage_date)
  DO UPDATE SET request_count = public.jarvis_global_daily_usage.request_count + 1
  WHERE public.jarvis_global_daily_usage.request_count < 100
  RETURNING true INTO global_quota_allowed;

  IF NOT COALESCE(global_quota_allowed, false) THEN
    RETURN 'global_limit';
  END IF;

  RETURN 'allowed';
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_jarvis_daily_quota(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_jarvis_daily_quota(uuid) TO service_role;
