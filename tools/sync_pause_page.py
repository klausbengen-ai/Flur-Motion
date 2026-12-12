"""Embed the device-hosted UI as a loader and small UTF-8 response parts."""
from shelly_strings import assert_supported_strings
from shelly_web import source_assets,assert_web_assets
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
start,parts=source_assets(root)
p=root/'Shelly_Flur_Pushover_15min.js'
s=p.read_text(encoding='utf-8')
for key,value in [('PAUSEN_START',start),('PAUSEN_TEILE',parts)]:
    s,count=re.subn(r'^let '+key+r' = [^\n]*;$',lambda _: 'let '+key+' = '+json.dumps(value,ensure_ascii=False)+';',s,flags=re.M)
    assert count==1,'Exactly one embedded '+key+' required'
assert_supported_strings(s)
assert_web_assets(s,root)
p.write_text(s,encoding='utf-8')
print('Device-hosted pause loader and response parts synchronized.')
