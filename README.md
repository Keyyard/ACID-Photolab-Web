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

## Real app screens
Preview builds made by Claude go to `dist/` from a temp copy, so `node_modules` stays the Mac install.

`public/screens/01-home.png` … `05-export.png` are placeholders. Replace each with a real iPhone screenshot
(same file names, portrait, about 1179×2556 or any 9:19.5 ratio), then rebuild. Order = scroll order:
home, cut, effects, texture, export.

## Deploy on Cloudflare Pages
1. Cloudflare dashboard → Workers & Pages → Create → Pages → connect this GitHub repo.
2. Root directory `landing`, build command `npm run build`, output directory `dist`, Node 22.
3. Add the custom domain (suggested: `acidphotolab.keyyard.xyz`; a path such as keyyard.xyz/acid-photolab would be served by the Vercel site, not here).
4. Once live, the privacy URL for App Store Connect is `https://<domain>/privacy/` and the app's `Links.swift` must point at it.

## Credits
iPhone model: "iPhone 16 - Free" by Wes (https://sketchfab.com/wimell), Sketchfab Standard licence. Credit is shown in the footer.
Fonts: Barlow Condensed and Space Mono (SIL OFL).

## Legal pages
`privacy`, `terms` and `support` are plain drafts written from how the app behaves today. Have them read by someone qualified before submission; update them if the app starts collecting anything new.
