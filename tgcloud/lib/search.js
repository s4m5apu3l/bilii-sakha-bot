const FOLD_MAP = {
  'ө': 'о',
  'ү': 'у',
  'ҥ': 'н',
  'ҕ': 'г',
  'һ': 'х',
  'ё': 'е',
};

export const CATEGORY_LABELS = {
  algys: 'Алгысы',
  obrady: 'Обряды и обычаи',
  yazyk: 'Язык',
  mif: 'Мифология',
  imena: 'Имена и топонимы',
  sonnik: 'Сонник',
  goroskop: 'Гороскоп',
};

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

export function fold(text) {
  const lowered = String(text || '').toLowerCase();
  let folded = '';
  for (const ch of lowered) {
    folded += FOLD_MAP[ch] || ch;
  }
  return folded
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function termScore(term, foldedText, weight) {
  const words = foldedText.split(' ').filter(Boolean);
  let best = 0;
  for (const word of words) {
    if (word === term) best = Math.max(best, weight + 2);
    else if (word.startsWith(term)) best = Math.max(best, weight);
  }
  return best;
}

export function searchCards(cards, query, limit = 10) {
  const terms = fold(query).split(' ').filter(Boolean);
  if (terms.length === 0) return [];
  const scored = [];
  for (const card of cards) {
    const titleFolded = fold(card.title);
    const tagsFolded = fold((card.tags || []).join(' '));
    const aliasesFolded = fold((card.aliases || []).join(' '));
    const bodyFolded = fold(card.body);
    let score = 0;
    for (const term of terms) {
      score += termScore(term, titleFolded, 30);
      score += termScore(term, tagsFolded, 20);
      score += termScore(term, aliasesFolded, 20);
      score += termScore(term, bodyFolded, 10);
    }
    if (score > 0) scored.push({ card, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.card);
}

export function getCard(cards, slug) {
  return cards.find((card) => card.slug === slug) || null;
}

export function listCategories(cards) {
  const counts = new Map();
  for (const card of cards) {
    counts.set(card.category, (counts.get(card.category) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([category, total]) => ({ category, total }));
}

export function cardsInCategory(cards, category) {
  return cards
    .filter((card) => card.category === category)
    .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
}

export function cardOfDay(cards, day) {
  if (cards.length === 0) return null;
  let sum = 0;
  for (const ch of day) sum += ch.charCodeAt(0);
  const sorted = [...cards].sort((a, b) => a.slug.localeCompare(b.slug));
  return sorted[sum % sorted.length];
}

export function todayYakutsk() {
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

export function formatCard(card) {
  const lines = [card.title, '', card.body];
  if (card.source) lines.push('', 'Источник: ' + card.source);
  return lines.join('\n').slice(0, 3900);
}

export function formatHoroscope(data) {
  const lines = [data.title || 'Гороскоп', ''];
  for (const item of data.items || []) {
    lines.push(item.sign + ': ' + item.text);
  }
  if (data.source) lines.push('', 'Источник: ' + data.source);
  return lines.join('\n').slice(0, 3900);
}

export const WELCOME_TEXT =
  'Билии сүрэҕэ - открытая вики народа саха.\n\n' +
  'Здесь алгысы, обряды, язык, имена, сны и гороскоп.\n' +
  'Напиши боту слово или фразу - например: уот, огонь, баянай, - ' +
  'и он найдёт карточку. Работает и поиск с телефона без саха букв: огон, баянай.';

export const HELP_TEXT =
  'Команды:\n' +
  '/start - меню\n' +
  '/daily - карточка дня\n' +
  '/goro - гороскоп на сегодня\n' +
  '/favs - избранное\n\n' +
  'Просто напиши слово текстом - бот выполнит поиск.\n' +
  'В любом чате работает inline-поиск: набери @bilii_sakha_bot и слово.';
