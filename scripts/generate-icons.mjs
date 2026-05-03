// Generate Android launcher icons from public/assets/smart-bot-happy.png.
// Writes ic_launcher.png, ic_launcher_round.png, and ic_launcher_foreground.png
// for every mipmap-* density. Uses `sharp` (already in devDeps).
//
// Usage: node scripts/generate-icons.mjs

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'public', 'assets', 'smart-bot-happy.png');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

// Brand background color (Capacitor adaptive-icon uses ic_launcher_background)
const BG = { r: 0xFF, g: 0xD0, b: 0x89, alpha: 1 }; // warm peach — child-friendly

// Android density buckets
// Foreground for adaptive icons must be 108dp; the bot is drawn inside the
// inner 72dp safe zone (66% of total) so Android's circle/square mask never
// crops it. The full launcher image fills the whole bucket size.
const DENSITIES = [
  { dir: 'mipmap-mdpi',    full: 48,  fg: 108 },
  { dir: 'mipmap-hdpi',    full: 72,  fg: 162 },
  { dir: 'mipmap-xhdpi',   full: 96,  fg: 216 },
  { dir: 'mipmap-xxhdpi',  full: 144, fg: 324 },
  { dir: 'mipmap-xxxhdpi', full: 192, fg: 432 },
];

// 66% of side length is the visible safe zone of the adaptive icon.
const SAFE = 0.66;

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

async function makeFullIcon(size, outPath) {
  // Solid background + bot at 80% so it has a comfortable margin.
  const inner = Math.round(size * 0.78);
  const botBuf = await sharp(SOURCE)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: BG },
  })
    .composite([{ input: botBuf, gravity: 'center' }])
    .png()
    .toFile(outPath);
}

async function makeRoundIcon(size, outPath) {
  // Round mask — same content as full icon, clipped to a circle.
  const inner = Math.round(size * 0.78);
  const r = size / 2;
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="white"/></svg>`,
  );
  const botBuf = await sharp(SOURCE)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: BG },
  })
    .composite([
      { input: botBuf, gravity: 'center' },
      { input: mask, blend: 'dest-in' },
    ])
    .png()
    .toFile(outPath);
}

async function makeForeground(size, outPath) {
  // Transparent canvas; bot drawn inside the inner safe zone.
  const inner = Math.round(size * SAFE);
  const botBuf = await sharp(SOURCE)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: botBuf, gravity: 'center' }])
    .png()
    .toFile(outPath);
}

async function writeBackgroundColorXml() {
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#FFD089</color>
</resources>
`;
  await fs.writeFile(path.join(RES, 'values', 'ic_launcher_background.xml'), xml, 'utf8');
}

async function main() {
  await fs.access(SOURCE).catch(() => {
    throw new Error(`Source not found: ${SOURCE}`);
  });
  for (const d of DENSITIES) {
    const outDir = path.join(RES, d.dir);
    await ensureDir(outDir);
    await makeFullIcon(d.full, path.join(outDir, 'ic_launcher.png'));
    await makeRoundIcon(d.full, path.join(outDir, 'ic_launcher_round.png'));
    await makeForeground(d.fg, path.join(outDir, 'ic_launcher_foreground.png'));
    console.log(`✓ ${d.dir}  full=${d.full}px  fg=${d.fg}px`);
  }
  await writeBackgroundColorXml();
  console.log('✓ values/ic_launcher_background.xml');

  // Also export a clean iOS icon source for `npx @capacitor/assets generate`
  // (run later when iOS platform is added).
  const resourcesDir = path.join(ROOT, 'resources');
  await ensureDir(resourcesDir);
  await sharp(SOURCE)
    .resize(1024, 1024, { fit: 'contain', background: BG })
    .png()
    .toFile(path.join(resourcesDir, 'icon.png'));
  console.log('✓ resources/icon.png (1024×1024 — for iOS generation)');
}

main().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
