#!/usr/bin/env node
/**
 * Regenerate Salt & Ember images from assets-src/prompts.json using the Gemini API (Nano Banana).
 * Usage: GEMINI_API_KEY=... npm run images [-- --only=hero-fire]
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PROMPTS_PATH = path.join(ROOT, 'assets-src', 'prompts.json');
const RAW_DIR = path.join(ROOT, 'assets-src', 'raw');

const API_KEY = process.env.GEMINI_API_KEY;
const DEFAULT_MODEL = process.env.NANO_BANANA_MODEL || 'gemini-3-pro-image-preview';

async function toInlineData(filePath) {
  const buf = await fs.readFile(filePath);
  return {
    inlineData: {
      mimeType: 'image/png',
      data: buf.toString('base64'),
    },
  };
}

async function generateOne(entry, apiKey) {
  const model = entry.model || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts = [];
  if (entry.editSource) {
    parts.push(await toInlineData(path.join(RAW_DIR, entry.editSource)));
  }
  if (entry.styleReference && entry.styleReference !== entry.editSource) {
    parts.push(await toInlineData(path.join(RAW_DIR, entry.styleReference)));
  }
  parts.push({ text: entry.prompt });

  const body = {
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ['IMAGE'],
      imageConfig: entry.aspectRatio ? { aspectRatio: entry.aspectRatio } : undefined,
    },
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status} for ${entry.file}: ${errText.slice(0, 300)}`);
  }

  const json = await res.json();
  const imgPart = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!imgPart) {
    throw new Error(`No image returned for ${entry.file}`);
  }

  const outPath = path.join(RAW_DIR, entry.file);
  await fs.writeFile(outPath, Buffer.from(imgPart.inlineData.data, 'base64'));
  return outPath;
}

async function main() {
  if (!API_KEY) {
    console.error('GEMINI_API_KEY is not set. Export GEMINI_API_KEY and re-run `npm run images`.');
    process.exit(1);
  }

  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
  const manifest = JSON.parse(await fs.readFile(PROMPTS_PATH, 'utf8'));
  await fs.mkdir(RAW_DIR, { recursive: true });

  const entries = onlyArg
    ? manifest.images.filter((e) => e.file.replace(/\.[^.]+$/, '') === onlyArg || e.file === onlyArg)
    : manifest.images;

  for (const entry of entries) {
    console.log(`Generating ${entry.file} (${entry.aspectRatio || 'auto'})...`);
    const out = await generateOne(entry, API_KEY);
    console.log(`  saved -> ${path.relative(ROOT, out)}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
