import sys,unittest,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from shelly_web import *

class MobileTransportTests(unittest.TestCase):
    def source(self):return (ROOT/'Shelly_Flur_Pushover_15min.js').read_text()
    def test_exact_flash_roundtrip(self):
        start,parts=assert_web_assets(self.source(),ROOT)
        self.assertEqual(''.join(parts),ascii_asset((ROOT/'web/pause.html').read_text()))
    def test_ascii_resource(self):
        resource=flash_resource(ROOT);self.assertTrue(resource.isascii());self.assertNotIn('*/',resource)
    def test_multibyte_configuration_rebase(self):
        s=self.source().replace('"APP_TOKEN_EINTRAGEN"','"ä🔔'+('A'*28)+'"')
        with self.assertRaises(ValueError):embedded_assets(s)
        assert_web_assets(rebase_web_assets(s),ROOT)
    def test_prefix_rebase(self):assert_web_assets(rebase_web_assets('// prefix\n'+self.source()),ROOT)
    def test_no_runtime_ui_allocations(self):
        prefix=self.source().split(MARKER)[0]
        self.assertNotRegex(prefix,r'^let PAUSEN_(?:START|TEILE) =')
        self.assertNotIn('<style>',prefix)
    def test_corrupted_record_rejected(self):
        with self.assertRaises(ValueError):embedded_assets(self.source().replace('FWUI165:001:','FWUI165:999:'))
    def test_wrong_count_rejected(self):
        s=re.sub(r'^let PAUSEN_TEIL_ANZAHL = \d+;$','let PAUSEN_TEIL_ANZAHL = 999;',self.source(),flags=re.M)
        with self.assertRaises(ValueError):embedded_assets(rebase_web_assets(s))
    def test_duplicate_marker_rejected(self):
        with self.assertRaises(ValueError):rebase_web_assets(MARKER+self.source())
    def test_rebase_idempotent(self):self.assertEqual(rebase_web_assets(self.source()),self.source())
    def test_unsafe_comment_content_rejected(self):
        with self.assertRaises(ValueError):ascii_asset('<p>*/</p>')
    def test_unicode_browser_strings_and_html(self):
        s=ascii_asset('<p>für 🔔</p><script>let x="für 🔔";</script>')
        self.assertTrue(s.isascii());self.assertIn('&#252;',s);self.assertIn(r'\u00fc',s);self.assertIn(r'\ud83d\udd14',s)
    def test_each_payload_bounded(self):
        start,parts=source_assets(ROOT);self.assertTrue(all(len(x)<=PAYLOAD_BYTES for x in [start]+parts))

if __name__=='__main__':unittest.main()
