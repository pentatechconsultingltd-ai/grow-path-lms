## Visual Overhaul Plan

This is a large, codebase-wide visual pass. I'll do it through design tokens, Tailwind config, and shared base components so every page inherits the changes — not page-by-page.

### 1. Design tokens (`src/index.css`)
- Collapse palette to 3 bases: brand purple (`--primary`), neutral dark (`--foreground` / sidebar), white/#FAFAFA (`--background`).
- Keep only red (`--destructive`) and green (`--success`); neutralize `--accent`, `--warning`, `--info`, `--teal`, `--amber`, `--coral`, `--brand-light`, `--brand-dark` to brand/neutral equivalents (kept as aliases so existing class names don't break).
- Delete all `--gradient-*` variables and the `.gradient-*` utility classes (replace with flat solids).
- Borders: light `#E5E7EB`, dark `#2D2D2D`.
- `--radius` → `6px`.
- Dark theme mirrors with `#FAFAFA`/neutral dark inversion.

### 2. Tailwind config (`tailwind.config.ts`)
- `borderRadius`: `sm: 4px` (badges), `md: 6px`, `lg: 6px` (cards/inputs/buttons), add `xl: 12px` reserved for modals.
- `fontSize` scale: `xs: 12`, `sm: 14`, `base: 14`, `md: 16`, `lg: 16`, `xl: 20`, `2xl: 24`.
- `fontWeight` defaults: body `medium`, headings `semibold`.
- Remove `boxShadow` extensions; project uses `shadow-*` → override to `none` so existing classes flatten.

### 3. Base UI components (shadcn) — `src/components/ui/`
- `card.tsx`: remove `shadow-sm`, ensure `border` + `rounded-md` (6px).
- `button.tsx`: remove `hero` gradient variant body → flat `bg-primary`; remove shadows; `rounded-md`.
- `input.tsx`, `select.tsx`, `textarea.tsx`: `rounded-md`, no shadow.
- `dialog.tsx`: keep `rounded-xl` (12px) for modals only.
- `badge.tsx`: `rounded-sm` (4px).

### 4. Icon migration — Lucide → Phosphor + Heroicons
- Add `@phosphor-icons/react` and `@heroicons/react` deps.
- Create thin wrapper `src/components/icons/index.ts` re-exporting the Lucide names used in the app, mapped to Phosphor equivalents (and Heroicons where Phosphor lacks a clean match), with size presets `nav` (18), `card` (20), `header` (24).
- Codemod: replace `from "lucide-react"` → `from "@/components/icons"` across all `src/**/*.tsx` so every existing `<Menu />`, `<Home />`, etc. stays working but renders Phosphor at standardized sizes via a default size context. Inline overrides for known nav/card/header contexts where size is set explicitly.

### 5. Removing decorative elements
- Strip blob/pattern/gradient backgrounds from: `Index.tsx`, `Hero` sections, business audience pages, dashboards, empty states.
- Empty states: replace illustrations with a centered `<p>` + single primary `Button`.
- `gradient-hero`, `gradient-warm`, `gradient-dark`, `gradient-primary` → flat `bg-primary` or `bg-background`.

### 6. Typography enforcement
- Global `body` → `font-medium`.
- Headings via base layer: `h1` 24/`semibold`, `h2` 20/`semibold`, `h3` 16/`semibold`.
- No `font-bold` except where explicitly page-title (h1) — done via base layer, not per-component.

### What I will NOT touch
- Routing, data fetching, Supabase queries, auth, business logic.
- Modal radii (kept at 12px per spec).
- Red/green semantic states.

### Risk notes
- Icon swap is the biggest mechanical change. The wrapper-and-codemod approach keeps all existing JSX (`<Menu />`, `<Home />`) working without touching every file individually — only the import path changes.
- Some components use `bg-gradient-to-*` Tailwind utilities directly (not CSS vars). I'll grep and flatten those to solid `bg-primary` / `bg-background`.
- Decorative blob removal is judgment-based; I'll remove obvious decorative SVGs/divs and keep functional imagery (course thumbnails, avatars, logos).

Shall I proceed?