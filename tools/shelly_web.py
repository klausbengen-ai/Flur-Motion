"""Bound the device-hosted mobile UI responses without external hosting.

900 UTF-8 bytes is a conservative project transport budget, not a claimed
universal firmware response limit. Use one endpoint and sequential small GETs.
"""
from pathlib import Path
import json,re
MAX_BODY_BYTES=900

def split_utf8(text,limit=MAX_BODY_BYTES):
    chunks=[];part='';size=0
    for ch in text:
        n=len(ch.encode('utf-8'))
        if n>limit:raise ValueError('Chunk budget smaller than one code point')
        if size+n>limit:chunks.append(part);part='';size=0
        part+=ch;size+=n
    if part:chunks.append(part)
    return chunks

def source_assets(root):
    page=(root/'web/pause.html').read_text(encoding='utf-8')
    parts=split_utf8(page)
    start=(root/'web/start.html').read_text(encoding='utf-8').replace('__PARTS__',str(len(parts)))
    if len(start.encode('utf-8'))>MAX_BODY_BYTES:raise ValueError('Loader exceeds response budget')
    return start,parts

def embedded_assets(source):
    values=[]
    for key in ['PAUSEN_START','PAUSEN_TEILE']:
        m=re.search(r'^let '+key+r' = ([^\n]*);$',source,re.M)
        if not m:raise ValueError('Missing mobile UI asset: '+key)
        values.append(json.loads(m.group(1)))
    start,parts=values
    if not isinstance(start,str) or not isinstance(parts,list) or not parts:raise ValueError('Invalid mobile UI assets')
    if any(not isinstance(s,str) or len(s.encode('utf-8'))>MAX_BODY_BYTES for s in [start]+parts):raise ValueError('Mobile UI response exceeds byte budget')
    return start,parts

def assert_web_assets(source,root):
    actual=embedded_assets(source);expected=source_assets(root)
    if actual!=expected:raise ValueError('Embedded mobile UI differs from canonical source')
    return actual
