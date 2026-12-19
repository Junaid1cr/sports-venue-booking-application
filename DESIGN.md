# DESIGN.md — Orange / Slate

An energetic, image-driven system on a light base: a warm **orange** accent used in a
balanced way over cool **slate** neutrals, with bold Inter typography and real sports
photography. Colour appears on actions, links, active states and key highlights; the rest
stays neutral.

## Visual theme

Light slate canvas with a subtle dotted texture so white cards pop. Image-forward: a
photographic hero with a dark scrim, a sports bento grid, and real venue photos. Flat with
hairlines and soft hover elevation — no heavy shadows, no gradient-glow filler.

## Typography

- **Font:** Inter (400–800), loaded via Google Fonts.
- Headings are large and `font-extrabold` with tight tracking (`-0.035em` on h1).
  Hierarchy comes from size + weight.
- Two-tone headlines: lead clause in `foreground`, continuation / accent in
  `primary` or `muted-foreground`.
- `tabular-nums` for prices; headings `text-balance`, body `text-pretty`.
- Prices render in **₹ (INR)** via `Intl.NumberFormat('en-IN')`.

## Colour roles (HSL CSS vars in `src/index.css`)

- `background` light slate tint · `foreground` dark slate (not pure black)
- `primary` **orange** (buttons, logo, avatar, active states, links, focus ring)
- `secondary` / `muted` cool slate (chips, section bands) · `muted-foreground` slate grey
- `border` / `input` hairline · `ring` orange
- `destructive` red (cancel/delete); `emerald` / `amber` tints for booking status only
- Dark-mode tokens exist but no toggle ships.

## Components

- **Buttons:** solid orange primary, hairline outline, ghost. `radius 0.75rem`, visible
  `focus-visible` ring.
- **Navbar:** floating, blurred, rounded pill; active nav pill; avatar dropdown on
  desktop, hamburger (with the user menu folded in) on mobile.
- **Cards:** white, hairline, hover lift (`-translate-y-0.5` + shadow).
- **Hero / sport tiles:** photo + dark scrim gradient + text shadow for legibility.
- **Badges:** soft orange (sport), emerald/secondary (status).
- **Tables (admin):** hairline rows, muted uppercase headers, `overflow-x-auto`.

## Layout

- Centered `container`, sections separated by rhythm and hairlines, dotted page texture.
- Landing: hero + search → sports bento → browse by city → popular venues.
- Mobile-first; grids collapse to one column; the admin sidebar stacks on top.

## Do / Don't

- **Do:** let type and real imagery lead; keep colour balanced; show real content
  (live venues, real cities/prices); honour `prefers-reduced-motion`.
- **Don't:** gradient-text headings, empty glow blobs, generic feature-card trios,
  invented claims/metrics, `transition: all`, icon buttons without `aria-label`,
  low-contrast text over images (always scrim + shadow).

## Provenance

Direction adapted from the Ramp / editorial references in
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT) and the
anti-slop principles in the project's `design-taste` and Vercel `web-design-guidelines`
skills. No third-party branding is reproduced.
