# Resume and CV

One-page US Letter documents in HTML/CSS, printed to PDF with the locally installed Chrome or Edge.

- `sidebar/`: software resume; its `style.css` is the shared look
- `art/`: art CV, reusing `sidebar/style.css` with a few layout overrides
- `base.css`: fonts, page size and hairlines, shared by every template folder here

```
npm run resume        # both, into resume/dist/ and public/
npm run resume art    # just one
```

For live previews, run `npm run dev` and open `/resume/`. Edits to a template show up as you save. The preview exists only in the dev server.

Text goes in `index.html`; spacing and colors are the variables in `style.css`. The page is fixed at one sheet, so anything past the bottom edge is cut off.

The site links to the copies in `public/` (`blaz-pocrnja-resume.pdf` and `blaz-pocrnja-art-cv.pdf`), so run `npm run resume` after an edit and commit them. The HTML here is not deployed; `scripts/resume-preview.mjs` adds the dev-only preview.

## Look

The same system as the site (see `DESIGN.md`): Aileron, the light theme's lilac grey, its burnt orange for section headings, rust for dates and soot for everything else, and a strip of the site's field down the side. `img/footer.jpg` (resume) and `img/about.jpg` (CV) are straight, ungraded stills of the shader in `src/lib/field.ts`: a different crop for each, in the colours of the site's footer and its About panel. Each template picks one with `--field`.

Both are `mode: 'hide', grain: 0.16` with reduced motion on, drawn 2405 × 360 and turned a quarter counter-clockwise. The stops are the light theme's, deeper at the bright end so the pale name reads:

- footer: `#1d1c18 #3f3a28 #b4451a #8a8160 #aaa29e`, `seed: 30.86, scale: 0.58, fringe: 0.75`
- about: `#1d1c18 #4a2c20 #c23f0c #9488a4 #b5acc0`, `seed: 245.44, scale: 0.5, fringe: 0.99`

The teal, blue and red edges are the shader's own prism fringe. It needs some blue in the two brightest stops, so don't take that out when changing them, and don't paint the colours in afterwards. These greyer stops fringe harder than orange ones did, so the footer's is turned down; at full strength the strip goes blue.

Aileron is CC0 (`fonts/LICENSE-aileron.txt`). The Resume Sans files next to it are from the previous design and are no longer loaded.
