from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Card:
    slug: str
    title: str
    category: str
    body: str
    tags: tuple[str, ...] = ()
    source: str = ""
    aliases: tuple[str, ...] = field(default=())


def parse_card_file(path: Path) -> Card:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        raise ValueError(f"missing frontmatter: {path}")
    _, frontmatter, body = text.split("---", 2)
    fields: dict[str, str] = {}
    for line in frontmatter.splitlines():
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        fields[key.strip()] = value.strip()
    required = ("slug", "title", "category")
    missing = [key for key in required if key not in fields]
    if missing:
        raise ValueError(f"missing fields {missing} in {path}")
    tags = tuple(item.strip() for item in fields.get("tags", "").split(",") if item.strip())
    aliases = tuple(item.strip() for item in fields.get("aliases", "").split(",") if item.strip())
    return Card(
        slug=fields["slug"],
        title=fields["title"],
        category=fields["category"],
        body=body.strip(),
        tags=tags,
        source=fields.get("source", ""),
        aliases=aliases,
    )


def load_cards(cards_dir: Path) -> list[Card]:
    return [parse_card_file(path) for path in sorted(cards_dir.rglob("*.md"))]


def load_horoscope(horoscopes_dir: Path, day: str):
    import json

    path = horoscopes_dir / f"{day}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))
