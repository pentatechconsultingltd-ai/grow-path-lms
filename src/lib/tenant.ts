// Tenant utilities: hostname parsing + hex-to-HSL colour conversion
// for runtime brand theming.

export const RESERVED_SUBDOMAINS = new Set([
  "www", "admin", "app", "api", "auth", "dashboard", "login", "signup",
  "public", "static", "assets", "mail", "help", "support", "docs", "blog",
]);

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/;

/**
 * Resolves the tenant slug from the current hostname.
 * - `strathmore.cloudproject.click` → "strathmore"
 * - `cloudproject.click` / `www.cloudproject.click` → null (root site)
 * - `id-preview-*.lovable.app` / `*.vercel.app` / `localhost` → null (preview)
 *
 * Falls back to `?tenant=slug` query param so previews/hosting domains can be
 * tested without wildcard DNS.
 */
export function resolveTenantSlug(): string | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const queryTenant = params.get("tenant");
  if (queryTenant && SLUG_REGEX.test(queryTenant)) return queryTenant;

  const host = window.location.hostname;

  // Platform/preview hosts (Lovable, Vercel), localhost, and raw IPs never
  // resolve a subdomain — their first label is a project/deploy name, not a
  // tenant slug.
  if (
    host === "localhost" ||
    host.endsWith(".lovable.app") ||
    host.endsWith(".vercel.app") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  ) {
    return null;
  }

  const parts = host.split(".");
  // Need at least sub.domain.tld
  if (parts.length < 3) return null;

  const sub = parts[0].toLowerCase();
  if (RESERVED_SUBDOMAINS.has(sub)) return null;
  if (!SLUG_REGEX.test(sub)) return null;
  return sub;
}

/** Convert "#534AB7" → "247 42% 50%" (HSL channels for CSS variables). */
export function hexToHslChannels(hex: string): string | null {
  const m = hex.replace("#", "").match(/^([0-9a-f]{6})$/i);
  if (!m) return null;
  const int = parseInt(m[1], 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function applyBrandColor(hex: string) {
  const hsl = hexToHslChannels(hex);
  if (!hsl) return;
  const root = document.documentElement;
  root.style.setProperty("--primary", hsl);
  root.style.setProperty("--brand-primary", hsl);
  root.style.setProperty("--sidebar-primary", hsl);
}

export function clearBrandColor() {
  const root = document.documentElement;
  root.style.removeProperty("--primary");
  root.style.removeProperty("--brand-primary");
  root.style.removeProperty("--sidebar-primary");
}

export const TENANT_TYPE_LABEL: Record<string, string> = {
  institution: "Institution",
  corporate: "Corporate",
  ngo: "NGO / Org",
  individual: "Individual",
};

export const TENANT_PLAN_LABEL: Record<string, string> = {
  freemium: "Freemium",
  growth: "Growth",
  enterprise: "Enterprise",
  custom: "Custom",
};
