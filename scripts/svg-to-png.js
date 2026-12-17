const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
(async () => {
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.svg'))) {
    const out = path.join(dir, f.replace(/\.svg$/, '.png'));
    await sharp(path.join(dir, f), { density: 192 }).flatten({ background: '#ffffff' }).png().toFile(out);
    console.log('wrote', out);
  }
})();