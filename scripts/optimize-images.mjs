#!/usr/bin/env node
/**
 * Optimize raw PNGs in assets-src/raw/ into responsive AVIF + WebP in public/img/
 * Sizes: 640, 1280, 1920 (clamped to source width if smaller, always producing the 3 widths for consistent srcset).
 * Also generates:
 *  - src/data/images-meta.json (natural dimensions + 24px blurred LQIP base64)
 *  - public/og-image.jpg (1200x630 crop of hero-fire with crisp SVG wordmark overlay)
 *  - public/apple-touch-icon.png (180x180 brand mark)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets-src', 'raw');
const OUT_DIR = path.join(ROOT, 'public', 'img');
const META_PATH = path.join(ROOT, 'src', 'data', 'images-meta.json');

const WIDTHS = [640, 1280, 1920];

// Target aspect ratios & optional crop adjustments per shot
const TARGET_RATIOS = {
  'hero-fire': [16, 9],
  'hero-fire-mobile': [9, 16],
  'story-hands': [4, 5],
  'plate-01': [1, 1],
  'plate-02': [1, 1],
  'plate-03': [1, 1],
  'plate-04': [1, 1],
  'plate-05': [1, 1],
  'plate-06': [1, 1],
  'plate-07': [1, 1],
  'plate-08': [1, 1],
  'menu-dish-1': [4, 5],
  'menu-dish-2': [4, 5],
  'menu-dish-3': [4, 5],
  'menu-dish-4': [4, 5],
  'room-1': [3, 4],
  'room-2': [4, 3],
  'room-3': [1, 1],
  'room-4': [3, 4],
  'room-5': [16, 9],
  'chef': [4, 5],
  'map-stylized': [4, 3],
};

async function optimizeImage(file) {
  const base = file.replace(/\.[^.]+$/, '');
  const srcPath = path.join(RAW_DIR, file);
  const ratio = TARGET_RATIOS[base];
  const srcMeta = await sharp(srcPath).metadata();

  const aspectW = ratio ? ratio[0] : srcMeta.width;
  const aspectH = ratio ? ratio[1] : srcMeta.height;

  const isHero = base === 'hero-fire' || base === 'hero-fire-mobile';
  const avifQuality = isHero ? 50 : 56;
  const webpQuality = isHero ? 74 : 78;

  const generatedSizes = {};

  for (const w of WIDTHS) {
    const h = Math.round((w * aspectH) / aspectW);
    const pipeline = sharp(srcPath).resize(w, h, { fit: 'cover', position: 'centre' });

    const avifPath = path.join(OUT_DIR, `${base}-${w}.avif`);
    const webpPath = path.join(OUT_DIR, `${base}-${w}.webp`);

    await pipeline.clone().avif({ quality: avifQuality, effort: 3 }).toFile(avifPath);
    await pipeline.clone().webp({ quality: webpQuality, effort: 4 }).toFile(webpPath);

    // Ensure hero-fire 1920 AVIF strictly stays <= 250 KB (§9)
    if (base === 'hero-fire' && w === 1920) {
      let stat = await fs.stat(avifPath);
      let q = avifQuality;
      while (stat.size > 245 * 1024 && q > 28) {
        q -= 4;
        await pipeline.clone().avif({ quality: q, effort: 4 }).toFile(avifPath);
        stat = await fs.stat(avifPath);
      }
    }

    const avifStat = await fs.stat(avifPath);
    const webpStat = await fs.stat(webpPath);
    generatedSizes[w] = { width: w, height: h, avifBytes: avifStat.size, webpBytes: webpStat.size };
  }

  // Generate 24px blurred LQIP base64
  const lqipH = Math.max(12, Math.round((24 * aspectH) / aspectW));
  const lqipBuf = await sharp(srcPath)
    .resize(24, lqipH, { fit: 'cover', position: 'centre' })
    .blur(1.2)
    .webp({ quality: 45 })
    .toBuffer();

  return {
    name: base,
    width: 1280,
    height: Math.round((1280 * aspectH) / aspectW),
    ratio: `${aspectW}/${aspectH}`,
    sizes: generatedSizes,
    lqip: `data:image/webp;base64,${lqipBuf.toString('base64')}`,
  };
}

async function generateOgAndTouchIcon() {
  const heroPath = path.join(RAW_DIR, 'hero-fire.png');
  try {
    await fs.access(heroPath);
    const overlaySvg = Buffer.from(`
      <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#16120F" stop-opacity="0.92"/>
            <stop offset="55%" stop-color="#16120F" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#16120F" stop-opacity="0.1"/>
          </linearGradient>
        </defs>
        <rect width="1200" height="630" fill="url(#fade)"/>
        <rect x="48" y="48" width="1104" height="534" fill="none" stroke="#F2EBE0" stroke-opacity="0.18" stroke-width="1"/>
        <text x="96" y="210" fill="#D2602F" font-family="Georgia, serif" font-size="18" letter-spacing="4">OLD TOWN · WOOD-FIRED KITCHEN</text>
        <text x="96" y="325" fill="#F2EBE0" font-family="Georgia, serif" font-size="96" font-weight="400">Salt &amp; Ember</text>
        <text x="96" y="395" fill="#A79C8E" font-family="Georgia, serif" font-style="italic" font-size="32">Cooked over fire. Finished with salt.</text>
        <line x1="96" y1="450" x2="220" y2="450" stroke="#D2602F" stroke-width="2"/>
        <text x="96" y="505" fill="#F2EBE0" fill-opacity="0.78" font-family="sans-serif" font-size="20" letter-spacing="2">14 HARBOUR LANE · WED–SUN</text>
      </svg>
    `);

    await sharp(heroPath)
      .resize(1200, 630, { fit: 'cover', position: 'right' })
      .composite([{ input: overlaySvg, top: 0, left: 0 }])
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(path.join(ROOT, 'public', 'og-image.jpg'));
  } catch {
    console.warn('hero-fire.png not found; skipping og-image.jpg generation.');
  }

  // Generate 180x180 apple-touch-icon.png from favicon.svg
  const faviconPath = path.join(ROOT, 'public', 'favicon.svg');
  try {
    await fs.access(faviconPath);
    await sharp(faviconPath)
      .resize(180, 180)
      .png()
      .toFile(path.join(ROOT, 'public', 'apple-touch-icon.png'));
  } catch {
    console.warn('favicon.svg not found; skipping apple-touch-icon.png.');
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const files = (await fs.readdir(RAW_DIR))
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();

  if (files.length === 0) {
    console.warn('No raw images in assets-src/raw/.');
    return;
  }

  const meta = {};
  const CONCURRENCY = 4;
  for (let i = 0; i < files.length; i += CONCURRENCY) {
    const batch = files.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map((file) => optimizeImage(file)));
    for (const info of results) {
      meta[info.name] = info;
      const kb1920 = (info.sizes[1920].avifBytes / 1024).toFixed(1);
      const kb1280 = (info.sizes[1280].avifBytes / 1024).toFixed(1);
      console.log(`${info.name.padEnd(18)} ${info.ratio.padEnd(5)} 1280.avif=${kb1280}KB  1920.avif=${kb1920}KB`);
    }
  }

  await generateOgAndTouchIcon();
  await fs.writeFile(META_PATH, JSON.stringify(meta, null, 2) + '\n');
  console.log(`\nOptimized ${files.length} images -> public/img/ and wrote src/data/images-meta.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
