# landing/ — Acid Photolab website

Static site: scroll-driven 3D iPhone (three.js + GSAP ScrollTrigger, built with Vite), plus `/privacy/`, `/terms/` and `/support/`.
Only pictures are shipped; no effect code from the app is on the page.

## Run it
```
cd landing
npm install
npm run dev        # local preview
npm run build      # writes landing/dist
```

## Languages
The home page exists in nine languages: en (at `/`), vi, de, es, fr, it, pt (European Portuguese), nl, pl (at `/<code>/`).
Each is a static HTML file, so search engines index every language. There is no client-side text swapping and no automatic redirect;
visitors switch with the plain links (EN VI DE ...) in the end bar.

- `home.template.html` is the home page with `{{key}}` placeholders. `locales/<code>.json` holds the strings (flat keys).
- `scripts/build-locales.mjs` (plain Node, no dependencies) fills the template for every locale, falls back to the English string for a missing key,
  HTML-escapes the values, and writes `index.html` (en) and `<code>/index.html`. It also rewrites `public/sitemap.xml` and the language list
  between the `langs:start`/`langs:end` markers in the legal pages' footers. `npm run dev` and `npm run build` run it first.
- `index.html` and the `<code>/` folders are generated and git-ignored. Edit the template and the JSON, never the generated files.
- The base URL lives in one constant, `SITE`, in the build script. Canonical, `og:url`, hreflang and the sitemap use it.
- The legal pages (`privacy`, `terms`, `support`) stay in English. Non-English home pages say so in the end bar (`legal_note`).

### Add a language
1. Copy `locales/en.json` to `locales/<code>.json` and translate it. Missing keys fall back to English.
2. If the code is new, add its `og:locale` to `OG_LOCALE` in the build script (and to `ORDER` to place it in the switcher).
3. Add `landing/<code>/` to the root `.gitignore`. `vite.config.js` picks the new page up on its own.
4. `npm run build`, then look at it at 1280x720 and 390x844 (long words can need a smaller `h2`, see the `html[lang=...]` idea in `style.css`).

The translations are first-pass, written by Claude. They need a read by a native speaker before launch. The app's own wording
(`app/AcidPhotolab/Resources/Localizable.xcstrings`) was used for terms such as layer, texture, export and poster.

## Preview builds made by Claude
Claude builds from a temp copy so the Mac's `node_modules` is not touched: copy `landing/` (without `node_modules` and `dist`) to `/tmp/lb`,
run `npm install` and `npx vite build` there, then copy its `dist/` back to `landing/dist`.

## Real app screens
`public/screens/01-home.png` … `05-export.png` are placeholders. Replace each with a real iPhone screenshot
(same file names, portrait, about 1179×2556 or any 9:19.5 ratio), then rebuild. Order = scroll order:
home, cut, effects, texture, export.

## Deploy on Cloudflare Pages
1. Cloudflare dashboard → Workers & Pages → Create → Pages → connect this GitHub repo.
2. If the repo is this `landing` folder on its own (the web repo): root directory `/`. If it is the whole project: root directory `landing`. Build command `npm run build`, output directory `dist`. Node 22 comes from `.node-version`.
3. Add the custom domain (suggested: `acidphotolab.keyyard.xyz`; a path such as keyyard.xyz/acid-photolab would be served by the Vercel site, not here).
4. Once live, the privacy URL for App Store Connect is `https://<domain>/privacy/` and the app's `Links.swift` must point at it.

## Credits
iPhone model: "iPhone 16 - Free" by Wes (https://sketchfab.com/wimell), Sketchfab Standard licence. Credit is shown in the end bar.
Fonts: Barlow Condensed and Space Mono (SIL OFL).

## Legal pages
`privacy`, `terms` and `support` are plain drafts written from how the app behaves today. Have them read by someone qualified before submission; update them if the app starts collecting anything new.
