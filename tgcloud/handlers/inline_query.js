import { api } from 'sdk';
import { CARDS } from '../lib/cards.js';
import { categoryLabel, formatCard, searchCards } from '../lib/search.js';

export default async function (inlineQuery, ctx) {
  const query = (inlineQuery.query || '').trim();
  const results = query ? searchCards(CARDS, query, 20) : [];
  await api.answerInlineQuery({
    inline_query_id: inlineQuery.id,
    results: results.map((card) => ({
      type: 'article',
      id: card.slug,
      title: card.title,
      description: categoryLabel(card.category),
      input_message_content: { message_text: formatCard(card) },
    })),
    cache_time: 60,
    is_personal: true,
  });
}
