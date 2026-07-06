const sharp = require('sharp');
const path = require('path');

async function check() {
  const file = path.join(__dirname, 'public/headphoneframes/frame_001.webp');
  const metadata = await sharp(file).metadata();
  console.log(metadata.width, 'x', metadata.height);
}

check();
