from shelly_strings import assert_supported_strings
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
page=(root/"index.html").read_text(encoding="utf-8")
match=re.search(r'<script type="application/json" id="scriptTemplate">(.*?)</script>',page,re.S)
assert match,"Embedded script missing"
assert json.loads(match.group(1))==(root/"Shelly_Flur_Pushover_15min.js").read_text(encoding="utf-8"),"Templates differ"
for field in ["host","mac","appToken","ownKey","friendKey","phone"]:
 tag=re.search(r'<input\b[^>]*\bid="'+field+r'"[^>]*>',page)
 assert tag,"Missing input: "+field
 value=re.search(r'\bvalue="([^"]*)"',tag.group(0))
 assert value is None or value.group(1)=="","Personal input must be empty: "+field
script=(root/"Shelly_Flur_Pushover_15min.js").read_text(encoding="utf-8")
assert_supported_strings(script)
pause=re.search(r'^let PAUSEN_SEITE = ([^\n]*);$',script,re.M)
assert pause,"Embedded pause page missing"
assert json.loads(pause.group(1))==(root/"web/pause.html").read_text(encoding="utf-8"),"Pause page differs"
print("Templates and embedded pause page match; personal input fields are empty.")
