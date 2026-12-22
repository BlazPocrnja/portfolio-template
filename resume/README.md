# Resume and CV

One-page US Letter documents in HTML/CSS, printed to PDF with the locally installed Chrome or Edge.

- `sidebar/`: software resume; its `style.css` is the shared look
- `art/`: art CV, reusing `sidebar/style.css` with a few layout overrides
- `base.css`: fonts, page size and hairlines, shared by every template folder here

```
npm run resume        # both, into resume/dist/
npm run resume art    # just one
```

For live previews, run `npm run dev` and open `/resume/`. Edits to a template show up as you save. The preview exists only in the dev server.

Text goes in `index.html`; spacing and colors are the variables in `style.css`. The page is fixed at one sheet, so anything past the bottom edge is cut off.

This folder is outside `src/` and `public/`, so it is not part of the deployed site (`scripts/resume-preview.mjs` adds the dev-only preview).

## Fonts

Resume Sans is a modified, renamed TeX Gyre Heros (GUST Font License) standing in for Helvetica Neue; `fonts/build-resume-sans.py` generates it.
