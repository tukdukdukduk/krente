import importlib.util
import unittest
from pathlib import Path


path = Path(__file__).with_name("collect_agencies.py")
spec = importlib.util.spec_from_file_location("collect_agencies", path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CollectorTest(unittest.TestCase):
    def test_search_parsing_and_email_filtering(self):
        text = "Title: Good Studio\nURL: https://good.studio/\n\nTitle: Directory\nURL: https://clutch.co/agencies"
        self.assertEqual(module.RESULT_RE.findall(text), [
            ("Good Studio", "https://good.studio/"),
            ("Directory", "https://clutch.co/agencies"),
        ])
        self.assertTrue(module.valid_email("hello@good.studio"))
        self.assertFalse(module.valid_email("name@example.com"))
        self.assertFalse(module.valid_email("you@company.ie"))
        self.assertFalse(module.valid_email("%20hello@good.studio"))
        self.assertEqual(module.canonical("GOOD.STUDIO/contact?ref=x"), "https://good.studio/contact")
        self.assertEqual(module.classify("A Shopify web design and branding agency"),
                         "E-commerce / Shopify;Branding / creative;Web design / development")
        self.assertEqual(module.public_phones("Call +1 (415) 555-1212 or 2026."), {"+1 (415) 555-1212"})


if __name__ == "__main__":
    unittest.main()
