# Salt & Ember

A single-page editorial restaurant site for **Salt & Ember**, a fictional 40-seat wood-fired kitchen in Old Town (`14 Harbour Lane`). Built with **Vite**, vanilla HTML/CSS/JS, **GSAP 3 + ScrollTrigger**, **Lenis**, self-hosted **Fraunces** + **Inter Tight** variable fonts, and full photorealistic **Nano Banana** editorial photography.

## Highlights

- **The Plate**: a pinned 8-stage scroll sequence (`ScrollTrigger`) built from 8 pixel-locked overhead Nano Banana photographs edited step-by-step from an empty matte stoneware plate (`plate-01`) to the finished ember-roasted hake dish with wine glass and linen (`plate-08`), complete with interactive `01`–`08` jump pips, lazy preloading, and a stacked recipe-card fallback for `prefers-reduced-motion` and no-JS.
- **Course Rail**: a fixed desktop progress rail (`I`–`VII`) with active section tracking, smooth-scroll navigation, and a `Stage n / 8` counter inside The Plate (collapses to a 2px top progress bar below `1024px`).
- **Broadsheet Menu & Cellar**: keyboard-navigable ARIA tabs with roving tabindex on desktop, stacked courses on mobile, printed dotted leader hairlines, tasting notes, hover-synced dish photography (including *Ember-roasted hake*), and a zero-JS native `<details>` Cellar & Bar insert.
- **The Room Gallery**: asymmetric 5-photo architectural grid paired with a native `<dialog closedby="any">` full-bleed lightbox (`showModal()`, keyboard arrows, light dismiss, `overscroll-behavior: contain`).
- **Reservation Concierge**: live day-of-week service status ledger, custom-styled native controls, 2-way synced seating time chips (auto-switching between dinner and Sunday lunch, blocking Mondays/Tuesdays), and Netlify Forms support.
- **Performance & Accessibility**: Lighthouse **100 / 100 / 100 / 100** on both mobile and desktop; JS bundle `< 60 KB` gzipped; hero AVIF `88.9 KB`.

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

# Or regenerate a single shot
GEMINI_API_KEY="your-key" npm run images -- --only=plate-04

# Convert assets-src/raw/*.png into 640/1280/1920 AVIF & WebP + LQIP + OG image
npm run optimize
```

## Verification & screenshots

```bash
npm run build
node scripts/verify-site.mjs
```

Captures desktop (`1440×900`) and mobile (`390×844`) screenshots into [`docs/screenshots/`](./docs/screenshots/) and verifies console errors, breakpoints, forward/backward Plate scrubbing, course rail tracking, keyboard navigation, reduced-motion, no-JS, and JSON-LD validity.

## Deploying

`npm run build` outputs a static site in `dist/` (including `404.html`, `robots.txt`, `sitemap.xml`, `og-image.jpg`, and `img/`).

- **Netlify (recommended for working reservation form submissions):** Connect the repo with build command `npm run build` and publish directory `dist`. [`netlify.toml`](./netlify.toml) sets immutable cache headers for `/img/*` and `/fonts/*`, and Netlify Forms automatically captures `form[name="reservations"]`.
- **Cloudflare Pages / Vercel / GitHub Pages:** Deploy `dist/` directly as a static site.

---

*Photography generated with AI (Google Nano Banana). Salt & Ember is a fictional restaurant.*
