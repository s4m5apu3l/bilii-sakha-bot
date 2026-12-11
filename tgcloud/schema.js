import { table, integer, text } from 'sdk/db';

export const favorites = table('favorites', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  slug: text('slug').notNull(),
});
