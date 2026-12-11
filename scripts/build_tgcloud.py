import json
import re
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from app.content import load_cards


def card_to_dict(card):
    return {
        "slug": card.slug,
        "title": card.title,
        "category": card.category,
        "tags": list(card.tags),
        "aliases": list(card.aliases),
        "source": card.source,
        "body": card.body,
    }


def load_horoscopes(horoscopes_dir):
    result = {}
    pattern = re.compile(r"^\d{4}-\d{2}-\d{2}\.json$")
    for path in sorted(horoscopes_dir.glob("*.json")):
        if not pattern.match(path.name):
            continue
        result[path.stem] = json.loads(path.read_text(encoding="utf-8"))
    return result


def main():
    cards = [card_to_dict(card) for card in load_cards(PROJECT_ROOT / "content" / "cards")]
    horoscopes = load_horoscopes(PROJECT_ROOT / "content" / "horoscopes")

    cards_js = "export const CARDS = " + json.dumps(cards, ensure_ascii=False, indent=2) + ";\n"
    (PROJECT_ROOT / "tgcloud" / "lib" / "cards.js").write_text(cards_js, encoding="utf-8")

    horoscopes_js = (
        "export const HOROSCOPES = "
        + json.dumps(horoscopes, ensure_ascii=False, indent=2)
        + ";\n"
    )
    (PROJECT_ROOT / "tgcloud" / "lib" / "horoscopes.js").write_text(horoscopes_js, encoding="utf-8")

    (PROJECT_ROOT / "webapp" / "cards.json").write_text(
        json.dumps({"cards": cards, "horoscopes": horoscopes}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"cards: {len(cards)}, horoscope days: {len(horoscopes)}")


if __name__ == "__main__":
    main()
