/**
 * Derives sidebar styling variants for tenant admin layouts.
 *
 * Design: fixed neutral dark sidebar (same across all tenants). The tenant's
 * brand color is only used as an accent for the active nav item and logo
 * fallback square — never as the sidebar background. This keeps fonts and
 * UI chrome legible regardless of which brand color a tenant picks.
 */
export interface TenantSidebarStyles {
  /** Inline style for the <aside> element (left empty — bg is class-based). */
  aside: React.CSSProperties;
  /** Class string for the aside (fixed dark bg, white text). */
  asideClass: string;
  /** Class for the brand fallback square (color applied via logoFallbackStyle). */
  logoFallback: string;
  /** Inline style for the brand fallback square (brand color background). */
  logoFallbackStyle: React.CSSProperties;
  /** Class for the tenant name. */
  brandName: string;
  /** Class for the small role label. */
  brandRole: string;
  /** Class for the workspace section label. */
  sectionLabel: string;
  /** Class for an active nav item. */
  navActive: string;
  /** Inline style for an active nav item (brand color background). */
  navActiveStyle: React.CSSProperties;
  /** Class for an inactive nav item with hover. */
  navInactive: string;
  /** Class for divider borders. */
  divider: string;
  /** Class for the help/footer link. */
  footerLink: string;
  /** Class for the sign-out button. */
  signOut: string;
  /** Class for the mobile close icon. */
  closeIcon: string;
}

export function getTenantSidebarStyles(brandColor?: string | null): TenantSidebarStyles {
  const accent = brandColor || "hsl(var(--primary))";
  return {
    aside: {},
    asideClass: "bg-[#1F2937] dark:bg-[#111827] text-white",
    logoFallback: "text-white",
    logoFallbackStyle: { backgroundColor: accent },
    brandName: "text-white",
    brandRole: "text-white/60",
    sectionLabel: "text-white/60",
    navActive: "text-white font-semibold shadow-inner",
    navActiveStyle: { backgroundColor: accent },
    navInactive: "text-white/85 hover:bg-white/10 hover:text-white font-medium",
    divider: "border-white/10",
    footerLink: "text-white/85 hover:bg-white/10 hover:text-white",
    signOut: "text-white hover:bg-white/15",
    closeIcon: "text-white/80",
  };
}
