import { categoryLabel } from './search.js';

function button(text, callbackData) {
  return { text, callback_data: callbackData };
}

export function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [button('Разделы', 'menu:categories'), button('Случайная карточка', 'menu:random')],
      [button('Карточка дня', 'menu:daily'), button('Гороскоп на сегодня', 'menu:goro')],
      [button('Избранное', 'menu:favs')],
      [button('Поиск: напиши боту слово', 'menu:search_hint')],
    ],
  };
}

export function categoriesKeyboard(categories) {
  const rows = categories.map(({ category, total }) => [
    button(categoryLabel(category) + ' (' + total + ')', 'cat:' + category),
  ]);
  rows.push([button('Назад', 'menu:home')]);
  return { inline_keyboard: rows };
}

export function cardListKeyboard(cards) {
  const rows = cards.map((card) => [button(card.title, 'card:' + card.slug)]);
  rows.push([button('В разделы', 'menu:categories')]);
  return { inline_keyboard: rows };
}

export function cardKeyboard(card, favorite) {
  return {
    inline_keyboard: [
      [button(favorite ? 'Убрать из избранного' : 'В избранное', 'fav:' + card.slug)],
      [button('Ещё: ' + categoryLabel(card.category), 'cat:' + card.category)],
      [button('В меню', 'menu:home')],
    ],
  };
}

export function searchResultsKeyboard(cards) {
  return {
    inline_keyboard: cards.map((card) => [
      button(card.title + ' · ' + categoryLabel(card.category), 'card:' + card.slug),
    ]),
  };
}
