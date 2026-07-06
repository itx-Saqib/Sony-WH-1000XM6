const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const srcDir   = path.join(__dirname, 'public', 'headphoneframes');
const desktopDir = path.join(srcDir, 'desktop');
const mobileDir  = path.join(srcDir, 'mobile');

fs.mkdirSync(desktopDir, { recursive: true });
fs.mkdirSync(mobileDir,  { recursive: true });

async function run() {
  const files = fs.readdirSync(srcDir)
    .filter(f => f.endsWith('.webp') && !f.includes('/'));

  console.log(`Processing ${files.length} frames...`);

  for (const file of files) {
    const src = path.join(srcDir, file);

    // Move existing full-res webp to desktop/
    const dst = path.join(desktopDir, file);
    if (!fs.existsSync(dst)) {
      fs.copyFileSync(src, dst);
    }

    // Generate mobile variant (800px wide, quality 72)
    const mobileDst = path.join(mobileDir, file);
    if (!fs.existsSync(mobileDst)) {
      await sharp(src)
        .resize(800, null, { withoutEnlargement: true })
        .webp({ quality: 72, effort: 6 })
        .toFile(mobileDst);
    }

    process.stdout.write('.');
  }

  // Remove old root-level webp files after everything is copied
  for (const file of files) {
    fs.unlinkSync(path.join(srcDir, file));
  }

  console.log('\nDone! Both desktop/ and mobile/ folders are ready.');
}

run().catch(console.error);
