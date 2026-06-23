import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'assets', 'images-tattoo', 'instagram');
const feedPath = path.join(outDir, 'feed.json');
const sourceUrl = 'https://www.instagram.com/gani_coo/';

const accessToken = process.env.IG_ACCESS_TOKEN;
const userId = process.env.IG_USER_ID;
const graphVersion = process.env.IG_GRAPH_VERSION || 'v25.0';
const limit = Math.max(1, Math.min(Number(process.env.IG_LIMIT || 12), 25));

if (!accessToken) {
  console.error('IG_ACCESS_TOKEN gerekli. Instagram API token ayarlayıp tekrar çalıştırın.');
  process.exit(1);
}

const endpoint = userId
  ? `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(userId)}/media`
  : `https://graph.instagram.com/${graphVersion}/me/media`;

const fields = [
  'id',
  'caption',
  'media_type',
  'media_url',
  'thumbnail_url',
  'permalink',
  'timestamp'
].join(',');

function extensionFrom(contentType, url) {
  if (contentType?.includes('png')) return '.png';
  if (contentType?.includes('webp')) return '.webp';
  if (contentType?.includes('jpeg') || contentType?.includes('jpg')) return '.jpg';
  const clean = new URL(url).pathname.toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.webp')) return '.webp';
  return '.jpg';
}

function slugFrom(media, index) {
  const date = String(media.timestamp || '').slice(0, 10).replaceAll('-', '');
  return `ig-${date || 'media'}-${index + 1}-${String(media.id).replace(/\W/g, '').slice(-8)}`;
}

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

function pngSize(buffer) {
  if (buffer.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function imageSize(buffer, contentType) {
  if (contentType?.includes('png')) return pngSize(buffer);
  if (contentType?.includes('jpeg') || contentType?.includes('jpg')) return jpegSize(buffer);
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return jpegSize(buffer);
  if (buffer.toString('ascii', 1, 4) === 'PNG') return pngSize(buffer);
  return null;
}

async function fetchJson(url) {
  const response = await fetch(url);
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Instagram API hata verdi (${response.status}): ${body}`);
  }
  return JSON.parse(body);
}

async function downloadMedia(media, index) {
  const mediaUrl = media.media_type === 'VIDEO' ? media.thumbnail_url : media.media_url;
  if (!mediaUrl) return null;

  const response = await fetch(mediaUrl);
  if (!response.ok) {
    console.warn(`Medya indirilemedi (${media.id}): ${response.status}`);
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = extensionFrom(contentType, mediaUrl);
  const fileName = `${slugFrom(media, index)}${ext}`;
  const fullPath = path.join(outDir, fileName);
  await fs.writeFile(fullPath, buffer);

  const size = imageSize(buffer, contentType) || { width: 1080, height: 1350 };
  return {
    id: media.id,
    caption: String(media.caption || '').trim(),
    mediaType: media.media_type,
    permalink: media.permalink,
    timestamp: media.timestamp,
    src: `assets/images-tattoo/instagram/${fileName}`,
    width: size.width,
    height: size.height
  };
}

await fs.mkdir(outDir, { recursive: true });

const url = new URL(endpoint);
url.searchParams.set('fields', fields);
url.searchParams.set('limit', String(limit));
url.searchParams.set('access_token', accessToken);

const payload = await fetchJson(url);
const mediaItems = Array.isArray(payload.data) ? payload.data : [];
const downloaded = [];

for (const [index, media] of mediaItems.entries()) {
  if (!['IMAGE', 'CAROUSEL_ALBUM', 'VIDEO'].includes(media.media_type)) continue;
  const item = await downloadMedia(media, index);
  if (item) downloaded.push(item);
}

const feed = {
  updatedAt: new Date().toISOString(),
  source: sourceUrl,
  items: downloaded
};

await fs.writeFile(feedPath, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
console.log(`Instagram feed güncellendi: ${downloaded.length} medya -> ${path.relative(root, feedPath)}`);
