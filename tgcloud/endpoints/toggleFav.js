import { EndpointError } from 'sdk';
import { CARDS } from '../lib/cards.js';
import { getCard } from '../lib/search.js';
import { listFavoriteSlugs, toggleFavorite } from '../lib/favorites.js';

export default async function (input, ctx) {
  const userId = ctx.initData && ctx.initData.user ? ctx.initData.user.id : null;
  if (!userId) throw new EndpointError('Нет пользователя', { code: 'NO_USER' });
  const slug = input && input.slug ? String(input.slug) : '';
  if (!getCard(CARDS, slug)) throw new EndpointError('Карточка не найдена', { code: 'NOT_FOUND' });
  await toggleFavorite(userId, slug);
  return { favorites: await listFavoriteSlugs(userId) };
}
