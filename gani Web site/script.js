document.documentElement.classList.remove('no-js');

const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
const filterButtons = document.querySelectorAll('.filter-button');
const workCards = document.querySelectorAll('.work-card');
const revealItems = document.querySelectorAll('.reveal');
const instagramFeed = document.getElementById('instagram-feed');
const instagramEmpty = document.getElementById('instagram-empty');
const copyBrief = document.getElementById('copy-brief');
const copyStatus = document.getElementById('copy-status');

const briefTemplate = [
  'Gani merhaba, randevu için yazıyorum.',
  'Fikir / referans:',
  'Bölge ve yaklaşık ölçü:',
  'Stil: custom / linework / color / cover-up / retouch',
  'Uygun tarih aralığım:'
].join('\n');

function setMenu(open) {
  if (!menuButton || !mainNav) return;
  menuButton.setAttribute('aria-expanded', String(open));
  mainNav.classList.toggle('is-open', open);
  document.body.classList.toggle('is-menu-open', open);
}

function initMenu() {
  if (!menuButton || !mainNav) return;

  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    setMenu(!isOpen);
  });

  mainNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });
}

function initScrollState() {
  const update = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 24);
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initReveal() {
  if (!revealItems.length) return;

  if (!('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14 });

  revealItems.forEach((item) => observer.observe(item));
}

function initActiveNav() {
  const links = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (!links.length || !sections.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      links.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0.01 });

  sections.forEach((section) => observer.observe(section));
}

function initFilters() {
  if (!filterButtons.length || !workCards.length) return;

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter || 'all';

      filterButtons.forEach((item) => {
        item.classList.toggle('is-active', item === button);
      });

      workCards.forEach((card) => {
        const categories = (card.dataset.category || '').split(/\s+/);
        const visible = filter === 'all' || categories.includes(filter);
        card.hidden = !visible;
      });
    });
  });
}

function cleanCaption(caption = '') {
  return caption
    .replace(/#[^\s#]+/g, '')
    .replace(/[\u2022\u{1F449}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96) || 'GaniLand kaydı';
}

function createInstagramCard(item, index) {
  const article = document.createElement('article');
  article.className = 'instagram-card reveal is-visible';

  const img = document.createElement('img');
  img.src = item.src;
  img.alt = cleanCaption(item.caption);
  img.width = item.width || 1080;
  img.height = item.height || 1080;
  img.loading = 'lazy';

  const meta = document.createElement('div');
  const number = document.createElement('span');
  number.textContent = `Record #${String(index + 1).padStart(2, '0')}`;

  const caption = document.createElement('p');
  caption.textContent = cleanCaption(item.caption);

  const link = document.createElement('a');
  link.href = item.permalink || 'https://www.instagram.com/gani_coo/';
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = "Instagram'da Aç";

  meta.append(number, caption, link);
  article.append(img, meta);
  return article;
}

async function initInstagramFeed() {
  if (!instagramFeed) return;

  try {
    const response = await fetch('assets/images-tattoo/instagram/feed.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Feed okunamadı');
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items.slice(0, 8) : [];

    if (!items.length) throw new Error('Feed boş');

    const fragment = document.createDocumentFragment();
    items.forEach((item, index) => fragment.append(createInstagramCard(item, index)));
    instagramFeed.replaceChildren(fragment);
    instagramEmpty.hidden = true;
  } catch (error) {
    instagramFeed.replaceChildren();
    if (instagramEmpty) instagramEmpty.hidden = false;
  }
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-999px';
  document.body.append(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

function initBriefCopy() {
  if (!copyBrief || !copyStatus) return;

  copyBrief.addEventListener('click', async () => {
    try {
      await copyText(briefTemplate);
      copyStatus.textContent = 'Brief metni kopyalandı. Instagram DM içine yapıştırabilirsin.';
    } catch (error) {
      copyStatus.textContent = 'Kopyalama yapılamadı. Metni manuel yazıp Instagram DM üzerinden gönderebilirsin.';
    }
  });
}

initMenu();
initScrollState();
initReveal();
initActiveNav();
initFilters();
initInstagramFeed();
initBriefCopy();
