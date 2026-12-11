import { db } from 'sdk';
import { and, eq } from 'sdk/db';
import { favorites } from '../schema.js';

export async function isFavorite(userId, slug) {
  const row = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, userId), eq(favorites.slug, slug)))
    .get();
  return row !== null;
}

export async function toggleFavorite(userId, slug) {
  if (await isFavorite(userId, slug)) {
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.slug, slug)))
      .run();
    return false;
  }
  await db.insert(favorites).values({ userId, slug }).run();
  return true;
}

export async function listFavoriteSlugs(userId) {
  const rows = await db
    .select()
    .from(favorites)
    .where(eq(favorites.userId, userId))
    .all();
  return rows.map((row) => row.slug);
}
