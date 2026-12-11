import re
import unicodedata

FOLD_MAP = str.maketrans(
    {
        "ө": "о",
        "ү": "у",
        "ҥ": "н",
        "ҕ": "г",
        "һ": "х",
        "ё": "е",
    }
)


def fold(text: str) -> str:
    lowered = text.lower().translate(FOLD_MAP)
    decomposed = unicodedata.normalize("NFKD", lowered)
    without_marks = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^a-zа-я0-9]+", " ", without_marks)
    return re.sub(r"s+", " ", cleaned).strip()


def query_terms(text: str) -> list[str]:
    return [term for term in fold(text).split(" ") if term]
