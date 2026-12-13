from shelly_strings import assert_supported_strings
from shelly_web import assert_web_assets
from pathlib import Path
import json,re,hashlib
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
assert_web_assets(script,root)
print("Templates and bounded mobile UI responses match; personal input fields are empty.")

source=(root/'src/Flurwache.js').read_text(encoding='utf-8')
assert_supported_strings(source)
assert not re.search(r'^let PAUSEN_(?:START|TEILE) =',source,re.M),"UI allocated in readable source"
build=json.loads((root/'tools/runtime-build.json').read_text())
assert hashlib.sha256(source.encode()).hexdigest()==build['source_sha256'],'Readable source not built'
assert hashlib.sha256(script.encode()).hexdigest()==build['deployment_sha256'],'Deployment differs from build'
assert len(script.encode())<=32000,'Stored script project budget exceeded'
assert build['executable_bytes']<=20000,'Executable project budget exceeded (not heap limit)'
print('Readable source and compact runtime build hashes verified.')
