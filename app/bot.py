import datetime

from aiogram import Bot, Dispatcher, F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    CallbackQuery,
    InlineQuery,
    InlineQueryResultArticle,
    InputTextMessageContent,
    Message,
)

from .config import Config
from .content import Card, load_horoscope
from .db import (
    card_of_day,
    connect,
    get_card,
    import_cards,
    is_favorite,
    list_by_category,
    list_categories,
    list_favorites,
    random_card,
    search_cards,
    toggle_favorite,
)
from .keyboards import (
    card_keyboard,
    card_list_keyboard,
    categories_keyboard,
    category_label,
    main_menu_keyboard,
    search_results_keyboard,
)
from .content import load_cards

WELCOME_TEXT = (
    "Билии сүрэҕэ - открытая вики народа саха.\n\n"
    "Здесь алгысы, обряды, язык, имена, сны и гороскоп.\n"
    "Напиши боту слово или фразу - например: уот, огонь, баянай, - "
    "и он найдёт карточку. Работает и поиск с телефона без саха букв: огон, баянай."
)

HELP_TEXT = (
    "Команды:\n"
    "/start - меню\n"
    "/daily - карточка дня\n"
    "/goro - гороскоп на сегодня\n"
    "/favs - избранное\n"
    "\n"
    "Просто напиши слово текстом - бот выполнит поиск.\n"
    "В любом чате работает inline-поиск: набери @bilii_sakha_bot и слово."
)


def format_card(card: Card) -> str:
    lines = [card.title, "", card.body]
    if card.source:
        lines.extend(["", f"Источник: {card.source}"])
    text = "\n".join(lines)
    return text[:3900]


def format_horoscope(data: dict) -> str:
    lines = [data.get("title", "Гороскоп"), ""]
    for item in data.get("items", []):
        lines.append(f"{item.get('sign', '')}: {item.get('text', '')}")
    source = data.get("source", "")
    if source:
        lines.extend(["", f"Источник: {source}"])
    return "\n".join(lines)[:3900]


