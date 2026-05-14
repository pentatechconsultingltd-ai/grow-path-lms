
-- Report runs
CREATE TABLE public.report_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('completion','compliance','engagement')),
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ready','failed')),
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  pdf_path TEXT,
  csv_path TEXT,
  error_message TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.report_runs ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_report_runs_tenant ON public.report_runs(tenant_id, created_at DESC);

CREATE POLICY "Tenant admins manage report_runs"
ON public.report_runs FOR ALL TO authenticated
USING (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Report shares (public via token)
CREATE TABLE public.report_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_run_id UUID NOT NULL REFERENCES public.report_runs(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.report_shares ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_report_shares_token ON public.report_shares(token);

CREATE POLICY "Tenant admins manage report_shares"
ON public.report_shares FOR ALL TO authenticated
USING (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Report schedules
CREATE TABLE public.report_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('completion','compliance','engagement')),
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly','monthly')),
  recipients TEXT[] NOT NULL DEFAULT '{}'::text[],
  active BOOLEAN NOT NULL DEFAULT true,
  next_run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_run_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (array_length(recipients, 1) IS NULL OR array_length(recipients, 1) <= 5)
);
ALTER TABLE public.report_schedules ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_report_schedules_tenant ON public.report_schedules(tenant_id);
CREATE INDEX idx_report_schedules_due ON public.report_schedules(next_run_at) WHERE active;

CREATE POLICY "Tenant admins manage report_schedules"
ON public.report_schedules FOR ALL TO authenticated
USING (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_report_schedules_updated_at
BEFORE UPDATE ON public.report_schedules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
