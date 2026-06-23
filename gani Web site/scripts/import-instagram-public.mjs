import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const username = process.env.IG_USERNAME || 'gani_coo';
const limit = Math.max(1, Math.min(Number(process.env.IG_PUBLIC_LIMIT || 24), 60));
const outDir = path.join(root, 'assets', 'images-tattoo', 'instagram');
const feedPath = path.join(outDir, 'feed.json');
const sourceUrl = `https://www.instagram.com/${username}/`;
const endpoint = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`;

const headers = {
  'x-ig-app-id': '936619743392459',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'accept': 'application/json,text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
  'referer': sourceUrl,
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-origin'
};

function extensionFrom(contentType, url) {
  if (contentType?.includes('png')) return '.png';
  if (contentType?.includes('webp')) return '.webp';
  if (contentType?.includes('jpeg') || contentType?.includes('jpg')) return '.jpg';
  const clean = new URL(url).pathname.toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.webp')) return '.webp';
  return '.jpg';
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

function captionFrom(node) {
  return String(node?.edge_media_to_caption?.edges?.[0]?.node?.text || '').trim();
}

function candidatesFromNode(node) {
  const candidates = [];
  const caption = captionFrom(node);
  const permalink = `https://www.instagram.com/p/${node.shortcode}/`;

  if (node.display_url) {
    candidates.push({
      id: node.id,
      shortcode: node.shortcode,
      url: node.display_url,
      caption,
      mediaType: node.__typename,
      permalink,
      timestamp: node.taken_at_timestamp ? new Date(node.taken_at_timestamp * 1000).toISOString() : null
    });
  }

  const children = node.edge_sidecar_to_children?.edges || [];
  for (const [index, edge] of children.entries()) {
    const child = edge.node;
    if (!child?.display_url) continue;
    candidates.push({
      id: child.id || `${node.id}-${index + 1}`,
      shortcode: node.shortcode,
      url: child.display_url,
      caption,
      mediaType: child.__typename,
      permalink,
      timestamp: node.taken_at_timestamp ? new Date(node.taken_at_timestamp * 1000).toISOString() : null
    });
  }

  return candidates;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers });
  const body = await response.text();
  if (!response.ok) throw new Error(`Instagram endpoint hata verdi (${response.status}): ${body}`);
  return JSON.parse(body);
}

async function download(candidate, index) {
  const response = await fetch(candidate.url, { headers: { ...headers, referer: sourceUrl } });
  if (!response.ok) {
    console.warn(`Görsel indirilemedi (${candidate.shortcode}): ${response.status}`);
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = extensionFrom(contentType, candidate.url);
  const date = String(candidate.timestamp || '').slice(0, 10).replaceAll('-', '') || 'media';
  const number = String(index + 1).padStart(2, '0');
  const fileName = `ig-public-${date}-${number}-${candidate.shortcode}${ext}`;
  await fs.writeFile(path.join(outDir, fileName), buffer);
  const size = imageSize(buffer, contentType) || { width: 1080, height: 1350 };

  return {
    id: candidate.id,
    caption: candidate.caption,
    mediaType: candidate.mediaType,
    permalink: candidate.permalink,
    timestamp: candidate.timestamp,
    src: `assets/images-tattoo/instagram/${fileName}`,
    width: size.width,
    height: size.height
  };
}

await fs.mkdir(outDir, { recursive: true });

const payload = await fetchJson(endpoint);
const edges = payload?.data?.user?.edge_owner_to_timeline_media?.edges || [];
const seen = new Set();
const candidates = [];

for (const edge of edges) {
  for (const candidate of candidatesFromNode(edge.node)) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url);
    candidates.push(candidate);
    if (candidates.length >= limit) break;
  }
  if (candidates.length >= limit) break;
}

const items = [];
for (const [index, candidate] of candidates.entries()) {
  const item = await download(candidate, index);
  if (item) items.push(item);
}

const feed = {
  updatedAt: new Date().toISOString(),
  source: sourceUrl,
  importMode: 'instagram-public-once',
  items
};

await fs.writeFile(feedPath, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
console.log(`Instagram public aktarımı tamamlandı: ${items.length} görsel -> ${path.relative(root, feedPath)}`);
