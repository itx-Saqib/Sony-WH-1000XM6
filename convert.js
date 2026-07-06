const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const dir = path.join(__dirname, 'public', 'headphoneframes');

async function convert() {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg'));
  
  console.log(`Found ${files.length} JPG files. Converting to WebP...`);
  
  for (const file of files) {
    const inputPath = path.join(dir, file);
    const outputPath = path.join(dir, file.replace('.jpg', '.webp'));
    
    await sharp(inputPath)
      .webp({ quality: 75, effort: 6 })
      .toFile(outputPath);
      
    fs.unlinkSync(inputPath); // delete original jpg
  }
  
  console.log('Conversion complete!');
}

convert().catch(console.error);
