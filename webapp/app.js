const FOLD_MAP = {
  'ө': 'о',
  'ү': 'у',
  'ҥ': 'н',
  'ҕ': 'г',
  'һ': 'х',
  'ё': 'е',
};

const CATEGORY_LABELS = {
  algys: 'Алгысы',
  obrady: 'Обряды и обычаи',
  yazyk: 'Язык',
  mif: 'Мифология',
  imena: 'Имена и топонимы',
  sonnik: 'Сонник',
  goroskop: 'Гороскоп',
};

const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
const FAV_KEY = 'bilii_favs_v1';

let cards = [];
let horoscopes = {};
let activeCategory = 'all';
let currentSlug = null;
let favorites = loadLocalFavorites();

function fold(text) {
  const lowered = String(text || '').toLowerCase();
  let folded = '';
  for (const ch of lowered) folded += FOLD_MAP[ch] || ch;
  return folded
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function loadLocalFavorites() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalFavorites() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  } catch {}
}

function serverlessCall(name, input) {
  return new Promise((resolve, reject) => {
    if (!tg || !tg.Serverless || typeof tg.Serverless.call !== 'function') {
      reject(new Error('serverless unavailable'));
      return;
    }
    tg.Serverless.call(name, input, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

async function syncFavoritesFromServer() {
  try {
    const result = await serverlessCall('listFavs', {});
    if (result && Array.isArray(result.favorites)) {
      favorites = result.favorites;
      saveLocalFavorites();
    }
  } catch {}
}

async function toggleFavorite(slug) {
  if (favorites.includes(slug)) {
    favorites = favorites.filter((item) => item !== slug);
  } else {
    favorites = [...favorites, slug];
  }
  saveLocalFavorites();
  try {
    const result = await serverlessCall('toggleFav', { slug });
    if (result && Array.isArray(result.favorites)) {
      favorites = result.favorites;
      saveLocalFavorites();
    }
  } catch {}
}

function termScore(term, foldedText, weight) {
  let best = 0;
  for (const word of foldedText.split(' ').filter(Boolean)) {
    if (word === term) best = Math.max(best, weight + 2);
    else if (word.startsWith(term)) best = Math.max(best, weight);
  }
  return best;
}

function searchCards(query) {
  const terms = fold(query).split(' ').filter(Boolean);
  if (terms.length === 0) return cards;
  const scored = [];
  for (const card of cards) {
    const title = fold(card.title);
    const tags = fold((card.tags || []).join(' '));
    const aliases = fold((card.aliases || []).join(' '));
    const body = fold(card.body);
    let score = 0;
    for (const term of terms) {
      score += termScore(term, title, 30);
      score += termScore(term, tags, 20);
      score += termScore(term, aliases, 20);
      score += termScore(term, body, 10);
    }
    if (score > 0) scored.push({ card, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.card);
}

function todayYakutsk() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Yakutsk',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function renderHoroscope() {
  const box = document.getElementById('horoscope');
  const data = horoscopes[todayYakutsk()];
  if (!data) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.textContent = '';
  const heading = document.createElement('h2');
  heading.textContent = data.title || 'Гороскоп на сегодня';
  box.appendChild(heading);
  for (const item of data.items || []) {
    const line = document.createElement('p');
    line.textContent = item.sign + ': ' + item.text;
    box.appendChild(line);
  }
  if (data.source) {
    const source = document.createElement('p');
    source.className = 'source';
    source.textContent = 'Источник: ' + data.source;
    box.appendChild(source);
  }
}

function renderCategories() {
  const nav = document.getElementById('categories');
  nav.textContent = '';
  const counts = new Map();
  for (const card of cards) counts.set(card.category, (counts.get(card.category) || 0) + 1);
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'chip' + (activeCategory === 'all' ? ' active' : '');
  all.textContent = 'Все (' + cards.length + ')';
  all.addEventListener('click', () => {
    activeCategory = 'all';
    renderCategories();
    renderList();
  });
  nav.appendChild(all);
  for (const [category, total] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (activeCategory === category ? ' active' : '');
    chip.textContent = (CATEGORY_LABELS[category] || category) + ' (' + total + ')';
    chip.addEventListener('click', () => {
      activeCategory = category;
      renderCategories();
      renderList();
    });
    nav.appendChild(chip);
  }
}

function visibleCards() {
  const query = document.getElementById('search').value;
  let result = searchCards(query);
  if (activeCategory !== 'all') result = result.filter((card) => card.category === activeCategory);
  if (document.getElementById('fav-only').checked) {
    result = result.filter((card) => favorites.includes(card.slug));
  }
  return result;
}

function renderList() {
  const list = document.getElementById('card-list');
  const status = document.getElementById('status');
  const result = visibleCards();
  list.textContent = '';
  status.textContent = result.length === 0 ? 'Ничего не нашлось. Попробуй: уот, огонь, баянай.' : '';
  for (const card of result) {
    const item = document.createElement('li');
    item.className = 'card-item';
    const button = document.createElement('button');
    button.type = 'button';
    const title = document.createElement('span');
    title.className = 'card-title';
    title.textContent = card.title;
    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent =
      (CATEGORY_LABELS[card.category] || card.category) +
      (favorites.includes(card.slug) ? ' · в избранном' : '');
    button.appendChild(title);
    button.appendChild(meta);
    button.addEventListener('click', () => openCard(card.slug));
    item.appendChild(button);
    list.appendChild(item);
  }
}

function openCard(slug) {
  const card = cards.find((item) => item.slug === slug);
  if (!card) return;
  currentSlug = slug;
  document.getElementById('home-view').hidden = true;
  document.getElementById('detail-view').hidden = false;
  document.getElementById('detail-category').textContent = CATEGORY_LABELS[card.category] || card.category;
  document.getElementById('detail-title').textContent = card.title;
  const body = document.getElementById('detail-body');
  body.textContent = '';
  for (const paragraph of card.body.split('\n').filter((line) => line.trim().length > 0)) {
    const element = document.createElement('p');
    element.textContent = paragraph;
    body.appendChild(element);
  }
  document.getElementById('detail-source').textContent = card.source ? 'Источник: ' + card.source : '';
  updateFavButton();
  if (tg && tg.BackButton) {
    tg.BackButton.show();
    tg.BackButton.offClick(closeDetail);
    tg.BackButton.onClick(closeDetail);
  }
  window.scrollTo(0, 0);
}

function updateFavButton() {
  const button = document.getElementById('detail-fav');
  button.textContent = currentSlug && favorites.includes(currentSlug) ? 'Убрать из избранного' : 'В избранное';
}

function closeDetail() {
  document.getElementById('detail-view').hidden = true;
  document.getElementById('home-view').hidden = false;
  if (tg && tg.BackButton) tg.BackButton.hide();
  renderList();
}

async function init() {
  if (tg) {
    tg.ready();
    tg.expand();
  }
  try {
    const response = await fetch('./cards.json');
    const data = await response.json();
    cards = data.cards || [];
    horoscopes = data.horoscopes || {};
  } catch {
    document.getElementById('status').textContent = 'Не удалось загрузить карточки.';
    return;
  }
  renderCategories();
  renderHoroscope();
  renderList();
  await syncFavoritesFromServer();
  renderList();
}

document.getElementById('search').addEventListener('input', renderList);
document.getElementById('fav-only').addEventListener('change', renderList);
document.getElementById('back').addEventListener('click', closeDetail);
document.getElementById('detail-fav').addEventListener('click', async () => {
  if (!currentSlug) return;
  await toggleFavorite(currentSlug);
  updateFavButton();
  renderList();
});

init();
