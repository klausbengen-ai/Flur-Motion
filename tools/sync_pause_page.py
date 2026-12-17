"""Prepare immutable flash records; no HTML/JS arrays in the alarm runtime."""
from pathlib import Path
import re
from shelly_web import source_assets,flash_resource
root=Path(__file__).resolve().parents[1]
start,parts=source_assets(root)
p=root/'src/Flurwache.js';s=p.read_text()
s,n=re.subn(r'^let PAUSEN_TEIL_ANZAHL = \d+;$','let PAUSEN_TEIL_ANZAHL = '+str(len(parts))+';',s,flags=re.M)
assert n==1
p.write_text(s)
(root/'web/flash-resource.txt').write_text(flash_resource(root),encoding='ascii')
print('Flash resource prepared:',len(parts)+1,'records of 512 bytes, plus independent basic controls.')
