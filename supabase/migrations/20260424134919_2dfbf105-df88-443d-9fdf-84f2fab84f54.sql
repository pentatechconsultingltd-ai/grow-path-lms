-- Demo requests table
CREATE TYPE public.demo_user_type AS ENUM ('institution', 'ngo', 'corporate', 'individual');
CREATE TYPE public.demo_contact_method AS ENUM ('email', 'phone', 'whatsapp');
CREATE TYPE public.demo_request_status AS ENUM ('pending', 'contacted', 'scheduled', 'completed', 'rejected');

CREATE TABLE public.demo_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_type public.demo_user_type NOT NULL,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 200),
  email TEXT NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 320),
  phone TEXT NOT NULL CHECK (length(trim(phone)) BETWEEN 3 AND 40),
  organization_name TEXT CHECK (organization_name IS NULL OR length(organization_name) <= 200),
  country TEXT NOT NULL CHECK (length(trim(country)) BETWEEN 2 AND 100),
  contact_method public.demo_contact_method NOT NULL DEFAULT 'email',
  preferred_demo_date DATE,
  message TEXT CHECK (message IS NULL OR length(message) <= 2000),
  extra_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status public.demo_request_status NOT NULL DEFAULT 'pending',
  assigned_to UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_demo_requests_status ON public.demo_requests(status);
CREATE INDEX idx_demo_requests_user_type ON public.demo_requests(user_type);
CREATE INDEX idx_demo_requests_created_at ON public.demo_requests(created_at DESC);

ALTER TABLE public.demo_requests ENABLE ROW LEVEL SECURITY;

-- Anyone (anon + authenticated) can submit a demo request
CREATE POLICY "Anyone can submit a demo request"
ON public.demo_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'pending' AND assigned_to IS NULL);

-- Admins can view all demo requests
CREATE POLICY "Admins can view demo requests"
ON public.demo_requests
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update demo requests
CREATE POLICY "Admins can update demo requests"
ON public.demo_requests
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Admins can delete demo requests
CREATE POLICY "Admins can delete demo requests"
ON public.demo_requests
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Auto update timestamp trigger
CREATE TRIGGER update_demo_requests_updated_at
BEFORE UPDATE ON public.demo_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();