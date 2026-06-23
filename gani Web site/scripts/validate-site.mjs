import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const siteUrl = 'https://www.ganiland.com';
const errors = [];
const htmlFiles = ['index.html', 'kvkk.html', 'gizlilik.html', 'cerez-politikasi.html'];
const jsonFiles = ['package.json', 'site.webmanifest', 'vercel.json'];
const requiredFiles = [
  ...htmlFiles,
  ...jsonFiles,
  'styles.css',
  'script.js',
  'favicon.svg',
  'robots.txt',
  'sitemap.xml',
  'assets/images-tattoo/instagram/feed.json',
  'assets/images-tattoo/archive/archive-tiger-sleeve.jpg',
  'assets/images-tattoo/archive/archive-tiger-detail.jpg',
  'assets/images-tattoo/archive/archive-roulette-sleeve.jpg',
  'assets/images-tattoo/archive/archive-roulette-detail.jpg',
  'assets/images-tattoo/archive/archive-compass-anchor.jpg',
  'assets/images-tattoo/archive/archive-hand-blackwork.jpg'
];

function fail(message) {
  errors.push(message);
}

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

function localPathFromReference(reference, sourceFile) {
  const clean = reference.split('#')[0].split('?')[0];
  if (!clean || /^(?:https?:|mailto:|tel:|data:)/i.test(clean)) return null;
  if (clean.startsWith('/')) return clean.slice(1);
  return path.normalize(path.join(path.dirname(sourceFile), clean));
}

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) fail(`Eksik dosya: ${file}`);
}

for (const file of jsonFiles) {
  try {
    JSON.parse(read(file));
  } catch (error) {
    fail(`Geçersiz JSON (${file}): ${error.message}`);
  }
}

const textExtensions = new Set(['.html', '.css', '.js', '.cjs', '.json', '.webmanifest', '.xml', '.txt', '.md', '.svg']);
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['.git', '.vercel', 'fotograflar', 'node_modules'].includes(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!textExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    const bytes = fs.readFileSync(full);
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      fail(`UTF-8 BOM kaldırılmalı: ${path.relative(root, full)}`);
    }
  }
}
walk(root);

for (const file of htmlFiles) {
  const html = read(file);
  if (!/^<!DOCTYPE html>/i.test(html.trimStart())) fail(`DOCTYPE eksik: ${file}`);
  if (!/<html[^>]+lang="tr"/i.test(html)) fail(`Türkçe lang niteliği eksik: ${file}`);
  if (!/<title>[^<]+<\/title>/i.test(html)) fail(`Title eksik: ${file}`);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) fail(`Meta description eksik: ${file}`);
  if (!html.includes(`<link rel="canonical" href="${siteUrl}`)) {
    fail(`Canonical URL eksik veya hatalı: ${file}`);
  }

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicateIds.length) fail(`Tekrarlanan id (${file}): ${[...new Set(duplicateIds)].join(', ')}`);

  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const reference = match[1];
    if (reference.startsWith('#')) {
      if (reference.length > 1 && !ids.includes(reference.slice(1))) fail(`Kırık sayfa içi bağlantı (${file}): ${reference}`);
      continue;
    }
    const local = localPathFromReference(reference, file);
    if (local && !fs.existsSync(path.join(root, local))) fail(`Kırık yerel bağlantı (${file}): ${reference}`);
  }

  for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
    const attributes = match[1];
    if (!/\salt="[^"]*"/i.test(attributes)) fail(`Alt metni eksik görsel: ${file}`);
    if (!/\swidth="\d+"/i.test(attributes) || !/\sheight="\d+"/i.test(attributes)) {
      fail(`Görsel ölçüsü eksik: ${file}`);
    }
  }

  for (const match of html.matchAll(/<a\b([^>]*)target="_blank"([^>]*)>/gi)) {
    const attributes = `${match[1]} ${match[2]}`;
    if (!/\srel="[^"]*\bnoopener\b[^"]*"/i.test(attributes)) fail(`target="_blank" için rel="noopener" eksik: ${file}`);
  }

  for (const match of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      fail(`Geçersiz JSON-LD (${file}): ${error.message}`);
    }
  }
}

