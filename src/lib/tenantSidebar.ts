/**
 * Derives sidebar styling variants from a tenant's brand color.
 * Used by tenant admin layouts (corporate, institution, ngo, individual)
 * to fill the left pane with the brand color while keeping text legible.
 *
 * Returns inline styles + class fragments. The darker tint / hover variants
 * are computed via layered black/white overlays so they work for any hue.
 */
export interface TenantSidebarStyles {
  /** Inline style for the <aside> element. */
  aside: React.CSSProperties;
  /** Class string for the aside (text color, transitions, etc). */
  asideClass: string;
  /** Class for the brand fallback square. */
  logoFallback: string;
  /** Class for the tenant name. */
  brandName: string;
  /** Class for the small role label. */
  brandRole: string;
  /** Class for the workspace section label. */
  sectionLabel: string;
  /** Class for an active nav item (darker tint of brand). */
  navActive: string;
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
  const bg = brandColor || "hsl(var(--primary))";
  return {
    aside: { backgroundColor: bg },
    asideClass: "text-white",
    logoFallback: "bg-white/15 text-white",
    brandName: "text-white",
    brandRole: "text-white/70",
    sectionLabel: "text-white/60",
    // Darker tint: black overlay at 25% sits over the brand color
    navActive: "bg-black/25 text-white font-semibold shadow-inner",
    // Hover background: white overlay at 10% lightens the brand color
    navInactive: "text-white/90 hover:bg-white/10 hover:text-white font-medium",
    divider: "border-white/15",
    footerLink: "text-white/85 hover:bg-white/10 hover:text-white",
    signOut: "text-white hover:bg-white/15",
    closeIcon: "text-white/80",
  };
}
