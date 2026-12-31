---
name: Creative Developer Portfolio
description: A portfolio printed in one oxide ink on limed grey wood, broken open by live, grainy heat fields. 70s sci-fi paperback, not white-cube gallery.
colors:
  bg: "#d9d8d5"
  bg-elevated: "#cccac4"
  grain: "#c8c5be"
  fg: "#9c2004"
  loud: "#c72808"
  fg-dim: "#75391f"
  line: "rgba(156, 32, 4, 0.5)"
  bg-dark: "#24221a"
  bg-elevated-dark: "#312e23"
  grain-dark: "#312d21"
  fg-dark: "#f0a06a"
  loud-dark: "#f1813f"
  fg-dim-dark: "#c6926c"
  honey: "#f1bb60"
  pale: "#dddbd6"
  soot: "#201e15"
typography:
  display:
    fontFamily: "'Aileron', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(3rem, 10.5vw, 9.5rem)"
    fontWeight: 800
    lineHeight: 0.84
    letterSpacing: "-0.055em"
  lede:
    fontFamily: "'Aileron', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.5rem, 3.2vw, 2.9rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.045em"
  body:
    fontFamily: "'Aileron', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "'Aileron', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
rounded:
  none: "0px"
  pill: "50px"
spacing:
  container: "clamp(1.25rem, 4vw, 3rem)"
  container-desktop: "clamp(4.5rem, 6vw, 6.5rem)"
components:
  theme-toggle:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.5em 0.9em"
  proj-item:
    backgroundColor: "transparent"
    textColor: "{colors.loud}"
    typography: "{typography.display}"
---

# Design System: Creative Developer Portfolio

## 1. Overview

**Creative North Star: "Heat on Limed Wood"**

A quiet grey board with grain in it, printed in one burnt ink. Then, at full width, the board opens onto something hot and moving. The references are the owner's own slide deck (pale grey, oxide type, grainy orange), a wallpaper of liquid orange ribbons, cerused oak, and 70s science-fiction paperbacks. The engraved lightbox figures from the owner's physical work are printed over the fields like cover art.

**Key characteristics**
- No pure black and no pure white, in either theme
- One ink per theme for all type
- One typeface, heavy and packed tight at size, plain when it is there to be read
- Live fields carry the intensity; the ground stays still
- Flat: no shadows

## 2. Colors

**Light (default):** putty grey `#d9d8d5` printed in oxide. `--loud` `#c72808` is for display sizes only; `--fg` `#9c2004` is the same ink darkened to hold 4.5:1 for reading, even where text crosses the grain.
**Dark:** olive soot `#24221a` printed in apricot `#f0a06a`.
**On a field:** always `--pale` `#dddbd6` (the `.on-field` class), whatever the theme. Links there, and the phrase in italics, take `--pale-link`: pale lilac by day (`#cfcbd3`), pale olive by night (`#d3cc98`). Used on the hero and Contact.

### Field tones
Five stops each, dark to light, as `.field-tone-*` classes in `global.css`.
- **heat**: soot, rust, orange, honey. The footer, the Work header.
- **ember**: heat with the bright end held down so pale type can sit on it. Project pages, row hover.
- **coal**: near-black to deep red. Contact.
- **violet**: midnight blue to pale lilac. Art header, the 404.
- **dusk**: black, red, pink. The About panel and the Info header, which is that panel's own page.
- **sky**: the hero's own, set in `Hero.tsx`.

