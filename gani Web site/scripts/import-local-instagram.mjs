import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const sourceDir = path.join(root, 'Gani Görsel');
const outDir = path.join(root, 'assets', 'images-tattoo', 'instagram');
const feedPath = path.join(outDir, 'feed.json');
const sourceUrl = 'https://www.instagram.com/gani_coo/';

function jpegSize(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function cleanCaption(index) {
  const number = String(index + 1).padStart(2, '0');
  return `GANI Archive Instagram aktarımı #${number}`;
}

await fs.mkdir(outDir, { recursive: true });

const sourceFiles = (await fs.readdir(sourceDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.(jpe?g|png|webp)$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, 'tr'));

const items = [];

for (const [index, fileName] of sourceFiles.entries()) {
  const sourcePath = path.join(sourceDir, fileName);
  const buffer = await fs.readFile(sourcePath);
  const number = String(index + 1).padStart(2, '0');
  const targetName = `ig-gani-local-${number}.jpg`;
  const targetPath = path.join(outDir, targetName);
  await fs.writeFile(targetPath, buffer);
  const size = jpegSize(buffer) || { width: 1200, height: 1600 };
  items.push({
    id: `local-${number}`,
    caption: cleanCaption(index),
    mediaType: 'IMAGE',
    permalink: sourceUrl,
    timestamp: null,
    src: `assets/images-tattoo/instagram/${targetName}`,
    width: size.width,
    height: size.height
  });
}

const feed = {
  updatedAt: new Date().toISOString(),
  source: sourceUrl,
  importMode: 'local-once',
  items
};

await fs.writeFile(feedPath, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
console.log(`Yerel Instagram aktarımı tamamlandı: ${items.length} görsel -> ${path.relative(root, feedPath)}`);
