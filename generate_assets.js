const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { cpus } = require('os');

const srcDir = path.join(__dirname, 'public', 'headphoneframes', 'desktop');
const dirs = {
  desktop: path.join(__dirname, 'public', 'headphoneframes', 'desktop'),
  tablet: path.join(__dirname, 'public', 'headphoneframes', 'tablet'),
  mobile: path.join(__dirname, 'public', 'headphoneframes', 'mobile'),
};

for (const k of Object.keys(dirs)) {
  fs.mkdirSync(dirs[k], { recursive: true });
}

async function run() {
  const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.webp') && !f.includes('/'));
  console.log(`Processing ${files.length} frames...`);

  // We limit concurrency so we don't blow up memory, AVIF takes CPU.
  const concurrency = Math.max(1, cpus().length - 1);
  console.log(`Using ${concurrency} workers for AVIF encoding...`);

  let active = 0;
  let done = 0;
  
  const queue = [...files];

  await new Promise((resolve) => {
    function pump() {
      if (queue.length === 0 && active === 0) {
        return resolve();
      }
      while (active < concurrency && queue.length > 0) {
        const file = queue.shift();
        active++;
        processFile(file).then(() => {
          active--;
          done++;
          if (done % 10 === 0) process.stdout.write(`\rDone: ${done}/${files.length}`);
          pump();
        });
      }
    }
    pump();
  });

  console.log('\nAsset generation complete!');
}

async function processFile(file) {
  const src = path.join(srcDir, file);
  const base = path.parse(file).name;
  
  // Specs
  // Desktop: original width (1764)
  // Tablet: 1200px
  // Mobile: 800px
  
  // 1. Tablet WEBP
  const tabWebp = path.join(dirs.tablet, `${base}.webp`);
  if (!fs.existsSync(tabWebp)) {
    await sharp(src).resize(1200, null, { withoutEnlargement: true }).webp({ quality: 75, effort: 4 }).toFile(tabWebp);
  }
  
  // 2. Mobile WEBP (already generated previously, but checking just in case)
  const mobWebp = path.join(dirs.mobile, `${base}.webp`);
  if (!fs.existsSync(mobWebp)) {
    await sharp(src).resize(800, null, { withoutEnlargement: true }).webp({ quality: 72, effort: 4 }).toFile(mobWebp);
  }
  
  // AVIF requires more time. We use effort 3 for speed in this script, but it gives great compression.
  const desktopAvif = path.join(dirs.desktop, `${base}.avif`);
  if (!fs.existsSync(desktopAvif)) {
    await sharp(src).avif({ quality: 50, effort: 3 }).toFile(desktopAvif);
  }

  const tabletAvif = path.join(dirs.tablet, `${base}.avif`);
  if (!fs.existsSync(tabletAvif)) {
    await sharp(src).resize(1200, null, { withoutEnlargement: true }).avif({ quality: 48, effort: 3 }).toFile(tabletAvif);
  }

  const mobileAvif = path.join(dirs.mobile, `${base}.avif`);
  if (!fs.existsSync(mobileAvif)) {
    await sharp(src).resize(800, null, { withoutEnlargement: true }).avif({ quality: 45, effort: 3 }).toFile(mobileAvif);
  }
}

run().catch(console.error);
