import { EndpointError } from 'sdk';
import { listFavoriteSlugs } from '../lib/favorites.js';

export default async function (input, ctx) {
  const userId = ctx.initData && ctx.initData.user ? ctx.initData.user.id : null;
  if (!userId) throw new EndpointError('Нет пользователя', { code: 'NO_USER' });
  return { favorites: await listFavoriteSlugs(userId) };
}