### Named rules
**The Turning Title Rule.** On Work, Art, Info and the 404 the title is blended against it (`data-over="heat|violet|dusk"`: `mix-blend-mode: difference` with that field's own bright colour). It prints near-black on the ribbons, in their colour on the dark, and turns over as they move. The field keeps its full range and is never dimmed for the title. It must be `hide` with a low `soft`, because letters sink where a ribbon is out of focus. The back link does the same. Small reading text does not: shade the field under it. Project pages and Contact are the owner's exceptions: a dim `ember` field with a plain pale title.
**The Same Room Rule.** A page opens on the field its home section uses: About and Info are pink, Work and every project are orange, Contact is red. A project page takes the seed of its own row.
**The One Ink Rule.** Type on the ground is the theme's ink, at one of its weights. Emphasis is italic, not a second colour.
**The One Ground Rule.** The page has one ground colour. Sections are told apart by scale and by fields, never by a second background tint.

## 3. Typography

**Aileron** (CC0, self-hosted) does every job. Weights 400, 700, 800, plus 400 italic.

- **Display** (`.display`): 800, capitals, -0.055em, line-height 0.84. The name, page titles, section titles, project titles, the About statement.
- **Lede**: 700, sentence case, -0.045em. One per page, under the title.
- **Body**: 400, 16px, 1.5.
- **Label**: 700, sentence case, no tracking. Navigation, dates, captions, controls.

Dates and counts sit in brackets: `(2019–2026)`.

**The Packed Capitals Rule.** Tight tracking belongs to display sizes. At reading sizes it is off: letters blur, and in the PDFs the spaces between words stop being extractable.

## 4. The Field

`src/lib/field.ts`, used through `Field.tsx`. One noise surface read three ways:

- **hide**: ribbons with a prism edge
- **ember**: the same, out of focus under film grain, dark enough for type
- **cerused**: the same surface as contour lines, tone on tone, for the ground

One WebGL context paints every field on the page and skips the ones off screen. Scrolling stirs them. Reduced motion holds them still.

**The One Board Rule.** The grain is read in page coordinates, so it runs unbroken from section to section. Put it in with `<Field mode="cerused" />` inside a `.grained` parent; never give a section its own scale or offset.

## 5. Components

- **Loading screen** (`Preloader.tsx`): the name rises on the page's own still grain, then the board lifts away in one piece. Theme tokens only, no colours or effects of its own.
- **Page band** (`PageBand.astro`): a subpage opens with its title at the foot of a full-width field, back link at the top.
- **Index list** (`ProjectsList.tsx`): titles sit on their own rules and swing from margin to margin, with dates at the open end. An ember field wipes up behind the row under the pointer or focus. The preview card stays at the open end and never covers its own title.
- **Art wall** (`ArtGallery.tsx`): uncropped masonry. At rest each piece is a single tone multiplied into the ground; hover brings the colour.
- **Pill**: theme toggle, shuffle, viewer controls. The only rounded shape.
- **Character roll** (`HoverLink.tsx`, `.chr-hover`): short interactive labels.
- **Text link** (`.text-link`): a one-pixel underline.
- **Hero, "The Shadow Box"** (`Hero.tsx`): the owner's engravings at real depths, flown through on scroll, printed over the sky field. The brain is the focus in both themes, by size and place; by day it stands dark against a pale sun, by night it stands lit against a pool of darkness. The mountains, the sparks, the brain, the candle frieze, the devil, the cockatrice and the hands all invert what they cover, like the turning titles: they hang in two extra scenes (`.hero-scene-invert`, one under the floor for the mountains and far stars, one over everything) that blend by difference, in `--invert-ink`, one value per theme. Nothing is laid behind them, and the sun stops short of the creatures, because a mid grey inverts to itself; both creatures wear their lit plate in both themes, never the shadow one, which would make them negatives. The floor is polished marble (`lib/floor.ts`): the darker tile of each pair mirrors the sky, the lamp, the mountains, the brain and the creatures, the paler one is nearly matt so the checker holds. The brain hangs above its reflection, the creatures meet theirs at the feet. `--floor-shine` sets the polish per theme, 0 is matt. The floor darkens toward the bottom so the name and nav can be read.
- **Resume and art CV** (`resume/`): the light theme's own grey, inks and rules, value for value (section headings in the loud oxide, everything else in `--fg`), with a still of a field down the side: ungraded crops from the shader, a different one each, in the footer's colours and in the About panel's, a little under half black, with the shader's own prism edges (settings in `resume/README.md`). A plain diagonal arrow sits above the role; the hero's figures and stars stay on the site.

## 6. Do's and Don'ts

**Do**
- Keep pale type off the bright end of a field: use ember or coal in `ember` mode, or shade the field under it. Titles on a bright field turn instead.
- Give small type on a field a shade (`.field-shade-top`, `.field-shade-foot`).
- Give the art the same scale and full-width treatment as the software.
- Honour `prefers-reduced-motion` on anything that moves.

**Don't**
- Don't use pure black, pure white, or a second ground tint.
- Don't add shadows, glass, gradient text, or card grids.
- Don't put tracked uppercase labels or numbered markers above headings.
- Don't put a field behind long reading text.
