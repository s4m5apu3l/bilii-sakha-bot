from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup
from aiogram.utils.keyboard import InlineKeyboardBuilder

from .content import Card

CATEGORY_LABELS = {
    "algys": "Алгысы",
    "obrady": "Обряды и обычаи",
    "yazyk": "Язык",
    "mif": "Мифология",
    "imena": "Имена и топонимы",
    "sonnik": "Сонник",
    "goroskop": "Гороскоп",
}


def category_label(category: str) -> str:
    return CATEGORY_LABELS.get(category, category)


def main_menu_keyboard() -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    builder.button(text="Разделы", callback_data="menu:categories")
    builder.button(text="Случайная карточка", callback_data="menu:random")
    builder.button(text="Слово дня", callback_data="menu:daily")
    builder.button(text="Гороскоп на сегодня", callback_data="menu:goro")
    builder.button(text="Избранное", callback_data="menu:favs")
    builder.button(text="Поиск: напиши боту слово", callback_data="menu:search_hint")
    builder.adjust(2, 2, 1, 1)
    return builder.as_markup()


def categories_keyboard(categories: list[tuple[str, int]]) -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    for category, total in categories:
        builder.button(
            text=f"{category_label(category)} ({total})",
            callback_data=f"cat:{category}",
        )
    builder.button(text="Назад", callback_data="menu:home")
    builder.adjust(1)
    return builder.as_markup()


def card_list_keyboard(cards: list[Card]) -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    for card in cards:
        builder.button(text=card.title, callback_data=f"card:{card.slug}")
    builder.button(text="В разделы", callback_data="menu:categories")
    builder.adjust(1)
    return builder.as_markup()


def card_keyboard(card: Card, is_favorite: bool) -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    fav_text = "Убрать из избранного" if is_favorite else "В избранное"
    builder.button(text=fav_text, callback_data=f"fav:{card.slug}")
    builder.button(text=f"Ещё: {category_label(card.category)}", callback_data=f"cat:{card.category}")
    builder.button(text="В меню", callback_data="menu:home")
    builder.adjust(1)
    return builder.as_markup()


def search_results_keyboard(cards: list[Card]) -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    for card in cards:
        builder.button(
            text=f"{card.title} · {category_label(card.category)}",
            callback_data=f"card:{card.slug}",
        )
    builder.adjust(1)
    return builder.as_markup()
