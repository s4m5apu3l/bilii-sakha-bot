from .config import load_config
from .content import load_cards
from .db import connect, import_cards, list_categories


def main() -> None:
    config = load_config()
    connection = connect(config.db_path)
    cards = load_cards(config.content_dir)
    total = import_cards(connection, cards)
    print(f"Импортировано карточек: {total}")
    for category, count in list_categories(connection):
        print(f"  {category}: {count}")


if __name__ == "__main__":
    main()
