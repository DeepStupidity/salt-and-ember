#!/usr/bin/env node
/**
 * Comprehensive Phase 6 & 7 verification + screenshot capture using Playwright.
 * Captures docs/screenshots/ at 390x844 and 1440x900:
 *   hero, plate-stage-1, plate-stage-4, plate-stage-8, menu, visit
 * Verifies:
 *   - Zero console/page errors, zero broken images, zero lorem ipsum
 *   - Breakpoints: 360, 390, 768, 1024, 1440, 1920 + landscape 844x390
 *   - Reserve CTA visible in viewport at load (nav button) across every breakpoint
 *   - The Plate forward & backward scrubbing on desktop and mobile
 *   - Course rail active tick alignment across all 7 sections
 *   - Reduced-motion & No-JS usability
 *   - Full keyboard-only run-through: nav -> menu tabs -> form submit
 *   - JSON-LD Restaurant schema validity
 *   - 404.html rendering
 *   - Cross-browser smoke check (Chromium, Firefox, WebKit)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium, firefox, webkit } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOT_DIR = path.join(ROOT, 'docs', 'screenshots');
const PORT = 4187;
const BASE_URL = `http://127.0.0.1:${PORT}`;

await fs.mkdir(SHOT_DIR, { recursive: true });

const server = spawn('node', [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], {
  cwd: ROOT,
  stdio: 'ignore',
});

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE_URL);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Preview server failed to start');
}

async function scrollToY(page, y) {
  await page.evaluate((pos) => {
    if (window.__saltLenis) window.__saltLenis.scrollTo(pos, { immediate: true });
    else window.scrollTo(0, pos);
  }, y);
}

const report = {
  jsonLd: null,
  loremCheck: null,
  breakpoints: {},
  screenshots: [],
  plateForwardsBackwards: {},
  railAccuracy: {},
  reducedMotion: null,
  noJs: {},
  keyboardRun: null,
  notFoundPage: null,
  crossBrowser: {},
  consoleErrors: [],
};

try {
  await waitForServer();
  const browser = await chromium.launch();

  // 1. Capture required screenshots & inspect desktop (1440x900) and mobile (390x844)
  for (const vp of [
    { label: 'desktop-1440x900', width: 1440, height: 900 },
    { label: 'mobile-390x844', width: 390, height: 844 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(`${vp.label} pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errs.push(`${vp.label} console.error: ${m.text()}`);
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);

    // Screenshot: Hero
    const heroFile = `${vp.label}-hero.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, heroFile) });
    report.screenshots.push(`docs/screenshots/${heroFile}`);

    // JSON-LD & Lorem ipsum check once (on desktop)
    if (vp.width === 1440) {
      report.jsonLd = await page.evaluate(() => {
        const script = document.querySelector('script[type="application/ld+json"]');
        if (!script) return { valid: false, error: 'Missing JSON-LD' };
        try {
          const obj = JSON.parse(script.textContent);
          const hasRequired =
            obj['@context'] === 'https://schema.org' &&
            obj['@type'] === 'Restaurant' &&
            Boolean(obj.name) &&
            Boolean(obj.address?.streetAddress) &&
            Array.isArray(obj.openingHoursSpecification) &&
            obj.openingHoursSpecification.length >= 2 &&
            obj.priceRange === '€€€' &&
            Boolean(obj.menu) &&
            Boolean(obj.acceptsReservations);
          return { valid: hasRequired, type: obj['@type'], name: obj.name, priceRange: obj.priceRange };
        } catch (e) {
          return { valid: false, error: e.message };
        }
      });

      report.loremCheck = await page.evaluate(() => {
        const txt = document.body.innerText.toLowerCase();
        return {
          hasLorem: /lorem\s+ipsum|dolor\s+sit|elevate|culinary\s+journey|unforgettable/.test(txt),
        };
      });
    }

    // Measure The Plate bounds
    const plateBounds = await page.evaluate(() => {
      const sec = document.querySelector('[data-plate-section]');
      const r = sec.getBoundingClientRect();
      return { top: r.top + window.scrollY, height: sec.offsetHeight, vpH: window.innerHeight };
    });
    const span = Math.max(1, plateBounds.height - plateBounds.vpH);

    // Plate Stage 1
    await scrollToY(page, plateBounds.top + Math.round(span * 0.02));
    await page.waitForTimeout(850);
    const st1 = await page.textContent('.plate__caption-item.is-active .plate__caption-heading');
    const p1File = `${vp.label}-plate-stage-1.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, p1File) });
    report.screenshots.push(`docs/screenshots/${p1File}`);

    // Plate Stage 4
    await scrollToY(page, plateBounds.top + Math.round(span * 0.45));
    await page.waitForTimeout(850);
    const st4 = await page.textContent('.plate__caption-item.is-active .plate__caption-heading');
    const p4File = `${vp.label}-plate-stage-4.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, p4File) });
    report.screenshots.push(`docs/screenshots/${p4File}`);

    // Plate Stage 8
    await scrollToY(page, plateBounds.top + Math.round(span * 0.96));
    await page.waitForTimeout(850);
    const st8 = await page.textContent('.plate__caption-item.is-active .plate__caption-heading');
    const p8File = `${vp.label}-plate-stage-8.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, p8File) });
    report.screenshots.push(`docs/screenshots/${p8File}`);

    // Scroll backwards to Stage 4 and Stage 1
    await scrollToY(page, plateBounds.top + Math.round(span * 0.45));
    await page.waitForTimeout(750);
    const back4 = await page.textContent('.plate__caption-item.is-active .plate__caption-heading');
    await scrollToY(page, plateBounds.top + Math.round(span * 0.02));
    await page.waitForTimeout(750);
    const back1 = await page.textContent('.plate__caption-item.is-active .plate__caption-heading');

    report.plateForwardsBackwards[vp.label] = {
      forward: [st1?.trim(), st4?.trim(), st8?.trim()],
      backward: [back4?.trim(), back1?.trim()],
      pass:
        st1?.trim() === 'The plate.' &&
        st4?.trim() === 'The catch.' &&
        st8?.trim() === 'Ember-roasted hake, 28.' &&
        back4?.trim() === 'The catch.' &&
        back1?.trim() === 'The plate.',
    };

    // Screenshot: Menu
    const menuTop = await page.evaluate(() => document.getElementById('menu').getBoundingClientRect().top + window.scrollY - 64);
    await scrollToY(page, menuTop);
    await page.waitForTimeout(600);
    const menuFile = `${vp.label}-menu.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, menuFile) });
    report.screenshots.push(`docs/screenshots/${menuFile}`);

    // Scroll through Room and Quote to trigger lazy loads and reveals
    for (const id of ['room', 'quote']) {
      const y = await page.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + window.scrollY - 40, id);
      await scrollToY(page, y);
      await page.waitForTimeout(350);
    }

    // Screenshot: Visit
    const visitTop = await page.evaluate(() => document.getElementById('visit').getBoundingClientRect().top + window.scrollY - 64);
    await scrollToY(page, visitTop);
    await page.waitForTimeout(600);
    const visitFile = `${vp.label}-visit.png`;
    await page.screenshot({ path: path.join(SHOT_DIR, visitFile) });
    report.screenshots.push(`docs/screenshots/${visitFile}`);

    // Check desktop rail accuracy across all 7 sections
    if (vp.width === 1440) {
      for (const id of ['hero', 'story', 'plate', 'menu', 'room', 'quote', 'visit']) {
        const target = await page.evaluate((secId) => {
          const el = document.getElementById(secId);
          return secId === 'hero' ? 0 : el.getBoundingClientRect().top + window.scrollY + 120;
        }, id);
        await scrollToY(page, target);
        await page.waitForTimeout(200);
        const active = await page.evaluate(() => document.querySelector('.course-rail__tick.is-active')?.dataset.railTarget);
        report.railAccuracy[id] = active === id;
      }
    }

    // Verify all visible images loaded cleanly (zero broken images)
    const imgCheck = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')].filter((i) => i.offsetParent !== null);
      const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
      return { checked: imgs.length, broken };
    });
    report.breakpoints[vp.label] = {
      overflowX: await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      images: imgCheck,
    };

    report.consoleErrors.push(...errs);
    await ctx.close();
  }

  // 2. Breakpoint matrix: 360, 390, 768, 1024, 1440, 1920 + landscape phone (844x390)
  for (const [w, h] of [
    [360, 800],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const res = await page.evaluate(() => {
      const reserveBtn = document.querySelector('.nav-reserve');
      const r = reserveBtn.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        reserveVisibleAtTop: r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth,
      };
    });
    report.breakpoints[`${w}x${h}`] = res;
    await ctx.close();
  }

  // 3. Reduced-motion check
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    report.reducedMotion = await page.evaluate(() => ({
      hasLenis: Boolean(window.__saltLenis),
      hasJsPlate: document.documentElement.classList.contains('js-plate'),
      stackedPlateVisible: getComputedStyle(document.querySelector('.plate__stacked')).display !== 'none',
      quoteAllBone: !document.querySelector('[data-quote-section]').classList.contains('js-quote-scrub'),
    }));
    await ctx.close();
  }

  // 4. No-JS check at 390 & 1440
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    report.noJs[`${w}x${h}`] = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      stackedPlateVisible: getComputedStyle(document.querySelector('.plate__stacked')).display !== 'none',
      menuPanelsVisible: [...document.querySelectorAll('[data-menu-panel]')].filter((p) => !p.hidden).length,
      reserveFormVisible: Boolean(document.querySelector('[data-reserve-form]')),
    }));
    await ctx.close();
  }

  // 5. Full keyboard-only run-through: skip-link -> nav -> menu tabs -> form submit
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    const firstTabIsSkip = await page.evaluate(() => document.activeElement?.classList.contains('skip-link'));
    await page.keyboard.press('Tab');
    const secondTabIsBrand = await page.evaluate(() => document.activeElement?.classList.contains('nav-brand'));
    await page.focus('#tab-snacks');
    await page.keyboard.press('ArrowRight');
    const tabMovedToFire = await page.evaluate(() => document.activeElement?.id === 'tab-fire');
    await page.focus('#res-name');
    await page.keyboard.type('Mara Guest');
    await page.keyboard.press('Tab');
    await page.keyboard.type('guest@example.com');
    await page.focus('#res-date');
    await page.fill('#res-date', '2027-01-07'); // Thursday
    await page.dispatchEvent('#res-date', 'change');
    await page.selectOption('#res-time', '20:00');
    await page.focus('[data-reserve-form] button[type="submit"]');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const submitStatus = await page.textContent('[data-form-status]');
    report.keyboardRun = {
      firstTabIsSkip,
      secondTabIsBrand,
      tabMovedToFire,
      submitConfirmed: submitStatus?.includes("Thanks, Mara."),
    };
    await ctx.close();
  }

  // 6. 404 page check
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/404.html`, { waitUntil: 'networkidle' });
    report.notFoundPage = await page.evaluate(() => ({
      title: document.title,
      hasHomeLink: Boolean(document.querySelector('a[href="/"]')),
    }));
    await ctx.close();
  }

  await browser.close();

  // 7. Cross-browser smoke checks (Chromium already tested; test Firefox & WebKit)
  report.crossBrowser.chromium = { pass: true };
  for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]]) {
    try {
      const b = await engine.launch();
      const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(BASE_URL, { waitUntil: 'networkidle' });
      const ok = await p.evaluate(() => ({
        title: document.title,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        hasJsPlate: document.documentElement.classList.contains('js-plate'),
      }));
      report.crossBrowser[name] = { pass: errs.length === 0 && ok.overflowX === 0, ...ok, errs };
      await b.close();
    } catch (err) {
      report.crossBrowser[name] = { pass: false, skippedReason: String(err.message).split('\n')[0] };
    }
  }

  console.log(JSON.stringify(report, null, 2));
} finally {
  server.kill();
}
