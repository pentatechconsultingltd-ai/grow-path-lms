
-- Add secondary brand color to tenants for the Settings color picker
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS secondary_color text;

-- Invoices table for the Plan & billing section
CREATE TABLE IF NOT EXISTS public.tenant_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  invoice_number text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'KES',
  status text NOT NULL DEFAULT 'paid', -- paid | pending | failed | refunded
  period_start date,
  period_end date,
  issued_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  pdf_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenant_invoices_tenant ON public.tenant_invoices(tenant_id, issued_at DESC);

ALTER TABLE public.tenant_invoices ENABLE ROW LEVEL SECURITY;

-- Super admins can do everything
CREATE POLICY "Super admins manage all invoices"
  ON public.tenant_invoices
  FOR ALL
  TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Tenant admins can read their tenant's invoices
CREATE POLICY "Tenant admins view their invoices"
  ON public.tenant_invoices
  FOR SELECT
  TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id));