def build_router(config: Config) -> Router:
    router = Router()
    connection = connect(config.db_path)
    cards = load_cards(config.content_dir)
    import_cards(connection, cards)

    @router.message(CommandStart())
    async def start_handler(message: Message) -> None:
        await message.answer(WELCOME_TEXT, reply_markup=main_menu_keyboard())

    @router.message(Command("help"))
    async def help_handler(message: Message) -> None:
        await message.answer(HELP_TEXT, reply_markup=main_menu_keyboard())

    @router.message(Command("daily"))
    async def daily_handler(message: Message) -> None:
        card = card_of_day(connection, datetime.date.today().isoformat())
        if card is None:
            await message.answer("Пока нет карточек.")
            return
        assert message.from_user is not None
        await message.answer(
            format_card(card),
            reply_markup=card_keyboard(card, is_favorite(connection, message.from_user.id, card.slug)),
        )

    @router.message(Command("goro"))
    async def goro_handler(message: Message) -> None:
        data = load_horoscope(config.horoscopes_dir, datetime.date.today().isoformat())
        if data is None:
            await message.answer(
                "Гороскоп на сегодня ещё не опубликован. "
                "Редактор кладёт файл content/horoscopes/<дата>.json - и бот подхватит его сам."
            )
            return
        await message.answer(format_horoscope(data), reply_markup=main_menu_keyboard())

    @router.message(Command("favs"))
    async def favs_handler(message: Message) -> None:
        assert message.from_user is not None
        favorites = list_favorites(connection, message.from_user.id)
        if not favorites:
            await message.answer("Избранное пусто. Открой карточку и нажми «В избранное».")
            return
        await message.answer("Избранное:", reply_markup=card_list_keyboard(favorites))

    @router.callback_query(F.data == "menu:home")
    async def home_callback(callback: CallbackQuery) -> None:
        await callback.message.answer(WELCOME_TEXT, reply_markup=main_menu_keyboard())
        await callback.answer()

    @router.callback_query(F.data == "menu:categories")
    async def categories_callback(callback: CallbackQuery) -> None:
        await callback.message.answer(
            "Разделы:", reply_markup=categories_keyboard(list_categories(connection))
        )
        await callback.answer()

    @router.callback_query(F.data == "menu:random")
    async def random_callback(callback: CallbackQuery) -> None:
        card = random_card(connection)
        if card is None:
            await callback.answer("Пока нет карточек", show_alert=True)
            return
        assert callback.from_user is not None
        await callback.message.answer(
            format_card(card),
            reply_markup=card_keyboard(card, is_favorite(connection, callback.from_user.id, card.slug)),
        )
        await callback.answer()

    @router.callback_query(F.data == "menu:daily")
    async def daily_callback(callback: CallbackQuery) -> None:
        card = card_of_day(connection, datetime.date.today().isoformat())
        if card is None:
            await callback.answer("Пока нет карточек", show_alert=True)
            return
        assert callback.from_user is not None
        await callback.message.answer(
            format_card(card),
            reply_markup=card_keyboard(card, is_favorite(connection, callback.from_user.id, card.slug)),
        )
        await callback.answer()

    @router.callback_query(F.data == "menu:goro")
    async def goro_callback(callback: CallbackQuery) -> None:
        data = load_horoscope(config.horoscopes_dir, datetime.date.today().isoformat())
        if data is None:
            await callback.message.answer(
                "Гороскоп на сегодня ещё не опубликован. "
                "Редактор кладёт файл content/horoscopes/<дата>.json - и бот подхватит его сам."
            )
            await callback.answer()
            return
        await callback.message.answer(format_horoscope(data), reply_markup=main_menu_keyboard())
        await callback.answer()

    @router.callback_query(F.data == "menu:favs")
    async def favs_callback(callback: CallbackQuery) -> None:
        favorites = list_favorites(connection, callback.from_user.id)
        if not favorites:
            await callback.message.answer("Избранное пусто. Открой карточку и нажми «В избранное».")
            await callback.answer()
            return
        await callback.message.answer("Избранное:", reply_markup=card_list_keyboard(favorites))
        await callback.answer()

    @router.callback_query(F.data == "menu:search_hint")
    async def search_hint_callback(callback: CallbackQuery) -> None:
        await callback.message.answer(
            "Напиши следующим сообщением слово: например, уот, огонь, баянай, сон, ысыах."
        )
        await callback.answer()

    @router.callback_query(F.data.startswith("cat:"))
    async def category_callback(callback: CallbackQuery) -> None:
        assert callback.data is not None
        category = callback.data.split(":", 1)[1]
        cards_in_category = list_by_category(connection, category)
        if not cards_in_category:
            await callback.answer("В разделе пока пусто", show_alert=True)
            return
        await callback.message.answer(
            f"{category_label(category)}:",
            reply_markup=card_list_keyboard(cards_in_category),
        )
        await callback.answer()

    @router.callback_query(F.data.startswith("card:"))
    async def card_callback(callback: CallbackQuery) -> None:
        assert callback.data is not None
        slug = callback.data.split(":", 1)[1]
        card = get_card(connection, slug)
        if card is None:
            await callback.answer("Карточка не найдена", show_alert=True)
            return
        await callback.message.answer(
            format_card(card),
            reply_markup=card_keyboard(
                card, is_favorite(connection, callback.from_user.id, card.slug)
            ),
        )
        await callback.answer()

    @router.callback_query(F.data.startswith("fav:"))
    async def favorite_callback(callback: CallbackQuery) -> None:
        assert callback.data is not None
        slug = callback.data.split(":", 1)[1]
        added = toggle_favorite(connection, callback.from_user.id, slug)
        await callback.answer("Добавлено в избранное" if added else "Убрано из избранного")

    @router.inline_query()
    async def inline_handler(inline_query: InlineQuery) -> None:
        query = inline_query.query.strip()
        results = search_cards(connection, query, limit=20) if query else []
        articles = [
            InlineQueryResultArticle(
                id=card.slug,
                title=card.title,
                description=category_label(card.category),
                input_message_content=InputTextMessageContent(message_text=format_card(card)),
            )
            for card in results
        ]
        await inline_query.answer(articles, cache_time=60, is_personal=True)

    @router.message(F.text & ~F.text.startswith("/"))
    async def search_handler(message: Message) -> None:
        assert message.text is not None
        results = search_cards(connection, message.text)
        if not results:
            await message.answer(
                "Ничего не нашлось. Попробуй другое слово: уот, күн, баянай, ысыах, сон."
            )
            return
        await message.answer(
            f"Нашлось: {len(results)}. Выбери карточку:",
            reply_markup=search_results_keyboard(results),
        )

    return router


async def run_bot(config: Config) -> None:
    bot = Bot(token=config.token)
    dispatcher = Dispatcher()
    dispatcher.include_router(build_router(config))
    await dispatcher.start_polling(bot)
