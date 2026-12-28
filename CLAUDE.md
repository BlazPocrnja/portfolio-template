## Design Context

This is a **brand-register** personal portfolio for a full-stack/product engineer who is also a practicing fine artist (oil painting, mixed media). Goal is reputation/network, not conversion — see [PRODUCT.md](PRODUCT.md) for the full strategic brief and [DESIGN.md](DESIGN.md) for the visual system ("Heat on Limed Wood").

Key rules to respect in any UI work:
- **Bold & experimental, studio-not-showroom** — push intensity, don't sand it down toward generic-safe.
- **No pure black or white.** One grey ground, one oxide ink (light); olive soot and apricot (dark). No second ground tint.
- **Flat by default** — no `box-shadow` anywhere; the drama comes from the live fields (`src/lib/field.ts`), not from lift.
- **Pale type only on dark-enough fields** (ember, coal, or a shaded one). On the bright ones (Work, Art, Info, 404) the title turns with the field instead (`data-over`, see DESIGN.md).
- **The wood grain is one continuous board** — it is drawn in page coordinates and must never break between sections.
- **One typeface, Aileron** — 800 capitals packed tight for display, plain 400/700 for everything else.
- Avoid generic dev-portfolio patterns: card grids, gradient text, tracked uppercase eyebrows, numbered section markers as decoration.
- Both the engineering work and the fine-art work must get equal visual weight — never demote the art to a secondary section.

Run `/impeccable` for the full command menu (critique, polish, live, etc.) when doing further design work here.
