import os
from dataclasses import dataclass
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def load_dotenv(path: Path) -> None:
    if not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


@dataclass(frozen=True)
class Config:
    token: str
    db_path: Path
    content_dir: Path
    horoscopes_dir: Path


def load_config() -> Config:
    load_dotenv(PROJECT_ROOT / ".env")
    return Config(
        token=os.environ.get("BOT_TOKEN", ""),
        db_path=Path(os.environ.get("BILII_DB", PROJECT_ROOT / "data" / "bilii.db")),
        content_dir=Path(os.environ.get("BILII_CONTENT", PROJECT_ROOT / "content" / "cards")),
        horoscopes_dir=Path(
            os.environ.get("BILII_HOROSCOPES", PROJECT_ROOT / "content" / "horoscopes")
        ),
    )
