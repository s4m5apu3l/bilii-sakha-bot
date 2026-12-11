import { api } from 'sdk';
import { CARDS } from '../lib/cards.js';
import { HOROSCOPES } from '../lib/horoscopes.js';
import { isFavorite, listFavoriteSlugs } from '../lib/favorites.js';
import {
  HELP_TEXT,
  WELCOME_TEXT,
  cardOfDay,
  formatCard,
  formatHoroscope,
  getCard,
  searchCards,
  todayYakutsk,
} from '../lib/search.js';
import {
  cardKeyboard,
  cardListKeyboard,
  mainMenuKeyboard,
  searchResultsKeyboard,
} from '../lib/keyboards.js';

async function sendCard(chatId, card, userId) {
  const favorite = userId ? await isFavorite(userId, card.slug) : false;
  await api.sendMessage({
    chat_id: chatId,
    text: formatCard(card),
    reply_markup: cardKeyboard(card, favorite),
  });
}

async function sendHoroscope(chatId) {
  const data = HOROSCOPES[todayYakutsk()];
  if (!data) {
    await api.sendMessage({
      chat_id: chatId,
      text:
        'Гороскоп на сегодня ещё не опубликован. ' +
        'Редактор кладёт JSON в content/horoscopes/<дата>.json, запускает сборку и деплой - бот подхватит его сам.',
      reply_markup: mainMenuKeyboard(),
    });
    return;
  }
  await api.sendMessage({
    chat_id: chatId,
    text: formatHoroscope(data),
    reply_markup: mainMenuKeyboard(),
  });
}

export default async function (message, ctx) {
  const chatId = message.chat.id;
  const userId = message.from ? message.from.id : null;
  const text = (message.text || '').trim();

  if (text === '/start') {
    await api.sendMessage({ chat_id: chatId, text: WELCOME_TEXT, reply_markup: mainMenuKeyboard() });
    return;
  }
  if (text === '/help') {
    await api.sendMessage({ chat_id: chatId, text: HELP_TEXT, reply_markup: mainMenuKeyboard() });
    return;
  }
  if (text === '/daily') {
    const card = cardOfDay(CARDS, todayYakutsk());
    if (card) await sendCard(chatId, card, userId);
    return;
  }
  if (text === '/goro') {
    await sendHoroscope(chatId);
    return;
  }
  if (text === '/favs') {
    const slugs = userId ? await listFavoriteSlugs(userId) : [];
    const cards = slugs.map((slug) => getCard(CARDS, slug)).filter(Boolean);
    if (cards.length === 0) {
      await api.sendMessage({
        chat_id: chatId,
        text: 'Избранное пусто. Открой карточку и нажми «В избранное».',
      });
      return;
    }
    await api.sendMessage({
      chat_id: chatId,
      text: 'Избранное:',
      reply_markup: cardListKeyboard(cards),
    });
    return;
  }
  if (text.length === 0) return;

  const results = searchCards(CARDS, text);
  if (results.length === 0) {
    await api.sendMessage({
      chat_id: chatId,
      text: 'Ничего не нашлось. Попробуй другое слово: уот, күн, баянай, ысыах, сон.',
    });
    return;
  }
  await api.sendMessage({
    chat_id: chatId,
    text: 'Нашлось: ' + results.length + '. Выбери карточку:',
    reply_markup: searchResultsKeyboard(results),
  });
}
