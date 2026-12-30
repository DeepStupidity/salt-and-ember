# Salt & Ember

A single-page editorial restaurant site for **Salt & Ember**, a fictional 40-seat wood-fired kitchen in Old Town (`14 Harbour Lane`). Built with **Vite**, vanilla HTML/CSS/JS, **GSAP 3 + ScrollTrigger**, **Lenis**, and self-hosted **Fraunces** + **Inter Tight** variable fonts.

## Highlights

- **The Plate**: a pinned 8-stage scroll sequence (`ScrollTrigger`) that builds the signature ember-roasted hake dish layer by layer with held crossfades, progress counter, lazy preloading, and a stacked recipe-card fallback for `prefers-reduced-motion` and no-JS.
- **Course Rail**: a fixed desktop progress rail (`I`–`VII`) with active section tracking, smooth-scroll navigation, and a `Stage n / 8` counter inside The Plate (collapses to a 2px top progress bar below `1024px`).
- **Accessible Menu & Reservation Form**: keyboard-navigable ARIA tabs with roving tabindex on desktop, stacked courses on mobile, rotating dish photography, and a Netlify-ready reservation request form that enforces service hours and blocks Mondays/Tuesdays.
- **Performance & Accessibility**: Lighthouse **100 / 100 / 100 / 100** on both mobile and desktop; JS bundle `56.8 KB` gzipped; hero AVIF `88.9 KB`.

---

## Local development

Requires Node 20+ (verified on Node v24.24.0 / npm 11.21.3).

```bash
npm install
npm run dev       # Start Vite dev server
npm run build     # Build production static bundle to dist/
npm run preview   # Preview built dist/ locally
```

## Regenerating & optimizing images

Every prompt, style reference, and sequential edit chain is logged in [`assets-src/prompts.json`](./assets-src/prompts.json). Raw source PNGs live in `assets-src/raw/`.

```bash
# Regenerate all shots with the Gemini API (Nano Banana)
GEMINI_API_KEY="your-key" npm run images

# Or regenerate a single shot (e.g. after quota resets)
GEMINI_API_KEY="your-key" npm run images -- --only=plate-01
GEMINI_API_KEY="your-key" npm run images -- --only=room-4
GEMINI_API_KEY="your-key" npm run images -- --only=room-5

# Convert assets-src/raw/*.png into 640/1280/1920 AVIF & WebP + LQIP + OG image
npm run optimize
```

> **Note on quota fallbacks:** During the initial overnight build, 11 shots (`hero-fire`, `story-hands`, `chef`, `map-stylized`, `menu-dish-1..4`, `room-1..3`) were generated with Nano Banana before hitting `HTTP 429 RESOURCE_EXHAUSTED`. `hero-fire-mobile` was cropped/graded from `hero-fire.png`, `plate-01..08` use pixel-aligned chiaroscuro stoneware fallback plates (`scripts/build-fallback-plates.mjs`), and `room-4`/`room-5` render `--soot` architectural gradient fallback panels. Re-running `npm run images && npm run optimize` with an active `GEMINI_API_KEY` replaces them seamlessly.

## Verification & screenshots

```bash
npm run build
node scripts/verify-site.mjs
```

Captures desktop (`1440×900`) and mobile (`390×844`) screenshots into [`docs/screenshots/`](./docs/screenshots/) and verifies console errors, breakpoints, forward/backward Plate scrubbing, course rail tracking, keyboard navigation, reduced-motion, no-JS, and JSON-LD validity.

## Deploying

`npm run build` outputs a static site in `dist/` (including `404.html`, `robots.txt`, `sitemap.xml`, `og-image.jpg`, and `img/`).

- **Netlify (recommended for working reservation form submissions):** Connect the repo with build command `npm run build` and publish directory `dist`. [`netlify.toml`](./netlify.toml) sets immutable cache headers for `/img/*` and `/fonts/*`, and Netlify Forms automatically captures `form[name="reservations"]`.
- **Cloudflare Pages / Vercel / GitHub Pages:** Deploy `dist/` directly as a static site (submissions without Netlify Forms display the honest request confirmation state and log the payload via `console.info`).

---

*Photography generated with AI (Google Nano Banana). Salt & Ember is a fictional restaurant.*
