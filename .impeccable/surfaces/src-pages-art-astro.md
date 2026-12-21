---
version: 1
slug: "src-pages-art-astro"
primary_target: "src/pages/art.astro"
related_targets: ["src/components/ArtGallery.tsx","src/pages/index.astro"]
---

## Scope
Fine-art gallery: new /art page (full wall), "Art" in hero + footer nav, home section after Selected Work (first pieces + link to /art). Ported from the user's other project (AllImageGrid), restyled into the Studio Flythrough system.

## Mode
Experience — the artwork leads, chrome recedes.

## Audience / job
People meeting the fine-art side (oil, mixed media), often with no engineering context; engineering peers who scroll on. Job: browse the wall, open a piece full-screen, step through, read what it is.

## Constraints
Flat (no shadows), hairlines + tonal shifts only, accent never a fill, four locked type roles, custom difference-blend cursor must stay visible over the viewer, prefers-reduced-motion honored. Placeholder images until the user supplies real pieces.

## Open decisions
Real artwork files, titles and metadata (user-supplied). Image optimization pipeline once real files exist.

## Direction contract
- THESIS: A salon wall, not a product grid: one ragged masonry of uncropped pieces at their true proportions, grey at rest so the wall reads as one surface, each piece blooming into colour under the cursor. Refuses the uniform cropped card grid.
- OWN-WORLD: Page ground, seams of 2% of a column between pieces (same across as down), no frames or shadows; Austin for titles, Plex Mono for year/medium/size/counter (measurement), Druk Wide only for the page title, Graphik only where the site already uses it (back link, notes). Controls are the system's one pill (the theme toggle's) with the character-roll hover; the shuffle pill carries one drawn SVG mark.
- STORY: Visitor sees the wall, hovers (colour), clicks: the piece flies from its spot on the wall to full screen, caption beneath; arrows/swipe/keys step through; close flies it home. Shuffle re-hangs the wall with every piece travelling to its new spot.
- FIRST VIEWPORT: /art — back link, Druk Wide "Art" title, one serif line, then the wall starts within the fold; the shuffle control sticks at bottom centre while the wall is on screen.
- FORM: Masonry wall + full-screen viewer, seed: none (pinned) "can you port it into this project and place it in a logical place"
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
