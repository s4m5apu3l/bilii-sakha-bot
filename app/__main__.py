import asyncio

from .bot import run_bot
from .config import load_config
from .content import load_cards
from .db import connect, import_cards, list_categories


def main() -> None:
    config = load_config()
    connection = connect(config.db_path)
    cards = load_cards(config.content_dir)
    total = import_cards(connection, cards)
    categories = list_categories(connection)
    print(f"Импортировано карточек: {total}")
    for category, count in categories:
        print(f"  {category}: {count}")
    if not config.token:
        print("BOT_TOKEN не задан. Бот не запущен.")
        print("Создай бота у @BotFather, впиши токен в .env по примеру .env.example и запусти снова.")
        return
    asyncio.run(run_bot(config))


if __name__ == "__main__":
    main()
