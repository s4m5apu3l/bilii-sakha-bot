import tempfile
import unittest
from pathlib import Path

from app.content import load_cards
from app.db import connect, import_cards, search_cards
from app.normalize import fold


class NormalizeTest(unittest.TestCase):
    def test_fold_sakha_letters(self):
        self.assertEqual(fold("Өҥҕ Үһ"), "онг ух")

    def test_fold_punctuation(self):
        self.assertEqual(fold("Уот, огонь!"), "уот огонь")


class SearchTest(unittest.TestCase):
    def test_search_by_russian_and_folded(self):
        project_root = Path(__file__).resolve().parent.parent
        cards = load_cards(project_root / "content" / "cards")
        with tempfile.TemporaryDirectory() as tmp:
            connection = connect(Path(tmp) / "test.db")
            try:
                import_cards(connection, cards)
                by_russian = search_cards(connection, "огон")
                slugs = {card.slug for card in by_russian}
                self.assertIn("algys-ognyu", slugs)
                by_folded = search_cards(connection, "баянай")
                self.assertIn("bayanaj", {card.slug for card in by_folded})
                by_tag = search_cards(connection, "ысыах")
                self.assertTrue(by_tag)
            finally:
                connection.close()


if __name__ == "__main__":
    unittest.main()
