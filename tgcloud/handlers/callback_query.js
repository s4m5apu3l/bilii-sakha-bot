import { api } from 'sdk';
import { CARDS } from '../lib/cards.js';
import { HOROSCOPES } from '../lib/horoscopes.js';
import { isFavorite, listFavoriteSlugs, toggleFavorite } from '../lib/favorites.js';
import {
  WELCOME_TEXT,
  cardOfDay,
  cardsInCategory,
  categoryLabel,
  formatCard,
  formatHoroscope,
  getCard,
  listCategories,
  todayYakutsk,
} from '../lib/search.js';
import {
  cardKeyboard,
  cardListKeyboard,
  categoriesKeyboard,
  mainMenuKeyboard,
} from '../lib/keyboards.js';

async function answer(query, text, showAlert) {
  await api.answerCallbackQuery({
    callback_query_id: query.id,
    text: text || '',
    show_alert: Boolean(showAlert),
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
    });
    return;
  }
  await api.sendMessage({
    chat_id: chatId,
    text: formatHoroscope(data),
    reply_markup: mainMenuKeyboard(),
  });
}

export default async function (query, ctx) {
  const data = query.data || '';
  const chatId = query.message && query.message.chat ? query.message.chat.id : null;
  const userId = query.from ? query.from.id : null;

  if (!chatId) {
    await answer(query, 'Открой карточку в чате с ботом', true);
    return;
  }

  if (data === 'menu:home') {
    await api.sendMessage({ chat_id: chatId, text: WELCOME_TEXT, reply_markup: mainMenuKeyboard() });
    await answer(query);
    return;
  }
  if (data === 'menu:categories') {
    await api.sendMessage({
      chat_id: chatId,
      text: 'Разделы:',
      reply_markup: categoriesKeyboard(listCategories(CARDS)),
    });
    await answer(query);
    return;
  }
  if (data === 'menu:random') {
    const card = CARDS[Math.floor(Math.random() * CARDS.length)];
    const favorite = userId ? await isFavorite(userId, card.slug) : false;
    await api.sendMessage({
      chat_id: chatId,
      text: formatCard(card),
      reply_markup: cardKeyboard(card, favorite),
    });
    await answer(query);
    return;
  }
  if (data === 'menu:daily') {
    const card = cardOfDay(CARDS, todayYakutsk());
    if (card) {
      const favorite = userId ? await isFavorite(userId, card.slug) : false;
      await api.sendMessage({
        chat_id: chatId,
        text: formatCard(card),
        reply_markup: cardKeyboard(card, favorite),
      });
    }
    await answer(query);
    return;
  }
  if (data === 'menu:goro') {
    await sendHoroscope(chatId);
    await answer(query);
    return;
  }
  if (data === 'menu:favs') {
    const slugs = userId ? await listFavoriteSlugs(userId) : [];
    const cards = slugs.map((slug) => getCard(CARDS, slug)).filter(Boolean);
    if (cards.length === 0) {
      await api.sendMessage({
        chat_id: chatId,
        text: 'Избранное пусто. Открой карточку и нажми «В избранное».',
      });
    } else {
      await api.sendMessage({
        chat_id: chatId,
        text: 'Избранное:',
        reply_markup: cardListKeyboard(cards),
      });
    }
    await answer(query);
    return;
  }
  if (data === 'menu:search_hint') {
    await api.sendMessage({
      chat_id: chatId,
      text: 'Напиши следующим сообщением слово: например, уот, огонь, баянай, сон, ысыах.',
    });
    await answer(query);
    return;
  }
  if (data.startsWith('cat:')) {
    const category = data.slice(4);
    const cards = cardsInCategory(CARDS, category);
    if (cards.length === 0) {
      await answer(query, 'В разделе пока пусто', true);
      return;
    }
    await api.sendMessage({
      chat_id: chatId,
      text: categoryLabel(category) + ':',
      reply_markup: cardListKeyboard(cards),
    });
    await answer(query);
    return;
  }
  if (data.startsWith('card:')) {
    const card = getCard(CARDS, data.slice(5));
    if (!card) {
      await answer(query, 'Карточка не найдена', true);
      return;
    }
    const favorite = userId ? await isFavorite(userId, card.slug) : false;
    await api.sendMessage({
      chat_id: chatId,
      text: formatCard(card),
      reply_markup: cardKeyboard(card, favorite),
    });
    await answer(query);
    return;
  }
  if (data.startsWith('fav:')) {
    if (!userId) {
      await answer(query, 'Не получилось определить пользователя', true);
      return;
    }
    const added = await toggleFavorite(userId, data.slice(4));
    await answer(query, added ? 'Добавлено в избранное' : 'Убрано из избранного');
    return;
  }

  await answer(query, 'Неизвестная кнопка', true);
}
