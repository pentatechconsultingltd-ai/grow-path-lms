CREATE TABLE public.business_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  audience TEXT NOT NULL CHECK (audience IN ('institutions','ngos','corporates','individuals')),
  name TEXT NOT NULL,
  price_label TEXT NOT NULL,
  price_suffix TEXT,
  cta_label TEXT NOT NULL DEFAULT 'Get started',
  cta_to TEXT NOT NULL DEFAULT '/signup',
  features TEXT[] NOT NULL DEFAULT '{}',
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_business_plans_audience ON public.business_plans(audience, sort_order);

ALTER TABLE public.business_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active plans"
ON public.business_plans
FOR SELECT
USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert plans"
ON public.business_plans
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update plans"
ON public.business_plans
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete plans"
ON public.business_plans
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_business_plans_updated_at
BEFORE UPDATE ON public.business_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Seed plans
INSERT INTO public.business_plans (audience, name, price_label, price_suffix, cta_label, cta_to, features, is_recommended, sort_order) VALUES
-- Institutions
('institutions','Freemium','KES 0','/mo','Get started free','/signup',ARRAY['Up to 50 learners','Basic course builder','Email support','Standard certificates'],false,1),
('institutions','Growth','KES 8,500','/mo','Start Growth plan','/signup',ARRAY['Up to 500 learners','Custom branding','Analytics dashboard','Priority email support'],true,2),
('institutions','Enterprise','Custom',NULL,'Talk to sales','/#contact',ARRAY['Unlimited learners','White-label domain','SSO & SAML','Dedicated success manager'],false,3),
-- NGOs
('ngos','Freemium','KES 0','/mo','Get started free','/signup',ARRAY['Up to 50 beneficiaries','Core course builder','Community support','Basic reporting'],false,1),
('ngos','Growth','KES 8,500','/mo','Start Growth plan','/signup',ARRAY['Up to 500 beneficiaries','Custom branding','Donor-ready reports','Priority support'],true,2),
('ngos','Enterprise','Custom',NULL,'Talk to sales','/#contact',ARRAY['Unlimited beneficiaries','Multi-region rollout','Custom integrations','Dedicated partner lead'],false,3),
-- Corporates
('corporates','Freemium','KES 0','/mo','Get started free','/signup',ARRAY['Up to 50 seats','Curated catalog','Email support','Basic reporting'],false,1),
('corporates','Growth','KES 8,500','/mo','Start Growth plan','/signup',ARRAY['Up to 500 seats','Custom learning paths','Manager dashboards','Priority support'],true,2),
('corporates','Enterprise','Custom',NULL,'Talk to sales','/#contact',ARRAY['Unlimited seats','SSO + SCIM','Custom content & integrations','Dedicated CSM'],false,3),
-- Individuals
('individuals','Freemium','KES 0','/mo','Get started free','/signup',ARRAY['Browse free courses','Community discussions','Limited project access','Standard certificates'],false,1),
('individuals','Growth','KES 8,500','/mo','Start Growth plan','/signup',ARRAY['Full course library','All hands-on projects','Verified certificates','Priority support'],true,2),
('individuals','Enterprise','Custom',NULL,'Talk to sales','/#contact',ARRAY['Team of friends or family','Group progress view','Bulk seat discount','Dedicated onboarding'],false,3);