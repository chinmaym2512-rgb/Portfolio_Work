# Chinmay Mandawat — Portfolio Website

Production single-page portfolio built from the two Google Stitch exports
(desktop = content source of truth, responsive = mobile layout reference).
The design, content, colours, typography and interactions are preserved;
the responsive export's story timeline was replaced with the desktop
export's real Work Experience section, and the Skills section (missing in
the responsive export) is kept, per the brief.

## Folder structure

```
site/                     ← deploy this folder (static site, no build needed to serve)
  index.html
  assets/css/styles.css   ← compiled Tailwind + original custom CSS + self-hosted fonts
  assets/js/main.js       ← all interactions + contact-form config
  assets/images/          ← all 21 supplied images, local, optimised (~3.3 MB total)
  assets/fonts/           ← Plus Jakarta Sans, Space Grotesk, Material Symbols (subset)
src/                      ← build sources (merge script, CSS inputs)
tests/run-tests.mjs       ← 58 automated browser tests (Playwright)
tailwind.config.js        ← original Stitch theme tokens
```

## Run locally

```bash
npm run serve        # http://localhost:4173
# or simply open site/index.html in a browser
```

## Deploy (free static hosting)

Deploy the **`site/` folder only** — no server or build step required:

- **Cloudflare Pages / Netlify / Vercel:** drag-and-drop the `site` folder,
  or connect the repo and set the output/publish directory to `site`.
- **GitHub Pages:** publish the `site` folder contents to the Pages branch.

After choosing the production domain, add a canonical link in
`site/index.html` (`<link rel="canonical" href="https://your-domain/">`)
and make `og:image` an absolute URL.

## Contact form

Open `site/assets/js/main.js` and set `FORM_ENDPOINT` at the top to a real
form-service URL (Formspree, Web3Forms, or your own serverless function)
that accepts a JSON POST (`name`, `email`, `projectType`, `timeline`,
`brief`) and returns a 2xx status. The "Inquiry Received" screen appears
**only** after that endpoint confirms success.

While `FORM_ENDPOINT` is empty, submitting opens the visitor's email app
with the inquiry prefilled to chinmaymandawat25@gmail.com and shows an
honest status message — it never fakes a successful submission.
No credentials belong in this file; form services use a public endpoint URL.

## Rebuild from the Stitch exports

```bash
npm install
npm run build        # regenerates site/index.html + site/assets/css/styles.css
npm test             # needs the site served on :4173 (npm run serve)
```

`src/build.py` merges the exports in `reference/` (not shipped in the
deploy zip): responsive shell + desktop Work Experience/Skills, local image
mapping by alt text, Dell case-study links converted to the in-page project
modal (that separate HTML file was not supplied), metadata, lazy loading.

## Notes

- The hero portrait arrived with a white background; it was converted to
  transparent WebP so it blends into the dark hero exactly as in the
  reference screenshots.
- `auto_fix_high` no longer exists in current Material Symbols; the Firefly
  AI chip uses its renamed successor `auto_fix` (same sparkle icon).
- Fonts are self-hosted, so the site has zero runtime dependencies and
  works fully offline once loaded.
