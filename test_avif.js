const sharp = require('sharp');
const fs = require('fs');

async function test() {
  console.time('avif');
  await sharp('d:/3D_HeadPhone/my-app/public/headphoneframes/desktop/frame_001.webp')
    .avif({ effort: 3, quality: 60 })
    .toFile('d:/3D_HeadPhone/my-app/test.avif');
  console.timeEnd('avif');
}
test();
