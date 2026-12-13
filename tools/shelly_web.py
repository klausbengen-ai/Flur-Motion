"""Keep the mobile UI in a non-executable flash section, read one bounded record.

Budgets are project safeguards, not firmware/heap guarantees. ASCII records avoid
UTF-8 cuts in Script.GetCode; each record has an index-specific header so an
incorrect byte offset cannot serve arbitrary source/credentials.
"""
import json,re
MAX_BODY_BYTES=900
RECORD_BYTES=900
HEADER_BYTES=12
TAIL_BYTES=12
PAYLOAD_BYTES=RECORD_BYTES-HEADER_BYTES-TAIL_BYTES
MARKER='/*FW_UI_FLASH_V1\n'
FOOTER='\nFW_UI_END*/\n'

def split_utf8(text,limit=MAX_BODY_BYTES):
    chunks=[];part='';size=0
    for ch in text:
        n=len(ch.encode('utf-8'))
        if n>limit:raise ValueError('Chunk budget smaller than one code point')
        if size+n>limit:chunks.append(part);part='';size=0
        part+=ch;size+=n
    if part:chunks.append(part)
    return chunks

def ascii_asset(page):
    def js(m):
        raw=m.group(1)
        escaped=''.join(c if ord(c)<128 else json.dumps(c,ensure_ascii=True)[1:-1] for c in raw)
        return '<script>'+escaped+'</script>'
    sections=re.split(r'(<script>.*?</script>)',page,flags=re.S)
    text=''.join(js(re.fullmatch(r'<script>(.*?)</script>',s,re.S)) if s.startswith('<script>') else s.encode('ascii','xmlcharrefreplace').decode() for s in sections)
    if '*/' in text:raise ValueError('UI cannot contain a block-comment terminator')
    return text

def source_assets(root):
    page=ascii_asset((root/'web/pause.html').read_text(encoding='utf-8'))
    parts=[page[i:i+PAYLOAD_BYTES] for i in range(0,len(page),PAYLOAD_BYTES)]
    start=ascii_asset((root/'web/start.html').read_text(encoding='utf-8').replace('__PARTS__',str(len(parts))))
    if len(start)>PAYLOAD_BYTES:raise ValueError('Loader exceeds record budget')
    return start,parts

def record_header(index):return 'FWUI165:'+str(index).zfill(3)+':'
def record_tail(index):return ':END165:'+str(index).zfill(3)+':'

def flash_resource(root):
    start,parts=source_assets(root)
    return ''.join(record_header(i)+s.ljust(PAYLOAD_BYTES)+record_tail(i) for i,s in enumerate([start]+parts))

def rebase_web_assets(source):
    if source.count(MARKER)!=1 or not source.endswith(FOOTER):raise ValueError('Missing/ambiguous flash section')
    for _ in range(8):
        offset=len(source[:source.index(MARKER)+len(MARKER)].encode('utf-8'))
        changed,count=re.subn(r'^let PAUSEN_OFFSET = \d+;$',lambda _: 'let PAUSEN_OFFSET = '+str(offset)+';',source,flags=re.M)
        if count!=1:raise ValueError('Missing flash offset')
        if changed==source:return source
        source=changed
    raise ValueError('Flash offset did not stabilize')

def attach_web_assets(code,root):
    if MARKER in code:code=code[:code.index(MARKER)]
    return rebase_web_assets(code.rstrip()+'\n'+MARKER+flash_resource(root)+FOOTER)

def embedded_assets(source):
    def number(key):
        m=re.search(r'^let '+key+r' = (\d+);$',source,re.M)
        if not m:raise ValueError('Missing '+key)
        return int(m.group(1))
    if rebase_web_assets(source)!=source:raise ValueError('Incorrect flash offset')
    offset=number('PAUSEN_OFFSET');count=number('PAUSEN_TEIL_ANZAHL')
    data=source.encode('utf-8')[offset:]
    if not data.endswith(FOOTER.encode()):raise ValueError('Invalid flash footer')
    data=data[:-len(FOOTER.encode())].decode('ascii')
    if count<1 or count>998 or len(data)!=(count+1)*RECORD_BYTES:raise ValueError('Invalid flash record count')
    records=[]
    for i in range(count+1):
        block=data[i*RECORD_BYTES:(i+1)*RECORD_BYTES]
        if not block.startswith(record_header(i)) or not block.endswith(record_tail(i)):raise ValueError('Incorrect record boundaries')
        records.append(block[HEADER_BYTES:-TAIL_BYTES])
    return records[0].rstrip(' '),[s.rstrip(' ') if i==count-1 else s for i,s in enumerate(records[1:])]

def assert_web_assets(source,root):
    actual=embedded_assets(source);expected=source_assets(root)
    if actual!=expected:raise ValueError('Flash UI differs from canonical source')
    prefix=source[:source.index(MARKER)]
    if re.search(r'^let PAUSEN_(?:START|TEILE) =',prefix,re.M):raise ValueError('UI must not be allocated as runtime strings')
    return actual
