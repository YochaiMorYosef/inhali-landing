# Inhali · Lollipop landing page

Bilingual (English / Hebrew RTL) investor landing page for Inhalimed Ltd. and its Lollipop hands-free inhaler, built to support the Seed round on ExitValley.

Static site: plain HTML, CSS and JS. No build step and no dependencies.

## Run locally
Open `index.html`, or serve the folder:
```
python3 -m http.server 8080
```

## Edit
- **ExitValley campaign link:** `EXITVALLEY_URL` at the top of `assets/main.js`
- **English copy:** directly in `index.html`
- **Hebrew copy:** `assets/i18n.js` (same keys as the `data-i18n` attributes)
- **Language:** toggle in the nav, or link with `?lang=he`
- **Styles:** `assets/styles.css` (brand colors are CSS variables at the top)

## Deploy
Any static host works (Vercel, Netlify, GitHub Pages). On Vercel, import the repo with no framework preset and no build command.
