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

The same system as the site (see `DESIGN.md`): Aileron, one oxide ink on grey, and a strip of the site's field down the side. `img/footer.jpg` (resume) and `img/about.jpg` (CV) are stills of the shader in `src/lib/field.ts`: the same pattern in the colours of the site's footer and its About panel. Each template picks one with `--field`.

Aileron is CC0 (`fonts/LICENSE-aileron.txt`). The Resume Sans files next to it are from the previous design and are no longer loaded.
