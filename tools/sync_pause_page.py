"""Embed the device-hosted mobile page into the public script template."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
page=(root/'web/pause.html').read_text(encoding='utf-8')
p=root/'Shelly_Flur_Pushover_15min.js'
s=p.read_text(encoding='utf-8')
s,count=re.subn(r'^let PAUSEN_SEITE = [^\n]*;$',lambda _: 'let PAUSEN_SEITE = '+json.dumps(page,ensure_ascii=True)+';',s,flags=re.M)
assert count==1,'Exactly one embedded pause page required'
p.write_text(s,encoding='utf-8')
print('Device-hosted pause page synchronized.')
