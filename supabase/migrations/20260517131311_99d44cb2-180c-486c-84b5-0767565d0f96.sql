
CREATE OR REPLACE FUNCTION public.link_signup_request_to_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_email text;
BEGIN
  SELECT email INTO user_email FROM auth.users WHERE id = NEW.user_id;
  IF user_email IS NULL THEN RETURN NEW; END IF;
  UPDATE public.tenant_signup_requests
     SET user_id = NEW.user_id
   WHERE user_id IS NULL
     AND lower(email) = lower(user_email);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_link_signup_request ON public.profiles;
CREATE TRIGGER trg_link_signup_request
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.link_signup_request_to_profile();
