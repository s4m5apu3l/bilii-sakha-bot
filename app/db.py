import sqlite3
from pathlib import Path

from .content import Card
from .normalize import fold, query_terms


def connect(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_schema(connection: sqlite3.Connection) -> None:
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS cards (
            slug TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            tags TEXT NOT NULL DEFAULT '',
            aliases TEXT NOT NULL DEFAULT '',
            source TEXT NOT NULL DEFAULT '',
            body TEXT NOT NULL
        );
        CREATE VIRTUAL TABLE IF NOT EXISTS cards_fts USING fts5(
            slug UNINDEXED,
            title,
            body,
            tags,
            aliases
        );
        CREATE TABLE IF NOT EXISTS favorites (
            user_id INTEGER NOT NULL,
            slug TEXT NOT NULL REFERENCES cards(slug) ON DELETE CASCADE,
            PRIMARY KEY (user_id, slug)
        );
        """
    )
    connection.commit()


def import_cards(connection: sqlite3.Connection, cards: list[Card]) -> int:
    init_schema(connection)
    with connection:
        connection.execute("DELETE FROM cards_fts")
        connection.execute("DELETE FROM cards")
        for card in cards:
            tags = ", ".join(card.tags)
            aliases = ", ".join(card.aliases)
            connection.execute(
                "INSERT INTO cards (slug, title, category, tags, aliases, source, body) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (card.slug, card.title, card.category, tags, aliases, card.source, card.body),
            )
            connection.execute(
                "INSERT INTO cards_fts (slug, title, body, tags, aliases) VALUES (?, ?, ?, ?, ?)",
                (
                    card.slug,
                    fold(card.title),
                    fold(card.body),
                    fold(tags),
                    fold(aliases),
                ),
            )
    return len(cards)


def get_card(connection: sqlite3.Connection, slug: str) -> Card | None:
    row = connection.execute(
        "SELECT slug, title, category, tags, aliases, source, body FROM cards WHERE slug = ?",
        (slug,),
    ).fetchone()
    if row is None:
        return None
    return Card(
        slug=row["slug"],
        title=row["title"],
        category=row["category"],
        body=row["body"],
        tags=tuple(item.strip() for item in row["tags"].split(",") if item.strip()),
        source=row["source"],
        aliases=tuple(item.strip() for item in row["aliases"].split(",") if item.strip()),
    )


def list_categories(connection: sqlite3.Connection) -> list[tuple[str, int]]:
    rows = connection.execute(
        "SELECT category, COUNT(*) AS total FROM cards GROUP BY category ORDER BY category"
    ).fetchall()
    return [(row["category"], row["total"]) for row in rows]


def list_by_category(connection: sqlite3.Connection, category: str, limit: int = 20) -> list[Card]:
    rows = connection.execute(
        "SELECT slug, title, category, tags, aliases, source, body FROM cards WHERE category = ? ORDER BY title LIMIT ?",
        (category, limit),
    ).fetchall()
    return [_row_to_card(row) for row in rows]


def search_cards(connection: sqlite3.Connection, query: str, limit: int = 10) -> list[Card]:
    terms = query_terms(query)
    if not terms:
        return []
    fts_query = " OR ".join(f'"{term}"*' for term in terms)
    rows = connection.execute(
        """
        SELECT c.slug, c.title, c.category, c.tags, c.aliases, c.source, c.body
        FROM cards_fts
        JOIN cards AS c ON c.slug = cards_fts.slug
        WHERE cards_fts MATCH ?
        ORDER BY rank
        LIMIT ?
        """,
        (fts_query, limit),
    ).fetchall()
    return [_row_to_card(row) for row in rows]


def random_card(connection: sqlite3.Connection) -> Card | None:
    row = connection.execute(
        "SELECT slug, title, category, tags, aliases, source, body FROM cards ORDER BY RANDOM() LIMIT 1"
    ).fetchone()
    return _row_to_card(row) if row else None


def card_of_day(connection: sqlite3.Connection, day: str) -> Card | None:
    rows = connection.execute("SELECT slug FROM cards ORDER BY slug").fetchall()
    if not rows:
        return None
    index = sum(ord(ch) for ch in day) % len(rows)
    return get_card(connection, rows[index]["slug"])


def toggle_favorite(connection: sqlite3.Connection, user_id: int, slug: str) -> bool:
    existing = connection.execute(
        "SELECT 1 FROM favorites WHERE user_id = ? AND slug = ?", (user_id, slug)
    ).fetchone()
    with connection:
        if existing:
            connection.execute(
                "DELETE FROM favorites WHERE user_id = ? AND slug = ?", (user_id, slug)
            )
            return False
        connection.execute(
            "INSERT INTO favorites (user_id, slug) VALUES (?, ?)", (user_id, slug)
        )
    return True


def is_favorite(connection: sqlite3.Connection, user_id: int, slug: str) -> bool:
    row = connection.execute(
        "SELECT 1 FROM favorites WHERE user_id = ? AND slug = ?", (user_id, slug)
    ).fetchone()
    return row is not None


def list_favorites(connection: sqlite3.Connection, user_id: int) -> list[Card]:
    rows = connection.execute(
        """
        SELECT c.slug, c.title, c.category, c.tags, c.aliases, c.source, c.body
        FROM favorites AS f
        JOIN cards AS c ON c.slug = f.slug
        WHERE f.user_id = ?
        ORDER BY c.title
        """,
        (user_id,),
    ).fetchall()
    return [_row_to_card(row) for row in rows]


def _row_to_card(row: sqlite3.Row) -> Card:
    return Card(
        slug=row["slug"],
        title=row["title"],
        category=row["category"],
        body=row["body"],
        tags=tuple(item.strip() for item in row["tags"].split(",") if item.strip()),
        source=row["source"],
        aliases=tuple(item.strip() for item in row["aliases"].split(",") if item.strip()),
    )
