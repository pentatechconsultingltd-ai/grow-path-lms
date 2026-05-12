
-- Enums
CREATE TYPE public.tenant_type AS ENUM ('institution', 'corporate', 'ngo', 'individual');
CREATE TYPE public.tenant_plan AS ENUM ('freemium', 'growth', 'enterprise', 'custom');
CREATE TYPE public.tenant_status AS ENUM ('active', 'suspended', 'trial');

-- Add new app roles
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'tenant_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'consultant';
