# DESIGN.md — Editorial / Swiss

Typography-forward, near-monochrome system. Adapted from the Ramp direction in
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT).
Bold Inter type carries the hierarchy; colour is restrained; surfaces are flat with hairlines.

## Visual theme
Warm paper canvas, ink text, generous whitespace. No gradients, no glow, no drop shadows
beyond subtle card elevation. Separation comes from hairlines and stone bands.

## Typography
- **Font:** Inter (400/500/600/700/800), loaded via Google Fonts.
- **Display:** headings are large and `font-extrabold` with tight tracking (`-0.035em` on h1,
  `-0.02em` on h2/h3). Hierarchy comes from size + weight, not colour.
- **Two-tone headlines:** lead clause in `foreground`, continuation in `muted-foreground`.
- **Numbers:** `tabular-nums` for prices and table figures.
- Body `text-pretty`, headings `text-balance`.

## Colour roles (HSL CSS vars in `src/index.css`)
- `background` warm off-white, `foreground` near-black ink
- `primary` ink (black buttons, avatar, active states), `primary-foreground` paper
- `secondary`/`muted` warm stone (section bands, chips), `muted-foreground` warm grey
- `border`/`input` hairline, `ring` ink
- `destructive` red (cancel/delete); success/amber reserved for booking status only
- Dark-mode tokens defined (ink inverted) but no toggle ships.

## Components
- **Buttons:** solid ink primary, outline (hairline) secondary, ghost for low-emphasis.
  `radius 0.5rem`. Visible `focus-visible` ring.
- **Cards:** white, 1px hairline, subtle hover lift (`-translate-y-0.5` + shadow).
- **Badges:** neutral stone chips; status badges use success/secondary.
- **Inputs:** white, hairline border, correct `type`/`autocomplete`.
- **Tables (admin):** hairline rows, muted uppercase headers, `overflow-x-auto`.

## Layout
- Centered `container` (max ~1280px), stone hero band, hairline section dividers.
- Responsive: mobile-first; grids collapse to one column; sidebar stacks on top.

## Do / Don't
- **Do:** let type lead, keep colour restrained, show real content (live venues).
- **Don't:** eyebrow pills, gradient text, glow blobs, generic feature-card trios,
  invented claims/metrics, `transition: all`, icon buttons without `aria-label`.

## Agent prompt guide
When building UI here: Inter type, ink-on-paper, flat + hairlines, bold tight headings,
one restrained accent. Prefer real data over marketing filler. Honour `prefers-reduced-motion`.
