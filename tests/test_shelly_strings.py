import json,sys,unittest,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from shelly_strings import assert_supported_strings,unicode_escape_positions

class ShellyStringTests(unittest.TestCase):
    def test_literal_utf8_is_allowed(self):
        assert_supported_strings('let page = "für Grüße und 🔔";')
    def test_unicode_escape_rejected(self):
        with self.assertRaises(ValueError):assert_supported_strings(r'let page = "\u00fc";')
    def test_surrogate_pair_rejected(self):
        self.assertEqual(len(unicode_escape_positions(r'let page = "\uD83D\uDD14";')),2)
    def test_braced_escape_rejected(self):
        with self.assertRaises(ValueError):assert_supported_strings(r'let page = "\u{1F514}";')
    def test_escaped_backslash_is_not_unicode_escape(self):
        assert_supported_strings(r'let text = "\\u00fc";')
    def test_comments_are_not_string_literals(self):
        assert_supported_strings('// "\\u00fc"\n/* "\\u00fc" */\nlet ok="für";')
    def test_escaped_quotes_are_scanned_correctly(self):
        with self.assertRaises(ValueError):assert_supported_strings(r'let page = "a\"b\u00fc";')
    def test_old_pause_serialization_reproduces_device_rejection(self):
        page=(ROOT/'web/pause.html').read_text()
        broken='let PAUSEN_SEITE = '+json.dumps(page,ensure_ascii=True)+';'
        self.assertTrue(unicode_escape_positions(broken))
        with self.assertRaises(ValueError):assert_supported_strings(broken)
    def test_current_full_script_and_page_preserve_utf8(self):
        source=(ROOT/'Shelly_Flur_Pushover_15min.js').read_text()
        assert_supported_strings(source)
        match=re.search(r'^let PAUSEN_SEITE = ([^\n]*);$',source,re.M)
        self.assertEqual(json.loads(match.group(1)),(ROOT/'web/pause.html').read_text())
        self.assertIn('für',json.loads(match.group(1)).lower())

if __name__=='__main__':unittest.main()