const index = read('index.html');
for (const requiredMeta of ['og:url', 'og:image', 'twitter:title', 'twitter:description', 'twitter:image']) {
  if (!index.includes(requiredMeta)) fail(`Ana sayfada sosyal meta eksik: ${requiredMeta}`);
}
if (!index.includes('https://www.instagram.com/gani_coo/')) fail('Ana sayfada Instagram randevu bağlantısı eksik.');
if (/WhatsApp Image|Gani Görsel/i.test(index)) fail('Ana sayfada ham görsel klasörü veya WhatsApp dosya adı bulundu.');

const publishedText = [
  ...htmlFiles.map(read),
  read('styles.css'),
  read('script.js'),
  read('package.json'),
  read('site.webmanifest'),
  read('robots.txt'),
  read('sitemap.xml'),
  read('vercel.json')
].join('\n');

const oldProjectPattern = new RegExp([
  'tekno\\s*sağlık',
  'tekno\\s*saglik',
  'tekno' + 'sag',
  'medi' + 'cal',
  'medi' + 'kal',
  'images-' + 'medical',
  'cer' + 'rahi',
  'orto' + 'pedi',
  'has' + 'tane',
  'kli' + 'nik'
].join('|'), 'i');

if (oldProjectPattern.test(publishedText)) {
  fail('Eski proje marka veya içerik izi yayın dosyalarında bulundu.');
}

const vercel = JSON.parse(read('vercel.json'));
if (vercel.framework !== null) fail('vercel.json framework değeri null olmalı.');
if (vercel.buildCommand !== 'npm run build') fail('vercel.json buildCommand değeri npm run build olmalı.');
if (vercel.outputDirectory !== '.') fail('vercel.json outputDirectory değeri . olmalı.');

const instagramFeed = JSON.parse(read('assets/images-tattoo/instagram/feed.json'));
if (!Array.isArray(instagramFeed.items)) fail('Instagram feed items dizisi eksik.');
if (Array.isArray(instagramFeed.items)) {
  for (const item of instagramFeed.items) {
    if (!item.src) {
      fail('Instagram feed içinde src alanı eksik kayıt bulundu.');
      continue;
    }
    if (!fs.existsSync(path.join(root, item.src))) {
      fail(`Instagram feed görseli eksik: ${item.src}`);
    }
  }
}
const vercelIgnore = read('.vercelignore');
if (!vercelIgnore.includes('Gani Görsel/')) fail('Ham Gani Görsel klasörü .vercelignore içinde olmalı.');

const sitemap = read('sitemap.xml');
for (const route of ['/', '/kvkk', '/gizlilik', '/cerez-politikasi']) {
  if (!sitemap.includes(`${siteUrl}${route}`)) fail(`Sitemap rotası eksik: ${route}`);
}

try {
  execFileSync(process.execPath, ['--check', 'script.js'], { cwd: root, stdio: 'pipe' });
  execFileSync(process.execPath, ['--check', 'scripts/sync-instagram.mjs'], { cwd: root, stdio: 'pipe' });
  execFileSync(process.execPath, ['--check', 'scripts/import-local-instagram.mjs'], { cwd: root, stdio: 'pipe' });
  execFileSync(process.execPath, ['--check', 'scripts/import-instagram-public.mjs'], { cwd: root, stdio: 'pipe' });
  if (fs.existsSync(path.join(root, '.local-server.cjs'))) {
    execFileSync(process.execPath, ['--check', '.local-server.cjs'], { cwd: root, stdio: 'pipe' });
  }
} catch (error) {
  fail(`JavaScript sözdizimi hatası: ${error.stderr?.toString().trim() || error.message}`);
}

if (errors.length) {
  console.error(`Site doğrulaması başarısız (${errors.length} hata):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Site doğrulaması başarılı: ${htmlFiles.length} HTML sayfası ve tüm yayın dosyaları kontrol edildi.`);
